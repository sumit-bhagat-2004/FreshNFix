import React from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { useGetProductsQuery } from '../../store/apiSlice'; // Adjust path if needed
import { ProductList } from '../../components/Product/ProductList'; // Adjust path if needed
import { Layout } from '../../components/Layout/Layout'; // Adjust path if needed
import { useTheme } from '../../contexts/ThemeContext'; // Adjust path if needed
import { Typography } from '../../components/Typography/Typography'; // Adjust path if needed

const HomeScreen: React.FC = () => {
  const { theme } = useTheme();

  // Use the RTK Query hook to fetch data
  const {
    data: products, // Rename 'data' to 'products' for clarity
    isLoading,
    isError,
    error,
  } = useGetProductsQuery();

  // Debug logging
  console.log('HomeScreen - API State:', {
    isLoading,
    isError,
    error,
    productsCount: products?.length,
  });

  // 1. Handle Loading State
  if (isLoading) {
    return (
      <Layout style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Typography variant="body1">Loading delicious items...</Typography>
      </Layout>
    );
  }

  // 2. Handle Error State
  if (isError) {
    return (
      <Layout style={styles.centerContainer}>
        <Typography variant="h4" color="error">
          Oops! Something went wrong.
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Could not fetch products.
        </Typography>
        {/* You can log the specific error for debugging */}
        {/* <Text>{JSON.stringify(error)}</Text> */}
      </Layout>
    );
  }

  // 3. Handle Success State
  return (
    <Layout style={styles.container}>
      <ProductList products={products || []} loading={isLoading} />
    </Layout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default HomeScreen;
