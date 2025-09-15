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

export const signInWithPhone = createAsyncThunk(
  'auth/signInWithPhone',
  async ({ phone }: { phone: string }, { rejectWithValue }) => {
    try {
      const parsedPhone = parsePhoneString(phone);
      if (!parsedPhone?.isValid) throw new Error('Invalid phone number');

      // This triggers CUSTOM_CHALLENGE and sends SMS automatically
      const signInResult = await signIn({ username: parsedPhone.e164Format });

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
  async ({ code }: { code: string }, { rejectWithValue }) => {
    try {
      // Use confirmSignIn to verify the OTP for CUSTOM_AUTH flow
      const result = await confirmSignIn({ challengeResponse: code });

      if (result.isSignedIn) {
        const user = await getCurrentUser();
        const authUser = mapCognitoToAuthUser(user);
        const authSession = await fetchAuthSession();
        const tokens = {
          accessToken: authSession.tokens?.accessToken?.toString() || '',
          idToken: authSession.tokens?.idToken?.toString() || '',
          refreshToken: '', // Refresh token not directly available in v6
        };

        return { user: authUser, tokens };
      } else {
        throw new Error('Authentication failed');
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
  },
  extraReducers: builder => {
    // Shared pending state
    builder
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

    // Sign Up Fulfilled
    builder.addCase(signInWithPhone.fulfilled, (state, action) => {
      state.isLoading = false;
      state.phoneAuth.otpSent = true;
      state.phoneAuth.currentPhone = action.payload.phone;
      state.phoneAuth.cognitoSession = action.payload.session;
      state.phoneAuth.challengeName = action.payload.challengeName;
      state.phoneAuth.challengeParameters = action.payload.challengeParameters;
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

export const { clearError, resetAuth } = authSlice.actions;

export default authSlice.reducer;
