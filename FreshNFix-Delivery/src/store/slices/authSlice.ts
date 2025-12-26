import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getCurrentUser, fetchAuthSession, signOut, fetchUserAttributes } from '@aws-amplify/auth';
import { parsePhoneNumber, isValidPhoneNumber } from 'libphonenumber-js';
import { AuthState, AuthUser, PhoneNumber } from '../types';
import {
  initiateAuthentication,
  confirmUser,
  verifyOTP,
  type AuthFlow,
  type AuthResult,
  getErrorMessage,
} from '../../utils/industryAuthHelpers';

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

const mapCognitoToAuthUser = (cognitoUser: any, attributes?: any): AuthUser => {
  console.log('mapCognitoToAuthUser - cognitoUser:', cognitoUser);
  console.log('mapCognitoToAuthUser - attributes:', attributes);

  // Convert attributes array to object if needed
  let attributesObj = attributes;
  if (Array.isArray(attributes)) {
    attributesObj = {};
    attributes.forEach(attr => {
      attributesObj[attr.Name] = attr.Value;
    });
  }

  // attributes can come from fetchUserAttributes() or JWT payload
  // Both should have phone_number, phone_number_verified, etc.
  const phoneNumber = attributesObj?.phone_number
    ? parsePhoneString(attributesObj.phone_number)
    : null;
  console.log('mapCognitoToAuthUser - phone_number from attributes:', attributesObj?.phone_number);
  console.log('mapCognitoToAuthUser - parsed phoneNumber:', phoneNumber);

  const user: AuthUser = {
    id: attributesObj?.sub || cognitoUser.username,
    username: cognitoUser.username,
    phoneNumberVerified:
      attributesObj?.phone_number_verified === 'true' ||
      attributesObj?.phone_number_verified === true,
  };
  if (phoneNumber) user.phoneNumber = phoneNumber;
  if (attributesObj?.name) user.name = attributesObj.name;
  if (attributesObj?.['custom:role']) user.role = attributesObj['custom:role'];

  console.log('mapCognitoToAuthUser - final user:', JSON.stringify(user, null, 2));
  return user;
};

export const authenticateWithPhone = createAsyncThunk(
  'auth/authenticateWithPhone',
  async (phoneNumber: string, { rejectWithValue }) => {
    console.log('[AuthSlice] Starting authentication for phone:', phoneNumber);

    try {
      const result = await initiateAuthentication(phoneNumber);

      if (!result.success) {
        throw new Error(result.error || 'Authentication failed');
      }

      console.log('[AuthSlice] Authentication initiated successfully, flow:', result.flow);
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
    { code, phoneNumber, flowType }: { code: string; phoneNumber: string; flowType: AuthFlow },
    { rejectWithValue }
  ) => {
    try {
      console.log('[ConfirmOtp] Attempting to confirm verification code:', code);
      console.log('[ConfirmOtp] Flow type:', flowType);

      let result: AuthResult;

      // Route to appropriate confirmation function based on flow type
      if (flowType === 'CONFIRMATION_REQUIRED') {
        // This is for unconfirmed users - use confirmUser
        result = await confirmUser(phoneNumber, code);
      } else if (flowType === 'CUSTOM_CHALLENGE') {
        // This is for confirmed users - use verifyOTP
        result = await verifyOTP(phoneNumber, code);
      } else {
        throw new Error('Invalid flow type for confirmation');
      }

      if (!result.success) {
        throw new Error(result.error || 'Verification failed');
      }

      // If authentication was completed
      if (result.flow === 'SIGNED_IN' && result.user && result.tokens) {
        console.log('[ConfirmOtp] ✅ Authentication completed successfully');

        // Get user attributes from Cognito
        let userAttributes = {};
        try {
          userAttributes = await fetchUserAttributes();
          console.log('confirmOtp - userAttributes:', JSON.stringify(userAttributes, null, 2));
        } catch (error) {
          console.error('confirmOtp - failed to fetch user attributes:', error);
        }

        const user = mapCognitoToAuthUser(result.user, userAttributes);
        const tokens = {
          accessToken: result.tokens?.accessToken?.toString() || '',
          idToken: result.tokens?.idToken?.toString() || '',
        };

        return { user, tokens, result };
      }

      // Return result for other flows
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
      console.log('[CheckAuthStatus] Checking current authentication status...');

      // First, try to get current user from Cognito
      const user = await getCurrentUser();
      console.log('[CheckAuthStatus] Found authenticated user:', user.username);

      // Then get the session
      const session = await fetchAuthSession();
      console.log('[CheckAuthStatus] Session tokens available:', !!session.tokens?.accessToken);

      // Get user attributes from Cognito
      let userAttributes = {};
      try {
        userAttributes = await fetchUserAttributes();
        console.log('[CheckAuthStatus] userAttributes:', userAttributes);
      } catch (error) {
        console.error('[CheckAuthStatus] failed to fetch user attributes:', error);
      }

      const authUser = mapCognitoToAuthUser(user, userAttributes);
      const tokens = {
        accessToken: session.tokens?.accessToken?.toString() || '',
        idToken: session.tokens?.idToken?.toString() || '',
      };

      console.log('[CheckAuthStatus] Authentication status check successful');
      return { user: authUser, tokens };
    } catch (error: any) {
      console.log('[CheckAuthStatus] No authenticated user found:', error.message);

      // If no authenticated user, return rejection to trigger logout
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
      const { step, phoneNumber, userId, flow } = action.payload;
      if (phoneNumber) {
        const parsed = parsePhoneString(phoneNumber);
        if (parsed) {
          state.phoneAuth.currentPhone = parsed;
        }
      }
      if (userId) {
        state.phoneAuth.userId = userId;
      }
      if (flow) {
        state.phoneAuth.flow = flow;
      }
      // Set otpSent based on step
      state.phoneAuth.otpSent = step === 'ENTER_OTP' || step === 'VERIFY_PHONE';
    },
    setUserRole: (state, action) => {
      // Update user role from Staff table
      if (state.user) {
        state.user.role = action.payload.role;
        // Optionally store isActive status
        if (action.payload.isActive !== undefined) {
          state.user.isActive = action.payload.isActive;
        }
      }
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
        // Do NOT reset otpSent to false on verification failure
        // This prevents automatic navigation back to phone entry screen
        // state.phoneAuth.otpSent = false;
        const errorMessage = action.payload as string;
        state.error = errorMessage;

        // If the error indicates the user is already confirmed, try to sync state
        if (
          errorMessage?.includes('already confirmed') ||
          errorMessage?.includes('confirmed but sign-in failed')
        ) {
          console.log(
            '[AuthSlice] User appears to be confirmed but state is out of sync, attempting recovery...'
          );
          // Don't reset authentication state here - let the user try again or restart
        }

        console.error('[AuthSlice] confirmOtp rejected:', errorMessage);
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
        if (result.flow === 'CUSTOM_CHALLENGE' || result.flow === 'CONFIRMATION_REQUIRED') {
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
          state.error = null; // Clear any previous errors
          console.log('[AuthSlice] ✅ User authenticated successfully, state synchronized');
        }

        // Update state based on the verification result
        const result = payload.result;
        if (result.flow === 'CUSTOM_CHALLENGE') {
          state.phoneAuth.otpSent = true;
        } else if (result.flow === 'SIGNED_IN') {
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

export const selectUserId = (state: any) => state.auth.user?.id;

export const { clearError, resetAuth, setInitializationComplete, setAuthStep, setUserRole } = authSlice.actions;

export default authSlice.reducer;
