/**
 * Demo Screen Components
 * Simple placeholders to test navigation
 */

import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { HomeStackScreenProps } from '../types/navigation';
import { Heading1, BodyText } from '../components/Typography/Typography';
import { Center } from '../components/Layout/Layout';
import { useAppDispatch } from '../hooks/redux';
import { signOutUser } from '../store/slices/authSlice';

/**
 * A generic screen component for our demos
 */
const DemoScreen: React.FC<{
  title: string;
  iconName: string;
  children?: React.ReactNode;
}> = ({ title, iconName, children }) => {
  return (
    <Center style={styles.demoContainer}>
      <Ionicons name={iconName} size={64} color="#007AFF" style={styles.icon} />
      <Heading1 style={styles.demoTitle}>{title}</Heading1>
      {children}
    </Center>
  );
};

// Specific screens for each tab
export const HomeScreen: React.FC<HomeStackScreenProps<'HomeScreen'>> = ({ navigation }) => {
  return (
    <DemoScreen title="Home" iconName="home">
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
  <DemoScreen title={`Category: ${route.params.categoryName}`} iconName="list" />
);

export const SearchScreen: React.FC = () => <DemoScreen title="Search" iconName="search" />;
export const CartScreen: React.FC = () => <DemoScreen title="Cart" iconName="basket" />;
export const OrdersScreen: React.FC = () => <DemoScreen title="Orders" iconName="cube" />;

export const ProfileScreen: React.FC = () => {
  const dispatch = useAppDispatch();

  const handleLogout = (): void => {
    dispatch(signOutUser());
  };

  return (
    <DemoScreen title="Profile" iconName="person">
      <Pressable onPress={handleLogout} style={styles.logoutButton}>
        <BodyText color="error">Logout</BodyText>
      </Pressable>
    </DemoScreen>
  );
};

// A modal screen
export const ProductDetailsScreen: React.FC = () => (
  <DemoScreen title="Product Details Modal" iconName="eye" />
);
export const SettingsScreen: React.FC = () => (
  <DemoScreen title="Settings Modal" iconName="settings" />
);

const styles = StyleSheet.create({
  demoContainer: {
    flex: 1,
    padding: 16,
  },
  icon: {
    marginBottom: 16,
  },
  demoTitle: {
    marginBottom: 16,
    textAlign: 'center',
  },
  logoutButton: {
    marginTop: 20,
    padding: 10,
    backgroundColor: '#f0f0f0',
    borderRadius: 5,
  },
});
