import React, { useState } from 'react';
import { StyleSheet, View, Alert, FlatList, Modal, TextInput } from 'react-native';
import RazorpayCheckout from 'react-native-razorpay';
import { RAZORPAY_CONFIG } from '../../config/razorpay-config';
import { useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { useGetProfileQuery, useAddPaymentMethodMutation, useUpdateProfileMutation, useCreateRazorpayTokenMutation } from '../../store/apiSlice';
import { paymentService } from '../../services/PaymentService'; // <-- ADD
import { selectBiometricPaymentEnabled } from '../../store/slices/paymentSlice'; // <-- ADD
import { RootState } from '../../store/store';
import { useTheme } from '../../contexts/ThemeContext';
import { Column, Card, Center, Row } from '../../components/Layout/Layout';
import { Heading1, BodyText, Heading3 } from '../../components/Typography/Typography';
import { Spinner } from '../../components/Loading/LoadingComponents';
import AnimatedButton from '../../components/Button/AnimatedButton';
import { PaymentMethodData } from '../../store/apiSlice'; // Import the type we made

// --- Main Payment Management Screen ---
export const PaymentManagementScreen = () => {
  const { theme } = useTheme();
  // --- ADD THIS LINE ---
  const isBiometricEnabled = useSelector(selectBiometricPaymentEnabled);
  const navigation = useNavigation();
  const [modalVisible, setModalVisible] = useState(false);
  const [cardForm, setCardForm] = useState({
    cardNumber: '',
    brand: 'Visa',
    expiry: '',
    cvv: '', // Add CVV field for production tokenization
  });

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
  const [updateProfile, { isLoading: isUpdating }] = useUpdateProfileMutation();
  const [createRazorpayToken, { isLoading: isTokenizing }] = useCreateRazorpayTokenMutation();

  // 4. Handle Adding a New Payment Method (with Biometrics)
  const handleAddPayment = async () => {
    if (!userId) return;

    // Validate form
    if (!cardForm.cardNumber || !cardForm.expiry || !cardForm.brand || !cardForm.cvv) {
      Alert.alert('Error', 'Please fill in all card details including CVV');
      return;
    }

    // Validate card number (basic check)
    if (cardForm.cardNumber.length < 13 || cardForm.cardNumber.length > 19) {
      Alert.alert('Error', 'Please enter a valid card number');
      return;
    }

    // Validate expiry format (MM/YY)
    if (!/^\d{2}\/\d{2}$/.test(cardForm.expiry)) {
      Alert.alert('Error', 'Expiry must be in MM/YY format');
      return;
    }

    // Validate CVV
    if (cardForm.cvv.length < 3 || cardForm.cvv.length > 4) {
      Alert.alert('Error', 'Please enter a valid CVV (3 or 4 digits)');
      return;
    }

    // --- BIOMETRIC CHECK ---
    if (isBiometricEnabled) {
      const { success } = await paymentService.verifyBiometric(
        'Confirm to add new payment method',
      );
      if (!success) {
        Alert.alert('Authentication Failed', 'Biometric verification failed.');
        return;
      }
    }

    try {
      console.log('Creating Razorpay token for card...');
      
      // PRODUCTION: Create token via backend (Razorpay Token API)
      const tokenResponse = await createRazorpayToken({
        userId,
        email: profile?.email || 'user@example.com',
        phone: profile?.phone || '+911234567890',
        name: profile?.name || 'Customer',
        cardNumber: cardForm.cardNumber,
        cardExpiry: cardForm.expiry,
        cardCvv: cardForm.cvv,
      }).unwrap();

      console.log('Token created successfully:', tokenResponse.tokenId);

      // Save payment method with token reference (PCI compliant)
      const newPaymentMethod: PaymentMethodData = {
        type: 'card',
        last4: tokenResponse.cardDetails.last4,
        brand: tokenResponse.cardDetails.brand,
        expiry: tokenResponse.cardDetails.expiry,
        tokenId: tokenResponse.tokenId, // Store Razorpay token
        customerId: tokenResponse.customerId, // Store Razorpay customer ID
      };

      await addPaymentMethod({
        userId,
        paymentMethod: newPaymentMethod,
      }).unwrap();

      Alert.alert(
        'Success',
        `${tokenResponse.cardDetails.brand} card ending in ${tokenResponse.cardDetails.last4} added successfully!`,
      );
      setModalVisible(false);
      setCardForm({ cardNumber: '', brand: 'Visa', expiry: '', cvv: '' });
    } catch (err: any) {
      console.error('Failed to add payment method:', err);
      
      // Handle specific errors
      if (err.data) {
        // Backend/Razorpay error
        Alert.alert(
          'Card Verification Failed',
          err.data.error || err.data.details || 'Could not verify card. Please check your card details.',
        );
      } else if (err.message) {
        Alert.alert('Error', err.message);
      } else {
        Alert.alert('Error', 'Could not add payment method. Please try again.');
      }
    }
  };

  // 5. Handle Deleting a Payment Method
  const handleDeletePayment = async (paymentId: string) => {
    if (!userId || !profile) return;

    Alert.alert(
      'Delete Payment Method',
      'Are you sure you want to remove this payment method?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const currentPaymentMethods = profile.paymentMethods || [];
              const updatedPaymentMethods = currentPaymentMethods.filter(
                (method: PaymentMethod) => method.id !== paymentId
              );

              await updateProfile({
                userId,
                profile: {
                  paymentMethods: updatedPaymentMethods,
                },
              }).unwrap();

              Alert.alert('Success', 'Payment method removed!');
            } catch (err) {
              Alert.alert('Error', 'Could not remove payment method.');
            }
          },
        },
      ]
    );
  };

  // 6. Render the list of payment methods
  // We'll also need to define the 'PaymentMethod' type
  type PaymentMethod = PaymentMethodData & { id: string };

  const renderPaymentItem = ({ item }: { item: PaymentMethod }) => (
    <Card style={styles.card}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Column style={{ flex: 1 }}>
          <Heading1 style={{ textTransform: 'capitalize' }}>
            {item.brand} •••• {item.last4}
          </Heading1>
          <BodyText style={styles.subText}>Expires {item.expiry}</BodyText>
        </Column>
        <AnimatedButton
          title="Delete"
          onPress={() => handleDeletePayment(item.id)}
          loading={isUpdating}
          disabled={isUpdating}
          style={styles.deleteButton}
          textStyle={styles.deleteButtonText}
        />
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
        onPress={() => setModalVisible(true)}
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

      {/* Add Card Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Card style={[styles.modalCard, { backgroundColor: theme.colors.background }]}>
            <Heading3 style={styles.modalTitle}>Add Payment Method</Heading3>

            <BodyText style={styles.warningText}>
              🔒 Production Mode: Secure tokenization via Razorpay Token API
            </BodyText>

            <BodyText style={styles.inputLabel}>Card Number</BodyText>
            <TextInput
              style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text }]}
              placeholder="1234 5678 9012 3456"
              placeholderTextColor={theme.colors.textSecondary}
              value={cardForm.cardNumber}
              onChangeText={(text) => setCardForm({ ...cardForm, cardNumber: text.replace(/\s/g, '') })}
              keyboardType="numeric"
              maxLength={19}
            />

            <BodyText style={styles.inputLabel}>Card Brand</BodyText>
            <View style={styles.brandContainer}>
              {['Visa', 'Mastercard', 'Amex', 'Discover'].map((brand) => (
                <AnimatedButton
                  key={brand}
                  title={brand}
                  onPress={() => setCardForm({ ...cardForm, brand })}
                  style={[
                    styles.brandButton,
                    cardForm.brand === brand && { backgroundColor: theme.colors.primary },
                  ]}
                  textStyle={[
                    styles.brandButtonText,
                    cardForm.brand === brand && { color: '#fff' },
                  ]}
                />
              ))}
            </View>

            <BodyText style={styles.inputLabel}>Expiry Date (MM/YY)</BodyText>
            <TextInput
              style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text }]}
              placeholder="12/25"
              placeholderTextColor={theme.colors.textSecondary}
              value={cardForm.expiry}
              onChangeText={(text) => {
                // Auto-format MM/YY
                let formatted = text.replace(/\D/g, '');
                if (formatted.length >= 2) {
                  formatted = formatted.slice(0, 2) + '/' + formatted.slice(2, 4);
                }
                setCardForm({ ...cardForm, expiry: formatted });
              }}
              keyboardType="numeric"
              maxLength={5}
            />

            <BodyText style={styles.inputLabel}>CVV</BodyText>
            <TextInput
              style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text }]}
              placeholder="123"
              placeholderTextColor={theme.colors.textSecondary}
              value={cardForm.cvv}
              onChangeText={(text) => setCardForm({ ...cardForm, cvv: text.replace(/\D/g, '') })}
              keyboardType="numeric"
              maxLength={4}
              secureTextEntry
            />

            <Row style={styles.modalButtons}>
              <AnimatedButton
                title="Cancel"
                onPress={() => {
                  setModalVisible(false);
                  setCardForm({ cardNumber: '', brand: 'Visa', expiry: '', cvv: '' });
                }}
                style={[styles.modalButton, styles.cancelButton]}
              />
              <AnimatedButton
                title="Add Card"
                onPress={handleAddPayment}
                loading={isAdding || isTokenizing}
                disabled={isAdding || isTokenizing}
                style={[styles.modalButton, styles.addCardButton]}
              />
            </Row>
          </Card>
        </View>
      </Modal>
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
  deleteButton: {
    backgroundColor: '#dc3545',
    paddingHorizontal: 12,
    paddingVertical: 6,
    minWidth: 70,
  },
  deleteButtonText: {
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    padding: 20,
    borderRadius: 12,
  },
  modalTitle: {
    marginBottom: 16,
    textAlign: 'center',
  },
  warningText: {
    color: '#4caf50',
    fontSize: 12,
    marginBottom: 16,
    textAlign: 'center',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  brandContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  brandButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#e0e0e0',
  },
  brandButtonText: {
    fontSize: 12,
  },
  modalButtons: {
    marginTop: 20,
    gap: 12,
  },
  modalButton: {
    flex: 1,
  },
  cancelButton: {
    backgroundColor: '#6c757d',
  },
  addCardButton: {},
});

export default PaymentManagementScreen;
