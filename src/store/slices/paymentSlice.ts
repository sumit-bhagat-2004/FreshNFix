import { createSlice, PayloadAction, createAsyncThunk } from '@reduxjs/toolkit';
import { RootState } from '../store';
import { paymentService } from '../../services/PaymentService';
import { SecurePaymentMethod } from '../../types/payment';

// This is the state for our payment UI
// It's based on the PaymentState from your guide
interface PaymentState {
  isProcessingPayment: boolean;
  biometricPaymentEnabled: boolean;
  paymentError: string | null;
  paymentMethods: SecurePaymentMethod[];
  isAddingPaymentMethod: boolean;
}

const initialState: PaymentState = {
  isProcessingPayment: false,
  biometricPaymentEnabled: true,
  paymentError: null,
  paymentMethods: [],
  isAddingPaymentMethod: false,
};

export const addPaymentMethod = createAsyncThunk(
  'payment/addMethod',
  async (
    cardDetails: {
      number: string;
      expiryMonth: number;
      expiryYear: number;
      cvv: string;
      holderName: string;
    },
    { getState, rejectWithValue },
  ) => {
    try {
      const { payment } = getState() as RootState;
      
      // If biometric payments are enabled, require verification
      if (payment.biometricPaymentEnabled) {
        const biometricResult = await paymentService.verifyBiometric(
          'Verify your identity to add payment method'
        );
        
        if (!biometricResult.success) {
          throw new Error('Biometric verification failed');
        }
      }
      
      // Create the secure payment method object
      const paymentMethod: SecurePaymentMethod = {
        id: `card_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'card',
        displayName: `Card •••• ${cardDetails.number.slice(-4)}`,
        last4: cardDetails.number.slice(-4),
        brand: 'Unknown', // In a real app, you'd detect this from the card number
        expiry: `${cardDetails.expiryMonth.toString().padStart(2, '0')}/${cardDetails.expiryYear.toString().slice(-2)}`,
      };
      
      // Store the payment method securely
      await paymentService.storePaymentMethod(paymentMethod);
      
      return paymentMethod;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  },
);

const paymentSlice = createSlice({
  name: 'payment',
  initialState,
  reducers: {
    // Call this when we start a payment
    setPaymentProcessing: (state, action: PayloadAction<boolean>) => {
      state.isProcessingPayment = action.payload;
      if (action.payload) {
        state.paymentError = null; // Clear old errors
      }
    },
    // Call this if a payment fails
    setPaymentError: (state, action: PayloadAction<string>) => {
      state.isProcessingPayment = false;
      state.paymentError = action.payload;
    },
    // Call this to update the user's biometric setting
    setBiometricPaymentEnabled: (state, action: PayloadAction<boolean>) => {
      state.biometricPaymentEnabled = action.payload;
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(addPaymentMethod.pending, (state) => {
        state.isAddingPaymentMethod = true;
        state.paymentError = null;
      })
      .addCase(addPaymentMethod.fulfilled, (state, action: PayloadAction<SecurePaymentMethod>) => {
        state.isAddingPaymentMethod = false;
        state.paymentMethods.push(action.payload);
      })
      .addCase(addPaymentMethod.rejected, (state, action) => {
        state.isAddingPaymentMethod = false;
        state.paymentError = action.payload as string;
      });
  },
});

// Export the actions
export const {
  setPaymentProcessing,
  setPaymentError,
  setBiometricPaymentEnabled,
} = paymentSlice.actions;

// Export selectors
export const selectIsProcessingPayment = (state: RootState) =>
  state.payment.isProcessingPayment;
export const selectBiometricPaymentEnabled = (state: RootState) =>
  state.payment.biometricPaymentEnabled;
export const selectPaymentError = (state: RootState) =>
  state.payment.paymentError;

export const selectPaymentMethods = (state: RootState) =>
  state.payment.paymentMethods;
export const selectIsAddingPaymentMethod = (state: RootState) =>
  state.payment.isAddingPaymentMethod;

// Export the reducer
export default paymentSlice.reducer;