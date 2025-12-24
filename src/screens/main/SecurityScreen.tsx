import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Alert, TextInput, Switch, ScrollView } from 'react-native';
import {
  fetchUserAttributes,
  setUpTOTP,
  verifyTOTPSetup,
  updateMFAPreference,
} from 'aws-amplify/auth';
import QRCode from 'react-native-qrcode-svg';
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
      const attributes = await fetchUserAttributes();
      // 'mfa_enabled' is a standard Cognito attribute
      if (attributes.mfa_enabled === 'true') {
        setMfaEnabled(true);
      } else {
        setMfaEnabled(false);
      }
    } catch (err) {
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

  // --- RENDER FUNCTIONS ---

  // Shows the QR code and verification input
  const renderSetupView = () => (
    <Card style={styles.card}>
      <Heading3 style={styles.cardTitle}>Set Up Authenticator</Heading3>
      <BodyText style={styles.instructions}>
        1. Open your authenticator app (e.g., Google Authenticator).
      </BodyText>
      <BodyText style={styles.instructions}>
        2. Scan this QR code.
      </BodyText>
      <Center style={styles.qrContainer}>
        {totpSecretCode ? (
          <QRCode
            value={`otpauth://totp/FreshNFix?secret=${totpSecretCode}`}
            size={220}
          />
        ) : (
          <Spinner />
        )}
      </Center>
      <BodyText style={styles.instructions}>
        3. Enter the 6-digit code from your app below.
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
        style={{ marginTop: 16 }}
      />
    </Card>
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
    <Column
      style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {isLoading ? (
        <Center>
          <Spinner />
        </Center>
      ) : isSettingUp ? (
        renderSetupView() // Show setup
      ) : (
        // --- MODIFIED: Wrap status view in a ScrollView and add new card ---
        <ScrollView>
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
  cardTitle: {
    marginBottom: 16,
  },
  instructions: {
    marginBottom: 12,
    fontSize: 16,
    lineHeight: 22,
  },
  qrContainer: {
    marginVertical: 24,
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 8,
    alignSelf: 'center',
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

  // --- ADD THIS NEW STYLE ---
  toggleRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
});

export default SecurityScreen;