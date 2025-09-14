/**
 * Redux Store Type Definitions
 * Enhanced for AWS Cognito native phone authentication
 */

// Phone number with validation
export interface PhoneNumber {
  countryCode: string;
  nationalNumber: string;
  e164Format: string; // for Cognito
  isValid: boolean;
}

// AWS Cognito phone authentication state
export interface CognitoPhoneAuth {
  currentPhone?: PhoneNumber;
  otpSent: boolean;
  isVerifying: boolean;
  verificationAttempts: number;
  cognitoSession?: any; // To store the session object from Cognito
}

// User data
export interface AuthUser {
  id: string; // Cognito user sub (UUID)
  username: string; // Phone number in E164 format
  phoneNumber?: PhoneNumber;
  name?: string;
  phoneNumberVerified: boolean;
}

// Main authentication state slice
export interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitializing: boolean; // For app startup auth check
  phoneAuth: CognitoPhoneAuth;
  error: string | null;
  tokens: {
    accessToken?: string;
    idToken?: string;
    refreshToken?: string;
  };
}

// Root state (all slices combined)
export interface RootState {
  auth: AuthState;
  // api: any; // We'll add this when we set up RTK Query
}

export type AppDispatch = any; // Will be typed by the store later
