/**
 * Authentication Slice - AWS Cognito Phone-OTP Authentication
 * Simplified phone-only authentication with OTP via SMS
 */

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  signIn,
  confirmSignIn,
  getCurrentUser,
  fetchAuthSession,
  signOut,
  signUp,
  confirmSignUp,
} from '@aws-amplify/auth';
import { parsePhoneNumber, isValidPhoneNumber } from 'libphonenumber-js';

import { AuthState, AuthUser, PhoneNumber } from '../types';

// Initial state
const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isInitializing: true,
  phoneAuth: {
    otpSent: false,
    isVerifying: false,
    verificationAttempts: 0,
    maxAttempts: 3,
  },
  error: null,
  tokens: {},
};

/**
 * Helper Functions
 */

const parsePhoneString = (phoneString: string): PhoneNumber | null => {
  try {
    if (!isValidPhoneNumber(phoneString)) return null;
    const parsed = parsePhoneNumber(phoneString);
    if (!parsed) return null;
    return {
      countryCode: `+${parsed.countryCallingCode}`,
      nationalNumber: parsed.nationalNumber,
      e164Format: parsed.format('E.164'),
      isValid: parsed.isValid(),
    };
  } catch (error) {
    return null;
  }
};

const mapCognitoToAuthUser = (cognitoUser: any): AuthUser => {
  const attributes = cognitoUser.attributes || {};
  const phoneNumber = attributes.phone_number ? parsePhoneString(attributes.phone_number) : null;

  const user: AuthUser = {
    id: attributes.sub,
    username: cognitoUser.username,
    phoneNumberVerified: attributes.phone_number_verified === true,
  };

  if (phoneNumber) {
    user.phoneNumber = phoneNumber;
  }

  if (attributes.name) {
    user.name = attributes.name;
  }

  return user;
};

/**
 * Async Thunks for Simplified Phone-OTP Auth
 */

/**
 * Unified Phone Authentication - Seamless SignIn/SignUp Flow
 * Step 1: Try CUSTOM_AUTH flow first (for existing users)
 * Step 2: If UserNotFoundException -> start SignUp flow with random password
 */
export const authenticateWithPhone = createAsyncThunk(
  'auth/authenticateWithPhone',
  async ({ phone }: { phone: string }, { rejectWithValue }) => {
    try {
      const parsedPhone = parsePhoneString(phone);
      if (!parsedPhone?.isValid) throw new Error('Invalid phone number');

      // Step 1: Try CUSTOM_AUTH flow first (this is the primary flow for existing users)
      try {
        console.log('🔐 Attempting CUSTOM_AUTH signin for:', parsedPhone.e164Format);

        const customAuthResult = await signIn({
          username: parsedPhone.e164Format,
          options: {
            authFlowType: 'CUSTOM_AUTH' as any,
            clientMetadata: {
              phone_number: parsedPhone.e164Format,
            },
          },
        });

        console.log('✅ CUSTOM_AUTH SignIn successful, result:', customAuthResult);
        const session = (customAuthResult as any).session;
        const challengeName = session?.challengeName;
        const challengeParameters = session?.challengeParameters;

        return {
          session,
          phone: parsedPhone,
          challengeName,
          challengeParameters,
          isNewUser: false,
        };
      } catch (signInError: any) {
        console.log('❌ CUSTOM_AUTH SignIn failed:', signInError.name, signInError.message);

        // Step 2: If user doesn't exist, start registration flow
        if (
          signInError.name === 'UserNotFoundException' ||
          signInError.message?.includes('User does not exist') ||
          signInError.message?.includes('user not found')
        ) {
          console.log('🆕 User not found, starting registration flow');

          // Generate a long, random, secure password (user will never see this)
          const timestamp = Date.now();
          const randomPart = Math.random().toString(36).substring(2, 15);
          const securePassword = `P@ssw0rd-${timestamp}-${randomPart}`;

          console.log('📝 Creating new user account...');
          const signUpResult = await signUp({
            username: parsedPhone.e164Format,
            password: securePassword,
            options: {
              userAttributes: {
                phone_number: parsedPhone.e164Format,
              },
            },
          });

          console.log('✅ SignUp successful, OTP sent via SMS');
          return {
            userId: signUpResult.userId,
            phone: parsedPhone,
            isSignUpComplete: signUpResult.isSignUpComplete,
            isNewUser: true,
          };
        }

        // Re-throw other errors
        console.log('💥 Re-throwing error:', signInError.name, signInError.message);
        throw signInError;
      }
    } catch (error: any) {
      console.log('💥 Unexpected error in authenticateWithPhone:', error);
      return rejectWithValue(error.message);
    }
  }
);

