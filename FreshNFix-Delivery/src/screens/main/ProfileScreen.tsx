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
  PermissionsAndroid,
  Platform,
} from 'react-native';
import Share from 'react-native-share';
import * as RNFS from 'react-native-fs';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import type { MainTabScreenProps, RootStackParamList } from '../../types/navigation';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  useGetProfileQuery,
  useUpdateProfileMutation,
  useDeleteAccountMutation,
  useUploadImageToS3Mutation,
} from '../../store/apiSlice';
import { launchImageLibrary } from 'react-native-image-picker';
import { RootState } from '../../store/store';
import { signOutUser } from '../../store/slices/authSlice';
import { useTheme } from '../../contexts/ThemeContext';
import { Column, Card, Center, SafeLayout } from '../../components/Layout/Layout';
import { Heading3, Heading2, BodyText } from '../../components/Typography/Typography';
import { Spinner } from '../../components/Loading/LoadingComponents';
import Icon from 'react-native-vector-icons/Ionicons';

// Use the navigation props for this tab screen
export const ProfileScreen = () => {
  const { theme, themeMode, setThemeMode } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const dispatch = useDispatch();

  // 1. Get the userId from our authSlice
  const userId = useSelector((state: RootState) => state.auth.user?.id);
  // Get the phone number from the auth state to display
  const userPhone = useSelector((state: RootState) => state.auth.user?.phoneNumber);

  console.log('ProfileScreen - userPhone:', JSON.stringify(userPhone, null, 2));
  console.log(
    'ProfileScreen - full user:',
    JSON.stringify(useSelector((state: RootState) => state.auth.user), null, 2)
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

  // --- ADD THIS LINE ---
  const [uploadImage, { isLoading: isUploading }] = useUploadImageToS3Mutation();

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
  const handleChoosePhoto = async () => {
    console.log('🖼️ ==================== START handleChoosePhoto ====================');
    console.log('🖼️ handleChoosePhoto called');
    console.log('🖼️ userId:', userId);
    console.log('🖼️ isUploading:', isUploading);
    console.log('🖼️ Platform:', Platform.OS, 'Version:', Platform.Version);
    
    if (!userId) {
      console.error('❌ No userId found');
      Alert.alert('Error', 'User ID not found');
      console.log('🖼️ ==================== END (no userId) ====================');
      return;
    }

    try {
      // Request permissions on Android
      if (Platform.OS === 'android') {
        console.log('🔐 Requesting Android permissions...');
        const androidVersion = Platform.Version;
        console.log('📱 Android version:', androidVersion);
        
        let granted;
        if (androidVersion >= 33) {
          console.log('📱 Using READ_MEDIA_IMAGES permission');
          // Android 13+
          granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
            {
              title: 'Photo Library Permission',
              message: 'FreshNFix needs access to your photos to update your profile picture',
              buttonNeutral: 'Ask Me Later',
              buttonNegative: 'Cancel',
              buttonPositive: 'OK',
            },
          );
        } else {
          console.log('📱 Using READ_EXTERNAL_STORAGE permission');
          // Android 12 and below
          granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
            {
              title: 'Photo Library Permission',
              message: 'FreshNFix needs access to your photos to update your profile picture',
              buttonNeutral: 'Ask Me Later',
              buttonNegative: 'Cancel',
              buttonPositive: 'OK',
            },
          );
        }
        
        console.log('🔐 Permission result:', granted);
        
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          console.log('❌ Permission denied');
          Alert.alert('Permission Denied', 'Photo library permission is required to update your profile picture');
          console.log('🖼️ ==================== END (permission denied) ====================');
          return;
        }
        
        console.log('✅ Permission granted');
      }
      
      console.log('📸 About to call launchImageLibrary...');
      console.log('📸 launchImageLibrary type:', typeof launchImageLibrary);
      
      const response = await launchImageLibrary({ 
        mediaType: 'photo', 
        quality: 0.5,
        includeBase64: false,
      });

      console.log('📸 ✅ Image library response received!');
      console.log('📸 Response keys:', Object.keys(response));
      console.log('📸 Full response:', JSON.stringify(response, null, 2));

      if (response.didCancel) {
        console.log('❌ User cancelled image picker');
        console.log('🖼️ ==================== END (user cancelled) ====================');
        return;
      } 
      
      if (response.errorCode) {
        console.error('❌ ImagePicker Error:', response.errorCode, response.errorMessage);
        Alert.alert('Error', 'ImagePicker Error: ' + response.errorMessage);
        console.log('🖼️ ==================== END (error code) ====================');
        return;
      } 
      
      if (!response.assets || response.assets.length === 0) {
        console.log('❌ No assets found in response');
        Alert.alert('Error', 'No image selected');
        console.log('🖼️ ==================== END (no assets) ====================');
        return;
      }

      const asset = response.assets[0];
      if (!asset || !asset.uri) {
        console.log('❌ No URI in asset');
        Alert.alert('Error', 'Could not get image URI');
        console.log('🖼️ ==================== END (no URI) ====================');
        return;
      }

      let imageUri = asset.uri;

      console.log('✅ Selected image URI:', imageUri);

      // Android file URIs need special handling
      // Remove 'file://' prefix if present
      if (imageUri.startsWith('file://')) {
        console.log('🔧 Removing file:// prefix');
        imageUri = imageUri.substring(7);
      }
      
      console.log('🔧 Cleaned URI:', imageUri);
      console.log('📖 About to read file as base64...');
      
      // 1. Read the image file as base64
      const base64Image = await RNFS.readFile(imageUri, 'base64');
      console.log('✅ Base64 image length:', base64Image.length);

      // 2. Determine file extension from the URI or mime type
      let fileExtension = 'jpg';
      if (asset.fileName) {
        const parts = asset.fileName.split('.');
        if (parts.length > 1) {
          const ext = parts[parts.length - 1];
          if (ext) {
            fileExtension = ext.toLowerCase();
          }
        }
      } else if (asset.type) {
        // Parse from mime type like 'image/jpeg'
        const parts = asset.type.split('/');
        const mimeType = parts[1];
        if (mimeType) {
          fileExtension = mimeType === 'jpeg' ? 'jpg' : mimeType;
        }
      }
      console.log('📝 File extension:', fileExtension);

      // 3. Upload to S3 via Lambda
      console.log('☁️ About to upload to S3...');
      const uploadResult = await uploadImage({
        imageData: base64Image,
        imageType: 'profile',
        fileExtension,
      }).unwrap();

      console.log('✅ Upload result:', uploadResult);

      if (uploadResult.success && uploadResult.imageUrl) {
        console.log('💾 Updating profile with image URL:', uploadResult.imageUrl);
        // 4. Update profile with the real S3 URL
        await updateProfile({
          userId,
          profile: {
            profileImageUrl: uploadResult.imageUrl,
          },
        }).unwrap();

        console.log('🎉 Profile picture updated successfully!');
        Alert.alert('Success', 'Profile picture updated!');
        console.log('🖼️ ==================== END (success) ====================');
      } else {
        console.error('❌ Upload failed:', uploadResult);
        Alert.alert('Error', uploadResult.message || 'Could not upload image');
        console.log('🖼️ ==================== END (upload failed) ====================');
      }
    } catch (err: any) {
      console.error('💥 ==================== ERROR ====================');
      console.error('💥 Caught error:', err);
      console.error('💥 Error name:', err?.name);
      console.error('💥 Error message:', err?.message);
      console.error('💥 Error stack:', err?.stack);
      console.error('💥 Full error details:', JSON.stringify(err, null, 2));
      console.error('💥 ================================================');
      const errorMessage = err?.data?.message || err?.message || 'Could not upload profile picture.';
      Alert.alert('Error', errorMessage);
    }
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
        {/* Profile Header Card */}
        <Card style={styles.profileHeaderCard}>
          <Center style={styles.avatarSection}>
            <TouchableOpacity 
              onPress={handleChoosePhoto}
              activeOpacity={0.8}
              disabled={isUploading}
            >
              <View style={styles.avatarWrapper}>
                {isUploading ? (
                  <View style={[styles.avatar, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f0f0' }]}>
                    <Spinner />
                  </View>
                ) : (
                  <Image
                    source={
                      profile.profileImageUrl
                        ? { uri: profile.profileImageUrl }
                        : { uri: 'https://via.placeholder.com/120x120/cccccc/666666?text=No+Photo' }
                    }
                    style={styles.avatar}
                  />
                )}
                <View style={[styles.editAvatarBadge, { backgroundColor: theme.colors.primary }]}>
                  <Icon name="camera" size={18} color="#fff" />
                </View>
              </View>
            </TouchableOpacity>
          </Center>

          <View style={styles.profileNameSection}>
            <Heading2 style={[styles.profileName, { color: theme.colors.text }]}>
              {profile.name || 'Guest User'}
            </Heading2>
            <BodyText style={[styles.profilePhone, { color: theme.colors.textSecondary }]}>
              {userPhone?.e164Format || userPhone?.nationalNumber || profile.email || 'No contact info'}
            </BodyText>
          </View>

          <TouchableOpacity
            style={[styles.editProfileButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => navigation.navigate('EditProfile')}
            activeOpacity={0.8}
          >
            <Icon name="create-outline" size={18} color="#fff" />
            <Text style={styles.editProfileText}>Edit Profile</Text>
          </TouchableOpacity>
        </Card>

        {/* Quick Actions Grid */}
        <View style={styles.quickActionsGrid}>
          <TouchableOpacity
            style={[styles.quickActionCard, { backgroundColor: theme.colors.surface }]}
            onPress={() => navigation.navigate('AddressManagement')}
            activeOpacity={0.7}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: '#4CAF50' + '20' }]}>
              <Icon name="location" size={24} color="#4CAF50" />
            </View>
            <BodyText style={[styles.quickActionText, { color: theme.colors.text }]}>
              Addresses
            </BodyText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickActionCard, { backgroundColor: theme.colors.surface }]}
            onPress={() => navigation.navigate('PaymentManagement')}
            activeOpacity={0.7}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: '#2196F3' + '20' }]}>
              <Icon name="card" size={24} color="#2196F3" />
            </View>
            <BodyText style={[styles.quickActionText, { color: theme.colors.text }]}>
              Payments
            </BodyText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickActionCard, { backgroundColor: theme.colors.surface }]}
            onPress={() => navigation.navigate('Security')}
            activeOpacity={0.7}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: '#FF9800' + '20' }]}>
              <Icon name="shield-checkmark" size={24} color="#FF9800" />
            </View>
            <BodyText style={[styles.quickActionText, { color: theme.colors.text }]}>
              Security
            </BodyText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickActionCard, { backgroundColor: theme.colors.surface }]}
            onPress={() => navigation.navigate('HelpSupport')}
            activeOpacity={0.7}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: '#9C27B0' + '20' }]}>
              <Icon name="help-circle" size={24} color="#9C27B0" />
            </View>
            <BodyText style={[styles.quickActionText, { color: theme.colors.text }]}>
              Help
            </BodyText>
          </TouchableOpacity>
        </View>

        {/* Preferences Section */}
        <View style={styles.sectionHeader}>
          <Heading3 style={[styles.sectionHeaderText, { color: theme.colors.text }]}>
            Preferences
          </Heading3>
        </View>
        {/* Preferences Section */}
        <View style={styles.sectionHeader}>
          <Heading3 style={[styles.sectionHeaderText, { color: theme.colors.text }]}>
            Preferences
          </Heading3>
        </View>

        {/* Notification Preferences Card */}
        <Card style={styles.card}>
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Icon name="notifications" size={22} color={theme.colors.primary} />
              <BodyText style={[styles.settingLabel, { color: theme.colors.text }]}>
                Promotional Emails
              </BodyText>
            </View>
            <Switch
              value={profile.notificationPreferences.promotionalEmails}
              onValueChange={value => handleNotificationChange('promotionalEmails', value)}
              trackColor={{ false: '#d0d0d0', true: theme.colors.primary + '80' }}
              thumbColor={profile.notificationPreferences.promotionalEmails ? theme.colors.primary : '#f4f3f4'}
            />
          </View>

          <View style={[styles.settingItem, { borderBottomWidth: 0 }]}>
            <View style={styles.settingLeft}>
              <Icon name="mail" size={22} color={theme.colors.primary} />
              <BodyText style={[styles.settingLabel, { color: theme.colors.text }]}>
                Order Updates
              </BodyText>
            </View>
            <Switch
              value={profile.notificationPreferences.orderUpdates}
              onValueChange={value => handleNotificationChange('orderUpdates', value)}
              trackColor={{ false: '#d0d0d0', true: theme.colors.primary + '80' }}
              thumbColor={profile.notificationPreferences.orderUpdates ? theme.colors.primary : '#f4f3f4'}
            />
          </View>
        </Card>

        {/* App Theme Card */}
        <Card style={styles.card}>
          <View style={styles.settingHeaderRow}>
            <Icon name="color-palette" size={22} color={theme.colors.primary} />
            <BodyText style={[styles.settingHeaderLabel, { color: theme.colors.text }]}>
              App Theme
            </BodyText>
          </View>
          <View style={styles.themeContainer}>
            <TouchableOpacity
              style={[
                styles.themeButton,
                themeMode === 'light' && [styles.themeButtonActive, { backgroundColor: theme.colors.primary }],
                { borderColor: themeMode === 'light' ? theme.colors.primary : '#ddd' }
              ]}
              onPress={() => setThemeMode('light')}
            >
              <Icon
                name="sunny"
                size={20}
                color={themeMode === 'light' ? '#fff' : '#666'}
              />
              <Text
                style={[
                  styles.themeButtonText,
                  themeMode === 'light' && styles.themeButtonTextActive,
                  { color: themeMode === 'light' ? '#fff' : theme.colors.text }
                ]}
              >
                Light
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.themeButton,
                themeMode === 'dark' && [styles.themeButtonActive, { backgroundColor: theme.colors.primary }],
                { borderColor: themeMode === 'dark' ? theme.colors.primary : '#ddd' }
              ]}
              onPress={() => setThemeMode('dark')}
            >
              <Icon
                name="moon"
                size={20}
                color={themeMode === 'dark' ? '#fff' : '#666'}
              />
              <Text
                style={[
                  styles.themeButtonText,
                  themeMode === 'dark' && styles.themeButtonTextActive,
                  { color: themeMode === 'dark' ? '#fff' : theme.colors.text }
                ]}
              >
                Dark
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.themeButton,
                themeMode === 'system' && [styles.themeButtonActive, { backgroundColor: theme.colors.primary }],
                { borderColor: themeMode === 'system' ? theme.colors.primary : '#ddd' }
              ]}
              onPress={() => setThemeMode('system')}
            >
              <Icon
                name="phone-portrait"
                size={20}
                color={themeMode === 'system' ? '#fff' : '#666'}
              />
              <Text
                style={[
                  styles.themeButtonText,
                  themeMode === 'system' && styles.themeButtonTextActive,
                  { color: themeMode === 'system' ? '#fff' : theme.colors.text }
                ]}
              >
                Auto
              </Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Language Card */}
        <Card style={styles.card}>
          <View style={styles.settingHeaderRow}>
            <Icon name="language" size={22} color={theme.colors.primary} />
            <BodyText style={[styles.settingHeaderLabel, { color: theme.colors.text }]}>
              Language
            </BodyText>
          </View>
          <View style={styles.languageContainer}>
            <TouchableOpacity
              style={[
                styles.languageButton,
                profile.language === 'en' && [styles.languageButtonActive, { backgroundColor: theme.colors.primary }],
                { borderColor: profile.language === 'en' ? theme.colors.primary : '#ddd' }
              ]}
              onPress={() => handleLanguageChange('en')}
            >
              <BodyText style={[
                styles.languageButtonText,
                { color: profile.language === 'en' ? '#fff' : theme.colors.text }
              ]}>
                English
              </BodyText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.languageButton,
                profile.language === 'hi' && [styles.languageButtonActive, { backgroundColor: theme.colors.primary }],
                { borderColor: profile.language === 'hi' ? theme.colors.primary : '#ddd' }
              ]}
              onPress={() => handleLanguageChange('hi')}
            >
              <BodyText style={[
                styles.languageButtonText,
                { color: profile.language === 'hi' ? '#fff' : theme.colors.text }
              ]}>
                हिन्दी
              </BodyText>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Accessibility Card */}
        <Card style={styles.card}>
          <View style={[styles.settingItem, { borderBottomWidth: 0 }]}>
            <View style={styles.settingLeft}>
              <Icon name="accessibility" size={22} color={theme.colors.primary} />
              <BodyText style={[styles.settingLabel, { color: theme.colors.text }]}>
                Reduce Motion
              </BodyText>
            </View>
            <Switch
              value={profile.accessibilityPreferences.reduceMotion}
              onValueChange={value => handleAccessibilityChange('reduceMotion', value)}
              trackColor={{ false: '#d0d0d0', true: theme.colors.primary + '80' }}
              thumbColor={profile.accessibilityPreferences.reduceMotion ? theme.colors.primary : '#f4f3f4'}
            />
          </View>
        </Card>

        {/* More Section */}
        <View style={styles.sectionHeader}>
          <Heading3 style={[styles.sectionHeaderText, { color: theme.colors.text }]}>
            More
          </Heading3>
        </View>
        {/* More Section */}
        <View style={styles.sectionHeader}>
          <Heading3 style={[styles.sectionHeaderText, { color: theme.colors.text }]}>
            More
          </Heading3>
        </View>

        {/* Referral Program Card */}
        <Card style={styles.card}>
          <View style={styles.referralCard}>
            <View style={styles.referralLeft}>
              <Icon name="gift" size={24} color={theme.colors.primary} />
              <View style={styles.referralInfo}>
                <BodyText style={[styles.referralTitle, { color: theme.colors.text }]}>
                  Referral Program
                </BodyText>
                <BodyText style={[styles.referralSubtitle, { color: theme.colors.textSecondary }]}>
                  Your code: <Text style={[styles.referralCode, { color: theme.colors.primary }]}>{profile.referralCode}</Text>
                </BodyText>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.iconButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleShareReferral}
              activeOpacity={0.7}
            >
              <Icon name="share-social" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </Card>

        {/* Account Actions */}
        <Card style={styles.card}>
          <TouchableOpacity
            style={styles.actionItem}
            onPress={handleExportData}
            activeOpacity={0.7}
          >
            <View style={styles.actionLeft}>
              <Icon name="download" size={22} color={theme.colors.primary} />
              <BodyText style={[styles.actionLabel, { color: theme.colors.text }]}>
                Export My Data
              </BodyText>
            </View>
            <Icon name="chevron-forward" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionItem, { borderBottomWidth: 0 }]}
            onPress={handleSignOut}
            activeOpacity={0.7}
          >
            <View style={styles.actionLeft}>
              <Icon name="log-out" size={22} color="#FF5722" />
              <BodyText style={[styles.actionLabel, { color: '#FF5722' }]}>
                Sign Out
              </BodyText>
            </View>
            <Icon name="chevron-forward" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </Card>

        {/* Danger Zone */}
        <Card style={[styles.card, styles.dangerCard]}>
          <TouchableOpacity
            style={[styles.actionItem, { borderBottomWidth: 0 }]}
            onPress={handleDeleteAccount}
            activeOpacity={0.7}
            disabled={isDeleting}
          >
            <View style={styles.actionLeft}>
              <Icon name="trash" size={22} color="#D32F2F" />
              <BodyText style={[styles.actionLabel, { color: '#D32F2F' }]}>
                {isDeleting ? 'Deleting Account...' : 'Delete Account'}
              </BodyText>
            </View>
            {isDeleting ? (
              <Spinner />
            ) : (
              <Icon name="chevron-forward" size={20} color="#D32F2F" />
            )}
          </TouchableOpacity>
        </Card>
      </Column>
    );
  };

  return (
    <SafeLayout edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.colors.background }]}>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
  },
  
  // Profile Header Card Styles
  profileHeaderCard: {
    marginBottom: 16,
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  avatarSection: {
    marginBottom: 20,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f0f0f0',
    borderWidth: 4,
    borderColor: '#fff',
  },
  editAvatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  profileNameSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  profileName: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  profilePhone: {
    fontSize: 14,
    fontWeight: '500',
  },
  editProfileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 20,
    gap: 6,
  },
  editProfileText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },

  // Quick Actions Grid
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
    gap: 12,
  },
  quickActionCard: {
    flex: 1,
    minWidth: '47%',
    maxWidth: '48%',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  quickActionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '600',
  },

  // Section Headers
  sectionHeader: {
    paddingHorizontal: 4,
    marginTop: 8,
    marginBottom: 12,
  },
  sectionHeaderText: {
    fontSize: 18,
    fontWeight: '700',
  },

  // Card Styles
  card: {
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },

  // Setting Items
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  settingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10,
  },
  settingHeaderLabel: {
    fontSize: 16,
    fontWeight: '600',
  },

  // Theme Styles
  themeContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  themeButton: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 2,
    backgroundColor: '#fafafa',
    gap: 6,
  },
  themeButtonActive: {
    borderWidth: 2,
  },
  themeButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  themeButtonTextActive: {
    fontWeight: '700',
  },

  // Language Styles
  languageContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  languageButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    backgroundColor: '#fafafa',
  },
  languageButtonActive: {
    borderWidth: 2,
  },
  languageButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },

  // Referral Styles
  referralCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  referralLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  referralInfo: {
    flex: 1,
  },
  referralTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  referralSubtitle: {
    fontSize: 13,
  },
  referralCode: {
    fontWeight: '700',
    letterSpacing: 1,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },

  // Action Items
  actionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  actionLabel: {
    fontSize: 15,
    fontWeight: '600',
  },

  // Danger Zone
  dangerCard: {
    borderWidth: 1,
    borderColor: '#FFEBEE',
    backgroundColor: '#FFEBEE',
  },
});

export default ProfileScreen;
