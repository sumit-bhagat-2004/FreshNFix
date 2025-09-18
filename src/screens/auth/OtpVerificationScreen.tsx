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
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OtpInput } from 'react-native-otp-entry';

import { useAppDispatch, useAuth } from '../../hooks/redux';
// Correctly import the thunks from your authSlice
import { confirmOtp, authenticateWithPhone, clearError } from '../../store/slices/authSlice';

import { Typography, Heading1, BodyText } from '../../components/Typography/Typography';
import { Layout, Column, Row, Card, Center } from '../../components/Layout/Layout';
import { Spinner } from '../../components/Loading/LoadingComponents';
import { useTheme } from '../../contexts/ThemeContext';
import { AuthStackParamList } from '../../types/navigation';

// Navigation types for this screen
type OtpScreenRouteProp = RouteProp<AuthStackParamList, 'OtpVerification'>;
type OtpScreenNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'OtpVerification'>;

const OtpVerificationScreen: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation<OtpScreenNavigationProp>();
  const route = useRoute<OtpScreenRouteProp>();
  const dispatch = useAppDispatch();

  const { isLoading, isAuthenticated } = useAuth();
  const { formattedPhone } = route.params;

  const [, setOtp] = useState('');
  const [resendTimer, setResendTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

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
      // Let AppNavigator handle the transition to main app
      // This will automatically redirect to MainApp based on auth state
      console.log('✅ Authentication successful, AppNavigator will handle redirect');
    }
  }, [isAuthenticated]);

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

    try {
      // Use the 'confirmOtp' thunk from your authSlice
      await dispatch(
        confirmOtp({
          code,
          phoneNumber: formattedPhone,
          flowType: 'ENTER_OTP',
        })
      ).unwrap();
    } catch (err: any) {
      setOtp(''); // Clear input on error
      Alert.alert('Invalid Code', `The code you entered is incorrect. Please try again.`);
    }
  };

  const handleResendCode = async (): Promise<void> => {
    if (!canResend) return;
    try {
      // To resend, we call 'authenticateWithPhone' again, as defined in your authSlice
      await dispatch(authenticateWithPhone(formattedPhone)).unwrap();
      setOtp('');
      startResendTimer();
      Alert.alert('Code Sent', `A new verification code has been sent to ${formattedPhone}.`);
    } catch (err: any) {
      Alert.alert(
        'Resend Failed',
        err || 'Unable to resend the code. Please try again in a moment.'
      );
    }
  };

  return (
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
              <Typography variant="h1" style={styles.emoji}>
                📲
              </Typography>
              <Heading1 style={styles.title}>Verify Your Phone</Heading1>
              <BodyText style={styles.subtitle} color="textSecondary">
                We've sent a 6-digit code to
              </BodyText>
              <Card
                onPress={() => navigation.goBack()}
                style={[styles.phoneDisplay, { backgroundColor: theme.colors.surface }]}
              >
                <Row align="center" gap="xs">
                  <Typography variant="h3" color="primary">
                    {formattedPhone}
                  </Typography>
                  <Typography variant="caption" color="primary">
                    Edit
                  </Typography>
                </Row>
              </Card>
            </Center>

            <Card
              elevation="medium"
              style={[styles.otpCard, { backgroundColor: theme.colors.surface }]}
            >
              <Column gap="lg">
                <Typography variant="subtitle1" color="textSecondary" style={styles.title}>
                  Enter Verification Code
                </Typography>
                <OtpInput
                  numberOfDigits={6}
                  focusColor={theme.colors.primary}
                  onTextChange={setOtp}
                  onFilled={handleConfirmOtp}
                  theme={{
                    pinCodeContainerStyle: {
                      ...styles.pinCodeContainer,
                      backgroundColor: theme.colors.background,
                      borderColor: theme.colors.border,
                    },
                    pinCodeTextStyle: { ...styles.pinCodeText, color: theme.colors.text },
                  }}
                />

                {isLoading && <Spinner message="Verifying..." />}

                <Center style={styles.resendCenter}>
                  {canResend ? (
                    <Card onPress={handleResendCode} style={styles.resendButton}>
                      <Typography variant="body1" color="primary">
                        Resend Code
                      </Typography>
                    </Card>
                  ) : (
                    <Typography variant="body2" color="textSecondary">
                      Resend code in {resendTimer}s
                    </Typography>
                  )}
                </Center>
              </Column>
            </Card>
          </Layout>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  layout: { flex: 1, justifyContent: 'center' },
  headerCenter: { marginBottom: 48 },
  emoji: { fontSize: 72, marginBottom: 24 },
  title: { textAlign: 'center' },
  subtitle: { textAlign: 'center', lineHeight: 24, marginBottom: 16 },
  phoneDisplay: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  otpCard: { padding: 24, borderRadius: 16 },
  pinCodeContainer: { borderWidth: 2, borderRadius: 12, width: 48, height: 56 },
  pinCodeText: { fontSize: 20 },
  resendCenter: { marginTop: 16 },
  resendButton: { paddingHorizontal: 16, paddingVertical: 8 },
});

export default OtpVerificationScreen;
