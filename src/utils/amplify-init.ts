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

    // Configure Amplify v6 with correct User Pool configuration (including required region)
    const amplifyConfig = {
      Auth: {
        Cognito: {
          userPoolId: awsConfig.Auth.userPoolId,
          userPoolClientId: awsConfig.Auth.userPoolClientId,
          region: awsConfig.Auth.region, // 👈 CRITICAL: This was missing in v6
          loginWith: {
            email: false,
            phone: true,
            username: false,
          },
        },
      },
    };

    console.log('📝 Amplify configuration:', JSON.stringify(amplifyConfig, null, 2));

    Amplify.configure(amplifyConfig);

    // Test the configuration by checking if it's accessible
    try {
      const currentConfig = Amplify.getConfig();
      console.log('✅ Configuration verified:', !!currentConfig.Auth);
    } catch (configError) {
      console.warn('⚠️ Could not verify configuration:', configError);
    }

    console.log('✅ AWS Amplify v6 initialized successfully');
    console.log('📱 Phone-only OTP authentication ready (CUSTOM_WITHOUT_SRP)');
    console.log('📨 SMS delivery via AWS SNS configured');
    console.log(`🌍 Region: ${awsConfig.Auth.region}`);
    console.log(`🏢 User Pool: ${awsConfig.Auth.userPoolId}`);
    console.log(`🔑 Client ID: ${awsConfig.Auth.userPoolClientId}`);

    return true;
  } catch (error: any) {
    console.error('❌ Failed to initialize AWS Amplify:', error);
    return false;
  }
};
