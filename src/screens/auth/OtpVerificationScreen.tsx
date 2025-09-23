/**
 * OTP Verification Screen - Connects to the existing authSlice
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  StyleSheet,
  Animated,
  Modal,
  View,
  TouchableOpacity,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OtpInput } from 'react-native-otp-entry';

import { useAppDispatch, useAuth } from '../../hooks/redux';
// Correctly import the thunks from your authSlice
import { confirmOtp, authenticateWithPhone, clearError } from '../../store/slices/authSlice';

import { Layout, Column, Row, Card, Center } from '../../components/Layout/Layout';
import { useTheme } from '../../contexts/ThemeContext';
import { AuthStackParamList } from '../../types/navigation';
import EnhancedTypography from '../../components/Typography/EnhancedTypography';
import AnimatedButton from '../../components/Button/AnimatedButton';
import PageTransition from '../../components/Animation/PageTransition';

// Navigation types for this screen
type OtpScreenRouteProp = RouteProp<AuthStackParamList, 'OtpVerification'>;
type OtpScreenNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'OtpVerification'>;

const OtpVerificationScreen: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation<OtpScreenNavigationProp>();
  const route = useRoute<OtpScreenRouteProp>();
  const dispatch = useAppDispatch();

  const { isLoading, isAuthenticated } = useAuth();
  const { formattedPhone, flowType = 'ENTER_OTP' } = route.params;

  const [, setOtp] = useState('');
  const [resendTimer, setResendTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false); // Local loading state for verification
  const [lastVerificationTime, setLastVerificationTime] = useState(0); // Prevent rapid successive calls
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [otpKey, setOtpKey] = useState(0); // Key to reset OTP input

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const verificationInProgress = useRef(false); // Prevent multiple simultaneous verifications
  const resendInProgress = useRef(false); // Prevent multiple simultaneous resend requests

  // Effect for animations and setting up the timer
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    dispatch(clearError());
    startResendTimer();

    return (): void => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [dispatch, fadeAnim]);

  // Effect to navigate away upon successful login
  useEffect(() => {
    if (isAuthenticated) {
      // Reset verification state
      verificationInProgress.current = false;
      setIsVerifying(false);
      // Let AppNavigator handle the transition to main app
      // This will automatically redirect to MainApp based on auth state
      console.log('✅ Authentication successful, AppNavigator will handle redirect');
    }
  }, [isAuthenticated]);

  // Cleanup effect
  useEffect(() => {
    return (): void => {
      verificationInProgress.current = false;
      resendInProgress.current = false;
    };
  }, []);

  const startResendTimer = (): void => {
    setCanResend(false);
    setResendTimer(30);

    intervalRef.current = setInterval(() => {
      setResendTimer(prev => {
        if (prev <= 1) {
          setCanResend(true);
          if (intervalRef.current) clearInterval(intervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleConfirmOtp = async (code: string): Promise<void> => {
    if (code.length !== 6) return;

    // Prevent multiple simultaneous verifications
    if (verificationInProgress.current || isVerifying) {
      console.log('🔄 Verification already in progress, ignoring duplicate call');
      return;
    }

    // Debounce rapid successive calls (minimum 1 second between attempts)
    const now = Date.now();
    if (now - lastVerificationTime < 1000) {
      console.log('🔄 Verification called too quickly, ignoring');
      return;
    }

    verificationInProgress.current = true;
    setIsVerifying(true);
    setLastVerificationTime(now);

    try {
      // Use the flow type from navigation params, but default to CONFIRMATION_REQUIRED for safety
      // The flow type should be determined by the authentication helpers, not hardcoded
      const authFlowType =
        flowType === 'CUSTOM_CHALLENGE' ? 'CUSTOM_CHALLENGE' : 'CONFIRMATION_REQUIRED';

      // Use the 'confirmOtp' thunk from your authSlice with the correct flow type
      await dispatch(
        confirmOtp({
          code,
          phoneNumber: formattedPhone,
          flowType: authFlowType,
        })
      ).unwrap();

      // If confirmation was successful, show success modal for CONFIRMATION_REQUIRED flow
      if (authFlowType === 'CONFIRMATION_REQUIRED') {
        setShowSuccessModal(true);
        // The sign-in OTP will be handled after modal dismissal
      }
    } catch (err: any) {
      console.error('OTP verification failed:', err);
      setOtp(''); // Clear input on error
      Alert.alert('Invalid Code', `The code you entered is incorrect. Please try again.`);
    } finally {
      verificationInProgress.current = false;
      setIsVerifying(false);
    }
  };

  const handleResendCode = async (): Promise<void> => {
    if (!canResend || isVerifying || isLoading) return;

    // Prevent multiple simultaneous resend requests
    if (resendInProgress.current) {
      console.log('🔄 Resend already in progress, ignoring duplicate call');
      return;
    }

    // Debounce resend requests (minimum 5 seconds between resend attempts)
    const now = Date.now();
    if (now - lastVerificationTime < 5000) {
      console.log('🔄 Resend called too quickly, ignoring');
      return;
    }

    // Set flag immediately to prevent any subsequent calls
    resendInProgress.current = true;

    try {
      // For unconfirmed users (which is the case here), we need to resend the confirmation code
      // This is different from confirmed users who would restart the custom auth flow
      console.log('Resending confirmation code for unconfirmed user');
      await dispatch(authenticateWithPhone(formattedPhone)).unwrap();
      setOtp('');
      startResendTimer();
      setLastVerificationTime(now); // Update timestamp for resend as well
      Alert.alert('Code Sent', `A new verification code has been sent to ${formattedPhone}.`);
    } catch (err: any) {
      Alert.alert(
        'Resend Failed',
        err || 'Unable to resend the code. Please try again in a moment.'
      );
    } finally {
      resendInProgress.current = false;
    }
  };

  return (
    <PageTransition type="slideUp" duration={600}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={{ backgroundColor: theme.colors.background }}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
            <Layout padding="xl" style={styles.layout}>
              <Center style={styles.headerCenter}>
                <Ionicons
                  name="phone-portrait"
                  size={64}
                  color={theme.colors.primary}
                  style={styles.icon}
                />
                <EnhancedTypography variant="h2" weight="bold" style={styles.title}>
                  Verify Your Phone
                </EnhancedTypography>
                <EnhancedTypography
                  variant="body1"
                  color="textSecondary"
                  style={styles.subtitle}
                  align="center"
                >
                  We've sent a 6-digit code to
                </EnhancedTypography>
                <Card
                  onPress={() => navigation.goBack()}
                  style={[styles.phoneDisplay, { backgroundColor: theme.colors.surface }]}
                >
                  <Row align="center" gap="xs">
                    <EnhancedTypography variant="h3" color="primary">
                      {formattedPhone}
                    </EnhancedTypography>
                    <EnhancedTypography variant="caption" color="primary">
                      Edit
                    </EnhancedTypography>
                  </Row>
                </Card>
              </Center>

              <Card
                elevation="medium"
                style={[styles.otpCard, { backgroundColor: theme.colors.surface }]}
              >
                <Column gap="lg">
                  <EnhancedTypography
                    variant="h4"
                    color="textSecondary"
                    style={styles.title}
                    align="center"
                  >
                    Enter Verification Code
                  </EnhancedTypography>
                  <OtpInput
                    numberOfDigits={6}
                    focusColor={theme.colors.primary}
                    onTextChange={setOtp}
                    onFilled={handleConfirmOtp}
                    disabled={isVerifying || isLoading}
                    key={otpKey}
                    theme={{
                      pinCodeContainerStyle: {
                        ...styles.pinCodeContainer,
                        backgroundColor: theme.colors.background,
                        borderColor: theme.colors.border,
                      },
                      pinCodeTextStyle: { ...styles.pinCodeText, color: theme.colors.text },
                    }}
                  />

                  {(isVerifying || isLoading) && (
                    <Center style={styles.loadingCenter}>
                      <EnhancedTypography variant="body2" color="textSecondary">
                        Verifying...
                      </EnhancedTypography>
                    </Center>
                  )}

                  <Center style={styles.resendCenter}>
                    {canResend ? (
                      <AnimatedButton
                        title="Resend Code"
                        onPress={handleResendCode}
                        variant="text"
                        size="medium"
                        disabled={isVerifying || isLoading || resendInProgress.current}
                      />
                    ) : (
                      <EnhancedTypography variant="body2" color="textSecondary">
                        Resend code in {resendTimer}s
                      </EnhancedTypography>
                    )}
                  </Center>
                </Column>
              </Card>
            </Layout>
          </Animated.View>
        </ScrollView>

        <Modal visible={showSuccessModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <EnhancedTypography variant="h3" style={styles.modalTitle}>
                Success!
              </EnhancedTypography>
              <EnhancedTypography variant="body1" style={styles.modalMessage}>
                Account confirmed successfully! Please enter the sign-in verification code sent to
                your phone.
              </EnhancedTypography>
              <TouchableOpacity
                style={styles.modalButton}
                onPress={() => {
                  setShowSuccessModal(false);
                  setOtp('');
                  setOtpKey(otpKey + 1);
                  navigation.setParams({ flowType: 'CUSTOM_CHALLENGE' });
                }}
              >
                <EnhancedTypography variant="body2" color="white" style={styles.modalButtonText}>
                  Continue
                </EnhancedTypography>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </PageTransition>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  layout: { flex: 1, justifyContent: 'center' },
  headerCenter: { marginBottom: 48 },
  icon: { marginBottom: 24 },
  title: { textAlign: 'center' },
  subtitle: { textAlign: 'center', lineHeight: 24, marginBottom: 16 },
  phoneDisplay: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  otpCard: { padding: 24, borderRadius: 16 },
  pinCodeContainer: { borderWidth: 2, borderRadius: 12, width: 48, height: 56 },
  pinCodeText: { fontSize: 20 },
  loadingCenter: { marginVertical: 8 },
  resendCenter: { marginTop: 16 },
  resendButton: { paddingHorizontal: 16, paddingVertical: 8 },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  modalMessage: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  modalButton: {
    backgroundColor: '#007AFF',
    padding: 10,
    borderRadius: 5,
  },
  modalButtonText: {
    color: 'white',
    fontSize: 16,
  },
});

export default OtpVerificationScreen;
