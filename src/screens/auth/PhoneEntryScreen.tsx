/**
 * Phone Entry Screen - Beautiful phone number input for OTP authentication
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  StyleSheet,
  Animated,
} from 'react-native';
import PhoneInput from 'react-native-phone-number-input';
import { isValidPhoneNumber } from 'libphonenumber-js';
import { useAppDispatch, useAuth, usePhoneAuth } from '../../hooks/redux';
import { authenticateWithPhone, clearError } from '../../store/slices/authSlice';
import { Typography, Heading1, BodyText } from '../../components/Typography/Typography';
import { Layout, Column, Card, Center } from '../../components/Layout/Layout';
import { Spinner } from '../../components/Loading/LoadingComponents';
import { useTheme } from '../../contexts/ThemeContext';
import { AuthStackParamList } from '../../types/navigation';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

type PhoneEntryNavigationProp = NativeStackScreenProps<AuthStackParamList, 'PhoneEntry'>;

const PhoneEntryScreen: React.FC<PhoneEntryNavigationProp> = ({ navigation }) => {
  const { theme } = useTheme();
  const dispatch = useAppDispatch();
  const { isLoading, error } = useAuth();
  const phoneAuthState = usePhoneAuth();

  const [phoneNumber, setPhoneNumber] = useState('');
  const [formattedPhone, setFormattedPhone] = useState('');
  const [isValidPhone, setIsValidPhone] = useState(false);

  const phoneInputRef = useRef<PhoneInput>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
    dispatch(clearError());
  }, [dispatch, fadeAnim]);

  useEffect(() => {
    if (phoneAuthState.otpSent) {
      navigation.navigate('OtpVerification', {
        phoneNumber: phoneNumber,
        formattedPhone: formattedPhone,
      });
    }
  }, [phoneAuthState.otpSent, navigation, phoneNumber, formattedPhone]);

  const handleContinue = async (): Promise<void> => {
    if (!isValidPhone || !formattedPhone) {
      Alert.alert('Invalid Phone Number', 'Please enter a valid phone number to continue.');
      return;
    }

    try {
      // Use seamless authentication - handles both signin and signup automatically
      await dispatch(authenticateWithPhone({ phone: formattedPhone })).unwrap();
    } catch (err: any) {
      Alert.alert('Authentication Failed', err || 'Please check your phone number and try again.');
    }
  };

  return (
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
              <Typography variant="h1" style={styles.emoji}>
                📱
              </Typography>
              <Heading1 style={styles.heading}>Enter Your Phone Number</Heading1>
              <BodyText style={styles.bodyText} color="textSecondary">
                We'll send you a verification code to sign in securely. No passwords needed!
              </BodyText>
            </Center>

            <Card
              elevation="medium"
              style={StyleSheet.flatten([
                styles.phoneInputCard,
                { backgroundColor: theme.colors.surface },
              ])}
            >
              <Column gap="lg">
                <PhoneInput
                  ref={phoneInputRef}
                  defaultValue={phoneNumber}
                  defaultCode="IN"
                  layout="first"
                  onChangeText={text => {
                    setPhoneNumber(text);
                  }}
                  onChangeFormattedText={text => {
                    setFormattedPhone(text);
                    // Validate the full formatted phone number using libphonenumber-js
                    const isValid = isValidPhoneNumber(text);
                    setIsValidPhone(isValid);
                  }}
                  withShadow
                  autoFocus
                  containerStyle={StyleSheet.flatten([
                    styles.phoneContainer,
                    { backgroundColor: theme.colors.background },
                  ])}
                  textContainerStyle={StyleSheet.flatten([
                    styles.phoneTextContainer,
                    { backgroundColor: theme.colors.background },
                  ])}
                  textInputStyle={{ color: theme.colors.text }}
                  codeTextStyle={{ color: theme.colors.text }}
                />

                {error && (
                  <Card backgroundColor="error" style={styles.errorCard}>
                    <BodyText color="white" style={styles.errorText}>
                      {error}
                    </BodyText>
                  </Card>
                )}

                <Card
                  backgroundColor="primary"
                  style={StyleSheet.flatten([
                    styles.continueButton,
                    { opacity: isValidPhone && !isLoading ? 1 : 0.7 },
                  ])}
                  onPress={handleContinue}
                >
                  {isLoading ? (
                    <Spinner size="small" color="white" />
                  ) : (
                    <Typography variant="button" color="white">
                      Send Verification Code
                    </Typography>
                  )}
                </Card>
              </Column>
            </Card>
          </Layout>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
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
  emoji: {
    fontSize: 72,
    marginBottom: 24,
  },
  heading: {
    textAlign: 'center',
    marginBottom: 12,
  },
  bodyText: {
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 300,
  },
  phoneInputCard: {
    padding: 24,
    borderRadius: 16,
  },
  phoneContainer: {
    width: '100%',
    borderRadius: 12,
  },
  phoneTextContainer: {
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    paddingVertical: 0,
  },
  errorCard: {
    padding: 12,
    borderRadius: 8,
  },
  errorText: {
    textAlign: 'center',
  },
  continueButton: {
    paddingVertical: 18,
    alignItems: 'center',
    borderRadius: 12,
    marginTop: 8,
  },
});

export default PhoneEntryScreen;
