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
import { useGetProfileQuery } from '../../store/apiSlice';
import { useNavigation } from '@react-navigation/native';
import { Spinner } from '../Loading/LoadingComponents';
import { useTheme } from '../../contexts/ThemeContext';

/**
 * AddressManagement
 *
 * Component for the 'address' step of the checkout process.
 * Displays a list of the user's saved addresses.
 */
export const AddressManagement: React.FC = () => {
  const dispatch = useAppDispatch();
  const currentUser = useAuthUser();
  const navigation = useNavigation();
  const { theme } = useTheme();

  // Fetch user profile to get real addresses
  const { data: profile, isLoading, isError } = useGetProfileQuery(currentUser?.id!, {
    skip: !currentUser?.id,
  });

  // Get addresses from the user profile API
  const userAddresses: Address[] = profile?.addresses || [];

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
              <Typography variant="h6" style={{ color: theme.colors.text }}>
                {item.label || item.name || item.type}
              </Typography>
              {isSelected && (
                <Typography variant="caption" weight="bold" style={{ color: theme.colors.primary }}>
                  SELECTED
                </Typography>
              )}
            </Row>
            <Spacer size="xs" />
            <BodyText style={{ color: theme.colors.text }}>
              {item.streetAddress || item.street || 'No street address'}
              {item.apartment && `, ${item.apartment}`}
            </BodyText>
            <BodyText style={{ color: theme.colors.text }}>
              {item.city || 'City'}
              {item.state && `, ${item.state}`}
              {item.postalCode && ` - ${item.postalCode}`}
            </BodyText>
            {item.country && (
              <BodyText style={{ color: theme.colors.text }}>{item.country}</BodyText>
            )}
            {(item.contactName || item.contactPhone || item.phone) && (
              <BodyText style={{ color: theme.colors.textSecondary, marginTop: 4 }}>
                {item.contactName && `Contact: ${item.contactName}`}
                {(item.contactPhone || item.phone) && ` • ${item.contactPhone || item.phone}`}
              </BodyText>
            )}
            {item.deliveryInstructions && (
              <BodyText style={{ color: theme.colors.textSecondary, marginTop: 4, fontStyle: 'italic' }}>
                Note: {item.deliveryInstructions}
              </BodyText>
            )}
          </Layout>
        </Card>
      </TouchableOpacity>
    );
  };

  const handleAddNewAddress = (): void => {
    navigation.navigate('AddressManagement');
  };

  if (isLoading) {
    return (
      <Layout padding="lg" style={styles.container}>
        <Heading2 style={styles.heading}>Step 1: Select Delivery Address</Heading2>
        <Center style={{ flex: 1 }}>
          <Spinner size="large" />
          <BodyText style={{ marginTop: 16 }}>Loading your addresses...</BodyText>
        </Center>
      </Layout>
    );
  }

  if (isError) {
    return (
      <Layout padding="lg" style={styles.container}>
        <Heading2 style={styles.heading}>Step 1: Select Delivery Address</Heading2>
        <Center style={{ flex: 1 }}>
          <BodyText color="error">Failed to load addresses.</BodyText>
          <AnimatedButton title="Add New Address" onPress={handleAddNewAddress} style={{ marginTop: 16 }} />
        </Center>
      </Layout>
    );
  }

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
            <AnimatedButton title="Add New Address" onPress={handleAddNewAddress} style={{ marginTop: 16 }} />
          </Center>
        }
        contentContainerStyle={styles.listContent}
      />

      <Spacer />

      {userAddresses.length > 0 && (
        <AnimatedButton
          title="Add New Address"
          onPress={handleAddNewAddress}
          variant="outline"
          style={{ marginBottom: 12 }}
        />
      )}

      <AnimatedButton
        title="Continue to Review"
        onPress={handleConfirmAddress}
        disabled={!locallySelectedAddress}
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
  emptyContainer: {
    padding: 32,
  },
  listContent: {
    flexGrow: 1,
  },
});

export default AddressManagement;
