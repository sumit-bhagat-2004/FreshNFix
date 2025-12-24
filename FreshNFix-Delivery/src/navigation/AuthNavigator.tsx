import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../types/navigation';

// Import auth screens
import AuthLoadingScreen from '../screens/auth/AuthLoadingScreen';
import OnboardingScreen from '../screens/onboarding/OnboardingScreen';
import PhoneEntryScreen from '../screens/auth/PhoneEntryScreen';
import OtpVerificationScreen from '../screens/auth/OtpVerificationScreen';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();

const AuthNavigator: React.FC = () => {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="AuthLoading" component={AuthLoadingScreen} />
      <AuthStack.Screen name="Onboarding">
        {props => (
          <OnboardingScreen {...props} onComplete={() => props.navigation.navigate('PhoneEntry')} />
        )}
      </AuthStack.Screen>
      <AuthStack.Screen name="PhoneEntry" component={PhoneEntryScreen} />
      <AuthStack.Screen name="OtpVerification" component={OtpVerificationScreen} />
    </AuthStack.Navigator>
  );
};

export default AuthNavigator;
