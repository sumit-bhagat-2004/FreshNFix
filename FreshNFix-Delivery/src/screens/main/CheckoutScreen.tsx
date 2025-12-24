import React from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Layout } from '../../components/Layout/Layout';
import { useTheme } from '../../contexts/ThemeContext';
import { useAppSelector } from '../../hooks/redux';
import {
  selectCheckoutState,
  resetCheckout, // Import resetCheckout
} from '../../store/slices/cartSlice';
import { useNavigation } from '@react-navigation/native';
import { useDispatch } from 'react-redux';

// 1. Import all our new checkout components
import AddressManagement from '../../components/Checkout/AddressManagement';
import OrderReview from '../../components/Checkout/OrderReview';
import PaymentManagement from '../../components/Checkout/PaymentManagement';
import { Heading1, BodyText, Typography } from '../../components/Typography/Typography';
import AnimatedButton from '../../components/Button/AnimatedButton';

/**
 * CheckoutScreen (State Manager)
 *
 * This screen acts as a "manager" for the checkout process.
 * It reads the 'currentStep' from the cartSlice and displays
 * the correct component.
 */
export const CheckoutScreen: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const dispatch = useDispatch();

  const checkoutState = useAppSelector(selectCheckoutState);
  const currentStep = checkoutState.currentStep;

  console.log('🛒 CheckoutScreen rendered');
  console.log('Current step:', currentStep);
  console.log('Checkout state:', checkoutState);

  const handleGoHome = (): void => {
    dispatch(resetCheckout()); // Reset checkout state
    navigation.navigate('MainTabs'); // Go to Home
  };

  // This function will render the correct component
  const renderCheckoutStep = (): React.JSX.Element => {
    switch (currentStep) {
      case 'address':
        return <AddressManagement />;

      // 2. Add the OrderReview component
      case 'review':
        return <OrderReview />;

      // 3. Add the PaymentManagement component
      case 'payment':
        return <PaymentManagement />;

      case 'processing':
        return (
          <Layout padding="lg" justify="center" style={styles.processingContainer}>
            <Heading1 style={styles.processingHeading}>Processing Your Order...</Heading1>
            <BodyText style={[styles.processingText, { marginTop: theme.spacing.md }]}>
              Please wait...
            </BodyText>
          </Layout>
        );

      case 'confirmation':
        return (
          <Layout padding="lg" justify="center" align="center" style={styles.confirmationContainer}>
            <Typography
              variant="h1"
              style={[styles.confirmationIcon, { marginBottom: theme.spacing.lg }]}
            >
              ✅
            </Typography>
            <Heading1 style={styles.confirmationHeading}>Order Confirmed!</Heading1>
            <BodyText
              style={[
                styles.confirmationText,
                {
                  marginTop: theme.spacing.md,
                  marginBottom: theme.spacing.xl,
                },
              ]}
            >
              Your order #{checkoutState.confirmedOrder?.orderNumber} is on its way.
            </BodyText>
            <AnimatedButton title="Shop More" onPress={handleGoHome} />
          </Layout>
        );

      default:
        return (
          <Layout padding="lg">
            <Heading1>Error</Heading1>
            <BodyText>Invalid checkout step.</BodyText>
          </Layout>
        );
    }
  };

  return (
    <Layout style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        {renderCheckoutStep()}
      </SafeAreaView>
    </Layout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  processingContainer: {
    flex: 1,
  },
  processingHeading: {
    textAlign: 'center',
  },
  processingText: {
    textAlign: 'center',
  },
  confirmationContainer: {
    flex: 1,
  },
  confirmationIcon: {
    fontSize: 80,
  },
  confirmationHeading: {
    textAlign: 'center',
  },
  confirmationText: {
    textAlign: 'center',
  },
});
