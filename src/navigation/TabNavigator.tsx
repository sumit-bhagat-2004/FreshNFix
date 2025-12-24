/**
 * Main Tab Navigator
 * Defines the primary tab bar for the application.
 */
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/main/HomeScreen';
import RestaurantListScreen from '../screens/main/RestaurantListScreen';
import { CartScreen } from '../screens/main/CartScreen';
import OrderHistoryScreen from '../screens/main/OrderHistoryScreen'; // Import new screen

// --- ADD THIS IMPORT ---
import ProfileScreen from '../screens/main/ProfileScreen';
import { useTheme } from '../contexts/ThemeContext';
import Icon from 'react-native-vector-icons/Ionicons'; // Using Ionicons for icons

const Tab = createBottomTabNavigator();

// Define tab bar icon function outside component to avoid recreation on each render
const getTabBarIcon = (
  route: any,
  focused: boolean,
  color: string,
  size: number
): React.ReactElement => {
  let iconName: string;

  if (route.name === 'Home') {
    iconName = focused ? 'home' : 'home-outline';
  } else if (route.name === 'Restaurants') {
    iconName = focused ? 'restaurant' : 'restaurant-outline';
  } else if (route.name === 'Cart') {
    iconName = focused ? 'basket' : 'basket-outline';
  } else if (route.name === 'Orders') {
    iconName = focused ? 'receipt' : 'receipt-outline';
  } else if (route.name === 'Profile') {
    iconName = focused ? 'person' : 'person-outline';
  } else {
    iconName = 'help-circle-outline';
  }

  return <Icon name={iconName} size={size} color={color} />;
};

const TabNavigator: React.FC = () => {
  const { theme } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.colors.background,
          borderTopColor: theme.colors.border,
        },
        tabBarIcon: ({ focused, color, size }: { focused: boolean; color: string; size: number }) =>
          getTabBarIcon(route, focused, color, size),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Restaurants" component={RestaurantListScreen} />
      <Tab.Screen name="Cart" component={CartScreen} />
      <Tab.Screen name="Orders" component={OrderHistoryScreen} />
      
      {/* --- ADD THIS NEW SCREEN --- */}
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

export default TabNavigator;
