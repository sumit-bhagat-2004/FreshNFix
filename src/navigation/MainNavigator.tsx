/**
 * Main Navigator
 * This file contains the complete navigation structure for the app.
 */

import * as React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { RootStackParamList, MainTabParamList, HomeStackParamList } from '../types/navigation';
import {
  HomeTabIcon,
  SearchTabIcon,
  CartTabIcon,
  OrdersTabIcon,
  ProfileTabIcon,
} from './TabBarIcons';

// Import all our screens
import {
  HomeScreen,
  CategoryListScreen,
  SearchScreen,
  CartScreen,
  OrdersScreen,
  ProfileScreen,
  ProductDetailsScreen,
  SettingsScreen,
} from '../screens/DemoScreens';

// Create the navigator instances
const RootStack = createNativeStackNavigator<RootStackParamList>();
const MainTab = createBottomTabNavigator<MainTabParamList>();
const HomeStack = createNativeStackNavigator<HomeStackParamList>();

// Memoized icon components to avoid re-creation on every render
const HomeIcon = React.memo(
  ({ color, size, focused }: { color: string; size: number; focused: boolean }) => (
    <HomeTabIcon color={color} size={size} focused={focused} />
  )
);

const SearchIcon = React.memo(
  ({ color, size, focused }: { color: string; size: number; focused: boolean }) => (
    <SearchTabIcon color={color} size={size} focused={focused} />
  )
);

const CartIcon = React.memo(
  ({ color, size, focused }: { color: string; size: number; focused: boolean }) => (
    <CartTabIcon color={color} size={size} focused={focused} />
  )
);

const OrdersIcon = React.memo(
  ({ color, size, focused }: { color: string; size: number; focused: boolean }) => (
    <OrdersTabIcon color={color} size={size} focused={focused} />
  )
);

const ProfileIcon = React.memo(
  ({ color, size, focused }: { color: string; size: number; focused: boolean }) => (
    <ProfileTabIcon color={color} size={size} focused={focused} />
  )
);

// Icon render functions
const renderHomeIcon = ({
  color,
  size,
  focused,
}: {
  color: string;
  size: number;
  focused: boolean;
}): React.ReactElement => <HomeIcon color={color} size={size} focused={focused} />;

const renderSearchIcon = ({
  color,
  size,
  focused,
}: {
  color: string;
  size: number;
  focused: boolean;
}): React.ReactElement => <SearchIcon color={color} size={size} focused={focused} />;

const renderCartIcon = ({
  color,
  size,
  focused,
}: {
  color: string;
  size: number;
  focused: boolean;
}): React.ReactElement => <CartIcon color={color} size={size} focused={focused} />;

const renderOrdersIcon = ({
  color,
  size,
  focused,
}: {
  color: string;
  size: number;
  focused: boolean;
}): React.ReactElement => <OrdersIcon color={color} size={size} focused={focused} />;

const renderProfileIcon = ({
  color,
  size,
  focused,
}: {
  color: string;
  size: number;
  focused: boolean;
}): React.ReactElement => <ProfileIcon color={color} size={size} focused={focused} />;

/**
 * Home Stack Navigator
 * Nested inside the Home Tab
 */
function HomeStackNavigator(): React.ReactElement {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="HomeScreen" component={HomeScreen} />
      <HomeStack.Screen name="CategoryList" component={CategoryListScreen} />
    </HomeStack.Navigator>
  );
}

/**
 * Main Tab Navigator
 * This is the primary navigation with tabs at the bottom.
 */
function MainTabNavigator(): React.ReactElement {
  return (
    <MainTab.Navigator screenOptions={{ headerShown: false }}>
      <MainTab.Screen
        name="HomeTab"
        component={HomeStackNavigator}
        options={{
          title: 'Home',
          tabBarIcon: renderHomeIcon,
        }}
      />
      <MainTab.Screen
        name="SearchTab"
        component={SearchScreen}
        options={{
          title: 'Search',
          tabBarIcon: renderSearchIcon,
        }}
      />
      <MainTab.Screen
        name="CartTab"
        component={CartScreen}
        options={{
          title: 'Cart',
          tabBarIcon: renderCartIcon,
        }}
      />
      <MainTab.Screen
        name="OrdersTab"
        component={OrdersScreen}
        options={{
          title: 'Orders',
          tabBarIcon: renderOrdersIcon,
        }}
      />
      <MainTab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          title: 'Profile',
          tabBarIcon: renderProfileIcon,
        }}
      />
    </MainTab.Navigator>
  );
}

/**
 * Main Navigator
 * Contains the main tab navigator and all modal screens.
 */
export function MainNavigator(): React.ReactElement {
  return (
    <RootStack.Navigator>
      <RootStack.Screen
        name="MainTabs"
        component={MainTabNavigator}
        options={{ headerShown: false }}
      />
      {/* Modal Screens */}
      <RootStack.Group screenOptions={{ presentation: 'modal' }}>
        <RootStack.Screen name="ProductDetails" component={ProductDetailsScreen} />
        <RootStack.Screen name="Settings" component={SettingsScreen} />
      </RootStack.Group>
    </RootStack.Navigator>
  );
}
