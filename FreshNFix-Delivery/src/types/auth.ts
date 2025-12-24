/**
 * Authentication Types
 * Type definitions for AWS Cognito phone authentication
 */

import { Address } from './user';

export interface PhoneNumber {
  countryCode: string;
  nationalNumber: string;
  e164Format: string;
  isValid: boolean;
}

export interface AuthUser {
  id: string;
  username: string;
  phoneNumber?: PhoneNumber | undefined;
  name?: string | undefined;
  phoneNumberVerified: boolean;
  addresses?: Address[];
}

export interface CognitoPhoneAuth {
  otpSent: boolean;
  isVerifying: boolean;
  verificationAttempts: number;
  currentPhone?: PhoneNumber;
  signInResult?: any; // Amplify sign in result object
}

export interface AuthTokens {
  accessToken: string;
  idToken: string;
  refreshToken?: string;
}

export interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitializing: boolean;
  phoneAuth: CognitoPhoneAuth;
  error: string | null;
  tokens: AuthTokens;
}
