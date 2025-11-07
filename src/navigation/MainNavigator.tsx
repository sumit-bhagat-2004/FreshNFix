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

// NEW: Import the BarcodeScannerScreen
import BarcodeScannerScreen from '../screens/main/BarcodeScannerScreen';

// Import the CheckoutScreen
import { CheckoutScreen } from '../screens/main/CheckoutScreen';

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

      {/* --- NEW BARCODE SCANNER SCREEN --- */}
      <Stack.Screen
        name="BarcodeScanner" // Matches the name in RootStackParamList
        component={BarcodeScannerScreen}
        options={{
          headerShown: false, // No header needed for camera view
          presentation: 'fullScreenModal', // Covers the whole screen
          animation: 'fade_from_bottom', // Nice entry animation
        }}
      />
      {/* --- END NEW SCREEN --- */}

      {/* --- CHECKOUT SCREEN --- */}
      <Stack.Screen
        name="Checkout"
        component={CheckoutScreen}
        options={{
          headerShown: true, // You might want a header on this screen
          title: 'Checkout',
        }}
      />
      {/* --- END CHECKOUT SCREEN --- */}
    </Stack.Navigator>
  );
};

export default MainNavigator;
