import React from 'react';
import { Alert, StyleSheet } from 'react-native';
import { useAppSelector } from '../../hooks/redux';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuthUser } from '../../hooks/redux';
import { selectCurrentCart, selectCartTotals } from '../../store/slices/cartSlice';

// 1. Import our *new* API hooks and *remove* the old 'processCheckout'
import { useCreateRazorpayOrderMutation, useCreateOrderMutation } from '../../store/apiSlice';

import { Layout, Spacer } from '../Layout/Layout';
import { Heading2, BodyText } from '../Typography/Typography';
import AnimatedButton from '../Button/AnimatedButton';
import RazorpayCheckout from 'react-native-razorpay';

/**
 * PaymentManagement
 *
 * Component for the 'payment' step of the checkout process.
 * Integrates with Razorpay and our `createOrder` Lambda.
 */
export const PaymentManagement: React.FC = () => {
  const { theme } = useTheme();

  // --- Setup Hooks ---
  const currentUser = useAuthUser();
  const cart = useAppSelector(selectCurrentCart);
  const totals = useAppSelector(selectCartTotals);

  // Get the trigger for our 'createRazorpayOrder' Lambda
  const [createRazorpayOrder, { isLoading: isCreatingOrder }] = useCreateRazorpayOrderMutation();

  // Get the trigger for our 'createOrder' Lambda
  const [createOrder, { isLoading: isSavingOrder }] = useCreateOrderMutation();

  // --- Payment Handlers ---
  const handlePaymentSuccess = async (result: any): Promise<void> => {
    const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = result;

    if (!cart) {
      console.error('Cart is null in handlePaymentSuccess');
      Alert.alert('Error', 'Cart data is missing. Please try again.');
      return;
    }

    // 4. Call our new `createOrder` Lambda with all 3 IDs for verification
    try {
      console.log('Calling createOrder Lambda with signature...');
      await createOrder({
        cart: cart,
        razorpay_payment_id,
        razorpay_order_id,
        razorpay_signature,
        userPhone: currentUser?.username || '', // Add phone number explicitly
      }).unwrap(); // .unwrap() will throw an error if the API fails

      // Success is now handled by the extraReducer in cartSlice
      // which sets the checkout step to 'confirmation'
    } catch (err: any) {
      console.error('Failed to create order:', err);
      Alert.alert(
        'Order Failed',
        err.data?.error || 'Could not verify your payment. Please contact support.'
      );
    }
  };

  const handlePaymentError = (error: any): void => {
    console.error('Razorpay Error:', error.description);
    Alert.alert('Payment Failed', error.description);
  };

  // --- Main Pay Button Press ---
  const handlePayPress = async (): Promise<void> => {
    if (!currentUser || !totals || !cart) {
      Alert.alert('Error', 'Cannot process payment, user or cart is missing.');
      return;
    }

    try {
      // 2. Call our new `createRazorpayOrder` Lambda first
      console.log('Calling createRazorpayOrder Lambda...');
      const orderResponse = await createRazorpayOrder({
        amount: Math.round(totals.totalAmount * 100), // in paise
        currency: 'INR',
      }).unwrap();

      console.log('Received real order_id:', orderResponse.orderId);

      // 3. Use the REAL orderId from the response
      const options = {
        description: 'Order from FreshNFix',
        image: 'https://via.placeholder.com/150',
        currency: 'INR',
        key: 'rzp_test_Rcw6tQ7FxA9ife', // Updated Razorpay test key
        amount: orderResponse.amount,
        name: 'FreshNFix',
        order_id: orderResponse.orderId, // This is now a real, server-generated ID
        prefill: {
          // email: currentUser.email, // No email field in AuthUser
          contact: currentUser.phoneNumber?.e164Format || currentUser.username, // Use actual phone number if available
          name: currentUser.name || 'Customer',
        },
        theme: { color: theme.colors.primary },
      };

      console.log('Opening Razorpay with options:', options);
      try {
        const result = await RazorpayCheckout.open(options);

        // Handle success directly in the promise
        await handlePaymentSuccess({
          razorpay_payment_id: result.razorpay_payment_id,
          razorpay_order_id: result.razorpay_order_id,
          razorpay_signature: result.razorpay_signature,
        });
      } catch (razorpayError: any) {
        // Handle Razorpay errors (user cancelled, payment failed, etc.)
        console.error('Razorpay payment failed:', razorpayError);
        handlePaymentError(razorpayError);
      }
    } catch (err: any) {
      console.error('Failed to create Razorpay order:', err);
      Alert.alert('Error', err.data?.error || 'Could not connect to payment gateway.');
    }
  };

  return (
    <Layout padding="lg" style={styles.container}>
      <Heading2 style={{ marginBottom: theme.spacing.md }}>Step 3: Payment</Heading2>

      <BodyText style={{ marginBottom: theme.spacing.lg }}>
        Please complete your payment. We will open the secure Razorpay checkout.
      </BodyText>

      <Spacer />

      <AnimatedButton
        title={
          isCreatingOrder || isSavingOrder
            ? 'Processing...'
            : `Pay ₹${totals?.totalAmount.toFixed(2)} with Razorpay`
        }
        onPress={handlePayPress}
        disabled={isCreatingOrder || isSavingOrder} // Disable button while working
      />
    </Layout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default PaymentManagement;
