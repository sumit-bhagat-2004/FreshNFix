import React from 'react';
import { StyleSheet, View, Alert, FlatList } from 'react-native';
import { useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { useGetProfileQuery, useAddPaymentMethodMutation } from '../../store/apiSlice';
import { paymentService } from '../../services/PaymentService'; // <-- ADD
import { selectBiometricPaymentEnabled } from '../../store/slices/paymentSlice'; // <-- ADD
import { RootState } from '../../store/store';
import { useTheme } from '../../contexts/ThemeContext';
import { Column, Card, Center, Row } from '../../components/Layout/Layout';
import { Heading1, BodyText } from '../../components/Typography/Typography';
import { Spinner } from '../../components/Loading/LoadingComponents';
import AnimatedButton from '../../components/Button/AnimatedButton';
import { PaymentMethodData } from '../../store/apiSlice'; // Import the type we made

// --- Main Payment Management Screen ---
export const PaymentManagementScreen = () => {
  const { theme } = useTheme();
  // --- ADD THIS LINE ---
  const isBiometricEnabled = useSelector(selectBiometricPaymentEnabled);
  const navigation = useNavigation();

  // 1. Get userId from Redux
  const userId = useSelector((state: RootState) => state.auth.user?.id);

  // 2. Fetch current profile data
  const {
    data: profile,
    isLoading: isLoadingProfile,
    isFetching,
  } = useGetProfileQuery(userId!, {
    skip: !userId,
  });

  // 3. Get the add payment method mutation function
  const [addPaymentMethod, { isLoading: isAdding }] = useAddPaymentMethodMutation();

  // 4. Handle Adding a New Payment Method (with Biometrics)
  const handleAddPayment = async () => {
    if (!userId) return;

    // --- NEW: BIOMETRIC CHECK ---
    // Check if the toggle from Step 106 is enabled
    if (isBiometricEnabled) {
      // Call the service from Step 103
      const { success } = await paymentService.verifyBiometric(
        'Confirm to add new payment method',
      );
      if (!success) {
        Alert.alert('Authentication Failed', 'Biometric verification failed.');
        return; // Stop if biometrics fail
      }
    }
    // --- END OF NEW CHECK ---

    // (The rest of the function is the same as before)
    // Create a new mock payment method
    const newPaymentMethod: PaymentMethodData = {
      type: 'card',
      last4: Math.floor(1000 + Math.random() * 9000).toString(),
      brand: 'Visa',
      expiry: '12/28',
    };

    try {
      await addPaymentMethod({
        userId,
        paymentMethod: newPaymentMethod,
      }).unwrap();
      Alert.alert('Success', 'New payment method added!');
    } catch (err) {
      Alert.alert('Error', 'Could not add payment method.');
    }
  };

  // 5. Render the list of payment methods
  // We'll also need to define the 'PaymentMethod' type
  type PaymentMethod = PaymentMethodData & { id: string };

  const renderPaymentItem = ({ item }: { item: PaymentMethod }) => (
    <Card style={styles.card}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Column>
          <Heading1 style={{ textTransform: 'capitalize' }}>
            {item.brand} •••• {item.last4}
          </Heading1>
          <BodyText style={styles.subText}>Expires {item.expiry}</BodyText>
        </Column>
        {/* We can add a "Delete" button here in the future */}
      </Row>
    </Card>
  );

  // Show a loading spinner while the profile loads
  if (isLoadingProfile) {
    return (
      <Center style={{ backgroundColor: theme.colors.background }}>
        <Spinner />
      </Center>
    );
  }

  // Get the paymentMethods array from the profile
  const paymentMethods = profile?.paymentMethods || [];

  return (
    <Column style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AnimatedButton
        title="Add New Card"
        onPress={handleAddPayment}
        loading={isAdding}
        disabled={isAdding}
        style={{ margin: 16 }}
      />
      {isFetching && !isLoadingProfile && <Spinner />}
      <FlatList
        data={paymentMethods}
        keyExtractor={(item: PaymentMethod) => item.id}
        renderItem={renderPaymentItem}
        ListEmptyComponent={
          <Center style={{ marginTop: 40 }}>
            <BodyText>You have no saved payment methods.</BodyText>
          </Center>
        }
      />
    </Column>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  card: {
    marginHorizontal: 16,
    marginVertical: 8,
    padding: 16,
  },
  subText: {
    color: '#555',
    marginTop: 2,
  },
});

export default PaymentManagementScreen;
