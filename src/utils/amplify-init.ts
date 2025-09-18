/**
 * AWS Amplify Initialization
 * Configure Amplify with Cognito phone authentication
 */

import { Amplify } from 'aws-amplify';
import awsConfig, { validateAwsConfig } from '../config/aws-config';

/**
 * Initialize AWS Amplify with Cognito phone authentication
 */
export const initializeAmplify = (): boolean => {
  try {
    console.log('🚀 Initializing AWS Amplify for phone-only authentication...');

    if (!validateAwsConfig()) {
      throw new Error('Invalid AWS configuration');
    }

    Amplify.configure(awsConfig);

    console.log('✅ AWS Amplify v6 initialized successfully');
    console.log('📱 Phone-only OTP authentication ready (CUSTOM_WITHOUT_SRP)');
    console.log(`🌍 Region: ${awsConfig.Auth.Cognito.region}`);
    console.log(`🏢 User Pool: ${awsConfig.Auth.Cognito.userPoolId}`);
    console.log(`🔑 Client ID: ${awsConfig.Auth.Cognito.userPoolClientId}`);

    return true;
  } catch (error: any) {
    console.error('❌ Failed to initialize AWS Amplify:', error);
    return false;
  }
};
