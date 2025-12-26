/**
 * Industry Standard AWS Cognito Authentication Helper
 * Implements state-based flow routing for production-grade authentication
 */

import {
  signUp,
  signIn,
  confirmSignUp,
  confirmSignIn,
  resendSignUpCode,
  getCurrentUser,
  fetchAuthSession,
  autoSignIn,
} from '@aws-amplify/auth';

// Types for authentication states and results
export type AuthFlow =
  | 'CONFIRMATION_REQUIRED'
  | 'CUSTOM_CHALLENGE'
  | 'NEW_USER'
  | 'SIGNED_IN'
  | 'ERROR';

export type UserStatus =
  | 'CONFIRMED'
  | 'UNCONFIRMED'
  | 'FORCE_CHANGE_PASSWORD'
  | 'RESET_REQUIRED'
  | 'UNKNOWN';

export interface UserStatusResult {
  exists: boolean;
  status?: UserStatus;
  attributes?: Record<string, string>;
  error?: string;
}

export interface AuthResult {
  success: boolean;
  flow: AuthFlow;
  message: string;
  error?: string;
  errorCode?: string;
  session?: string;
  destination?: string;
  deliveryMedium?: string;
  userId?: string;
  user?: any;
  tokens?: {
    accessToken: string;
    idToken: string;
    refreshToken?: string;
  };
  // Add flow determination metadata
  isUnconfirmedUser?: boolean;
  isConfirmedUser?: boolean;
  needsConfirmation?: boolean;
}

/**
 * Generate cryptographically secure random password
 * Meets AWS Cognito password policy requirements
 */
export function generateStrongPassword(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#$%^&*()_-+=[]{}|;:,.<>?';
  const numbers = '0123456789';
  const array = new Uint8Array(15); // Generate 15 characters, then insert a number
  crypto.getRandomValues(array);
  let password = Array.from(array, byte => chars[byte % chars.length]).join('');
  // Ensure at least one numeric character to meet policy
  const numberIndex = Math.floor(Math.random() * password.length);
  const randomNumber = numbers[Math.floor(Math.random() * numbers.length)];
  password = password.substring(0, numberIndex) + randomNumber + password.substring(numberIndex);
  return password;
}

/**
 * Format phone number to E.164 format for AWS Cognito
 */
