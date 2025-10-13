/**
 * Main App Navigator - Now with a real Home Screen!
 */

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/main/HomeScreen'; // Import our new screen

const Stack = createNativeStackNavigator();

const MainNavigator: React.FC = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {/* The component is now HomeScreen instead of the temporary one */}
      <Stack.Screen name="MainHome" component={HomeScreen} />
    </Stack.Navigator>
  );
};

export default MainNavigator;
