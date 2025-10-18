/**
 * Main App Navigator
 * This navigator contains the primary TabNavigator and any screens
 * that should appear over the tabs (e.g., detail screens).
 */
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import TabNavigator from './TabNavigator'; // Import our new TabNavigator
import ProductDetailsScreen from '../screens/main/ProductDetailsScreen';
import CategoryProductsScreen from '../screens/main/CategoryProductsScreen';

const Stack = createNativeStackNavigator();

const MainNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        gestureEnabled: true,
      }}
    >
      <Stack.Screen
        name="MainTabs"
        component={TabNavigator}
        options={{
          headerShown: false,
          gestureEnabled: false, // Disable swipe back on main tabs
        }}
      />
      <Stack.Screen
        name="ProductDetails"
        component={ProductDetailsScreen}
        options={{
          headerShown: false,
          gestureEnabled: true, // Enable swipe back gesture
        }}
      />
      <Stack.Screen
        name="CategoryProducts"
        component={CategoryProductsScreen}
        options={{
          headerShown: false,
          gestureEnabled: true, // Enable swipe back gesture
        }}
      />
    </Stack.Navigator>
  );
};

export default MainNavigator;
