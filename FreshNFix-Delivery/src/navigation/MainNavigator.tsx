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

// Import the OrderDetailsScreen
import OrderDetailsScreen from '../screens/main/OrderDetailsScreen';

// --- ADD THIS IMPORT ---
import OrderTrackingScreen from '../screens/main/OrderTrackingScreen';

// --- ADD THIS IMPORT ---
import EditProfileScreen from '../screens/main/EditProfileScreen';

// --- ADD THIS IMPORT ---
import { AddressManagementScreen } from '../screens/main/AddressManagementScreen';

// --- ADD THIS IMPORT ---
import { PaymentManagementScreen } from '../screens/main/PaymentManagementScreen';

// --- ADD THIS IMPORT ---
import SecurityScreen from '../screens/main/SecurityScreen';

// --- ADD THIS IMPORT ---
import HelpSupportScreen from '../screens/main/HelpSupportScreen';

// --- ADD THIS IMPORT ---
import SupportTicketsScreen from '../screens/main/SupportTicketsScreen';

// --- ADD THIS IMPORT ---
import DeliveryBoyOrdersScreen from '../screens/main/DeliveryBoyOrdersScreen';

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

      {/* --- ORDER DETAILS SCREEN --- */}
      <Stack.Screen
        name="OrderDetails"
        component={OrderDetailsScreen}
        options={{
          headerShown: true,
          title: 'Order Details',
        }}
      />
      {/* --- END ORDER DETAILS SCREEN --- */}

      {/* --- ADD THIS NEW SCREEN --- */}
      <Stack.Screen
        name="OrderTracking"
        component={OrderTrackingScreen}
        options={{
          headerShown: true,
          title: 'Track Order',
          presentation: 'modal',
        }}
      />
      {/* --- END ORDER TRACKING SCREEN --- */}

      {/* --- ADD THIS NEW SCREEN --- */}
      <Stack.Screen
        name="EditProfile"
        component={EditProfileScreen}
        options={{
          headerShown: true,
          title: 'Edit Profile',
          presentation: 'modal',
        }}
      />
      {/* --- END EDIT PROFILE SCREEN --- */}

      {/* --- ADD THIS NEW SCREEN --- */}
      <Stack.Screen
        name="AddressManagement"
        component={AddressManagementScreen}
        options={{
          headerShown: true,
          title: 'My Addresses',
          presentation: 'modal',
        }}
      />
      {/* --- END ADDRESS MANAGEMENT SCREEN --- */}

      {/* --- ADD THIS NEW SCREEN --- */}
      <Stack.Screen
        name="PaymentManagement"
        component={PaymentManagementScreen}
        options={{
          headerShown: true,
          title: 'Payment Methods',
          presentation: 'modal',
        }}
      />
      {/* --- END PAYMENT MANAGEMENT SCREEN --- */}

      {/* --- ADD THIS NEW SCREEN --- */}
      <Stack.Screen
        name="Security"
        component={SecurityScreen}
        options={{
          headerShown: true,
          title: 'Security',
          presentation: 'modal',
        }}
      />
      {/* --- END SECURITY SCREEN --- */}

      {/* --- ADD THIS NEW SCREEN --- */}
      <Stack.Screen
        name="HelpSupport"
        component={HelpSupportScreen}
        options={{
          headerShown: false,
          presentation: 'modal',
        }}
      />
      {/* --- END HELP SUPPORT SCREEN --- */}

      {/* --- ADD THIS NEW SCREEN --- */}
      <Stack.Screen
        name="SupportTickets"
        component={SupportTicketsScreen}
        options={{
          headerShown: false,
          presentation: 'modal',
        }}
      />
      {/* --- END SUPPORT TICKETS SCREEN --- */}

      {/* --- DELIVERY BOY ORDERS SCREEN --- */}
      <Stack.Screen
        name="DeliveryBoyOrders"
        component={DeliveryBoyOrdersScreen}
        options={{
          headerShown: true,
          title: 'My Deliveries',
          presentation: 'card',
        }}
      />
      {/* --- END DELIVERY BOY ORDERS SCREEN --- */}
    </Stack.Navigator>
  );
};

export default MainNavigator;
