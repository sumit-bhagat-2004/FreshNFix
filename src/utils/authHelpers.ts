import { signIn, signUp, confirmSignUp, confirmSignIn, autoSignIn, fetchAuthSession } from '@aws-amplify/auth';

// Authentication flow steps
export type AuthStep = 'PHONE_INPUT' | 'VERIFY_PHONE' | 'ENTER_OTP' | 'SIGNED_IN' | 'ERROR';

export interface AuthResult {
  success: boolean;
  step: AuthStep;
  message: string;
  error?: string;
  nextStep?: any;
  userId?: string | undefined;
  user?: any;
}

/**
 * Generate cryptographically secure random password
 * Meets AWS Cognito password policy requirements
 */
export function generateStrongPassword(): string {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_-+=[]{}|;:,.<>?';
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, byte => chars[byte % chars.length]).join('');
}

/**
 * Format phone number to E.164 format for AWS Cognito
 * Supports Indian phone numbers primarily
 */
export function formatPhoneNumber(phoneNumber: string): string {
  // Remove all non-digits
  const digits = phoneNumber.replace(/\D/g, '');

  // Add +91 for Indian numbers if not present
  if (digits.length === 10) {
    return `+91${digits}`;
  }

  // If already has country code, add + if missing
  if (digits.length > 10 && !phoneNumber.startsWith('+')) {
    return `+${digits}`;
  }

  return phoneNumber;
}

/**
 * Validate phone number format
 */
export function isValidPhoneNumber(phoneNumber: string): boolean {
  const formatted = formatPhoneNumber(phoneNumber);
  // Basic E.164 validation (+ followed by 1-15 digits)
  const e164Regex = /^\+[1-9]\d{1,14}$/;
  return e164Regex.test(formatted);
}

/**
 * Main authentication flow with auto-signup on UserNotFoundException
 * Uses CUSTOM_WITHOUT_SRP for passwordless OTP authentication
 */
export async function initiateOTPAuth(phoneNumber: string): Promise<AuthResult> {
  if (!isValidPhoneNumber(phoneNumber)) {
    return {
      success: false,
      step: 'ERROR',
      message: '',
      error: 'Please enter a valid phone number',
    };
  }

  const formattedPhone = formatPhoneNumber(phoneNumber);
  console.log('🔄 Initiating OTP auth for:', formattedPhone);

  try {
    // First try to sign in with phone number (using custom auth flow)
    console.log('🔄 Attempting signIn with CUSTOM_WITHOUT_SRP...');
    const signInResult = await signIn({
      username: formattedPhone,
      options: {
        authFlowType: 'CUSTOM_WITHOUT_SRP',
      },
    });

    console.log('✅ SignIn successful, nextStep:', signInResult.nextStep);

    // Check if user needs to confirm signup first
    if (signInResult.nextStep?.signInStep === 'CONFIRM_SIGN_UP') {
      console.log('🔄 User exists but needs to confirm signup');
      return {
        success: true,
        step: 'VERIFY_PHONE',
        nextStep: signInResult.nextStep,
        message: 'Please verify your phone number with the SMS code sent to you.',
      };
    }

    return {
      success: true,
      step: 'ENTER_OTP',
      nextStep: signInResult.nextStep,
      message: 'OTP sent to your phone number',
    };
  } catch (error: any) {
    console.log('❌ SignIn error:', error.name, error.message);

    // If user not found, automatically create account
    if (error.name === 'UserNotFoundException') {
      console.log('🔄 User not found, creating account automatically...');

      try {
        const randomPassword = generateStrongPassword();
        console.log('🔄 Generated secure password for auto-signup');

        // Create account with phone number and random password
        const signUpResult = await signUp({
          username: formattedPhone,
          password: randomPassword,
          options: {
            userAttributes: {
              phone_number: formattedPhone,
            },
            autoSignIn: true, // Enable auto sign-in after confirmation
          },
        });

        console.log('✅ SignUp successful:', signUpResult.nextStep);

        return {
          success: true,
          step: 'VERIFY_PHONE',
          nextStep: signUpResult.nextStep,
          userId: signUpResult.userId || undefined,
          message:
            'Account created! Please verify your phone number with the SMS code sent to you.',
        };
      } catch (signUpError: any) {
        console.error('❌ SignUp error:', signUpError);
        return {
          success: false,
          error: signUpError.message || 'Failed to create account',
          step: 'ERROR',
          message: '',
        };
      }
    }

    // Handle other sign-in errors
    console.error('❌ Authentication error:', error);
    return {
      success: false,
      error: error.message || 'Authentication failed',
      step: 'ERROR',
      message: '',
    };
  }
}

/**
 * Handle OTP verification for sign-up flow
 * Includes auto sign-in after successful verification
 */
