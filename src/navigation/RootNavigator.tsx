/**
 * Root Navigator
 * This file contains the complete navigation structure for the app.
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from '../contexts/ThemeContext';
import { createNavigationTheme } from './NavigationTheme';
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

/**
 * Home Stack Navigator
 * Nested inside the Home Tab
 */
function HomeStackNavigator() {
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
function MainTabNavigator() {
  return (
    <MainTab.Navigator screenOptions={{ headerShown: false }}>
      <MainTab.Screen
        name="HomeTab"
        component={HomeStackNavigator}
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => (
            <HomeTabIcon color={color} size={size} focused={false} />
          ),
        }}
      />
      <MainTab.Screen
        name="SearchTab"
        component={SearchScreen}
        options={{
          title: 'Search',
          tabBarIcon: ({ color, size }) => (
            <SearchTabIcon color={color} size={size} focused={false} />
          ),
        }}
      />
      <MainTab.Screen
        name="CartTab"
        component={CartScreen}
        options={{
          title: 'Cart',
          tabBarIcon: ({ color, size }) => (
            <CartTabIcon color={color} size={size} focused={false} />
          ),
        }}
      />
      <MainTab.Screen
        name="OrdersTab"
        component={OrdersScreen}
        options={{
          title: 'Orders',
          tabBarIcon: ({ color, size }) => (
            <OrdersTabIcon color={color} size={size} focused={false} />
          ),
        }}
      />
      <MainTab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <ProfileTabIcon color={color} size={size} focused={false} />
          ),
        }}
      />
    </MainTab.Navigator>
  );
}

/**
 * Root Navigator
 * Contains the main tab navigator and all modal screens.
 */
export function RootNavigator() {
  const { theme, isDarkMode } = useTheme();
  const navigationTheme = createNavigationTheme(theme, isDarkMode);

  return (
    <NavigationContainer theme={navigationTheme}>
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
    </NavigationContainer>
  );
}
