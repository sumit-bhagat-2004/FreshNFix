/**
 * Final App Component
 * Integrates all features: Architecture, Theme, Design System, Error Boundaries,
 * Navigation, State Management with Cognito Phone Auth, and Animated Splash Screen.
 */

import React, { useState, useEffect } from 'react';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from './src/store/store';
import { ThemeProvider } from './src/contexts/ThemeContext';
import { LoadingProvider } from './src/contexts/LoadingContext';
import { GlobalErrorBoundary } from './src/components/ErrorBoundary/GlobalErrorBoundary';
import AppNavigator from './src/navigation/AppNavigator';
import SplashScreen from './src/screens/SplashScreen';
import OnboardingScreen from './src/screens/onboarding/OnboardingScreen';
import { Amplify } from 'aws-amplify';
import { getCurrentUser } from 'aws-amplify/auth';
// Gesture handler root wrapper
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import { useLocation } from './src/hooks/useLocation';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppDispatch } from './src/hooks/redux';
import { setSearchLocation } from './src/store/slices/searchSlice';

// --- 2. IMPORT THE NOTIFICATION SERVICE ---
import { notificationService } from './src/services/NotificationService';

// --- ADD THIS IMPORT ---
import { paymentService } from './src/services/PaymentService';

// Test configuration with correct User Pool ID
const amplifyConfig = {
  aws_project_region: 'ap-south-1',
  aws_cognito_region: 'ap-south-1',
  aws_user_pools_id: 'ap-south-1_F2GDFJHrk',
  aws_user_pools_web_client_id: '74tk9q0mqp5reptso2bf1b6d8u',
  aws_cognito_username_attributes: ['PHONE_NUMBER'],
  aws_cognito_social_providers: [],
  aws_cognito_signup_attributes: ['PHONE_NUMBER'],
  aws_cognito_mfa_configuration: 'OFF',
  aws_cognito_mfa_types: ['SMS'],
  aws_cognito_password_protection_settings: {
    passwordPolicyMinLength: 8,
    passwordPolicyCharacters: [],
  },
  aws_cognito_verification_mechanisms: ['PHONE_NUMBER'],
};

// Configure Amplify with manual configuration using correct User Pool ID
Amplify.configure(amplifyConfig);

// --- ADD THIS IMPORT ---
import { useRegisterFCMTokenMutation } from './src/store/apiSlice';
import { selectUserId } from './src/store/slices/authSlice';
import { useSelector } from 'react-redux';
import { Platform } from 'react-native';
import DeviceInfo from 'react-native-device-info';

// Location-aware wrapper component
const AppWithLocation: React.FC = () => {
  const dispatch = useAppDispatch();
  const { getCurrentLocation, location, permissionGranted, error } = useLocation();
  const [registerFCMToken] = useRegisterFCMTokenMutation();
  const userId = useSelector(selectUserId);

  console.log('🏠 AppWithLocation: Component mounted');

  // Fetch location when the app mounts
  useEffect(() => {
    console.log('🏠 AppWithLocation: useEffect triggered, calling getCurrentLocation');
    getCurrentLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dispatch location to Redux store when it's successfully fetched
  useEffect(() => {
    console.log('🏠 AppWithLocation: Location effect triggered', {
      location,
      permissionGranted,
      error,
    });
    if (location) {
      console.log('📍 Dispatching location to Redux:', location);
      dispatch(setSearchLocation(location));
    }
    // Handle permission errors gracefully - still allow app to function
    if (error) {
      console.warn('⚠️ Location error (non-blocking):', error);
      // Even with error, we may have a fallback location
      if (location) {
        console.log('📍 Using fallback location despite error');
        dispatch(setSearchLocation(location));
      }
    }
  }, [location, permissionGranted, error, dispatch]);

  // Register FCM token when user logs in
  useEffect(() => {
    const registerToken = async () => {
      if (userId) {
        const fcmToken = notificationService.getToken();
        if (fcmToken) {
          try {
            console.log('🔔 Registering FCM token for user:', userId);
            const deviceId = await DeviceInfo.getUniqueId();
            await registerFCMToken({
              userId,
              fcmToken,
              deviceType: Platform.OS as 'ios' | 'android',
              deviceId,
            }).unwrap();
            console.log('🔔 FCM token registered successfully');
          } catch (error) {
            console.error('🔔 Failed to register FCM token:', error);
          }
        } else {
          console.log('🔔 No FCM token available yet, will retry');
          // Token might not be available immediately, retry after a delay
          setTimeout(registerToken, 2000);
        }
      }
    };

    registerToken();
  }, [userId, registerFCMToken]);

  return (
    <LoadingProvider>
      {/* Ensure status bar is opaque over app content so SafeArea insets work predictably */}
      <StatusBar backgroundColor="transparent" translucent={false} />
      <AppNavigator />
    </LoadingProvider>
  );
};

const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  // --- 3. ADD useEffect HOOK TO CONFIGURE NOTIFICATIONS ---
  useEffect(() => {
    // Configure push notifications on app load
    // Pass callback to register token with backend when received
    notificationService.configure(async (fcmToken: string) => {
      console.log('🔔 FCM Token received in App.tsx:', fcmToken);
      // We'll register the token after user logs in
      // For now, just store it locally or in Redux if needed
    });

    // --- ADD THIS LINE ---
    // Initialize the payment service (for device fingerprinting, etc.)
    paymentService.initialize();
  }, []); // The empty array ensures this only runs once

  const handleSplashFinish = async (): Promise<void> => {
    setShowSplash(false);
    // Check if user is authenticated
    try {
      await getCurrentUser();
      // User is authenticated, go directly to main app
      setShowOnboarding(false);
    } catch {
      // User not authenticated, show onboarding
      setShowOnboarding(true);
    }
  };

  const handleOnboardingComplete = (): void => {
    setShowOnboarding(false);
  };

  // Show splash screen first, then main app
  if (showSplash) {
    return (
      <GestureHandlerRootView style={styles.gestureRoot}>
        <ThemeProvider>
          <SplashScreen onFinish={handleSplashFinish} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
  }

  if (showOnboarding) {
    return (
      <GestureHandlerRootView style={styles.gestureRoot}>
        <ThemeProvider>
          <OnboardingScreen onComplete={handleOnboardingComplete} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
  }

  return (
    // Provide the Redux store to the app
    <GestureHandlerRootView style={styles.gestureRoot}>
      <Provider store={store}>
        {/* Persist and rehydrate the store on app launch */}
        <PersistGate loading={null} persistor={persistor}>
          {/* Provide the theme system */}
          <ThemeProvider>
            {/* Provide the error safety net */}
            <GlobalErrorBoundary>
              {/* Provide the global loading overlay and location-aware navigation */}
              <SafeAreaProvider>
                <AppWithLocation />
              </SafeAreaProvider>
            </GlobalErrorBoundary>
          </ThemeProvider>
        </PersistGate>
      </Provider>
    </GestureHandlerRootView>
  );
};

export default App;

const styles = StyleSheet.create({
  gestureRoot: {
    flex: 1,
  },
});
