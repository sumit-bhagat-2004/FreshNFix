/**
 * AWS Cognito Configuration for Phone-Only OTP Authentication
 * v6 Compliant
 */

const awsConfig = {
  Auth: {
    Cognito: {
      userPoolId: 'ap-south-1_EZ1jjRk39',
      userPoolClientId: '74tk9q0mqp5reptso2bf1b6d8u',
      region: 'ap-south-1',
    },
  },
};

export const validateAwsConfig = (): boolean => {
  const { region, userPoolId, userPoolClientId } = awsConfig.Auth.Cognito;

  if (!region || !userPoolId || !userPoolClientId) {
    console.error('AWS Cognito configuration is incomplete. Please check your aws-config.ts file.');
    return false;
  }

  return true;
};

export default awsConfig;
