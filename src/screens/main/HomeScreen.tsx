import React from 'react';
import { ActivityIndicator, StyleSheet, Image, View } from 'react-native';
import { useGetProductsQuery } from '../../store/apiSlice'; // Adjust path if needed
import { ProductList } from '../../components/Product/ProductList'; // Adjust path if needed
import CategoryList from '../../components/Product/CategoryList'; // 1. Import CategoryList
import { Layout } from '../../components/Layout/Layout'; // Adjust path if needed
import { useTheme } from '../../contexts/ThemeContext'; // Adjust path if needed
import { Typography } from '../../components/Typography/Typography'; // Adjust path if needed
import { Images } from '../../assets'; // Import assets
import { useAuthUser } from '../../hooks/redux'; // Import useAuthUser

const HomeScreen: React.FC = () => {
  const { theme } = useTheme();
  const currentUser = useAuthUser();
  console.log('HomeScreen - currentUser:', currentUser);
  console.log('HomeScreen - userId being sent:', currentUser?.id || null);
  const {
    data: allProducts,
    isLoading,
    isError,
  } = useGetProductsQuery({ userId: currentUser?.id || null });
  console.log(
    'HomeScreen - products isFavorite status:',
    allProducts?.map(p => ({ id: p.id, isFavorite: p.isFavorite }))
  );

  if (isLoading) {
    return (
      <Layout style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Typography variant="body1">Loading delicious items...</Typography>
      </Layout>
    );
  }

  if (isError) {
    return (
      <Layout style={styles.centerContainer}>
        <Typography variant="h4" color="error">
          Oops! Something went wrong.
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Could not fetch products.
        </Typography>
      </Layout>
    );
  }

  return (
    <Layout style={styles.container}>
      {/* Header with Logo */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: theme.colors.surface,
            borderBottomColor: theme.colors.border,
          },
        ]}
      >
        <Image source={Images.logo} style={styles.logo} resizeMode="contain" />
        <Typography variant="h4" style={{ ...styles.appTitle, color: theme.colors.primary }}>
          FreshNFix
        </Typography>
      </View>

      {/* 2. Add the CategoryList component */}
      <CategoryList />

      {/* The existing ProductList component with all products */}
      <ProductList products={allProducts || []} loading={isLoading} />
    </Layout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'background', // Will be overridden by theme
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  logo: {
    width: 40,
    height: 40,
    marginRight: 12,
  },
  appTitle: {
    fontWeight: '700',
  },
});

export default HomeScreen;
