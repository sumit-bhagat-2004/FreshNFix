import React from 'react';
import {
  StyleSheet,
  View,
  Alert,
  Switch,
  Image,
  TouchableOpacity,
  Text,
  ScrollView,
} from 'react-native';
import Share from 'react-native-share';
import * as RNFS from 'react-native-fs';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import type { MainTabScreenProps } from '../../types/navigation';
import {
  useGetProfileQuery,
  useUpdateProfileMutation,
  useDeleteAccountMutation,
} from '../../store/apiSlice';
import { launchImageLibrary } from 'react-native-image-picker';
import { RootState } from '../../store/store';
import { signOutUser } from '../../store/slices/authSlice';
import { useTheme } from '../../contexts/ThemeContext';
import { Column, Card, Center, Row, SafeLayout } from '../../components/Layout/Layout';
import { Heading1, Heading3, Heading2, BodyText, Caption } from '../../components/Typography/Typography';
import { Spinner } from '../../components/Loading/LoadingComponents';
import AnimatedButton from '../../components/Button/AnimatedButton';
import Icon from 'react-native-vector-icons/Ionicons';

// Use the navigation props for this tab screen
export const ProfileScreen = () => {
  const { theme, themeMode, setThemeMode } = useTheme(); // <-- MODIFIED
  const navigation = useNavigation<MainTabScreenProps<'Profile'>['navigation']>();
  const dispatch = useDispatch();

  // 1. Get the userId from our authSlice
  const userId = useSelector((state: RootState) => state.auth.user?.id);
  // Get the phone number from the auth state to display
  const userPhone = useSelector((state: RootState) => state.auth.user?.phoneNumber);

  console.log('ProfileScreen - userPhone:', userPhone);
  console.log(
    'ProfileScreen - full user:',
    useSelector((state: RootState) => state.auth.user)
  );

  // 2. Fetch the user's profile from our new /profile endpoint
  const {
    data: profile,
    isLoading,
    isError,
    refetch,
  } = useGetProfileQuery(userId!, {
    skip: !userId,
  });

  // --- ADD THESE LINES ---
  const [updateProfile] = useUpdateProfileMutation();

  // --- ADD THIS LINE ---
  const [deleteAccount, { isLoading: isDeleting }] = useDeleteAccountMutation();

  // This function will be called when a toggle is flipped
  const handleNotificationChange = async (
    key: 'promotionalEmails' | 'orderUpdates',
    value: boolean
  ) => {
    if (!userId || !profile) return;

    const currentPrefs = profile.notificationPreferences;
    const newPrefs = {
      ...currentPrefs,
      [key]: value, // Dynamically set the key (e.g., 'promotionalEmails')
    };

    try {
      // Call the mutation, sending only the notificationPreferences object
      // Our 'updateProfile' Lambda is smart enough to handle this partial update
      await updateProfile({
        userId,
        profile: {
          notificationPreferences: newPrefs,
        },
      }).unwrap();
    } catch (err) {
      Alert.alert('Error', 'Could not update your preferences.');
    }
  };
  // --- END OF NEW LINES ---

  // --- ADD THIS NEW FUNCTION ---
  const handleLanguageChange = async (lang: 'en' | 'hi') => {
    if (!userId || !profile || profile.language === lang) return;

    try {
      // Call the mutation, sending only the language
      await updateProfile({
        userId,
        profile: {
          language: lang,
        },
      }).unwrap();
    } catch (err) {
      Alert.alert('Error', 'Could not update your language preference.');
    }
  };

  // --- ADD THIS NEW FUNCTION ---
  const handleAccessibilityChange = async (key: 'reduceMotion', value: boolean) => {
    if (!userId || !profile) return;

    const currentPrefs = profile.accessibilityPreferences;
    const newPrefs = {
      ...currentPrefs,
      [key]: value, // Set 'reduceMotion': value
    };

    try {
      // Call the mutation, sending only the accessibilityPreferences object
      await updateProfile({
        userId,
        profile: {
          accessibilityPreferences: newPrefs,
        },
      }).unwrap();
    } catch (err) {
      Alert.alert('Error', 'Could not update your accessibility preference.');
    }
  };

  // --- ADD THIS NEW FUNCTION ---
  const handleShareReferral = async () => {
    if (!profile?.referralCode) return;

    try {
      await Share.open({
        title: 'Join me on FreshNFix!',
        message: `Sign up for FreshNFix with my referral code and get a discount! My code is: ${profile.referralCode}`,
        subject: 'Your FreshNFix Invite',
      });
    } catch (err) {
      if ((err as Error).message.includes('User did not share')) {
        console.log('User cancelled share');
      } else {
        Alert.alert('Error', 'Could not share your referral code.');
      }
    }
  };

  // --- ADD THIS NEW FUNCTION ---
  const handleDeleteAccount = () => {
    if (!userId) return;

    // Show a confirmation dialog to prevent accidental deletion
    Alert.alert(
      'Delete Account',
      'Are you absolutely sure? This will permanently delete your profile, saved addresses, and payment methods. This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Yes, Delete My Account',
          style: 'destructive',
          onPress: async () => {
            try {
              // Call the mutation
              await deleteAccount({ userId }).unwrap();

              Alert.alert(
                'Account Deleted',
                'Your account and all associated data have been successfully deleted.'
              );

              // Log the user out. The AppNavigator will see the auth
              // state is null and automatically navigate to the Auth stack.
              (dispatch as any)(signOutUser());
            } catch (err) {
              Alert.alert('Error', 'Could not delete your account. Please try again.');
            }
          },
        },
      ]
    );
  };

  // --- ADD THIS NEW FUNCTION ---
  const handleChoosePhoto = () => {
    if (!userId) return;

    launchImageLibrary({ mediaType: 'photo', quality: 0.5 }, async response => {
      if (response.didCancel) {
        console.log('User cancelled image picker');
      } else if (response.errorCode) {
        Alert.alert('Error', 'ImagePicker Error: ' + response.errorMessage);
      } else if (response.assets && response.assets.length > 0) {
        // We have a photo!
        // In a real app, you'd upload this file (response.assets[0].uri)
        // to S3 and get a URL.
        // For now, we will just save a MOCK URL.
        const mockImageUrl = `https://i.pravatar.cc/150?u=${userId}`;

        try {
          await updateProfile({
            userId,
            profile: {
              profileImageUrl: mockImageUrl,
            },
          }).unwrap();
        } catch (err) {
          Alert.alert('Error', 'Could not save profile picture.');
        }
      }
    });
  };

  // --- ADD THIS NEW FUNCTION ---
  const handleExportData = async () => {
    if (!profile) {
      Alert.alert('Error', 'Profile data is not loaded yet.');
      return;
    }

    // 1. Define a path in the app's cache directory
    const path = `${RNFS.CachesDirectoryPath}/my-profile-data.json`;

    // 2. Convert the profile data to a formatted JSON string
    const dataString = JSON.stringify(profile, null, 2);

    try {
      // 3. Write the JSON string to the file
      await RNFS.writeFile(path, dataString, 'utf8');

      // 4. Open the native share sheet to share the new file
      await Share.open({
        url: `file://${path}`,
        type: 'application/json',
        subject: 'My FreshNFix Profile Data',
        message: 'Here is my profile data export.',
      });
    } catch (err) {
      if ((err as Error).message.includes('User did not share')) {
        // This is not a real error, just the user closing the share sheet
        console.log('User cancelled share');
      } else {
        Alert.alert('Error', 'Could not export your data.');
        console.error(err);
      }
    }
  };

  // 3. Handle signing out
  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          // Dispatch the logout action from our authSlice
          (dispatch as any)(signOutUser());
          // We don't need to navigate, the AppNavigator will
          // automatically detect the auth state change and show the login screen.
        },
      },
    ]);
  };

  // 4. Render the loading/error/content states
  const renderContent = () => {
    if (isLoading) {
      return (
        <Center>
          <Spinner />
        </Center>
      );
    }

    if (isError || !profile) {
      return (
        <Center>
          <BodyText>Could not load profile.</BodyText>
        </Center>
      );
    }

    return (
      <Column>
        {/* Profile Info Card */}
        <Card style={styles.card}>
          {/* --- MODIFIED LINE: Wrap title in a Row --- */}
          <Row style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Heading3>My Details</Heading3>

            {/* --- ADD THIS BUTTON --- */}
            <AnimatedButton
              title="Edit"
              onPress={() => navigation.navigate('EditProfile')}
              style={{ paddingHorizontal: 16, paddingVertical: 6 }}
              textStyle={{ fontSize: 14 }}
            />
          </Row>

          {/* --- ADD THIS PROFILE PICTURE UI --- */}
          <Center style={styles.avatarSection}>
            <TouchableOpacity onPress={handleChoosePhoto} activeOpacity={0.8}>
              <View style={styles.avatarWrapper}>
                <Image
                  source={
                    profile.profileImageUrl
                      ? { uri: profile.profileImageUrl }
                      : { uri: 'https://via.placeholder.com/120x120/cccccc/666666?text=No+Photo' }
                  }
                  style={styles.avatar}
                />
                <View style={[styles.editAvatarBadge, { backgroundColor: theme.colors.primary }]}>
                  <Icon name="camera" size={16} color={theme.colors.white} />
                </View>
              </View>
              <BodyText style={[styles.changePhotoText, { color: theme.colors.primary }]}>
                Change Photo
              </BodyText>
            </TouchableOpacity>
          </Center>

          <Row style={styles.detailRow}>
            <BodyText>Name</BodyText>
            <BodyText style={styles.valueText}>{profile.name || 'Not set'}</BodyText>
          </Row>
          <Row style={styles.detailRow}>
            <BodyText>Email</BodyText>
            <BodyText style={styles.valueText}>{profile.email || 'Not set'}</BodyText>
          </Row>
          <Row style={styles.detailRow}>
            <BodyText>Phone</BodyText>
            <BodyText style={styles.valueText}>
              {userPhone?.e164Format || userPhone?.nationalNumber || 'Not available'}
            </BodyText>
          </Row>
        </Card>

        {/* --- ADD THIS NEW CARD --- */}
        <Card style={styles.card}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Heading3>Address Book</Heading3>
            <AnimatedButton
              title="Manage"
              onPress={() => navigation.navigate('AddressManagement')}
              style={{ paddingHorizontal: 16, paddingVertical: 6 }}
              textStyle={{ fontSize: 14 }}
            />
          </Row>
        </Card>

        {/* --- ADD THIS NEW CARD --- */}
        <Card style={styles.card}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Heading3>Payment Methods</Heading3>
            <AnimatedButton
              title="Manage"
              onPress={() => navigation.navigate('PaymentManagement')}
              style={{ paddingHorizontal: 16, paddingVertical: 6 }}
              textStyle={{ fontSize: 14 }}
            />
          </Row>
        </Card>

        {/* --- ADD THIS NEW CARD --- */}
        <Card style={styles.card}>
          <Heading3 style={styles.cardTitle}>Notification Preferences</Heading3>
          <Row style={styles.detailRow}>
            <BodyText>Promotional Emails</BodyText>
            <Switch
              value={profile.notificationPreferences.promotionalEmails}
              onValueChange={value => handleNotificationChange('promotionalEmails', value)}
              trackColor={{ false: '#767577', true: theme.colors.primary }}
              thumbColor={'#f4f3f4'}
            />
          </Row>
          <Row style={[styles.detailRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
            <BodyText>Order Updates</BodyText>
            <Switch
              value={profile.notificationPreferences.orderUpdates}
              onValueChange={value => handleNotificationChange('orderUpdates', value)}
              trackColor={{ false: '#767577', true: theme.colors.primary }}
              thumbColor={'#f4f3f4'}
            />
          </Row>
        </Card>

        {/* App Theme Card */}
        <Card style={styles.card}>
          <Heading3 style={styles.cardTitle}>App Theme</Heading3>
          <BodyText style={styles.cardDescription}>Choose your preferred app appearance</BodyText>
          <View style={styles.themeContainer}>
            <TouchableOpacity
              style={[styles.themeButton, themeMode === 'light' && styles.themeButtonActive]}
              onPress={() => setThemeMode('light')}
            >
              <Text
                style={[
                  styles.themeButtonText,
                  themeMode === 'light' && styles.themeButtonTextActive,
                ]}
              >
                Light
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.themeButton, themeMode === 'dark' && styles.themeButtonActive]}
              onPress={() => setThemeMode('dark')}
            >
              <Text
                style={[
                  styles.themeButtonText,
                  themeMode === 'dark' && styles.themeButtonTextActive,
                ]}
              >
                Dark
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.themeButton, themeMode === 'system' && styles.themeButtonActive]}
              onPress={() => setThemeMode('system')}
            >
              <Text
                style={[
                  styles.themeButtonText,
                  themeMode === 'system' && styles.themeButtonTextActive,
                ]}
              >
                System
              </Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* --- ADD THIS NEW CARD --- */}
        <Card style={styles.card}>
          <Heading3 style={styles.cardTitle}>Language</Heading3>
          <Row style={{ justifyContent: 'space-around' }}>
            {/* English Button */}
            <TouchableOpacity
              style={[
                styles.themeButton,
                {
                  backgroundColor:
                    profile.language === 'en' ? theme.colors.primary : theme.colors.background,
                  borderColor: theme.colors.primary,
                },
              ]}
              onPress={() => handleLanguageChange('en')}
            >
              <BodyText
                style={{
                  color: profile.language === 'en' ? '#fff' : theme.colors.primary,
                }}
              >
                English
              </BodyText>
            </TouchableOpacity>

            {/* Hindi Button */}
            <TouchableOpacity
              style={[
                styles.themeButton,
                {
                  backgroundColor:
                    profile.language === 'hi' ? theme.colors.primary : theme.colors.background,
                  borderColor: theme.colors.primary,
                },
              ]}
              onPress={() => handleLanguageChange('hi')}
            >
              <BodyText
                style={{
                  color: profile.language === 'hi' ? '#fff' : theme.colors.primary,
                }}
              >
                हिन्दी (Mock)
              </BodyText>
            </TouchableOpacity>
          </Row>
        </Card>

        {/* --- ADD THIS NEW CARD --- */}
        <Card style={styles.card}>
          <Heading3 style={styles.cardTitle}>Accessibility</Heading3>
          <Row style={[styles.detailRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
            <BodyText>Reduce Motion</BodyText>
            <Switch
              value={profile.accessibilityPreferences.reduceMotion}
              onValueChange={value => handleAccessibilityChange('reduceMotion', value)}
              trackColor={{ false: '#767577', true: theme.colors.primary }}
              thumbColor={'#f4f3f4'}
            />
          </Row>
        </Card>

        {/* Security Card */}
        <Card style={styles.card}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Heading3>Security</Heading3>
            <AnimatedButton
              title="Manage 2FA"
              onPress={() => navigation.navigate('Security')}
              style={{ paddingHorizontal: 16, paddingVertical: 6 }}
              textStyle={{ fontSize: 14 }}
            />
          </Row>
        </Card>

        {/* --- ADD THIS NEW CARD --- */}
        <Card style={styles.card}>
          <Heading3 style={styles.cardTitle}>Referral Program</Heading3>
          <BodyText style={{ marginBottom: 12 }}>
            Share your code with friends!
          </BodyText>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <View
              style={[
                styles.referralCodeBox,
                { backgroundColor: theme.colors.background },
              ]}>
              <BodyText style={styles.referralCodeText}>
                {profile.referralCode}
              </BodyText>
            </View>
            <AnimatedButton
              title="Share"
              onPress={handleShareReferral}
              style={{ paddingHorizontal: 16 }}
            />
          </Row>
        </Card>

        {/* Settings Card */}
        <Card style={styles.card}>
          <Heading3 style={styles.cardTitle}>Settings</Heading3>
          <AnimatedButton
            title="Sign Out"
            onPress={handleSignOut}
            style={{ backgroundColor: theme.colors.error }}
          />

          {/* --- ADD THIS NEW BUTTON --- */}
          <AnimatedButton
            title="Export My Data"
            onPress={handleExportData}
            style={{
              marginTop: 12,
              backgroundColor: theme.colors.textSecondary, // A neutral color
            }}
          />

          {/* --- (Your existing "Delete Account" button) --- */}
          <AnimatedButton
            title="Delete Account"
            onPress={handleDeleteAccount}
            loading={isDeleting}
            disabled={isDeleting}
            style={{
              marginTop: 12,
              backgroundColor: theme.colors.error, // Keep it red
              opacity: 0.8, // Make it slightly less prominent
            }}
          />
        </Card>
      </Column>
    );
  };

  return (
    <SafeLayout edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.headerContainer}>
        <Heading1 style={[styles.headerTitle, { color: theme.colors.text }]}>My Profile</Heading1>
      </View>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {renderContent()}
      </ScrollView>
    </SafeLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  column: {
    // Padding removed to avoid double padding with ScrollView
  },
  card: {
    marginVertical: 8,
    padding: 20,
    borderRadius: 20,
  },
  cardTitle: {
    marginBottom: 16,
    fontSize: 20,
    fontWeight: '700',
  },
  detailRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  valueText: {
    fontWeight: '600',
    color: '#555',
    fontSize: 15,
  },

  // Avatar Section
  avatarSection: {
    marginBottom: 24,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 12,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#eee',
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  editAvatarBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  changePhotoText: {
    textAlign: 'center',
    fontWeight: '700',
    fontSize: 14,
  },
  cardDescription: {
    marginBottom: 16,
    color: '#666',
  },
  themeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  themeButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ddd',
    backgroundColor: '#f9f9f9',
    alignItems: 'center',
  },
  themeButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  themeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  themeButtonTextActive: {
    color: '#fff',
    fontWeight: '700',
  },

  // Referral Section
  referralCodeBox: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#ccc',
    marginRight: 12,
  },
  referralCodeText: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 2,
    textAlign: 'center',
  },
});

export default ProfileScreen;
