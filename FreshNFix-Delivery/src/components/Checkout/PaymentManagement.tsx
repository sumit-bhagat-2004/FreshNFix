import React, { useState, useEffect } from 'react';
import { Alert, StyleSheet, FlatList, TouchableOpacity, ScrollView } from 'react-native';
import { useAppSelector } from '../../hooks/redux';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuthUser } from '../../hooks/redux';
import { selectCurrentCart, selectCartTotals } from '../../store/slices/cartSlice';

// 1. Import our *new* API hooks and *remove* the old 'processCheckout'
import { 
  useCreateRazorpayOrderMutation, 
  useCreateOrderMutation,
  useGetProfileQuery,
  PaymentMethodData
} from '../../store/apiSlice';

import { Layout, Spacer, Card, Row, Center } from '../Layout/Layout';
import { Heading2, BodyText, Heading3, Typography } from '../Typography/Typography';
import AnimatedButton from '../Button/AnimatedButton';
import RazorpayCheckout from 'react-native-razorpay';
import { Spinner } from '../Loading/LoadingComponents';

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

  // Fetch saved payment methods
  const { data: profile, isLoading: isLoadingProfile } = useGetProfileQuery(currentUser?.id!, {
    skip: !currentUser?.id,
  });

  // Use payment methods directly from profile instead of separate API call
  const savedTokens = profile?.paymentMethods || [];
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string | null>(null);
  const [paymentMethodType, setPaymentMethodType] = useState<'razorpay' | 'cod'>('razorpay');
  
  // Get the trigger for our 'createRazorpayOrder' Lambda
  const [createRazorpayOrder, { isLoading: isCreatingOrder }] = useCreateRazorpayOrderMutation();

  // Get the trigger for our 'createOrder' Lambda
  const [createOrder, { isLoading: isSavingOrder }] = useCreateOrderMutation();

  // Log when payment methods are loaded
  useEffect(() => {
    if (profile?.paymentMethods) {
      console.log(`✅ Loaded ${profile.paymentMethods.length} saved payment methods from profile`);
    }
  }, [profile?.paymentMethods]);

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
    console.error('Razorpay Error:', error);
    
    let errorMessage = 'Payment could not be processed. Please try again.';
    
    // Parse error if it's a JSON string
    if (error.description) {
      try {
        const errorData = JSON.parse(error.description);
        if (errorData.error?.description && errorData.error.description !== 'undefined') {
          errorMessage = errorData.error.description;
        } else if (errorData.error?.code) {
          errorMessage = `Payment failed: ${errorData.error.code}. Please try again.`;
        }
      } catch (e) {
        errorMessage = error.description;
      }
    } else if (error.code === 2) {
      errorMessage = 'Payment was cancelled. Please try again when ready.';
    }
    
    Alert.alert('Payment Failed', errorMessage);
  };

  // --- COD Payment Handler ---
  const handleCODPayment = async (): Promise<void> => {
    if (!currentUser || !cart) {
      Alert.alert('Error', 'Cannot process order, user or cart is missing.');
      return;
    }

    try {
      console.log('Processing COD order...');
      
      // Create order directly without Razorpay
      const result = await createOrder({
        cart,
        razorpay_payment_id: 'COD',
        razorpay_order_id: `cod_${Date.now()}`,
        razorpay_signature: 'COD',
        userPhone: currentUser.phoneNumber?.e164Format || currentUser.username,
      }).unwrap();

      console.log('COD order created successfully:', result);
      Alert.alert(
        'Order Placed! 🎉',
        'Your order has been placed successfully. Pay cash upon delivery.',
        [{ text: 'OK' }]
      );
      // Navigation will be handled by parent CheckoutScreen
    } catch (err: any) {
      console.error('Failed to create COD order:', err);
      console.error('COD Error details:', {
        status: err.status,
        data: err.data,
        message: err.message,
        error: err.error
      });
      console.error('COD Error data stringify:', JSON.stringify(err.data, null, 2));
      Alert.alert(
        'Order Failed',
        err.data?.error || err.data?.message || err.message || 'Could not place your order. Please try again.'
      );
    }
  };

  // --- Main Pay Button Press ---
  const handlePayPress = async (): Promise<void> => {
    // Route to appropriate handler based on payment method
    if (paymentMethodType === 'cod') {
      return handleCODPayment();
    }

    // Razorpay flow
    if (!currentUser || !totals || !cart) {
      Alert.alert('Error', 'Cannot process payment, user or cart is missing.');
      return;
    }

    try {
      // Get user's Razorpay customer ID from profile
      const razorpayCustomerId = profile?.razorpayCustomerId;

      // 2. Call our new `createRazorpayOrder` Lambda first
      console.log('Calling createRazorpayOrder Lambda...');
      const orderResponse = await createRazorpayOrder({
        amount: Math.round(totals.totalAmount * 100), // in paise
        currency: 'INR',
        userId: currentUser.id,
        customerPhone: currentUser.phoneNumber?.e164Format || currentUser.username,
        customerName: currentUser.name || 'Customer',
      }).unwrap();

      console.log('Received order response:', {
        orderId: orderResponse.orderId,
        customerId: orderResponse.customerId,
      });

      // 3. Use the REAL orderId from the response
      const options: any = {
        description: 'Order from FreshNFix',
        image: 'https://via.placeholder.com/150',
        currency: 'INR',
        key: 'rzp_test_Rcw6tQ7FxA9ife', // Updated Razorpay test key
        amount: orderResponse.amount,
        name: 'FreshNFix',
        order_id: orderResponse.orderId, // This is now a real, server-generated ID
        prefill: {
          contact: currentUser.phoneNumber?.e164Format || currentUser.username,
          name: currentUser.name || 'Customer',
        },
        theme: { color: theme.colors.primary },
        remember_customer: true, // Enable card saving
      };

      // If customer ID exists (from backend or profile), pass it to show saved cards
      if (orderResponse.customerId || razorpayCustomerId) {
        options.customer_id = orderResponse.customerId || razorpayCustomerId;
        console.log('Using customer_id for saved cards:', options.customer_id);
      } else {
        console.log('No customer_id - first time payment, will create customer');
      }
      
      console.log('Opening Razorpay with options:', {
        description: options.description,
        amount: options.amount,
        order_id: options.order_id,
        currency: options.currency,
        customer_id: options.customer_id || 'none',
        remember_customer: options.remember_customer,
      });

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

  const renderPaymentMethod = ({ item }: { item: any }) => {
    const isSelected = item.id === selectedPaymentMethod;

    return (
      <TouchableOpacity onPress={() => setSelectedPaymentMethod(item.id)}>
        <Card 
          style={[
            isSelected 
              ? { 
                  marginBottom: 12, 
                  borderWidth: 2, 
                  borderColor: theme.colors.primary,
                  backgroundColor: theme.colors.primaryMuted 
                }
              : { 
                  marginBottom: 12, 
                  borderWidth: 2, 
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.surface 
                }
          ]}
        >
          <Layout padding="md">
            <Row justify="space-between" align="center">
              <Row align="center" gap="sm">
                <Typography variant="body1">💳</Typography>
                <Layout>
                  <Typography variant="body1" weight="bold" style={{ color: theme.colors.text }}>
                    {item.brand?.toUpperCase() || 'CARD'} •••• {item.last4}
                  </Typography>
                  <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
                    {item.type || 'Card'} • Expires {item.expiryMonth}/{item.expiryYear}
                  </Typography>
                </Layout>
              </Row>
              {isSelected && (
                <Typography variant="caption" weight="bold" style={{ color: theme.colors.primary }}>
                  SELECTED
                </Typography>
              )}
            </Row>
          </Layout>
        </Card>
      </TouchableOpacity>
    );
  };

  if (isLoadingProfile) {
    return (
      <Layout padding="lg" style={styles.container}>
        <Heading2 style={{ marginBottom: theme.spacing.md }}>Step 3: Payment</Heading2>
        <Center style={{ flex: 1 }}>
          <Spinner size="large" />
          <BodyText style={{ marginTop: 16 }}>Loading payment methods...</BodyText>
        </Center>
      </Layout>
    );
  }

  return (
    <Layout padding="lg" style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Heading2 style={{ marginBottom: theme.spacing.md }}>Step 3: Payment</Heading2>

        {/* Payment Method Selection */}
        <Heading3 style={{ marginBottom: theme.spacing.sm }}>Select Payment Method</Heading3>
      
      <TouchableOpacity onPress={() => setPaymentMethodType('razorpay')}>
        <Card
          style={[
            paymentMethodType === 'razorpay'
              ? {
                  marginBottom: 12,
                  borderWidth: 2,
                  borderColor: theme.colors.primary,
                  backgroundColor: theme.colors.primaryMuted,
                }
              : {
                  marginBottom: 12,
                  borderWidth: 2,
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.surface,
                },
          ]}
        >
          <Layout padding="md">
            <Row justify="space-between" align="center">
              <Row align="center" gap="sm">
                <Typography variant="body1">💳</Typography>
                <Layout>
                  <Typography variant="body1" weight="bold" style={{ color: theme.colors.text }}>
                    Card/UPI/Netbanking
                  </Typography>
                  <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
                    Pay securely via Razorpay
                  </Typography>
                </Layout>
              </Row>
              {paymentMethodType === 'razorpay' && (
                <Typography variant="caption" weight="bold" style={{ color: theme.colors.primary }}>
                  SELECTED
                </Typography>
              )}
            </Row>
          </Layout>
        </Card>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setPaymentMethodType('cod')}>
        <Card
          style={[
            paymentMethodType === 'cod'
              ? {
                  marginBottom: 12,
                  borderWidth: 2,
                  borderColor: theme.colors.primary,
                  backgroundColor: theme.colors.primaryMuted,
                }
              : {
                  marginBottom: 12,
                  borderWidth: 2,
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.surface,
                },
          ]}
        >
          <Layout padding="md">
            <Row justify="space-between" align="center">
              <Row align="center" gap="sm">
                <Typography variant="body1">💵</Typography>
                <Layout>
                  <Typography variant="body1" weight="bold" style={{ color: theme.colors.text }}>
                    Cash on Delivery
                  </Typography>
                  <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
                    Pay cash when order arrives
                  </Typography>
                </Layout>
              </Row>
              {paymentMethodType === 'cod' && (
                <Typography variant="caption" weight="bold" style={{ color: theme.colors.primary }}>
                  SELECTED
                </Typography>
              )}
            </Row>
          </Layout>
        </Card>
      </TouchableOpacity>

      {/* Saved Payment Methods (only show for Razorpay) */}
      {paymentMethodType === 'razorpay' && savedTokens.length > 0 && (
        <>
          <Heading3 style={{ marginBottom: theme.spacing.sm }}>Saved Payment Methods</Heading3>
          <FlatList
            data={savedTokens}
            renderItem={renderPaymentMethod}
            keyExtractor={item => item.id}
            style={{ marginBottom: theme.spacing.md }}
          />
          <BodyText style={{ marginBottom: theme.spacing.md, textAlign: 'center' }} color="textSecondary">
            Or pay with a new card (saved automatically for next time)
          </BodyText>
        </>
      )}

      <BodyText style={{ marginBottom: theme.spacing.lg }}>
        {paymentMethodType === 'cod'
          ? 'Pay with cash when your order is delivered to your doorstep.'
          : savedTokens.length === 0
          ? 'Your card will be saved securely for faster checkout next time.'
          : 'Select a saved card or pay with a new one.'}
      </BodyText>

      <Spacer />

      <AnimatedButton
        title={
          isCreatingOrder || isSavingOrder
            ? 'Processing...'
            : paymentMethodType === 'cod'
            ? `Place Order - ₹${totals?.totalAmount.toFixed(2)} (COD)`
            : selectedPaymentMethod
            ? `Pay ₹${totals?.totalAmount.toFixed(2)} with saved card`
            : `Pay ₹${totals?.totalAmount.toFixed(2)}`
        }
        onPress={handlePayPress}
        disabled={isCreatingOrder || isSavingOrder} // Disable button while working
      />
      </ScrollView>
    </Layout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default PaymentManagement;
