import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getCurrentUser, fetchAuthSession, signOut } from '@aws-amplify/auth';
import { parsePhoneNumber, isValidPhoneNumber } from 'libphonenumber-js';
import { AuthState, AuthUser, PhoneNumber } from '../types';
import {
  handlePhoneAuthentication,
  handleVerificationCode,
  type AuthStep,
  type AuthResult,
  getErrorMessage,
} from '../../utils/authHelpers';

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
    phoneNumberVerified: attributes.phone_number_verified === 'true',
  };
  if (phoneNumber) user.phoneNumber = phoneNumber;
  if (attributes.name) user.name = attributes.name;
  return user;
};

export const authenticateWithPhone = createAsyncThunk(
  'auth/authenticateWithPhone',
  async (phoneNumber: string, { rejectWithValue }) => {
    console.log('[AuthSlice] Starting authentication for phone:', phoneNumber);

    try {
      const result = await handlePhoneAuthentication(phoneNumber);

      if (!result.success) {
        throw new Error(result.error || 'Authentication failed');
      }

      console.log('[AuthSlice] Authentication initiated successfully, step:', result.step);
      return result;
    } catch (error: any) {
      const errorMessage = getErrorMessage(error);
      console.error('[AuthSlice] Authentication failed:', errorMessage);
      return rejectWithValue(errorMessage);
    }
  }
);

export const confirmOtp = createAsyncThunk(
  'auth/confirmOtp',
  async (
    { code, phoneNumber, flowType }: { code: string; phoneNumber: string; flowType: AuthStep },
    { rejectWithValue }
  ) => {
    try {
      console.log('[ConfirmOtp] Attempting to confirm verification code:', code);
      console.log('[ConfirmOtp] Flow type:', flowType);

      const result = await handleVerificationCode(
        code,
        phoneNumber,
        flowType as 'VERIFY_PHONE' | 'ENTER_OTP'
      );

      if (!result.success) {
        throw new Error(result.error || 'Verification failed');
      }

      // If sign-in was successful, get user details and tokens
      if (result.step === 'SIGNED_IN' && result.user) {
        console.log('[ConfirmOtp] ✅ Authentication completed successfully');

        const cognitoUser = await getCurrentUser();
        const session = await fetchAuthSession();

        const user = mapCognitoToAuthUser(cognitoUser);
        const tokens = {
          accessToken: session.tokens?.accessToken?.toString() || '',
          idToken: session.tokens?.idToken?.toString() || '',
        };

        return { user, tokens, result };
      }

      // Return result for other steps (like VERIFY_PHONE -> ENTER_OTP)
      return { result };
    } catch (error: any) {
      const errorMessage = getErrorMessage(error);
      console.error('[ConfirmOtp] Verification failed:', errorMessage);
      return rejectWithValue(errorMessage);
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
    setAuthStep: (state, action) => {
      // Store the current authentication step and related data
      const { step, phoneNumber, userId } = action.payload;
      if (phoneNumber) {
        const parsed = parsePhoneString(phoneNumber);
        if (parsed) {
          state.phoneAuth.currentPhone = parsed;
        }
      }
      if (userId) {
        state.phoneAuth.userId = userId;
      }
      // Set otpSent based on step
      state.phoneAuth.otpSent = step === 'ENTER_OTP' || step === 'VERIFY_PHONE';
    },
  },
  extraReducers: builder => {
    builder
      .addCase(authenticateWithPhone.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(confirmOtp.pending, state => {
        state.isLoading = true;
        state.phoneAuth.isVerifying = true;
      })
      .addCase(checkAuthStatus.pending, state => {
        state.isInitializing = true;
      })
      .addCase(signOutUser.pending, state => {
        state.isLoading = true;
      })
      .addCase(authenticateWithPhone.rejected, (state, action) => {
        state.isLoading = false;
        state.phoneAuth.otpSent = false;
        const errorMessage = action.payload as string;
        state.error = errorMessage;
        console.error('[AuthSlice] authenticateWithPhone rejected:', errorMessage);
      })
      .addCase(confirmOtp.rejected, (state, action) => {
        state.isLoading = false;
        state.phoneAuth.isVerifying = false;
        state.error = action.payload as string;
      })
      .addCase(checkAuthStatus.rejected, _state => {
        _state.isInitializing = false;
        _state.isAuthenticated = false;
        _state.user = null;
      })
      .addCase(signOutUser.rejected, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = false;
        state.user = null;
        state.tokens = {};
        state.error = action.payload as string;
      })
      .addCase(authenticateWithPhone.fulfilled, (state, action) => {
        state.isLoading = false;
        const result = action.payload as AuthResult;

        // Update state based on the authentication result
        if (result.step === 'ENTER_OTP' || result.step === 'VERIFY_PHONE') {
          state.phoneAuth.otpSent = true;
          if (result.userId) {
            state.phoneAuth.userId = result.userId;
          }
        }
      })
      .addCase(confirmOtp.fulfilled, (state, action) => {
        const payload = action.payload as { user?: AuthUser; tokens?: any; result: AuthResult };

        // If authentication was completed
        if (payload.user && payload.tokens) {
          state.isAuthenticated = true;
          state.user = payload.user;
          state.tokens = payload.tokens;
          state.phoneAuth = initialState.phoneAuth;
        }

        // Update state based on the verification result
        const result = payload.result;
        if (result.step === 'ENTER_OTP') {
          state.phoneAuth.otpSent = true;
        } else if (result.step === 'SIGNED_IN') {
          state.phoneAuth = initialState.phoneAuth;
        }

        state.isLoading = false;
        state.phoneAuth.isVerifying = false;
      })
      .addCase(signOutUser.fulfilled, _state => {
        return { ...initialState, isInitializing: false };
      })
      .addCase(checkAuthStatus.fulfilled, (state, action) => {
        state.isInitializing = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.tokens = action.payload.tokens;
      });
  },
});

export const { clearError, resetAuth, setInitializationComplete, setAuthStep } = authSlice.actions;

export default authSlice.reducer;
