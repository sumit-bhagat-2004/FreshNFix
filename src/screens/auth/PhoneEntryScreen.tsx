/**
 * Phone Entry Screen - Beautiful phone number input for OTP authentication
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  StyleSheet,
  Animated,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import PhoneInput from 'react-native-phone-number-input';
import { isValidPhoneNumber } from 'libphonenumber-js';
import { useAppDispatch, useAuth, usePhoneAuth, useIsAuthenticated } from '../../hooks/redux';
import { authenticateWithPhone, clearError, setAuthStep } from '../../store/slices/authSlice';
import { Layout, Column, Card, Center } from '../../components/Layout/Layout';
import { useTheme } from '../../contexts/ThemeContext';
import { AuthStackParamList } from '../../types/navigation';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthResult } from '../../utils/industryAuthHelpers';
import EnhancedTypography from '../../components/Typography/EnhancedTypography';
import AnimatedButton from '../../components/Button/AnimatedButton';
import PageTransition from '../../components/Animation/PageTransition';

type PhoneEntryNavigationProp = NativeStackScreenProps<AuthStackParamList, 'PhoneEntry'>;

const PhoneEntryScreen: React.FC<PhoneEntryNavigationProp> = ({ navigation }) => {
  const { theme } = useTheme();
  const dispatch = useAppDispatch();
  const { isLoading, error } = useAuth();
  const phoneAuthState = usePhoneAuth();
  const isAuthenticated = useIsAuthenticated();

  const [phoneNumber, setPhoneNumber] = useState('');
  const [formattedPhone, setFormattedPhone] = useState('');
  const [isValidPhone, setIsValidPhone] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [message, setMessage] = useState('');

  const phoneInputRef = useRef<PhoneInput>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const authInProgress = useRef(false); // Simple protection against double calls

  const styles = React.useMemo(
    () =>
      StyleSheet.create({
        keyboardAvoidingView: {
          flex: 1,
        },
        scrollView: {
          flex: 1,
        },
        scrollViewContent: {
          flexGrow: 1,
        },
        animatedView: {
          flex: 1,
        },
        layout: {
          flex: 1,
          justifyContent: 'center',
        },
        center: {
          marginBottom: 48,
        },
        iconContainer: {
          width: 110,
          height: 110,
          borderRadius: 55,
          borderWidth: 2,
          borderColor: `${theme.colors.primary}25`,
          backgroundColor: theme.colors.surface,
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: 28,
          shadowColor: theme.colors.primary,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.15,
          shadowRadius: 16,
          elevation: 8,
        },
        icon: {
          marginBottom: 24,
        },
        heading: {
          textAlign: 'center',
          marginBottom: 16,
          fontSize: 34,
          fontWeight: '700',
        },
        bodyText: {
          textAlign: 'center',
          lineHeight: 24,
          maxWidth: 340,
          fontSize: 15,
        },
        phoneInputCard: {
          padding: 24,
          borderRadius: 20,
          borderWidth: 0,
        },
        inputLabel: {
          fontSize: 14,
          fontWeight: '600',
          marginBottom: -8,
        },
        phoneContainer: {
          width: '100%',
          minHeight: 56,
          borderRadius: 12,
          borderWidth: 1.5,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.background,
          paddingHorizontal: 12,
        },
        phoneTextContainer: {
          borderTopRightRadius: 12,
          borderBottomRightRadius: 12,
          paddingVertical: 0,
          backgroundColor: theme.colors.background,
          paddingLeft: 0,
        },
        textInput: {
          color: theme.colors.text,
          fontSize: 16,
          fontWeight: '500',
          paddingVertical: 12,
          paddingHorizontal: 0,
        },
        codeText: {
          color: theme.colors.text,
          fontSize: 16,
          fontWeight: '600',
        },
        flagButton: {
          width: 60,
        },
        errorCard: {
          padding: 14,
          borderRadius: 12,
        },
        errorText: {
          textAlign: 'center',
          fontSize: 14,
        },
        statusCard: {
          padding: 14,
          borderRadius: 12,
        },
        statusText: {
          textAlign: 'center',
          fontSize: 14,
        },
        messageCard: {
          padding: 14,
          borderRadius: 12,
        },
        messageText: {
          textAlign: 'center',
          fontSize: 14,
        },
        continueButton: {
          paddingVertical: 18,
          alignItems: 'center',
          borderRadius: 14,
          marginTop: 12,
        },
      }),
    [theme]
  );

  // Cache for phone validation results
  const validationCache = useRef<Map<string, boolean>>(new Map());

  // Optimized validation function with caching
  const validatePhone = useCallback((phone: string): boolean => {
    if (!phone || phone.length < 6) return false;

    // Check cache first
    if (validationCache.current.has(phone)) {
      return validationCache.current.get(phone)!;
    }

    // Validate and cache result
    const isValid = isValidPhoneNumber(phone);
    validationCache.current.set(phone, isValid);

    // Limit cache size to prevent memory issues
    if (validationCache.current.size > 100) {
      const firstKey = validationCache.current.keys().next().value;
      if (firstKey) {
        validationCache.current.delete(firstKey);
      }
    }

    return isValid;
  }, []);

  // Reset authentication state when component mounts (for when user navigates back from OTP)
  useEffect(() => {
    // If we have incomplete auth state but no phone data, reset it
    if (phoneAuthState.otpSent && !formattedPhone) {
      console.log('🔄 Resetting incomplete authentication state on mount');
      dispatch({ type: 'auth/resetAuth' });
    }
  }, [phoneAuthState.otpSent, formattedPhone, dispatch]);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
    dispatch(clearError());
  }, [dispatch, fadeAnim]);

  useEffect(() => {
    // Don't auto-navigate if user is already authenticated (prevents duplicate calls after OTP confirmation)
    if (isAuthenticated) {
      console.log('✅ User already authenticated, skipping auto-navigation');
      return;
    }
    
    // Only auto-navigate if we have valid phone data and OTP was sent
    // AND we're not currently verifying an OTP
    if (phoneAuthState.otpSent && formattedPhone && phoneNumber && !phoneAuthState.isVerifying) {
      const flowType = phoneAuthState.flow || 'CUSTOM_CHALLENGE';
      console.log(
        '🔄 [PhoneEntry] Auto-navigating with flowType:',
        flowType,
        'userId:',
        phoneAuthState.userId
      );
      navigation.navigate('OtpVerification', {
        phoneNumber: phoneNumber,
        formattedPhone: formattedPhone,
        flowType: flowType as 'CUSTOM_CHALLENGE' | 'CONFIRMATION_REQUIRED',
      });
    } else if (phoneAuthState.otpSent && !formattedPhone) {
      // Reset incomplete authentication state
      console.log('🔄 Resetting incomplete authentication state');
      dispatch({ type: 'auth/resetAuth' });
    }
  }, [
    isAuthenticated,
    phoneAuthState.otpSent,
    phoneAuthState.flow,
    phoneAuthState.userId,
    phoneAuthState.isVerifying,
    navigation,
    phoneNumber,
    formattedPhone,
    dispatch,
  ]);

  const handleContinue = async (): Promise<void> => {
    if (!isValidPhone || !formattedPhone) {
      Alert.alert('Invalid Phone Number', 'Please enter a valid phone number to continue.');
      return;
    }

    // Prevent double calls - set flag immediately to avoid race conditions
    if (authInProgress.current) {
      console.log('🔄 Authentication already in progress, ignoring duplicate call');
      return;
    }

    // Set flag immediately to prevent any subsequent calls
    authInProgress.current = true;
    setStatusMessage('');

    try {
      console.log('📱 [PhoneEntry] Starting authentication for:', formattedPhone);
      setStatusMessage('Checking your phone number...');

      // Use the new comprehensive authentication flow
      const result = (await dispatch(authenticateWithPhone(formattedPhone)).unwrap()) as AuthResult;

      console.log('📱 [PhoneEntry] Authentication result:', result);

      if (result.isUnconfirmedUser) {
        setMessage('You have an unconfirmed account. Additional confirmation is required.');
      }

      if (result.success) {
        if (result.flow === 'CUSTOM_CHALLENGE') {
          setStatusMessage('OTP sent! Check your messages.');
          // Store auth step info for the OTP screen
          dispatch(
            setAuthStep({
              step: 'ENTER_OTP', // Keep backward compatibility
              phoneNumber: formattedPhone,
              userId: result.userId,
              flow: result.flow,
            })
          );
          // Don't navigate manually - let the useEffect handle it
          // navigation.navigate('OtpVerification', {
          //   phoneNumber: phoneNumber,
          //   formattedPhone: formattedPhone,
          //   flowType: 'CUSTOM_CHALLENGE',
          // });
        } else if (result.flow === 'CONFIRMATION_REQUIRED') {
          setStatusMessage('Please verify your phone number.');
          // Store auth step info for the OTP screen
          dispatch(
            setAuthStep({
              step: 'VERIFY_PHONE', // Keep backward compatibility
              phoneNumber: formattedPhone,
              userId: result.userId,
              flow: result.flow,
            })
          );
          // Don't navigate manually - let the useEffect handle it
          // navigation.navigate('OtpVerification', {
          //   phoneNumber: phoneNumber,
          //   formattedPhone: formattedPhone,
          //   flowType: 'CONFIRMATION_REQUIRED',
          // });
        } else if (result.flow === 'NEW_USER') {
          setStatusMessage('Account created! Please verify your phone number.');
          // For new users, we need to wait for the confirmation code to be sent
          // The flow will be updated when the confirmation code arrives
          dispatch(
            setAuthStep({
              step: 'VERIFY_PHONE',
              phoneNumber: formattedPhone,
              userId: result.userId,
              flow: result.flow,
            })
          );
          // Don't navigate manually - let the useEffect handle it
          // navigation.navigate('OtpVerification', {
          //   phoneNumber: phoneNumber,
          //   formattedPhone: formattedPhone,
          //   flowType: 'CONFIRMATION_REQUIRED',
          // });
        }

        // Success message will show briefly before navigation
        setTimeout(() => setStatusMessage(''), 2000);
      } else {
        throw new Error(result.error || 'Authentication failed');
      }
    } catch (err: unknown) {
      console.error('📱 [PhoneEntry] Authentication error:', err);
      setStatusMessage('');

      const errorMessage =
        err instanceof Error
          ? err.message
          : String(err) || 'Please check your phone number and try again.';
      Alert.alert('Authentication Failed', errorMessage);
    } finally {
      authInProgress.current = false;
    }
  };

  return (
    <PageTransition type="slideUp" duration={600}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollViewContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={[styles.animatedView, { opacity: fadeAnim }]}>
            <Layout padding="xl" style={styles.layout}>
              <Center style={styles.center}>
                <View
                  style={[
                    styles.iconContainer,
                    {
                      borderColor: `${theme.colors.primary}25`,
                      backgroundColor: theme.colors.surface,
                      shadowColor: theme.colors.primary,
                    },
                  ]}
                >
                  <Ionicons name="call-outline" size={52} color={theme.colors.primary} />
                </View>
                <EnhancedTypography variant="h1" weight="bold" style={styles.heading}>
                  Welcome Back
                </EnhancedTypography>
                <EnhancedTypography
                  variant="body1"
                  color="textSecondary"
                  style={styles.bodyText}
                  align="center"
                >
                  Enter your phone number to continue. We'll send you a secure verification code.
                </EnhancedTypography>
              </Center>

              <Card
                elevation="medium"
                style={StyleSheet.flatten([
                  styles.phoneInputCard,
                  { backgroundColor: theme.colors.surface },
                ])}
              >
                <Column gap="lg">
                  <EnhancedTypography
                    variant="body2"
                    color="textSecondary"
                    align="center"
                    style={styles.inputLabel}
                  >
                    Phone Number
                  </EnhancedTypography>
                  <PhoneInput
                    ref={phoneInputRef}
                    defaultValue={phoneNumber}
                    defaultCode="IN"
                    layout="first"
                    onChangeText={text => {
                      setPhoneNumber(text);
                      // Reset validation if input is cleared
                      if (!text || text.length < 6) {
                        setIsValidPhone(false);
                      }
                      // Reset OTP sent state when user edits the phone number
                      if (phoneAuthState.otpSent) {
                        dispatch({ type: 'auth/resetAuth' });
                      }
                    }}
                    onChangeFormattedText={text => {
                      setFormattedPhone(text);
                      // Validate phone number immediately
                      if (text && text.length >= 6) {
                        const isValid = validatePhone(text);
                        setIsValidPhone(isValid);
                      } else {
                        setIsValidPhone(false);
                      }
                    }}
                    withShadow={false}
                    autoFocus
                    containerStyle={StyleSheet.flatten([
                      styles.phoneContainer,
                      { backgroundColor: theme.colors.background },
                    ])}
                    textContainerStyle={StyleSheet.flatten([
                      styles.phoneTextContainer,
                      { backgroundColor: theme.colors.background },
                    ])}
                    textInputStyle={styles.textInput}
                    codeTextStyle={styles.codeText}
                    flagButtonStyle={styles.flagButton}
                  />

                  {error && (
                    <Card backgroundColor="error" style={styles.errorCard}>
                      <EnhancedTypography variant="body2" color="white" style={styles.errorText}>
                        {error}
                      </EnhancedTypography>
                    </Card>
                  )}

                  {statusMessage && !error && (
                    <Card backgroundColor="success" style={styles.statusCard}>
                      <EnhancedTypography variant="body2" color="white" style={styles.statusText}>
                        {statusMessage}
                      </EnhancedTypography>
                    </Card>
                  )}

                  {message && (
                    <Card backgroundColor="primary" style={styles.messageCard}>
                      <EnhancedTypography variant="body2" color="white" style={styles.messageText}>
                        {message}
                      </EnhancedTypography>
                    </Card>
                  )}

                  <AnimatedButton
                    title={isLoading ? 'Sending...' : 'Continue'}
                    onPress={handleContinue}
                    variant="primary"
                    size="large"
                    fullWidth
                    disabled={!isValidPhone || isLoading || authInProgress.current}
                    loading={isLoading}
                    style={styles.continueButton}
                  />
                </Column>
              </Card>
            </Layout>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </PageTransition>
  );
};

export default PhoneEntryScreen;
