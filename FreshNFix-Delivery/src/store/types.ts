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

// AWS Cognito phone authentication state for CUSTOM_AUTH flow
export interface PhoneAuthState {
  currentPhone?: PhoneNumber;
  otpSent: boolean;
  isVerifying: boolean;
  verificationAttempts: number;
  maxAttempts: number;
  cognitoSession?: any; // To store the session object from Cognito
  challengeName?: string; // CUSTOM_CHALLENGE for OTP
  challengeParameters?: Record<string, string>; // OTP challenge params
  userId?: string | undefined; // For signup flow
  flow?: string; // The authentication flow type
}

// User data
export interface AuthUser {
  id: string; // Cognito user sub (UUID)
  username: string; // Phone number in E164 format
  phoneNumber?: PhoneNumber;
  name?: string;
  phoneNumberVerified: boolean;
  role?: 'admin' | 'inventory_manager' | 'delivery_boy' | 'customer';
  isActive?: boolean;
}

// Main authentication state slice
export interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitializing: boolean; // For app startup auth check
  phoneAuth: PhoneAuthState;
  error: string | null;
  tokens: {
    accessToken?: string;
    idToken?: string;
    refreshToken?: string;
  };
}

// Sign up state
export interface SignUpState {
  isLoading: boolean;
  error: string | null;
  isSignUpComplete: boolean;
  phoneNumber: string | null;
  userId: string | null;
}

// Root state (all slices combined)
export interface RootState {
  auth: AuthState;
  signUp: SignUpState;
  api: any; // RTK Query API slice
}

export type AppDispatch = any; // Will be typed by the store later
