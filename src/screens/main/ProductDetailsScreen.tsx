/**
 * Product Details Screen - Displays detailed information about a single product
 */

import React from 'react';
import { ScrollView, ActivityIndicator, Image, StyleSheet } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useGetProductDetailsQuery } from '../../store/apiSlice'; // Adjust path if needed
import { Layout } from '../../components/Layout/Layout'; // Adjust path if needed
import { useTheme } from '../../contexts/ThemeContext'; // Adjust path if needed
import { Typography } from '../../components/Typography/Typography'; // Adjust path if needed
import type { RouteProp } from '@react-navigation/native';
import type { RootStackParamList } from '../../types/navigation';

const ProductDetailsScreen: React.FC = () => {
  const { theme } = useTheme();
  const route = useRoute<RouteProp<RootStackParamList, 'ProductDetails'>>();
  const { productId } = route.params;

  // Use the RTK Query hook to fetch data for a single product
  const { data: product, isLoading, isError } = useGetProductDetailsQuery(productId);

  if (isLoading) {
    return (
      <Layout style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </Layout>
    );
  }

  if (isError || !product) {
    return (
      <Layout style={styles.center}>
        <Typography variant="h4" color="error">
          Product Not Found
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Could not load the product details.
        </Typography>
      </Layout>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Image
        source={{ uri: product.images?.[0]?.url || 'https://via.placeholder.com/400x250' }}
        style={styles.image}
      />
      <Layout padding="md">
        <Typography variant="h3">{product.name}</Typography>
        <Typography variant="h5" color="primary" style={styles.price}>
          ${product.price.toFixed(2)}
        </Typography>
        <Typography variant="body1" color="textSecondary">
          {product.description}
        </Typography>
      </Layout>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: 250,
  },
  price: {
    marginVertical: 8,
  },
});

export default ProductDetailsScreen;
