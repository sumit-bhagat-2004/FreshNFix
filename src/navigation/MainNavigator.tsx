/**
 * Main App Navigator - Now with a Product Details Screen!
 */

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/main/HomeScreen';
import ProductDetailsScreen from '../screens/main/ProductDetailsScreen'; // 1. Import the new screen
import CategoryProductsScreen from '../screens/main/CategoryProductsScreen'; // Import CategoryProductsScreen

const Stack = createNativeStackNavigator();

const MainNavigator: React.FC = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainHome" component={HomeScreen} />
      {/* 2. Add the new screen to the stack */}
      <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} />
      <Stack.Screen name="CategoryProducts" component={CategoryProductsScreen} />
    </Stack.Navigator>
  );
};

export default MainNavigator;