export const signInWithPhone = createAsyncThunk(
  'auth/signInWithPhone',
  async ({ phone }: { phone: string }, { rejectWithValue }) => {
    try {
      const parsedPhone = parsePhoneString(phone);
      if (!parsedPhone?.isValid) throw new Error('Invalid phone number');

      // This triggers CUSTOM_AUTH and sends SMS automatically (relies on User Pool config)
      const signInResult = await signIn({
        username: parsedPhone.e164Format,
        options: {
          authFlowType: 'CUSTOM_AUTH' as any,
          clientMetadata: {
            phone_number: parsedPhone.e164Format,
          },
        },
      });

      // For CUSTOM_AUTH, we get a session with challenge info
      const session = (signInResult as any).session;
      const challengeName = session?.challengeName;
      const challengeParameters = session?.challengeParameters;

      return {
        session,
        phone: parsedPhone,
        challengeName,
        challengeParameters,
      };
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const confirmOtp = createAsyncThunk(
  'auth/confirmOtp',
  async ({ code }: { code: string }, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { auth: AuthState };
      const { phoneAuth } = state.auth;

      // Check if this is for a new user (signup) or existing user (signin)
      if (phoneAuth.isNewUser) {
        // For new users, use confirmSignUp
        const result = await confirmSignUp({
          username: phoneAuth.currentPhone?.e164Format || '',
          confirmationCode: code,
        });

        if (result.isSignUpComplete) {
          // After successful signup confirmation, get user details
          const user = await getCurrentUser();
          const authUser = mapCognitoToAuthUser(user);
          const authSession = await fetchAuthSession();
          const tokens = {
            accessToken: authSession.tokens?.accessToken?.toString() || '',
            idToken: authSession.tokens?.idToken?.toString() || '',
            refreshToken: '',
          };

          return { user: authUser, tokens };
        } else {
          throw new Error('Sign up confirmation failed');
        }
      } else {
        // For existing users, use confirmSignIn (CUSTOM_AUTH)
        const result = await confirmSignIn({ challengeResponse: code });

        if (result.isSignedIn) {
          const user = await getCurrentUser();
          const authUser = mapCognitoToAuthUser(user);
          const authSession = await fetchAuthSession();
          const tokens = {
            accessToken: authSession.tokens?.accessToken?.toString() || '',
            idToken: authSession.tokens?.idToken?.toString() || '',
            refreshToken: '',
          };

          return { user: authUser, tokens };
        } else {
          throw new Error('Authentication failed');
        }
      }
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const checkAuthStatus = createAsyncThunk(
  'auth/checkStatus',
  async (_, { rejectWithValue }) => {
    try {
      const user = await getCurrentUser();
      const session = await fetchAuthSession();

      const authUser = mapCognitoToAuthUser(user);
      const tokens = {
        accessToken: session.tokens?.accessToken?.toString() || '',
        idToken: session.tokens?.idToken?.toString() || '',
        refreshToken: '', // Refresh token not directly available in v6
      };
      return { user: authUser, tokens };
    } catch (error) {
      return rejectWithValue('Not authenticated');
    }
  }
);

export const signOutUser = createAsyncThunk('auth/signOut', async (_, { rejectWithValue }) => {
  try {
    await signOut();
    return true;
  } catch (error: any) {
    return rejectWithValue(error.message);
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: state => {
      state.error = null;
    },
    resetAuth: () => initialState,
    setInitializationComplete: state => {
      state.isInitializing = false;
    },
  },
  extraReducers: builder => {
    // Shared pending state
    builder
      .addCase(authenticateWithPhone.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(signInWithPhone.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(confirmOtp.pending, state => {
        state.phoneAuth.isVerifying = true;
        state.isLoading = true;
        state.error = null;
      })
      .addCase(checkAuthStatus.pending, state => {
        state.isInitializing = true;
      })
      .addCase(signOutUser.pending, state => {
        state.isLoading = true;
      });

    // Shared rejected state
    builder
      .addCase(authenticateWithPhone.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(signInWithPhone.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(confirmOtp.rejected, (state, action) => {
        state.isLoading = false;
        state.phoneAuth.isVerifying = false;
        state.phoneAuth.verificationAttempts += 1;
        state.error = action.payload as string;
      })
      .addCase(checkAuthStatus.rejected, state => {
        state.isInitializing = false;
        state.isAuthenticated = false;
        state.user = null;
      })
      .addCase(signOutUser.rejected, (state, action) => {
        // Still log out locally even if server call fails
        state.isLoading = false;
        state.isAuthenticated = false;
        state.user = null;
        state.tokens = {};
        state.error = action.payload as string;
      });

    // Authenticate With Phone Fulfilled (handles both signin and signup)
    builder.addCase(authenticateWithPhone.fulfilled, (state, action) => {
      state.isLoading = false;
      state.phoneAuth.otpSent = true;
      state.phoneAuth.currentPhone = action.payload.phone;
      state.phoneAuth.isNewUser = action.payload.isNewUser;

      if (action.payload.isNewUser) {
        // For new users (signup), store signup info
        state.phoneAuth.userId = (action.payload as any).userId;
      } else {
        // For existing users (signin), store session info
        state.phoneAuth.cognitoSession = (action.payload as any).session;
        state.phoneAuth.challengeName = (action.payload as any).challengeName;
        state.phoneAuth.challengeParameters = (action.payload as any).challengeParameters;
      }
    });

    // Sign In With Phone Fulfilled (legacy support)
    builder.addCase(signInWithPhone.fulfilled, (state, action) => {
      state.isLoading = false;
      state.phoneAuth.otpSent = true;
      state.phoneAuth.currentPhone = action.payload.phone;
      state.phoneAuth.cognitoSession = action.payload.session;
      state.phoneAuth.challengeName = action.payload.challengeName;
      state.phoneAuth.challengeParameters = action.payload.challengeParameters;
      state.phoneAuth.isNewUser = false;
    });

    // Confirm Sign Up / Login Fulfilled
    builder.addCase(confirmOtp.fulfilled, (state, action) => {
      state.isLoading = false;
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.tokens = action.payload.tokens;
      state.phoneAuth = initialState.phoneAuth;
    });

    // Check Auth Fulfilled
    builder.addCase(checkAuthStatus.fulfilled, (state, action) => {
      state.isInitializing = false;
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.tokens = action.payload.tokens;
    });

    // Sign Out Fulfilled
    builder.addCase(signOutUser.fulfilled, state => {
      state.isLoading = false;
      state.isAuthenticated = false;
      state.user = null;
      state.tokens = {};
    });
  },
});

export const { clearError, resetAuth, setInitializationComplete } = authSlice.actions;

export default authSlice.reducer;
