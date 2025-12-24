import { Amplify } from 'aws-amplify';
import '@aws-amplify/react-native';
import amplifyOutputs from '../../amplify_outputs.json';

export const initializeAmplify = (): void => {
  Amplify.configure(amplifyOutputs);
};
