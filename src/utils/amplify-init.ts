/**
 * AWS Amplify Initialization
 * Configure Amplify with Cognito phone authentication
 */

import { Amplify } from '@aws-amplify/core';
import awsConfig, { validateAwsConfig } from '../config/aws-config';

/**
 * Initialize AWS Amplify with Cognito phone authentication
 */
export const initializeAmplify = async (): Promise<boolean> => {
  try {
    console.log('🚀 Initializing AWS Amplify for phone-only authentication...');

    if (!validateAwsConfig()) {
      throw new Error('Invalid AWS configuration');
    }

    // Configure only the Auth category for phone authentication with CUSTOM_AUTH
    Amplify.configure({
      Auth: {
        Cognito: {
          userPoolId: awsConfig.Auth.userPoolId,
          userPoolClientId: awsConfig.Auth.userPoolClientId,
          loginWith: {
            username: false,
            email: false,
            phone: true,
          },
        },
      },
    });

    console.log('✅ AWS Amplify initialized successfully');
    console.log('📱 Phone-only OTP authentication ready');
    console.log('📨 SMS delivery via AWS SNS configured');
    console.log(`🌍 Region: ${awsConfig.Auth.region}`);
    console.log(`🏢 User Pool: ${awsConfig.Auth.userPoolId}`);

    return true;
  } catch (error: any) {
    console.error('❌ Failed to initialize AWS Amplify:', error);
    return false;
  }
};
