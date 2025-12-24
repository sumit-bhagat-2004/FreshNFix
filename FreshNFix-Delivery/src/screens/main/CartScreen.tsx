import React from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Layout } from '../../components/Layout/Layout';
import ShoppingCart from '../../components/Cart/ShoppingCart'; // Import the component we just made

/**
 * CartScreen
 *
 * This screen displays the user's shopping cart.
 * It wraps the ShoppingCart component with a layout and safe area.
 */
export const CartScreen: React.FC = () => {
  return (
    <Layout style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
        {/* We can skip the 'top' edge if we have a header */}
        <ShoppingCart />
      </SafeAreaView>
    </Layout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF', // background color
  },
  safeArea: {
    flex: 1,
  },
});
