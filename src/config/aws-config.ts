/**
 * AWS Cognito Configuration for Phone-Only OTP Authentication
 */

export const awsConfig = {
  Auth: {
    // Replace with your AWS region
    region: 'ap-south-1',

    // Replace with your User Pool ID
    userPoolId: 'ap-south-1_EZ1jjRk39',

    // Replace with your App Client ID
    userPoolClientId: '4jl1r5gh7ajhfg0ait94r47tso',

    // This is the key change for the new CUSTOM_AUTH flow
    authenticationFlowType: 'CUSTOM_AUTH',

    // Note: Using default Amplify storage to avoid circular reference issues
    // storage: AsyncStorage, // Commented out to prevent deepFreeze recursion
  },
};

export const validateAwsConfig = (): boolean => {
  const { region, userPoolId, userPoolClientId } = awsConfig.Auth;

  if (!region || !userPoolId || !userPoolClientId) {
    console.error('AWS Cognito configuration is incomplete. Please check your aws-config.ts file.');
    return false;
  }

  return true;
};

export default awsConfig;
