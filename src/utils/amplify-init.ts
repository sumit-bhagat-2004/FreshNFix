/**
 * AWS Amplify Initialization
 * Configure Amplify with Cognito native phone authentication
 */

import { Amplify } from '@aws-amplify/core';
import cognitoConfig from '../config/cognito-config';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Initialize AWS Amplify with Cognito phone authentication
 */
export const initializeAmplify = () => {
  try {
    console.log('🚀 Initializing AWS Amplify with Cognito phone auth...');

    // Configure Amplify with Cognito settings and storage
    const fullConfig = {
      ...cognitoConfig,
      ssr: false, // Disable SSR for React Native
    };

    Amplify.configure(fullConfig);

    console.log('✅ AWS Amplify initialized successfully');
    console.log(`🌍 Region: ${cognitoConfig.Auth.Cognito.region}`);
    console.log(`🏢 User Pool: ${cognitoConfig.Auth.Cognito.userPoolId}`);
  } catch (error: any) {
    console.error('❌ Failed to initialize AWS Amplify:', error);
  }
};
