/**
 * Authentication Slice - AWS Cognito Native Phone Authentication
 * Uses AWS Cognito's built-in phone number authentication with automatic SMS
 */

import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import {
  signUp,
  signIn,
  confirmSignIn,
  getCurrentUser,
  signOut as amplifySignOut,
  fetchAuthSession,
} from '@aws-amplify/auth';
import { parsePhoneNumber, isValidPhoneNumber } from 'libphonenumber-js';

import { AuthState, AuthUser, PhoneNumber, CognitoPhoneAuth } from '../types';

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
}; /**
 * Async Thunks for Cognito Phone Auth
 */

export const signUpWithPhone = createAsyncThunk(
  'auth/signUpWithPhone',
  async ({ phoneNumber, name }: { phoneNumber: string; name?: string }, { rejectWithValue }) => {
    try {
      const parsedPhone = parsePhoneString(phoneNumber);
      if (!parsedPhone?.isValid) throw new Error('Invalid phone number');

      await signUp({
        username: parsedPhone.e164Format,
        password: `TempPass${Date.now()}!`, // A temporary, random password
        options: {
          userAttributes: {
            phone_number: parsedPhone.e164Format,
            ...(name && { name }),
          },
        },
      });

      // After sign up, we immediately sign in to trigger the OTP flow
      const signInResult = await signIn({
        username: parsedPhone.e164Format,
        options: {
          authFlowType: 'CUSTOM_WITH_SRP',
        },
      });

      return { phone: parsedPhone, signInResult };
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const confirmSignUp = createAsyncThunk(
  'auth/confirmSignUp',
  async ({ confirmationCode }: { confirmationCode: string }, { rejectWithValue }) => {
    try {
      const confirmResult = await confirmSignIn({
        challengeResponse: confirmationCode,
      });

      if (confirmResult.isSignedIn) {
        const user = await getCurrentUser();
        const session = await fetchAuthSession();

        const authUser = mapCognitoToAuthUser(user);
        const tokens = {
          accessToken: session.tokens?.accessToken.toString() || '',
          idToken: session.tokens?.idToken?.toString() || '',
        };

        return { user: authUser, tokens };
      } else {
        throw new Error('Sign in not completed');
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

      if (!session.tokens) throw new Error('Session expired');

      const authUser = mapCognitoToAuthUser(user);
      const tokens = {
        accessToken: session.tokens.accessToken.toString(),
        idToken: session.tokens.idToken?.toString() || '',
        refreshToken: '', // Refresh token is handled internally by Amplify
      };
      return { user: authUser, tokens };
    } catch (error) {
      return rejectWithValue('Not authenticated');
    }
  }
);

export const signOut = createAsyncThunk('auth/signOut', async (_, { rejectWithValue }) => {
  try {
    await amplifySignOut();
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
  },
  extraReducers: builder => {
    // Shared pending state
    builder
      .addCase(signUpWithPhone.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(confirmSignUp.pending, state => {
        state.phoneAuth.isVerifying = true;
        state.isLoading = true;
        state.error = null;
      })
      .addCase(checkAuthStatus.pending, state => {
        state.isInitializing = true;
      })
      .addCase(signOut.pending, state => {
        state.isLoading = true;
      });

    // Shared rejected state
    builder
      .addCase(signUpWithPhone.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(confirmSignUp.rejected, (state, action) => {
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
      .addCase(signOut.rejected, (state, action) => {
        // Still log out locally even if server call fails
        state.isLoading = false;
        state.isAuthenticated = false;
        state.user = null;
        state.tokens = {};
        state.error = action.payload as string;
      });

    // Sign Up Fulfilled
    builder.addCase(signUpWithPhone.fulfilled, (state, action) => {
      state.isLoading = false;
      state.phoneAuth.otpSent = true;
      state.phoneAuth.currentPhone = action.payload.phone;
      // Note: signInResult is stored for potential future use
    });

    // Confirm Sign Up / Login Fulfilled
    builder.addCase(confirmSignUp.fulfilled, (state, action) => {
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
    builder.addCase(signOut.fulfilled, state => {
      state.isLoading = false;
      state.isAuthenticated = false;
      state.user = null;
      state.tokens = {};
    });
  },
});

export const { clearError, resetAuth } = authSlice.actions;

export default authSlice.reducer;
