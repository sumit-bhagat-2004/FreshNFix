import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Alert, TextInput, Switch, ScrollView, Clipboard, TouchableOpacity } from 'react-native';
import {
  fetchUserAttributes,
  setUpTOTP,
  verifyTOTPSetup,
  updateMFAPreference,
  fetchMFAPreference,
} from 'aws-amplify/auth';
import QRCode from 'react-native-qrcode-svg';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../contexts/ThemeContext';
import { Column, Card, Center, Row } from '../../components/Layout/Layout';
import {
  Heading3,
  BodyText,
} from '../../components/Typography/Typography';
import { Spinner } from '../../components/Loading/LoadingComponents';
import AnimatedButton from '../../components/Button/AnimatedButton';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../store/store';
import {
  selectBiometricPaymentEnabled,
  setBiometricPaymentEnabled,
} from '../../store/slices/paymentSlice';

// --- Main Security Screen ---
export const SecurityScreen = () => {
  const { theme } = useTheme();
  const navigation = useNavigation();

  // --- ADD THESE LINES ---
  const dispatch = useDispatch();
  const isBiometricEnabled = useSelector(selectBiometricPaymentEnabled);

  const handleBiometricToggle = (value: boolean) => {
    dispatch(setBiometricPaymentEnabled(value));
  };
  // --- END OF NEW LINES ---

  // Loading state for the whole screen
  const [isLoading, setIsLoading] = useState(true);
  // Is 2FA already enabled?
  const [mfaEnabled, setMfaEnabled] = useState(false);
  // Are we in the setup process? (showing QR code)
  const [isSettingUp, setIsSettingUp] = useState(false);
  // The secret key from Cognito to generate the QR code
  const [totpSecretCode, setTotpSecretCode] = useState<string | null>(null);
  // The 6-digit code from the user's app
  const [verificationCode, setVerificationCode] = useState('');
  // Loading state for the "Verify" button
  const [isVerifying, setIsVerifying] = useState(false);

  // 1. Check the user's current 2FA status when the screen loads
  const checkMfaStatus = async () => {
    try {
      setIsLoading(true);
      // Use fetchMFAPreference to check if TOTP is enabled
      const mfaPreference = await fetchMFAPreference();
      console.log('MFA Preference:', mfaPreference);
      
      // Check if TOTP is enabled and preferred
      if (mfaPreference.enabled?.includes('TOTP') || mfaPreference.preferred === 'TOTP') {
        setMfaEnabled(true);
      } else {
        setMfaEnabled(false);
      }
    } catch (err) {
      console.error('Error fetching MFA status:', err);
      Alert.alert('Error', 'Could not fetch your security settings.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkMfaStatus();
  }, []);

  // 2. Called when the user presses "Enable 2FA"
  const handleSetup = async () => {
    setIsLoading(true);
    try {
      // This call to Cognito generates the secret key
      const secret = await setUpTOTP();
      setTotpSecretCode(secret.sharedSecret);
      setIsSettingUp(true); // Show the QR code view
    } catch (err) {
      Alert.alert('Error', 'Could not start 2FA setup. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Called when the user presses "Verify & Enable"
  const handleVerify = async () => {
    if (verificationCode.length !== 6) {
      Alert.alert('Error', 'Please enter a 6-digit code.');
      return;
    }
    setIsVerifying(true);
    try {
      // This call sends the 6-digit code to Cognito
      await verifyTOTPSetup({ code: verificationCode });

      // If verifyTOTPSetup succeeds, we MUST set 2FA as the "preferred" method
      await updateMFAPreference({ totp: 'PREFERRED' });

      Alert.alert('Success!', 'Two-Factor Authentication (2FA) is now enabled.');
      setMfaEnabled(true);
      setIsSettingUp(false);
      setTotpSecretCode(null);
    } catch (err) {
      Alert.alert('Verification Failed', 'The code is incorrect. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  // 4. Called to disable 2FA (if it's on)
  const handleDisable = async () => {
    setIsLoading(true);
    try {
      // We disable it by setting 'phone_number' (our 1st factor) as preferred
      await updateMFAPreference({ totp: 'NOT_PREFERRED' });
      Alert.alert('Success', 'Two-Factor Authentication has been disabled.');
      setMfaEnabled(false);
    } catch (err) {
       Alert.alert('Error', 'Could not disable 2FA. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // 5. Copy secret code to clipboard
  const handleCopyCode = () => {
    if (totpSecretCode) {
      Clipboard.setString(totpSecretCode);
      Alert.alert('Copied!', 'Secret code copied to clipboard.');
    }
  };

  // --- RENDER FUNCTIONS ---

  // Shows the QR code and verification input
  const renderSetupView = () => (
    <ScrollView 
      style={styles.scrollView}
      contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
      showsVerticalScrollIndicator={true}
    >
      <Card style={styles.card}>
        <Heading3 style={styles.cardTitle}>Set Up Authenticator</Heading3>
        <BodyText style={styles.instructions}>
          1. Open your authenticator app (e.g., Google Authenticator, Microsoft Authenticator, Authy).
        </BodyText>
        <BodyText style={styles.instructions}>
          2. Choose one of the following methods:
        </BodyText>

        {/* QR Code Section */}
        <BodyText style={[styles.instructions, { fontWeight: 'bold', marginTop: 12 }]}>
          Option A: Scan QR Code
        </BodyText>
        <Center style={styles.qrContainer}>
          {totpSecretCode ? (
            <QRCode
              value={`otpauth://totp/FreshNFix?secret=${totpSecretCode}&issuer=FreshNFix`}
              size={220}
            />
          ) : (
            <Spinner />
          )}
        </Center>

        {/* Manual Entry Section */}
        <BodyText style={[styles.instructions, { fontWeight: 'bold', marginTop: 16 }]}>
          Option B: Manual Entry
        </BodyText>
        <BodyText style={styles.instructions}>
          Enter this code in your authenticator app:
        </BodyText>
        {totpSecretCode && (
          <>
            <View style={[styles.secretCodeContainer, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <BodyText 
                selectable={true}
                style={[styles.secretCodeText, { color: theme.colors.primary }]}
              >
                {totpSecretCode.match(/.{1,4}/g)?.join(' ') || totpSecretCode}
              </BodyText>
            </View>
            <TouchableOpacity 
              style={[styles.copyButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleCopyCode}
              activeOpacity={0.7}
            >
              <Ionicons name="copy-outline" size={20} color="white" />
              <BodyText style={styles.copyButtonText}>Copy Code</BodyText>
            </TouchableOpacity>
          </>
        )}
        <BodyText style={[styles.instructions, { fontSize: 14, color: theme.colors.textSecondary, marginTop: 12 }]}>
          Account: FreshNFix
        </BodyText>
        <BodyText style={[styles.instructions, { fontSize: 14, color: theme.colors.textSecondary, marginTop: 4 }]}>
          Type: Time-based (TOTP)
        </BodyText>

        <BodyText style={[styles.instructions, { marginTop: 20 }]}>
          3. Enter the 6-digit code from your app below:
        </BodyText>

        <TextInput
          style={[
            styles.textInput,
            {
              borderColor: theme.colors.border,
              color: theme.colors.text,
              backgroundColor: theme.colors.background,
            },
          ]}
          placeholder="123456"
          placeholderTextColor={theme.colors.textSecondary}
          keyboardType="number-pad"
          maxLength={6}
          value={verificationCode}
          onChangeText={setVerificationCode}
        />
        <AnimatedButton
          title="Verify & Enable"
          onPress={handleVerify}
          loading={isVerifying}
          disabled={isVerifying}
          style={{ marginTop: 16, marginBottom: 8 }}
        />
      </Card>
    </ScrollView>
  );

  // Shows the current status of 2FA
  const renderStatusView = () => (
    <Card style={styles.card}>
      <Heading3 style={styles.cardTitle}>Two-Factor Authentication (2FA)</Heading3>
      {mfaEnabled ? (
        <>
          <BodyText style={styles.instructions}>
            Status: <BodyText style={{color: theme.colors.primary, fontWeight: 'bold'}}>Enabled</BodyText>
          </BodyText>
          <BodyText style={styles.instructions}>
            Your account is secured with an authenticator app.
          </BodyText>
          <AnimatedButton
            title="Disable 2FA"
            onPress={handleDisable}
            style={{ marginTop: 16, backgroundColor: theme.colors.error }}
          />
        </>
      ) : (
        <>
          <BodyText style={styles.instructions}>
            Status: <BodyText style={{color: theme.colors.error, fontWeight: 'bold'}}>Disabled</BodyText>
          </BodyText>
          <BodyText style={styles.instructions}>
            Add an extra layer of security to your account.
          </BodyText>
          <AnimatedButton
            title="Enable 2FA"
            onPress={handleSetup}
            style={{ marginTop: 16 }}
          />
        </>
      )}
    </Card>
  );

  // --- MAIN RENDER ---
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {isLoading ? (
        <Center style={{ flex: 1 }}>
          <Spinner />
        </Center>
      ) : isSettingUp ? (
        renderSetupView() // Show setup - already has ScrollView
      ) : (
        // --- MODIFIED: Wrap status view in a ScrollView and add new card ---
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          {/* 2FA Status Card */}
          {renderStatusView()}

          {/* --- ADD THIS NEW CARD --- */}
          <Card style={styles.card}>
            <Heading3 style={styles.cardTitle}>Biometric Payments</Heading3>
            <Row style={styles.toggleRow}>
              <BodyText style={{ flex: 1, marginRight: 8 }}>
                Secure payments with Face ID / Fingerprint
              </BodyText>
              <Switch
                value={isBiometricEnabled}
                onValueChange={handleBiometricToggle}
                trackColor={{ false: '#767577', true: theme.colors.primary }}
                thumbColor={'#f4f3f4'}
              />
            </Row>
          </Card>
        </ScrollView>
      )}
    </View>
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
    padding: 16,
    paddingBottom: 24,
  },
  card: {
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: {
    marginBottom: 16,
  },
  instructions: {
    marginBottom: 12,
    fontSize: 16,
    lineHeight: 22,
  },
  qrContainer: {
    marginVertical: 16,
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 8,
    alignSelf: 'center',
  },
  secretCodeContainer: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    marginVertical: 8,
  },
  secretCodeText: {
    fontSize: 16,
    fontFamily: 'monospace',
    textAlign: 'center',
    letterSpacing: 2,
    fontWeight: 'bold',
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginTop: 8,
    marginBottom: 8,
  },
  copyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 18,
    textAlign: 'center',
    letterSpacing: 8,
  },
  toggleRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
});

export default SecurityScreen;