export async function verifySignUpOTP(
  phoneNumber: string,
  verificationCode: string
): Promise<AuthResult> {
  const formattedPhone = formatPhoneNumber(phoneNumber);
  console.log('🔄 Verifying signup OTP for:', formattedPhone);

  try {
    // Confirm sign-up with verification code
    const confirmResult = await confirmSignUp({
      username: formattedPhone,
      confirmationCode: verificationCode,
    });

    console.log('✅ Confirm signup result:', confirmResult.nextStep);

    // Check if auto sign-in should be triggered
    if (confirmResult.nextStep?.signUpStep === 'COMPLETE_AUTO_SIGN_IN') {
      console.log('🔄 Triggering auto sign-in...');

      try {
        // Trigger auto sign-in
        const autoSignInResult = await autoSignIn();
        console.log('✅ Auto sign-in successful:', autoSignInResult);

        return {
          success: true,
          step: 'SIGNED_IN',
          user: autoSignInResult,
          message: 'Account verified and signed in successfully!',
        };
      } catch (autoSignInError: any) {
        console.error('❌ Auto sign-in error:', autoSignInError);

        // If auto sign-in fails, try manual OTP sign-in
        console.log('🔄 Auto sign-in failed, falling back to OTP sign-in...');
        return await initiateOTPAuth(formattedPhone);
      }
    }

    // If signup is complete but no auto sign-in, initiate OTP flow
    if (confirmResult.isSignUpComplete) {
      console.log('🔄 Signup complete, initiating OTP sign-in...');
      return await initiateOTPAuth(formattedPhone);
    }

    return {
      success: false,
      error: 'Unexpected signup flow state',
      step: 'ERROR',
      message: '',
    };
  } catch (error: any) {
    console.error('❌ Verification error:', error);
    return {
      success: false,
      error: error.message || 'Verification failed',
      step: 'ERROR',
      message: '',
    };
  }
}

/**
 * Handle OTP verification for custom auth sign-in flow
 * Uses confirmSignIn for CUSTOM_CHALLENGE response
 */
export async function verifyOTPSignIn(otpCode: string): Promise<AuthResult> {
  console.log('🔄 Verifying OTP for sign-in...');

  try {
    const confirmResult = await confirmSignIn({
      challengeResponse: otpCode,
    });

    console.log('✅ OTP verification result:', confirmResult);

    if (confirmResult.isSignedIn) {
      return {
        success: true,
        step: 'SIGNED_IN',
        user: confirmResult,
        message: 'Successfully signed in!',
      };
    }

    // Handle additional steps if needed
    if (confirmResult.nextStep) {
      console.log('⚠️ Additional step required:', confirmResult.nextStep);
      return {
        success: false,
        error: 'Additional verification required',
        step: 'ERROR',
        message: '',
        nextStep: confirmResult.nextStep,
      };
    }

    return {
      success: false,
      error: 'OTP verification failed',
      step: 'ERROR',
      message: '',
    };
  } catch (error: any) {
    console.error('❌ OTP verification error:', error);
    return {
      success: false,
      error: error.message || 'OTP verification failed',
      step: 'ERROR',
      message: '',
    };
  }
}

/**
 * Combined function to handle phone number entry and auto-signup
 * Returns appropriate next step for the UI
 */
export async function handlePhoneAuthentication(phoneNumber: string): Promise<AuthResult> {
  console.log('🚀 Starting phone authentication flow...');

  if (!phoneNumber.trim()) {
    return {
      success: false,
      error: 'Please enter your phone number',
      step: 'ERROR',
      message: '',
    };
  }

  return await initiateOTPAuth(phoneNumber);
}

/**
 * Handle verification code for both signup and signin flows
 */
export async function handleVerificationCode(
  verificationCode: string,
  phoneNumber: string,
  flowType: 'VERIFY_PHONE' | 'ENTER_OTP'
): Promise<AuthResult> {
  console.log('🚀 Handling verification code for flow:', flowType);

  if (!verificationCode.trim()) {
    return {
      success: false,
      error: 'Please enter the verification code',
      step: 'ERROR',
      message: '',
    };
  }

  if (flowType === 'VERIFY_PHONE') {
    // This is sign-up verification
    return await verifySignUpOTP(phoneNumber, verificationCode);
  } else if (flowType === 'ENTER_OTP') {
    // This is sign-in OTP verification
    return await verifyOTPSignIn(verificationCode);
  }

  return {
    success: false,
    error: 'Invalid flow type',
    step: 'ERROR',
    message: '',
  };
}

/**
 * Utility to get user-friendly error messages
 */
export function getErrorMessage(error: any): string {
  const errorMap: Record<string, string> = {
    UserNotFoundException: 'User not found. Creating account...',
    CodeMismatchException: 'Invalid verification code. Please try again.',
    ExpiredCodeException: 'Verification code has expired. Please request a new one.',
    TooManyRequestsException: 'Too many requests. Please wait before trying again.',
    LimitExceededException: 'Attempt limit exceeded. Please try again later.',
    InvalidParameterException: 'Invalid request. Please check your input.',
    NotAuthorizedException: 'Authentication failed. Please try again.',
    InvalidPasswordException: 'Password does not meet requirements.',
    UsernameExistsException: 'An account with this phone number already exists.',
  };

  if (error?.name && errorMap[error.name]) {
    return errorMap[error.name]!;
  }

  return error?.message || 'An unexpected error occurred. Please try again.';
}

/**
 * Log ID token contents to console for debugging
 * Shows user attributes including phone_number, email, sub, etc.
 */
export const logIdTokenContents = async (): Promise<void> => {
  try {
    const session = await fetchAuthSession();
    const idToken = session.tokens?.idToken;

    if (idToken) {
      const payload = idToken.payload;
      console.log('ID Token Contents:', {
        phone_number: payload.phone_number,
        phone_number_verified: payload.phone_number_verified,
        email: payload.email,
        sub: payload.sub,
        // Add any custom attributes here
        ...payload,
      });
    } else {
      console.log('No ID token available');
    }
  } catch (error) {
    console.error('Error fetching ID token:', error);
  }
};