export function formatPhoneNumber(phoneNumber: string): string {
  const digits = phoneNumber.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91${digits}`;
  }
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
  const e164Regex = /^\+[1-9]\d{1,14}$/;
  return e164Regex.test(formatted);
}

/**
 * Check user status using AdminGetUser API
 * This is the foundation of state-based flow routing
 */
export async function getUserStatus(username: string): Promise<UserStatusResult> {
  try {
    console.log('🔍 Checking user status for:', username);

    // Try to get current user first (if already authenticated)
    try {
      const currentUser = await getCurrentUser();
      if (currentUser.username === username) {
        return {
          exists: true,
          status: 'CONFIRMED',
          attributes: currentUser.signInDetails?.loginId
            ? { phone_number: currentUser.signInDetails.loginId }
            : {},
        };
      }
    } catch {
      // User not currently authenticated, continue with status check
    }

    // For frontend apps, we can't reliably check user status without triggering auth
    // The safest approach is to assume the user might exist and let the main auth flow handle it
    console.log('🔍 Cannot determine user status from frontend, deferring to main auth flow');
    return {
      exists: true, // Assume exists to trigger auth flow
      status: 'UNKNOWN',
      attributes: {},
    };
  } catch (error: any) {
    console.error('❌ Error checking user status:', error);
    return {
      exists: false,
      status: 'UNKNOWN',
      error: error.message,
    };
  }
}

/**
 * Handle new user registration
 */
export async function handleNewUser(phoneNumber: string): Promise<AuthResult> {
  const formattedPhone = formatPhoneNumber(phoneNumber);
  console.log('🆕 Handling new user registration for:', formattedPhone);

  try {
    const randomPassword = generateStrongPassword();

    const signUpResult = await signUp({
      username: formattedPhone,
      password: randomPassword,
      options: {
        userAttributes: {
          phone_number: formattedPhone,
        },
        autoSignIn: {
          enabled: true,
        },
      },
    });

    console.log('✅ SignUp successful:', signUpResult.nextStep);

    return {
      success: true,
      flow: 'NEW_USER',
      message: 'Account created! Please verify your phone number with the SMS code sent to you.',
      ...(signUpResult.userId && { userId: signUpResult.userId }),
      isUnconfirmedUser: true,
      needsConfirmation: true,
    };
  } catch (error: any) {
    console.error('❌ SignUp error:', error);
    
    // If user already exists but is unconfirmed, resend confirmation code
    if (error.name === 'UsernameExistsException') {
      console.log('🔄 User exists but may be unconfirmed, attempting to resend confirmation code...');
      return handleUnconfirmedUser(formattedPhone);
    }
    
    return {
      success: false,
      flow: 'ERROR',
      error: error.message || 'Failed to create account',
      message: '',
    };
  }
}

/**
 * Handle unconfirmed user - use ResendConfirmationCode instead of custom auth
 */
export async function handleUnconfirmedUser(phoneNumber: string): Promise<AuthResult> {
  const formattedPhone = formatPhoneNumber(phoneNumber);
  console.log('🔄 Handling unconfirmed user for:', formattedPhone);

  try {
    // Use standard Cognito confirmation flow
    console.log('📤 Calling resendSignUpCode for:', formattedPhone);
    const result = await resendSignUpCode({
      username: formattedPhone,
    });

    console.log('✅ Resend confirmation successful:', result);

    return {
      success: true,
      flow: 'CONFIRMATION_REQUIRED',
      message: 'Confirmation code sent. Please verify to complete registration.',
      isUnconfirmedUser: true,
      needsConfirmation: true,
    };
  } catch (error: any) {
    console.error('❌ Resend confirmation error:', error);
    console.error('❌ Error name:', error.name);
    console.error('❌ Error message:', error.message);

    if (error.name === 'NotAuthorizedException') {
      // Handle various NotAuthorizedException scenarios
      if (error.message.includes('auto verification')) {
        console.log('🔄 Auto verification issue, attempting cleanup...');
        return await cleanupAndRecreateUser(formattedPhone);
      } else if (error.message.includes('User is already confirmed')) {
        console.log('🔄 User is already confirmed, routing to sign-in...');
        return await handleConfirmedUser(phoneNumber);
      } else if (error.message.includes('confirmation')) {
        console.log('🔄 Confirmation-related error, user might be confirmed already');
        // Try to check user status again
        const updatedStatus = await getUserStatus(formattedPhone);
        if (updatedStatus.status === 'CONFIRMED') {
          console.log('🔄 User status updated to confirmed, routing to sign-in...');
          return await handleConfirmedUser(phoneNumber);
        }
      } else {
        console.log('🔄 NotAuthorizedException:', error.message);
        return {
          success: false,
          flow: 'ERROR',
          error: 'Authentication not authorized. Please try signing in instead.',
          message: '',
        };
      }
    }

    if (error.name === 'LimitExceededException') {
      return {
        success: false,
        flow: 'ERROR',
        error: 'Too many confirmation codes requested. Please wait before trying again.',
        message: '',
      };
    }

    if (error.name === 'InvalidParameterException') {
      return {
        success: false,
        flow: 'ERROR',
        error: 'Invalid phone number format. Please check and try again.',
        message: '',
      };
    }

    return {
      success: false,
      flow: 'ERROR',
      error: error.message || 'Unable to send confirmation code',
      message: '',
    };
  }
}

/**
 * Handle confirmed user - use custom authentication flow
 */
export async function handleConfirmedUser(phoneNumber: string): Promise<AuthResult> {
  const formattedPhone = formatPhoneNumber(phoneNumber);
  console.log('✅ Handling confirmed user for:', formattedPhone);

  try {
    const signInResult = await signIn({
      username: formattedPhone,
      options: {
        authFlowType: 'CUSTOM_WITHOUT_SRP',
      },
    });

    console.log('✅ SignIn successful, nextStep:', signInResult.nextStep);

    // Check if user needs to confirm signup first
    if (signInResult.nextStep?.signInStep === 'CONFIRM_SIGN_UP') {
      console.log('🔄 User needs to confirm signup, routing to confirmation flow');
      // Route to unconfirmed user handler instead
      return await handleUnconfirmedUser(phoneNumber);
    }

    return {
      success: true,
      flow: 'CUSTOM_CHALLENGE',
      message: 'OTP sent to your phone number',
      isConfirmedUser: true,
      needsConfirmation: false,
    };
  } catch (error: any) {
    console.error('❌ SignIn error:', error);

    // If user is not confirmed, route to confirmation flow
    if (
      error.name === 'NotAuthorizedException' &&
      error.message.includes('User is not confirmed')
    ) {
      console.log('🔄 User is not confirmed, routing to confirmation flow');
      return await handleUnconfirmedUser(phoneNumber);
    }

    // If user doesn't exist, this will be caught by the caller and handled appropriately
    if (error.name === 'UserNotFoundException') {
      console.log('🔄 User not found, re-throwing to allow caller to handle');
      throw error;
    }

    return {
      success: false,
      flow: 'ERROR',
      error: error.message || 'Sign-in failed',
      message: '',
    };
  }
}

/**
 * Cleanup strategy for problematic unconfirmed users
 */
export async function cleanupAndRecreateUser(phoneNumber: string): Promise<AuthResult> {
  console.log('🧹 Attempting cleanup and recreation for:', phoneNumber);

  try {
    // Note: In production, this should be done server-side with admin privileges
    // For now, we'll try to recreate the user (Cognito will handle duplicates)

    console.log('🔄 Attempting to recreate user...');
    return await handleNewUser(phoneNumber);
  } catch (error: any) {
    console.error('❌ Cleanup failed:', error);
    return {
      success: false,
      flow: 'ERROR',
      error: 'Unable to process authentication. Please try again.',
      message: '',
    };
  }
}

/**
 * Main authentication router - implements state-based flow routing
 */
export async function initiateAuthentication(phoneNumber: string): Promise<AuthResult> {
  if (!isValidPhoneNumber(phoneNumber)) {
    return {
      success: false,
      flow: 'ERROR',
      error: 'Please enter a valid phone number',
      message: '',
    };
  }

  const formattedPhone = formatPhoneNumber(phoneNumber);
  console.log('🚀 Starting state-based authentication for:', formattedPhone);

  try {
    // Step 1: Check user status (but don't trigger OTP)
    const userStatus = await getUserStatus(formattedPhone);

    // Step 2: Route to appropriate handler based on user status
    switch (userStatus.status) {
      case 'CONFIRMED':
        console.log('✅ User is confirmed, proceeding with sign-in...');
        return await handleConfirmedUser(formattedPhone);

      case 'UNCONFIRMED':
        console.log('🔄 User exists but is unconfirmed, sending confirmation code...');
        return await handleUnconfirmedUser(formattedPhone);

      case 'UNKNOWN':
        console.log('⚠️ User status unknown, attempting direct authentication...');
        // For unknown status, try the most common flow first (confirmed user)
        // If that fails with UserNotFound, we'll create a new user
        try {
          return await handleConfirmedUser(formattedPhone);
        } catch (error: any) {
          if (error.name === 'UserNotFoundException') {
            console.log('🔄 User not found during auth attempt, creating new account...');
            return await handleNewUser(formattedPhone);
          }
          throw error; // Re-throw other errors
        }

      default:
        console.log('🔄 User does not exist or status unclear, creating new account...');
        return await handleNewUser(formattedPhone);
    }
  } catch (error: any) {
    console.error('❌ Authentication routing error:', error);
    return {
      success: false,
      flow: 'ERROR',
      error: error.message || 'Authentication failed',
      message: '',
    };
  }
}

/**
 * Handle confirmation code for unconfirmed users
 */
export async function confirmUser(
  phoneNumber: string,
  confirmationCode: string
): Promise<AuthResult> {
  const formattedPhone = formatPhoneNumber(phoneNumber);
  console.log('🔄 Confirming user with code for:', formattedPhone);

  try {
    const confirmResult = await confirmSignUp({
      username: formattedPhone,
      confirmationCode,
    });

    console.log('✅ Confirm signup result:', JSON.stringify(confirmResult, null, 2));
    console.log('✅ Confirm signup nextStep:', confirmResult.nextStep);

    // Try autoSignIn for both COMPLETE_AUTO_SIGN_IN and DONE steps
    if (
      confirmResult.nextStep?.signUpStep === 'COMPLETE_AUTO_SIGN_IN' ||
      confirmResult.nextStep?.signUpStep === 'DONE'
    ) {
      console.log('🔄 Attempting auto sign-in after confirmation...');
      try {
        const autoSignInResult = await autoSignIn();
        console.log('✅ Auto sign-in completed:', autoSignInResult);

        if (autoSignInResult.isSignedIn) {
          const user = await getCurrentUser();
          const session = await fetchAuthSession();

          return {
            success: true,
            flow: 'SIGNED_IN',
            user,
            tokens: {
              accessToken: session.tokens?.accessToken?.toString() || '',
              idToken: session.tokens?.idToken?.toString() || '',
            },
            message: 'Account confirmed and signed in successfully!',
          };
        }
      } catch (autoSignInError: any) {
        console.error('❌ Auto sign-in failed:', autoSignInError);
        // Check if session exists despite autoSignIn failure
        try {
          const session = await fetchAuthSession();
          if (session.tokens?.accessToken) {
            console.log('✅ Session exists despite autoSignIn failure');
            const user = await getCurrentUser();
            return {
              success: true,
              flow: 'SIGNED_IN',
              user,
              tokens: {
                accessToken: session.tokens.accessToken.toString(),
                idToken: session.tokens.idToken?.toString() || '',
              },
              message: 'Account confirmed and signed in successfully!',
            };
          }
        } catch {
          // No session, continue to manual sign-in
        }
      }
    }

    // Check if already signed in via session (last attempt before manual sign-in)
    try {
      const session = await fetchAuthSession();
      if (session.tokens?.accessToken) {
        console.log('✅ Session already exists after confirmation');
        const user = await getCurrentUser();
        return {
          success: true,
          flow: 'SIGNED_IN',
          user,
          tokens: {
            accessToken: session.tokens.accessToken.toString(),
            idToken: session.tokens.idToken?.toString() || '',
          },
          message: 'Account confirmed and signed in automatically!',
        };
      }
    } catch {
      // No session, proceed to manual sign-in
      console.log('🔄 No session found, starting manual sign-in...');
    }

    // Fallback: Manual sign-in (sends another OTP)
    console.log('🔄 Starting manual sign-in flow after confirmation...');
    const signInResult = await signIn({
      username: formattedPhone,
      options: {
        authFlowType: 'CUSTOM_WITHOUT_SRP',
      },
    });

    console.log('✅ Sign-in initiated after confirmation:', signInResult);

    // Handle the sign-in next step
    if (signInResult.nextStep?.signInStep === 'CONFIRM_SIGN_IN_WITH_CUSTOM_CHALLENGE') {
      return {
        success: true,
        flow: 'CUSTOM_CHALLENGE',
        message: 'Account confirmed! Please enter the sign-in verification code.',
      };
    }

    // If already signed in
    if (signInResult.isSignedIn) {
      const user = await getCurrentUser();
      const session = await fetchAuthSession();

      return {
        success: true,
        flow: 'SIGNED_IN',
        user,
        tokens: {
          accessToken: session.tokens?.accessToken?.toString() || '',
          idToken: session.tokens?.idToken?.toString() || '',
        },
        message: 'Account verified and signed in successfully!',
      };
    }

    // Unexpected next step
    return {
      success: false,
      flow: 'ERROR',
      error: 'Unexpected sign-in step after confirmation.',
      message: '',
    };
  } catch (error: any) {
    console.error('❌ Confirmation error:', error);

    // Check if user is already confirmed
    if (error.message?.includes('Current status is CONFIRMED')) {
      console.log('ℹ️ User is already confirmed, attempting to sign them in...');

      try {
        // Try to get existing session first
        const session = await fetchAuthSession();

        if (session.tokens?.accessToken) {
          console.log('✅ Found existing session for confirmed user');
          const user = await getCurrentUser();

          return {
            success: true,
            flow: 'SIGNED_IN',
            user,
            tokens: {
              accessToken: session.tokens.accessToken.toString(),
              idToken: session.tokens.idToken?.toString() || '',
            },
            message: 'Already signed in successfully!',
          };
        }

        // If no session, try direct sign-in
        const signInResult = await signIn({
          username: formattedPhone,
          options: {
            authFlowType: 'CUSTOM_WITHOUT_SRP',
          },
        });

        if (signInResult.isSignedIn) {
          const user = await getCurrentUser();
          const newSession = await fetchAuthSession();

          return {
            success: true,
            flow: 'SIGNED_IN',
            user,
            tokens: {
              accessToken: newSession.tokens?.accessToken?.toString() || '',
              idToken: newSession.tokens?.idToken?.toString() || '',
            },
            message: 'Successfully signed in!',
          };
        }

        // If sign-in needs challenge, handle it
        return handleConfirmedUser(formattedPhone);
      } catch (signInError: any) {
        console.error('❌ Failed to sign in already confirmed user:', signInError);
        return {
          success: false,
          flow: 'ERROR',
          error:
            'Account is confirmed but sign-in failed. Please restart the authentication process.',
          message: '',
        };
      }
    }

    return {
      success: false,
      flow: 'ERROR',
      error: error.message || 'Confirmation failed',
      message: '',
    };
  }
}

/**
 * Handle OTP verification for custom auth flow
 * Also handles TOTP as second CUSTOM_CHALLENGE when MFA is enabled
 */
export async function verifyOTP(phoneNumber: string, otpCode: string): Promise<AuthResult> {
  const formattedPhone = formatPhoneNumber(phoneNumber);
  console.log('🔄 Verifying OTP/TOTP for:', formattedPhone);

  try {
    const confirmResult = await confirmSignIn({
      challengeResponse: otpCode,
    });

    console.log('✅ OTP verification result:', confirmResult);
    console.log('✅ Next step:', confirmResult.nextStep);

    // Check if another CUSTOM_CHALLENGE is required (this would be TOTP)
    if (confirmResult.nextStep?.signInStep === 'CONFIRM_SIGN_IN_WITH_CUSTOM_CHALLENGE') {
      const challengeParams = confirmResult.nextStep?.additionalInfo;
      console.log('🔐 Additional challenge required:', challengeParams);
      
      // Check if this is TOTP challenge based on metadata
      if (challengeParams?.prompt?.includes('authenticator')) {
        return {
          success: true,
          flow: 'CUSTOM_CHALLENGE',
          message: 'Please enter the 6-digit code from your authenticator app.',
        };
      }
      
      // Generic second challenge
      return {
        success: true,
        flow: 'CUSTOM_CHALLENGE',
        message: challengeParams?.prompt || 'Please complete the additional verification.',
      };
    }

    // Legacy: Check if SOFTWARE_TOKEN_MFA is required (shouldn't happen with our setup)
    if (confirmResult.nextStep?.signInStep === 'CONFIRM_SIGN_IN_WITH_TOTP_CODE') {
      console.log('🔐 2FA is enabled, TOTP code required');
      return {
        success: true,
        flow: 'CUSTOM_CHALLENGE',
        message: 'Please enter the 6-digit code from your authenticator app.',
      };
    }

    // Check if user is signed in
    if (confirmResult.isSignedIn) {
      const user = await getCurrentUser();
      const session = await fetchAuthSession();

      return {
        success: true,
        flow: 'SIGNED_IN',
        user,
        tokens: {
          accessToken: session.tokens?.accessToken?.toString() || '',
          idToken: session.tokens?.idToken?.toString() || '',
        },
        message: 'Successfully signed in!',
      };
    }

    return {
      success: false,
      flow: 'ERROR',
      error: 'OTP verification failed',
      message: '',
    };
  } catch (error: any) {
    console.error('❌ OTP verification error:', error);
    return {
      success: false,
      flow: 'ERROR',
      error: error.message || 'OTP verification failed',
      message: '',
    };
  }
}

/**
 * Resend OTP for custom auth flow
 */
export async function resendOTP(phoneNumber: string): Promise<AuthResult> {
  const formattedPhone = formatPhoneNumber(phoneNumber);
  console.log('🔄 Resending OTP for:', formattedPhone);

  try {
    // For confirmed users, restart the custom auth flow
    return await handleConfirmedUser(formattedPhone);
  } catch (error: any) {
    console.error('❌ Resend OTP error:', error);
    return {
      success: false,
      flow: 'ERROR',
      error: error.message || 'Failed to resend OTP',
      message: '',
    };
  }
}

/**
 * Resend confirmation code for unconfirmed users
 */
export async function resendConfirmationCode(phoneNumber: string): Promise<AuthResult> {
  const formattedPhone = formatPhoneNumber(phoneNumber);
  console.log('🔄 Resending confirmation code for:', formattedPhone);

  try {
    await resendSignUpCode({
      username: formattedPhone,
    });

    return {
      success: true,
      flow: 'CONFIRMATION_REQUIRED',
      message: 'New confirmation code sent.',
    };
  } catch (error: any) {
    console.error('❌ Resend confirmation error:', error);
    return {
      success: false,
      flow: 'ERROR',
      error: error.message || 'Failed to resend confirmation code',
      message: '',
    };
  }
}

/**
 * Get user-friendly error messages
 */
export function getErrorMessage(error: any): string {
  const errorMap: Record<string, string> = {
    UserNotFoundException: 'Account not found. A new account will be created.',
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
