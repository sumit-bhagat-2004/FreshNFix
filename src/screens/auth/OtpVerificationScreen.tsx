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
                <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.primary + '25',
                      shadowColor: theme.colors.primary,
                    },
                  ]}
                >
                  <Ionicons name="shield-checkmark-outline" size={52} color={theme.colors.primary} />
                </View>
                <EnhancedTypography variant="h2" weight="bold" style={styles.title}>
                  Verify Your Number
                </EnhancedTypography>
                <EnhancedTypography
                  variant="body1"
                  color="textSecondary"
                  style={styles.subtitle}
                  align="center"
                >
                  Enter the 6-digit code sent to
                </EnhancedTypography>
                <Card
                  onPress={() => navigation.goBack()}
                  style={[styles.phoneDisplay, { backgroundColor: theme.colors.surface }]}
                >
                  <Row align="center" gap="sm" justify="center">
                    <EnhancedTypography variant="h4" color="primary" weight="semibold">
                      {formattedPhone}
                    </EnhancedTypography>
                    <Ionicons name="create-outline" size={18} color={theme.colors.primary} />
                  </Row>
                </Card>
              </Center>

              <Card
                elevation="medium"
                style={[
                  styles.otpCard,
                  {
                    backgroundColor: theme.colors.surface,
                    borderWidth: 1.5,
                    borderColor: theme.colors.primary + '12',
                  },
                ]}
              >
                <Column gap="lg" align="center">
                  <EnhancedTypography
                    variant="h4"
                    color="textSecondary"
                    style={styles.otpTitle}
                    align="center"
                    weight="semibold"
                  >
                    Enter Verification Code
                  </EnhancedTypography>
                  <Center>
                    <OtpInput
                      numberOfDigits={6}
                      focusColor={theme.colors.primary}
                      onTextChange={setOtp}
                      onFilled={handleConfirmOtp}
                      disabled={isVerifying || isLoading}
                      key={otpKey}
                      autoFocus
                      theme={{
                        pinCodeContainerStyle: {
                          ...styles.pinCodeContainer,
                          backgroundColor: theme.colors.background,
                          borderColor: theme.colors.border,
                        },
                        pinCodeTextStyle: { ...styles.pinCodeText, color: theme.colors.text },
                      }}
                    />
                  </Center>

                  {(isVerifying || isLoading) && (
                    <Center style={styles.loadingCenter}>
                      <EnhancedTypography variant="body2" color="textSecondary">
                        Verifying...
                      </EnhancedTypography>
                    </Center>
                  )}

                  <Center style={styles.resendCenter}>
                    {canResend ? (
                      <TouchableOpacity 
                        onPress={handleResendCode}
                        disabled={isVerifying || isLoading || resendInProgress.current}
                        style={[styles.resendButton, { opacity: (isVerifying || isLoading) ? 0.5 : 1 }]}
                      >
                        <Row align="center" gap="xs" justify="center">
                          <Ionicons name="refresh-outline" size={18} color={theme.colors.primary} />
                          <EnhancedTypography variant="body2" color="primary" weight="semibold">
                            Resend Code
                          </EnhancedTypography>
                        </Row>
                      </TouchableOpacity>
                    ) : (
                      <Row align="center" gap="xs">
                        <Ionicons name="time-outline" size={16} color={theme.colors.textSecondary} />
                        <EnhancedTypography variant="body2" color="textSecondary">
                          Resend in {resendTimer}s
                        </EnhancedTypography>
                      </Row>
                    )}
                  </Center>
                </Column>
              </Card>
            </Layout>
          </Animated.View>
        </ScrollView>

        <Modal visible={showSuccessModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
              <View style={[styles.successIconContainer, { backgroundColor: theme.colors.success + '20' }]}>
                <Ionicons name="checkmark-circle" size={64} color={theme.colors.success} />
              </View>
              <EnhancedTypography variant="h3" style={styles.modalTitle}>
                Success!
              </EnhancedTypography>
              <EnhancedTypography variant="body1" style={styles.modalMessage} color="textSecondary" align="center">
                Account confirmed successfully! Please enter the sign-in verification code sent to
                your phone.
              </EnhancedTypography>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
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
  headerCenter: { marginBottom: 36 },
  iconContainer: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 28,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  title: { 
    textAlign: 'center', 
    marginBottom: 12,
    fontSize: 30,
    fontWeight: '700',
  },
  otpTitle: {
    textAlign: 'center',
    marginBottom: 8,
    fontSize: 18,
  },
  subtitle: { 
    textAlign: 'center', 
    lineHeight: 24, 
    marginBottom: 12,
    fontSize: 15,
  },
  phoneDisplay: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    marginTop: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  otpCard: {
    padding: 16,
    borderRadius: 24,
    marginTop: 12,
  },
  pinCodeContainer: {
    borderWidth: 2,
    borderRadius: 10,
    width: 44,
    height: 56,
    marginHorizontal: 3,
  },
  pinCodeText: {
    fontSize: 20,
    fontWeight: '700',
  },
  loadingCenter: { marginVertical: 12 },
  resendCenter: { marginTop: 24 },
  resendButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '85%',
    maxWidth: 400,
    padding: 32,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  successIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
  },
  modalButton: {
    width: '100%',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default OtpVerificationScreen;
