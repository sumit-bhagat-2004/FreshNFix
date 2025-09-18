/**
 * Demo Screen Components
 * Simple placeholders to test navigation
 */

import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { HomeStackScreenProps } from '../types/navigation';
import { Heading1, BodyText } from '../components/Typography/Typography';
import { Center } from '../components/Layout/Layout';

/**
 * A generic screen component for our demos
 */
const DemoScreen: React.FC<{
  title: string;
  children?: React.ReactNode;
}> = ({ title, children }) => {
  return (
    <Center style={styles.demoContainer}>
      <Heading1 style={styles.demoTitle}>{title}</Heading1>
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

const styles = StyleSheet.create({
  demoContainer: {
    flex: 1,
    padding: 16,
  },
  demoTitle: {
    marginBottom: 16,
    textAlign: 'center',
  },
});
