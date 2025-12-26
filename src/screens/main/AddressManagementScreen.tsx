import React, { JSX, useState } from 'react';
import { StyleSheet, Alert, FlatList, Modal, TextInput, View } from 'react-native';
import { useSelector } from 'react-redux';
import { useGetProfileQuery, useUpdateProfileMutation } from '../../store/apiSlice';
import { RootState } from '../../store/store';
import { useTheme } from '../../contexts/ThemeContext';
import { Column, Card, Center, Row } from '../../components/Layout/Layout';
import { Heading1, BodyText, Heading3 } from '../../components/Typography/Typography';
import { Spinner } from '../../components/Loading/LoadingComponents';
import AnimatedButton from '../../components/Button/AnimatedButton';

// A simple Address type. We'll add 'id' and 'name'
// This should match the address object you use in Checkout
type Address = {
  id: string;
  name: string;
  street: string;
  city: string;
  state?: string;
  postalCode: string;
  phone: string;
};

// --- Main Address Management Screen ---
export const AddressManagementScreen = (): JSX.Element => {
  const { theme } = useTheme();
  const userId = useSelector((state: RootState) => state.auth.user?.id);
  const [modalVisible, setModalVisible] = useState(false);
  const [addressForm, setAddressForm] = useState({
    name: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    phone: '',
  });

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

  // 4. Handle Adding a New Address with form
  const handleAddAddress = async (): Promise<void> => {
    if (!userId || !profile) return;

    // Validate form
    if (!addressForm.name || !addressForm.street || !addressForm.city || !addressForm.postalCode) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    const newAddress: Address = {
      id: `addr_${Math.random().toString(36).substring(2, 9)}`,
      name: addressForm.name,
      street: addressForm.street,
      city: addressForm.city,
      state: addressForm.state,
      postalCode: addressForm.postalCode,
      phone: addressForm.phone,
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
      setModalVisible(false);
      // Reset form
      setAddressForm({ name: '', street: '', city: '', state: '', postalCode: '', phone: '' });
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
            {item.city}{item.state && `, ${item.state}`} - {item.postalCode}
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
    <Column style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AnimatedButton
        title="Add New Address"
        onPress={() => setModalVisible(true)}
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

      {/* Add Address Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Card style={[styles.modalCard, { backgroundColor: theme.colors.background }]}>
            <Heading3 style={styles.modalTitle}>Add New Address</Heading3>

            <TextInput
              style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text }]}
              placeholder="Address Name (e.g., Home, Office)"
              placeholderTextColor={theme.colors.textSecondary}
              value={addressForm.name}
              onChangeText={(text) => setAddressForm({ ...addressForm, name: text })}
            />

            <TextInput
              style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text }]}
              placeholder="Street Address"
              placeholderTextColor={theme.colors.textSecondary}
              value={addressForm.street}
              onChangeText={(text) => setAddressForm({ ...addressForm, street: text })}
              multiline
            />

            <TextInput
              style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text }]}
              placeholder="City"
              placeholderTextColor={theme.colors.textSecondary}
              value={addressForm.city}
              onChangeText={(text) => setAddressForm({ ...addressForm, city: text })}
            />

            <TextInput
              style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text }]}
              placeholder="State (Optional)"
              placeholderTextColor={theme.colors.textSecondary}
              value={addressForm.state}
              onChangeText={(text) => setAddressForm({ ...addressForm, state: text })}
            />

            <TextInput
              style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text }]}
              placeholder="Postal Code"
              placeholderTextColor={theme.colors.textSecondary}
              value={addressForm.postalCode}
              onChangeText={(text) => setAddressForm({ ...addressForm, postalCode: text })}
              keyboardType="numeric"
            />

            <TextInput
              style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text }]}
              placeholder="Phone Number"
              placeholderTextColor={theme.colors.textSecondary}
              value={addressForm.phone}
              onChangeText={(text) => setAddressForm({ ...addressForm, phone: text })}
              keyboardType="phone-pad"
            />

            <Row style={styles.modalButtons}>
              <AnimatedButton
                title="Cancel"
                onPress={() => {
                  setModalVisible(false);
                  setAddressForm({ name: '', street: '', city: '', state: '', postalCode: '', phone: '' });
                }}
                style={[styles.modalButton, styles.cancelButton]}
              />
              <AnimatedButton
                title="Add Address"
                onPress={handleAddAddress}
                loading={isUpdating}
                disabled={isUpdating}
                style={[styles.modalButton, styles.addAddressButton]}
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
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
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
  addAddressButton: {},
});

export default AddressManagementScreen;
