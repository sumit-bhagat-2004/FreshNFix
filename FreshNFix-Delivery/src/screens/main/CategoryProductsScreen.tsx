/**
 * Category Products Screen
 * Displays a list of products filtered by a specific category.
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { apiSlice } from '../../store/apiSlice'; // Adjust path if needed
import { ProductList } from '../../components/Product/ProductList'; // Adjust path if needed
import { Layout, SafeLayout } from '../../components/Layout/Layout'; // Adjust path if needed
import { Typography } from '../../components/Typography/Typography'; // Adjust path if needed
import { useTheme } from '../../contexts/ThemeContext'; // Adjust path if needed
import { TouchableOpacity } from 'react-native-gesture-handler';
import { FullScreenLoader } from '../../components/Loading/LoadingComponents';

// Use the specific hook for fetching products by category
const { useGetCategoryWithProductsQuery } = apiSlice;

const CategoryProductsScreen: React.FC = () => {
  const { theme } = useTheme();
  const route = useRoute();
  const navigation = useNavigation();
  const { categoryId, categoryName } = route.params as { categoryId: string; categoryName: string };

  // This hook fetches products for the given categoryId
  const { data, isLoading, isError } = useGetCategoryWithProductsQuery({ categoryId });

  const products = data?.products || [];

  console.log('CategoryProductsScreen - Raw data:', data);
  console.log('CategoryProductsScreen - Products found:', products.length);

  if (isLoading) {
    return <FullScreenLoader message={`Loading ${categoryName} products...`} />;
  }

  if (isError) {
    return (
      <Layout style={styles.center}>
        <Typography variant="h4" color="error">
          Oops! Something went wrong.
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Could not fetch products for this category.
        </Typography>
      </Layout>
    );
  }

  return (
    <SafeLayout edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Typography variant="h3">←</Typography>
        </TouchableOpacity>
        <Typography variant="h4">{categoryName}</Typography>
        <View style={styles.spacer} />
      </View>
      <ProductList products={products} loading={isLoading} />
    </SafeLayout>
  );
};

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: 'background',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  spacer: {
    width: 20,
  },
});

export default CategoryProductsScreen;
