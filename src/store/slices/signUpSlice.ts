/**
 * Sign Up Slice - Standard AWS Cognito SignUp for New Users
 * This handles the registration flow as required by the Lambda architecture
 */

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { signUp, confirmSignUp } from '@aws-amplify/auth';
import { parsePhoneNumber, isValidPhoneNumber } from 'libphonenumber-js';

interface SignUpState {
  isLoading: boolean;
  error: string | null;
  isSignUpComplete: boolean;
  phoneNumber: string | null;
  userId: string | null;
}

const initialState: SignUpState = {
  isLoading: false,
  error: null,
  isSignUpComplete: false,
  phoneNumber: null,
  userId: null,
};

const parsePhoneString = (phoneString: string): string | null => {
  try {
    if (!isValidPhoneNumber(phoneString)) return null;
    const parsed = parsePhoneNumber(phoneString);
    if (!parsed) return null;
    return parsed.format('E.164');
  } catch (error) {
    return null;
  }
};

/**
 * Sign up new user with phone number
 * Uses standard SignUp API with random password as required by Lambda architecture
 */
export const signUpWithPhone = createAsyncThunk(
  'signUp/signUpWithPhone',
  async ({ phone }: { phone: string }, { rejectWithValue }) => {
    try {
      const formattedPhone = parsePhoneString(phone);
      if (!formattedPhone) throw new Error('Invalid phone number');

      // Generate a random password that will be discarded
      const randomPassword = Math.random().toString(36).slice(-12) + 'A1!';

      const signUpResult = await signUp({
        username: formattedPhone,
        password: randomPassword,
        options: {
          userAttributes: {
            phone_number: formattedPhone,
          },
        },
      });

      return {
        userId: signUpResult.userId,
        phoneNumber: formattedPhone,
        isSignUpComplete: signUpResult.isSignUpComplete,
      };
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

/**
 * Confirm sign up with OTP
 */
export const confirmSignUpOtp = createAsyncThunk(
  'signUp/confirmSignUpOtp',
  async ({ code }: { code: string }, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { signUp: SignUpState };
      const phoneNumber = state.signUp.phoneNumber;

      if (!phoneNumber) {
        throw new Error('Phone number not found');
      }

      const result = await confirmSignUp({
        username: phoneNumber,
        confirmationCode: code,
      });

      return {
        isSignUpComplete: result.isSignUpComplete,
      };
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

const signUpSlice = createSlice({
  name: 'signUp',
  initialState,
  reducers: {
    clearSignUpError(state) {
      state.error = null;
    },
    resetSignUp: () => initialState,
  },
  extraReducers: builder => {
    // Sign Up
    builder
      .addCase(signUpWithPhone.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(signUpWithPhone.fulfilled, (state, action) => {
        state.isLoading = false;
        state.userId = action.payload.userId ?? null;
        state.phoneNumber = action.payload.phoneNumber;
        state.isSignUpComplete = action.payload.isSignUpComplete;
      })
      .addCase(signUpWithPhone.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Confirm Sign Up
    builder
      .addCase(confirmSignUpOtp.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(confirmSignUpOtp.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSignUpComplete = action.payload.isSignUpComplete;
      })
      .addCase(confirmSignUpOtp.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearSignUpError, resetSignUp } = signUpSlice.actions;
export default signUpSlice.reducer;
