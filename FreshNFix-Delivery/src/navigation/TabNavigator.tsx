/**
 * Main Tab Navigator
 * Defines the primary tab bar for the application.
 */
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import DashboardScreen from '../screens/main/DashboardScreen';
import { InventoryScreen } from '../screens/main/InventoryScreen';
import OrderManagementScreen from '../screens/main/OrderManagementScreen';
import StaffManagementScreen from '../screens/main/StaffManagementScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import { useTheme } from '../contexts/ThemeContext';
import { usePermissions } from '../hooks/usePermissions';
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

  if (route.name === 'Dashboard') {
    iconName = focused ? 'grid' : 'grid-outline';
  } else if (route.name === 'Inventory') {
    iconName = focused ? 'cube' : 'cube-outline';
  } else if (route.name === 'Orders') {
    iconName = focused ? 'receipt' : 'receipt-outline';
  } else if (route.name === 'Staff') {
    iconName = focused ? 'people' : 'people-outline';
  } else if (route.name === 'Profile') {
    iconName = focused ? 'person' : 'person-outline';
  } else {
    iconName = 'help-circle-outline';
  }

  return <Icon name={iconName} size={size} color={color} />;
};

const TabNavigator: React.FC = () => {
  const { theme } = useTheme();
  const permissions = usePermissions();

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
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      {permissions.canChangePrice && (
        <Tab.Screen name="Inventory" component={InventoryScreen} />
      )}
      {permissions.canViewOrders && (
        <Tab.Screen name="Orders" component={OrderManagementScreen} />
      )}
      {permissions.canManageStaff && (
        <Tab.Screen name="Staff" component={StaffManagementScreen} />
      )}
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

export default TabNavigator;
