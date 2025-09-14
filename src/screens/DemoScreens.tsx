/**
 * Demo Screen Components
 * Simple placeholders to test navigation
 */

import React from 'react';
import { Pressable } from 'react-native';
import { HomeStackScreenProps } from '../types/navigation';
import { Typography, Heading1, BodyText } from '../components/Typography/Typography';
import { Center } from '../components/Layout/Layout';
import { useTheme } from '../contexts/ThemeContext';

/**
 * A generic screen component for our demos
 */
const DemoScreen: React.FC<{
  title: string;
  children?: React.ReactNode;
}> = ({ title, children }) => {
  const { theme } = useTheme();
  return (
    <Center style={{ flex: 1, backgroundColor: theme.colors.background, padding: 16 }}>
      <Heading1 style={{ marginBottom: 16, textAlign: 'center' }}>{title}</Heading1>
      {children}
    </Center>
  );
};

// Specific screens for each tab
export const HomeScreen: React.FC<HomeStackScreenProps<'HomeScreen'>> = ({ navigation }) => {
  return (
    <DemoScreen title="🏠 Home">
      <Pressable
        onPress={() =>
          navigation.navigate('CategoryList', { categoryId: '123', categoryName: 'Fruits' })
        }
      >
        <BodyText color="primary">Go to a Category</BodyText>
      </Pressable>
    </DemoScreen>
  );
};

export const CategoryListScreen: React.FC<HomeStackScreenProps<'CategoryList'>> = ({ route }) => (
  <DemoScreen title={`Category: ${route.params.categoryName}`} />
);

export const SearchScreen: React.FC = () => <DemoScreen title="🔍 Search" />;
export const CartScreen: React.FC = () => <DemoScreen title="🛒 Cart" />;
export const OrdersScreen: React.FC = () => <DemoScreen title="📦 Orders" />;
export const ProfileScreen: React.FC = () => <DemoScreen title="👤 Profile" />;

// A modal screen
export const ProductDetailsScreen: React.FC = () => <DemoScreen title="Product Details Modal" />;
export const SettingsScreen: React.FC = () => <DemoScreen title="Settings Modal" />;
