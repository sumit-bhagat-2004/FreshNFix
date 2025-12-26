/**
 * Navigation Type Definitions
 * Provides full TypeScript support for all navigation operations
 * Updated for React Navigation 7.x
 */

import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';

// Root navigation structure
export type RootStackParamList = {
  // Main app screens (which will contain the tabs)
  MainTabs: undefined;

  // Modal screens (presented over other screens)
  ProductDetails: { productId: string; source?: 'search' | 'category' | 'recommendation' };
  OrderDetails: { orderId: string };
  Checkout: { cartId?: string };
  Settings: undefined;

  // NEW: Add BarcodeScannerScreen
  BarcodeScanner: undefined;
  
  // Help & Support Screen
  HelpSupport: undefined;
  
  // Support Tickets Screen
  SupportTickets: undefined;
  
  // Profile related screens
  EditProfile: undefined;
  AddressManagement: undefined;
  PaymentManagement: undefined;
  Security: undefined;
  OrderTracking: undefined;
  DeliveryBoyOrders: undefined;
};

// Main tab navigation
export type MainTabParamList = {
  Home: undefined;
  Restaurants: undefined;
  Cart: undefined;
};

// Home stack (nested in Home tab)
export type HomeStackParamList = {
  HomeScreen: undefined;
  CategoryList: { categoryId: string; categoryName: string };
  ProductList: {
    categoryId?: string;
    searchQuery?: string;
  };
};

// Auth stack for authentication flow
export type AuthStackParamList = {
  AuthLoading: undefined;
  Onboarding: undefined;
  PhoneEntry: undefined;
  OtpVerification: {
    phoneNumber: string;
    formattedPhone: string;
    flowType?: 'VERIFY_PHONE' | 'ENTER_OTP' | 'CONFIRMATION_REQUIRED' | 'CUSTOM_CHALLENGE';
  };
};

// Screen prop types for type-safe navigation
export type RootStackScreenProps<Screen extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  Screen
>;

export type MainTabScreenProps<Screen extends keyof MainTabParamList> = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, Screen>,
  NativeStackScreenProps<RootStackParamList>
>;

export type HomeStackScreenProps<Screen extends keyof HomeStackParamList> = CompositeScreenProps<
  NativeStackScreenProps<HomeStackParamList, Screen>,
  MainTabScreenProps<'Home'>
>;

// Auth stack screen props for type-safe navigation
export type AuthStackScreenProps<Screen extends keyof AuthStackParamList> = NativeStackScreenProps<
  AuthStackParamList,
  Screen
>;

// Global navigation prop type (accessible from any screen)
declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
