/**
 * Tab Bar Icons
 * Provides consistent icons for navigation tabs using react-native-vector-icons
 */

import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons'; // A popular icon set

export interface TabBarIconProps {
  focused: boolean;
  color: string;
  size: number;
}

// We'll use the Ionicons set. You can browse all icons here:
// https://ionic.io/ionicons

export const HomeTabIcon: React.FC<TabBarIconProps> = ({ color, size }) => (
  <Icon name="home-outline" color={color} size={size} />
);
export const SearchTabIcon: React.FC<TabBarIconProps> = ({ color, size }) => (
  <Icon name="search-outline" color={color} size={size} />
);
export const CartTabIcon: React.FC<TabBarIconProps> = ({ color, size }) => (
  <Icon name="cart-outline" color={color} size={size} />
);
export const OrdersTabIcon: React.FC<TabBarIconProps> = ({ color, size }) => (
  <Icon name="reader-outline" color={color} size={size} />
);
export const ProfileTabIcon: React.FC<TabBarIconProps> = ({ color, size }) => (
  <Icon name="person-outline" color={color} size={size} />
);
