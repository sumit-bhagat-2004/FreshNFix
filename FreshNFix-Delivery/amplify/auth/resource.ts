/**
 * Amplify Gen 2 Auth Resource
 * References existing Cognito User Pool and newly created Identity Pool
 */

import { referenceAuth } from '@aws-amplify/backend';

export const auth = referenceAuth({
  userPoolId: 'ap-south-1_F2GDFJHrk',
  userPoolClientId: '74tk9q0mqp5reptso2bf1b6d8u',
  identityPoolId: 'ap-south-1:d54360bc-07d5-4b0d-be63-950293d760b5',
  authRoleArn: 'arn:aws:iam::625512667079:role/FreshNFix-Auth-Role',
  unauthRoleArn: 'arn:aws:iam::625512667079:role/FreshNFix-Unauth-Role',
});
