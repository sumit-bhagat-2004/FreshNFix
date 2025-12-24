import React, { useState } from 'react';
import { TouchableOpacity, FlatList, Alert, StyleSheet } from 'react-native';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { useAuthUser } from '../../hooks/redux';
import { Address } from '../../types/user'; // Address type is defined in user.ts
import { setDeliveryAddress, setCheckoutStep } from '../../store/slices/cartSlice';
import { Layout, Row, Card, Spacer, Center } from '../Layout/Layout';
import { Heading2, BodyText, Typography } from '../Typography/Typography';
import AnimatedButton from '../Button/AnimatedButton';
import { selectCurrentCart } from '../../store/slices/cartSlice';

/**
 * AddressManagement
 *
 * Component for the 'address' step of the checkout process.
 * Displays a list of the user's saved addresses.
 */
export const AddressManagement: React.FC = () => {
  const dispatch = useAppDispatch();
  const currentUser = useAuthUser();

  // Get addresses from the logged-in user's state
  // For now, we'll use mock addresses since user addresses might not be loaded yet
  const userAddresses: Address[] = [
    {
      id: '1',
      userId: currentUser?.id || '',
      type: 'home',
      label: 'Home',
      streetAddress: '123 Main Street',
      apartment: 'Apt 4B',
      city: 'New York',
      state: 'NY',
      postalCode: '10001',
      country: 'USA',
      isDefault: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isVerified: true,
    },
    {
      id: '2',
      userId: currentUser?.id || '',
      type: 'work',
      label: 'Work',
      streetAddress: '456 Business Ave',
      city: 'New York',
      state: 'NY',
      postalCode: '10002',
      country: 'USA',
      isDefault: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isVerified: true,
    },
  ];

  // Get the already selected address from the cart, if it exists
  const selectedAddress = useAppSelector(selectCurrentCart)?.deliveryAddress;

  // Local state to track which address is selected in the UI
  const [locallySelectedAddress, setLocallySelectedAddress] = useState<Address | undefined>(
    selectedAddress
  );

  const handleConfirmAddress = (): void => {
    if (!locallySelectedAddress) {
      Alert.alert('No Address Selected', 'Please select a delivery address.');
      return;
    }

    // 1. Save the selected address to the cart state
    dispatch(setDeliveryAddress(locallySelectedAddress));

    // 2. Move the checkout process to the next step
    dispatch(setCheckoutStep('review'));
  };

  const renderAddressItem = ({ item }: { item: Address }): React.JSX.Element => {
    const isSelected = item.id === locallySelectedAddress?.id;

    return (
      <TouchableOpacity onPress={() => setLocallySelectedAddress(item)}>
        <Card style={isSelected ? styles.selectedCard : styles.unselectedCard}>
          <Layout padding="md">
            <Row justify="space-between" align="center">
              <Typography variant="h6">{item.label || item.type}</Typography>
              {isSelected && (
                <Typography variant="caption" color="primary">
                  SELECTED
                </Typography>
              )}
            </Row>
            <Spacer size="xs" />
            <BodyText>
              {item.streetAddress}
              {item.apartment && `, ${item.apartment}`}
            </BodyText>
            <BodyText>
              {item.city}, {item.state} - {item.postalCode}
            </BodyText>
            <BodyText>{item.country}</BodyText>
          </Layout>
        </Card>
      </TouchableOpacity>
    );
  };

  return (
    <Layout padding="lg" style={styles.container}>
      <Heading2 style={styles.heading}>Step 1: Select Delivery Address</Heading2>

      <FlatList
        data={userAddresses}
        renderItem={renderAddressItem}
        keyExtractor={item => item.id}
        ListEmptyComponent={
          <Center style={styles.emptyContainer}>
            <BodyText color="textSecondary">You have no saved addresses.</BodyText>
            {/* We can add an 'Add Address' button here later */}
          </Center>
        }
        contentContainerStyle={styles.listContent}
      />

      <Spacer />

      <AnimatedButton
        title="Continue to Review"
        onPress={handleConfirmAddress}
        disabled={!locallySelectedAddress || userAddresses.length === 0}
      />
    </Layout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  heading: {
    marginBottom: 16,
  },
  selectedCard: {
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#007AFF', // primary color
    backgroundColor: '#E3F2FD', // primaryMuted
  },
  unselectedCard: {
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#E0E0E0', // border color
    backgroundColor: '#FFFFFF', // surface
  },
  emptyContainer: {
    padding: 32,
  },
  listContent: {
    flexGrow: 1,
  },
});

export default AddressManagement;
