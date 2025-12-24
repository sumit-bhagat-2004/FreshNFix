import React, { JSX } from 'react';
import { StyleSheet, Alert, FlatList } from 'react-native';
import { useSelector } from 'react-redux';
import { useGetProfileQuery, useUpdateProfileMutation } from '../../store/apiSlice';
import { RootState } from '../../store/store';
import { Column, Card, Center, Row } from '../../components/Layout/Layout';
import { Heading1, BodyText } from '../../components/Typography/Typography';
import { Spinner } from '../../components/Loading/LoadingComponents';
import AnimatedButton from '../../components/Button/AnimatedButton';

// A simple Address type. We'll add 'id' and 'name'
// This should match the address object you use in Checkout
type Address = {
  id: string;
  name: string;
  street: string;
  city: string;
  postalCode: string;
  phone: string;
};

// --- Main Address Management Screen ---
export const AddressManagementScreen = (): JSX.Element => {
  const userId = useSelector((state: RootState) => state.auth.user?.id);

  // 2. Fetch current profile data
  const {
    data: profile,
    isLoading: isLoadingProfile,
    isFetching,
  } = useGetProfileQuery(userId!, {
    skip: !userId,
  });

  // 3. Get the update mutation function
  const [updateProfile, { isLoading: isUpdating }] = useUpdateProfileMutation();

  // 4. Handle Adding a New Address
  const handleAddAddress = async (): Promise<void> => {
    if (!userId || !profile) return;

    // Create a new mock address
    const newAddress: Address = {
      id: `addr_${Math.random().toString(36).substring(2, 9)}`,
      name: 'New Mock Address',
      street: '123 Test St',
      city: 'Kolkata',
      postalCode: '700001',
      phone: '9876543210',
    };

    const currentAddresses = profile.addresses || [];

    try {
      await updateProfile({
        userId,
        profile: {
          addresses: [...currentAddresses, newAddress],
        },
      }).unwrap();
      Alert.alert('Success', 'New address added!');
    } catch (err) {
      Alert.alert('Error', 'Could not add address.');
    }
  };

  // 5. Handle Deleting an Address
  const handleDeleteAddress = async (addressId: string): Promise<void> => {
    if (!userId || !profile) return;

    const currentAddresses = profile.addresses || [];
    // Create a new array *without* the deleted address
    const newAddresses = currentAddresses.filter((addr: Address) => addr.id !== addressId);

    try {
      await updateProfile({
        userId,
        profile: {
          addresses: newAddresses,
        },
      }).unwrap();
      Alert.alert('Success', 'Address removed!');
    } catch (err) {
      Alert.alert('Error', 'Could not remove address.');
    }
  };

  // 6. Render the list of addresses
  const renderAddressItem = ({ item }: { item: Address }): JSX.Element => (
    <Card style={styles.card}>
      <Row style={styles.addressRow}>
        <Column style={styles.addressColumn}>
          <Heading1>{item.name}</Heading1>
          <BodyText style={styles.addressText}>{item.street}</BodyText>
          <BodyText style={styles.addressText}>
            {item.city}, {item.postalCode}
          </BodyText>
          <BodyText style={styles.addressText}>{item.phone}</BodyText>
        </Column>
        <AnimatedButton
          title="Delete"
          onPress={() => handleDeleteAddress(item.id)}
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
      <Center style={styles.loadingContainer}>
        <Spinner />
      </Center>
    );
  }

  const addresses = profile?.addresses || [];

  return (
    <Column style={styles.container}>
      <AnimatedButton
        title="Add New Address"
        onPress={handleAddAddress}
        loading={isUpdating}
        disabled={isUpdating}
        style={styles.addButton}
      />
      {isFetching && !isLoadingProfile && <Spinner />}
      <FlatList
        data={addresses}
        keyExtractor={(item: Address) => item.id}
        renderItem={renderAddressItem}
        ListEmptyComponent={
          <Center style={styles.emptyContainer}>
            <BodyText>You have no saved addresses.</BodyText>
          </Center>
        }
      />
    </Column>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5', // Default background color
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5', // Default background color
  },
  card: {
    marginHorizontal: 16,
    marginVertical: 8,
    padding: 16,
  },
  addressRow: {
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  addressColumn: {
    flex: 1,
    marginRight: 8,
  },
  addressText: {
    color: '#555',
    marginTop: 2,
  },
  deleteButton: {
    backgroundColor: '#dc3545', // Default error color
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  deleteButtonText: {
    fontSize: 12,
  },
  addButton: {
    margin: 16,
  },
  emptyContainer: {
    marginTop: 40,
  },
});

export default AddressManagementScreen;
