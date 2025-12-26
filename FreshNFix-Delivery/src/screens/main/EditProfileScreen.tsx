import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Alert, TextInput } from 'react-native';
import { useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { useGetProfileQuery, useUpdateProfileMutation, useUpdateStaffDetailsMutation } from '../../store/apiSlice';
import { RootState } from '../../store/store';
import { useTheme } from '../../contexts/ThemeContext';
import { Column, Card, Center } from '../../components/Layout/Layout';
import { BodyText } from '../../components/Typography/Typography';
import { Spinner } from '../../components/Loading/LoadingComponents';
import AnimatedButton from '../../components/Button/AnimatedButton';

// A simple reusable text input component
const ProfileTextInput: React.FC<{
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
}> = ({ label, value, onChangeText, placeholder }) => {
  const { theme } = useTheme();
  return (
    <View style={styles.inputContainer}>
      <BodyText style={styles.inputLabel}>{label}</BodyText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        style={[
          styles.textInput,
          {
            borderColor: theme.colors.border,
            color: theme.colors.text,
            backgroundColor: theme.colors.background,
          },
        ]}
        placeholderTextColor={theme.colors.textSecondary}
      />
    </View>
  );
};

// --- Main Edit Profile Screen ---
export const EditProfileScreen = () => {
  const { theme } = useTheme();
  const navigation = useNavigation();

  // 1. Get userId from Redux
  const userId = useSelector((state: RootState) => state.auth.user?.id);
  const userRole = useSelector((state: RootState) => state.auth.user?.role);
  const userPhone = useSelector((state: RootState) => state.auth.user?.phoneNumber);

  // 2. Fetch current profile data
  const { data: profile, isLoading: isLoadingProfile } = useGetProfileQuery(userId!, {
    skip: !userId,
  });

  // 3. Get the update mutation functions
  const [updateProfile, { isLoading: isUpdating }] = useUpdateProfileMutation();
  const [updateStaffDetails] = useUpdateStaffDetailsMutation();

  // 4. Use local state to manage the form inputs
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  // 5. When profile data loads, set the local state
  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setEmail(profile.email || '');
    }
  }, [profile]);

  // 6. Handle the save button press
  const handleSave = async () => {
    if (!userId) {
      Alert.alert('Error', 'User ID not found');
      return;
    }

    console.log('Updating profile for userId:', userId);
    console.log('Profile data:', { name, email });

    try {
      // Call the mutation with only the fields we're editing
      const result = await updateProfile({
        userId,
        profile: {
          name: name,
          email: email,
        },
      }).unwrap();

      console.log('Update successful:', result);

      // If user is staff (admin, inventory_manager, delivery), also update Staff table
      const isStaff = ['admin', 'inventory_manager', 'delivery'].includes(userRole || '');
      
      if (isStaff && userPhone) {
        try {
          // Extract phone number string from object if needed
          const phoneString = typeof userPhone === 'string' 
            ? userPhone 
            : userPhone.e164Format || userPhone.nationalNumber;
          
          await updateStaffDetails({
            phoneNumber: phoneString,
            name: name,
            email: email,
            updatedBy: userId,
          }).unwrap();
          console.log('Staff details synced successfully');
        } catch (staffError) {
          console.error('Failed to sync with Staff table:', staffError);
          // Don't fail the whole operation if staff sync fails
        }
      }

      // If successful, show an alert and close the modal
      Alert.alert('Success', 'Your profile has been updated.');
      navigation.goBack();
    } catch (err: any) {
      console.error('Update profile error:', err);
      console.error('Error details:', JSON.stringify(err, null, 2));
      const errorMessage = err?.data?.message || err?.message || 'Could not update your profile.';
      Alert.alert('Error', errorMessage);
    }
  };

  // Show a loading spinner while the profile loads
  if (isLoadingProfile) {
    return (
      <Center style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <Spinner />
      </Center>
    );
  }

  return (
    <Column style={[styles.container, { backgroundColor: theme.colors.background, flex: 1 }]}>
      <Card style={styles.card}>
        <ProfileTextInput
          label="Full Name"
          value={name}
          onChangeText={setName}
          placeholder="Enter your full name"
        />

        <ProfileTextInput
          label="Email Address"
          value={email}
          onChangeText={setEmail}
          placeholder="Enter your email"
        />

        <AnimatedButton
          title="Save Changes"
          onPress={handleSave}
          loading={isUpdating}
          disabled={isUpdating}
          style={{ marginTop: 16 }}
        />
      </Card>
    </Column>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  card: {
    padding: 16,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
});

export default EditProfileScreen;
