/**
 * App Navigator - Handles Auth vs Main App Flow
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useAuth } from '../hooks/redux';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator'; // Note the change here
import { useTheme } from '../contexts/ThemeContext';
import { createNavigationTheme } from './NavigationTheme';
import { useCheckUserRole } from '../hooks/useCheckUserRole';

const Stack = createNativeStackNavigator();

const AppNavigator: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { theme, isDarkMode } = useTheme();
  const navigationTheme = createNavigationTheme(theme, isDarkMode);

  // Check and set user role when authentication state changes
  useCheckUserRole();

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          gestureEnabled: true,
        }}
      >
        {isAuthenticated ? (
          <Stack.Screen
            name="MainApp"
            component={MainNavigator}
            options={{ gestureEnabled: false }}
          />
        ) : (
          <Stack.Screen name="Auth" component={AuthNavigator} options={{ gestureEnabled: false }} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
