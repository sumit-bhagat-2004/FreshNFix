/**
 * AWS Cognito Configuration
 * Native phone number authentication with automatic SMS
 * Updated for AWS Amplify v6
 */

export const cognitoConfig = {
  Auth: {
    Cognito: {
      // 1. UPDATE YOUR AWS REGION HERE
      region: 'ap-south-1',

      // 2. UPDATE YOUR USER POOL ID HERE
      userPoolId: 'ap-south-1_EZ1jjRk39',

      // 3. UPDATE YOUR APP CLIENT ID HERE
      userPoolClientId: '4jl1r5gh7ajhfg0ait94r47tso',

      // Default authentication configuration
      authenticationFlowType: 'USER_SRP_AUTH',
    },
  },
};

export default cognitoConfig;
