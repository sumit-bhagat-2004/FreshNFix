/**
 * Product List Components
 * Displays products in grid or list format with all necessary information
 */

import React from 'react';
import { FlatList, View, Dimensions, StyleSheet, TouchableOpacity } from 'react-native';
import FastImage from 'react-native-fast-image';
import { useNavigation } from '@react-navigation/native';
import { Product } from '../../types/product';
import { Typography, Caption } from '../Typography/Typography';
import { Layout, Column, Row, Card } from '../Layout/Layout';
import { useTheme } from '../../contexts/ThemeContext';
import { apiSlice } from '../../store/apiSlice';
import { useAuthUser } from '../../hooks/redux';
import type { RootStackParamList } from '../../types/navigation';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

// Use the generated hooks
const { useToggleProductFavoriteMutation } = apiSlice;

interface ProductListProps {
  products: Product[];
  loading?: boolean;
  viewMode?: 'grid' | 'list';
  numColumns?: number;
}

const ItemSeparator: React.FC = () => <View style={styles.itemSeparator} />;

const ListFooter: React.FC<{ loading: boolean; viewMode: 'grid' | 'list' }> = ({
  loading,
  viewMode,
}) => (loading ? <ProductLoadingPlaceholder count={4} viewMode={viewMode} /> : null);

export const ProductList: React.FC<ProductListProps> = ({
  products,
  loading = false,
  viewMode = 'grid',
  numColumns = 2,
}) => {
  console.log(
    'ProductList - products isFavorite status:',
    products.map(p => ({ id: p.id, isFavorite: p.isFavorite }))
  );
  const renderProduct = ({ item }: { item: Product }): React.JSX.Element =>
    viewMode === 'grid' ? <ProductGridItem product={item} /> : <ProductListItem product={item} />;

  const keyExtractor = (item: Product): string => item.id;

  return (
    <FlatList
      data={products}
      renderItem={renderProduct}
      keyExtractor={keyExtractor}
      numColumns={viewMode === 'grid' ? numColumns : 1}
      extraData={`${viewMode}-${numColumns}`}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.contentContainer}
      ItemSeparatorComponent={ItemSeparator}
      ListFooterComponent={<ListFooter loading={loading} viewMode={viewMode} />}
    />
  );
};

/**
 * Product Grid Item - Compact view for grid layout
 */
interface ProductItemProps {
  product: Product;
}

const ProductGridItem: React.FC<ProductItemProps> = ({ product }) => {
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const currentUser = useAuthUser();
  const [toggleFavorite, { isLoading: isTogglingFavorite }] = useToggleProductFavoriteMutation();

  console.log('ProductGridItem - currentUser:', currentUser);
  console.log('ProductGridItem - product:', product.id, product.name);

  const screenWidth = Dimensions.get('window').width;
  const itemWidth = (screenWidth - 32) / 2; // Account for padding and gap

  const handleProductPress = (): void => {
    if (currentUser) {
      // trackView({ userId: currentUser.id, productId: product.id })
    }
    // This line is now active!
    navigation.navigate('ProductDetails', { productId: product.id });
  };

  const handleFavoritePress = (): void => {
    console.log(
      `Favorite pressed for ${product.id} - currently: ${product.isFavorite}, toggling...`
    );
    if (currentUser && !isTogglingFavorite) {
      console.log('Toggling favorite for product:', product.id, 'user:', currentUser.id);
      toggleFavorite({
        userId: currentUser.id,
        productId: product.id,
      });
    } else {
      console.log('Cannot toggle favorite - user not authenticated or loading');
    }
  };

  return (
    <Card style={[styles.gridItem, { width: itemWidth }]} onPress={handleProductPress}>
      <Layout style={styles.relativeLayout}>
        <FastImage
          source={{
            uri: product.images?.[0]?.url || 'https://via.placeholder.com/200x150',
            priority: FastImage.priority.normal,
          }}
          style={[
            styles.image,
            {
              borderTopLeftRadius: theme.borderRadius.md,
              borderTopRightRadius: theme.borderRadius.md,
            },
          ]}
          resizeMode={FastImage.resizeMode.cover}
        />

        <TouchableOpacity style={styles.favoriteButton} onPress={handleFavoritePress}>
          <Card
            style={[
              styles.favoriteButtonInner,
              ...(product.isFavorite ? [styles.favoriteButtonActive] : []),
            ]}
          >
            <Typography
              variant="caption"
              style={
                product.isFavorite
                  ? { ...styles.smallFont, ...styles.favoriteTextActive }
                  : styles.smallFont
              }
            >
              {product.isFavorite ? '♥' : '♡'}
            </Typography>
          </Card>
        </TouchableOpacity>

        {product.discountPercentage && product.discountPercentage > 0 && (
          <Card backgroundColor="error" style={styles.discountBadge}>
            <Typography variant="caption" style={styles.tinyFont}>
              -{product.discountPercentage}%
            </Typography>
          </Card>
        )}

        {!product.isAvailable && (
          <Layout
            style={{
              ...styles.overlay,
              borderTopLeftRadius: theme.borderRadius.md,
              borderTopRightRadius: theme.borderRadius.md,
            }}
          >
            <Typography variant="body2" color="white">
              Unavailable
            </Typography>
          </Layout>
        )}
      </Layout>

      <Layout padding="sm">
        <Column gap="xs">
          <Typography variant="subtitle1" numberOfLines={2} style={styles.subtitleHeight}>
            {product.name}
          </Typography>

          <Caption color="textSecondary" numberOfLines={1}>
            {product.restaurant?.name}
          </Caption>

          <Row align="center" justify="space-between">
            <Row align="center" gap="xs">
              <Typography variant="caption" style={styles.smallFont}>
                ⭐ {product.rating?.toFixed(1)}
              </Typography>
              <Caption color="textSecondary">({product.reviewCount})</Caption>
            </Row>
            <Caption color="textSecondary">{product.estimatedDeliveryTime}</Caption>
          </Row>

          <Row align="center" gap="xs">
            <Typography variant="h5" color="primary">
              ₹{product.price?.toFixed(2)}
            </Typography>
            {product.originalPrice && product.originalPrice > product.price && (
              <Typography variant="body2" color="textSecondary" style={styles.strikethrough}>
                ₹{product.originalPrice.toFixed(2)}
              </Typography>
            )}
          </Row>
        </Column>
      </Layout>
    </Card>
  );
};

/**
 * Product List Item - Detailed view for list layout
 */
const ProductListItem: React.FC<ProductItemProps> = ({ product }) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const currentUser = useAuthUser();
  const [toggleFavorite, { isLoading: isTogglingFavorite }] = useToggleProductFavoriteMutation();

  console.log('ProductListItem - currentUser:', currentUser);
  console.log('ProductListItem - product:', product.id, product.name);

  const handleProductPress = (): void => {
    if (currentUser) {
      // trackView({ userId: currentUser.id, productId: product.id })
    }
    // This line is now active!
    navigation.navigate('ProductDetails', { productId: product.id });
  };

  const handleFavoritePress = (): void => {
    console.log(
      `Favorite pressed for ${product.id} - currently: ${product.isFavorite}, toggling...`
    );
    if (currentUser && !isTogglingFavorite) {
      console.log('Toggling favorite for product:', product.id, 'user:', currentUser.id);
      toggleFavorite({
        userId: currentUser.id,
        productId: product.id,
      });
    } else {
      console.log('Cannot toggle favorite - user not authenticated or loading');
    }
  };

  return (
    <Card style={styles.listItem} onPress={handleProductPress}>
      <Layout padding="md">
        <Row align="center" gap="md">
          <FastImage
            source={{
              uri: product.images?.[0]?.url || 'https://via.placeholder.com/80x80',
              priority: FastImage.priority.normal,
            }}
            style={styles.listImage}
            resizeMode={FastImage.resizeMode.cover}
          />

          <Layout style={styles.flexOne}>
            <Column gap="xs">
              <Typography variant="subtitle1" numberOfLines={1}>
                {product.name}
              </Typography>

              <Caption color="textSecondary" numberOfLines={1}>
                {product.restaurant?.name}
              </Caption>

              <Row align="center" justify="space-between">
                <Row align="center" gap="xs">
                  <Typography variant="caption" style={styles.smallFont}>
                    ⭐ {product.rating?.toFixed(1)}
                  </Typography>
                  <Caption color="textSecondary">({product.reviewCount})</Caption>
                </Row>

                <Typography variant="h6" color="primary">
                  ₹{product.price?.toFixed(2)}
                </Typography>
              </Row>
            </Column>
          </Layout>

          <TouchableOpacity style={styles.favoriteButton} onPress={handleFavoritePress}>
            <Card
              style={[
                styles.favoriteButtonInner,
                ...(product.isFavorite ? [styles.favoriteButtonActive] : []),
              ]}
            >
              <Typography
                variant="caption"
                style={
                  product.isFavorite
                    ? { ...styles.smallFont, ...styles.favoriteTextActive }
                    : styles.smallFont
                }
              >
                {product.isFavorite ? '♥' : '♡'}
              </Typography>
            </Card>
          </TouchableOpacity>
        </Row>
      </Layout>
    </Card>
  );
};

const ProductLoadingPlaceholder: React.FC<{ count: number; viewMode: 'grid' | 'list' }> = ({
  count,
  viewMode,
}) => {
  const { theme } = useTheme();
  const screenWidth = Dimensions.get('window').width;
  const itemWidth = (screenWidth - 32) / 2;

  if (viewMode === 'grid') {
    return (
      <>
        {Array.from({ length: count }, (_, index) => (
          <Card key={index} style={[styles.gridItem, { width: itemWidth }]}>
            <Layout style={styles.relativeLayout}>
              <View
                style={[
                  styles.placeholderImage,
                  {
                    backgroundColor: theme.colors.surface,
                    borderTopLeftRadius: theme.borderRadius.md,
                    borderTopRightRadius: theme.borderRadius.md,
                  },
                ]}
              />
            </Layout>
            <Layout padding="sm">
              <Column gap="xs">
                <View style={[styles.placeholderText, { backgroundColor: theme.colors.surface }]} />
                <View
                  style={[
                    styles.placeholderCaption,
                    styles.placeholderCaption60,
                    { backgroundColor: theme.colors.surface },
                  ]}
                />
                <View
                  style={[
                    styles.placeholderCaption,
                    styles.placeholderCaption40,
                    { backgroundColor: theme.colors.surface },
                  ]}
                />
                <View
                  style={[
                    styles.placeholderCaption,
                    styles.placeholderCaption30,
                    { backgroundColor: theme.colors.surface },
                  ]}
                />
              </Column>
            </Layout>
          </Card>
        ))}
      </>
    );
  }

  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <Card key={index} style={styles.listItem}>
          <Layout padding="md">
            <Row align="center" gap="md">
              <View
                style={[styles.placeholderListImage, { backgroundColor: theme.colors.surface }]}
              />
              <Layout style={styles.flexOne}>
                <Column gap="xs">
                  <View
                    style={[styles.placeholderText, { backgroundColor: theme.colors.surface }]}
                  />
                  <View
                    style={[
                      styles.placeholderCaption,
                      styles.placeholderCaption60,
                      { backgroundColor: theme.colors.surface },
                    ]}
                  />
                  <View
                    style={[
                      styles.placeholderCaption,
                      styles.placeholderCaption40,
                      { backgroundColor: theme.colors.surface },
                    ]}
                  />
                </Column>
              </Layout>
            </Row>
          </Layout>
        </Card>
      ))}
    </>
  );
};

const styles = StyleSheet.create({
  contentContainer: {
    padding: 8,
  },
  itemSeparator: {
    height: 8,
  },
  gridItem: {
    margin: 4,
  },
  relativeLayout: {
    position: 'relative',
  },
  image: {
    width: '100%',
    height: 120,
  },
  smallFont: {
    fontSize: 12,
  },
  tinyFont: {
    fontSize: 10,
  },
  subtitleHeight: {
    height: 40,
  },
  strikethrough: {
    textDecorationLine: 'line-through',
  },
  listItem: {
    marginHorizontal: 8,
    marginVertical: 4,
  },
  listImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  flexOne: {
    flex: 1,
  },
  favoriteButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoriteButtonInner: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoriteButtonActive: {
    backgroundColor: '#ff4444',
  },
  favoriteTextActive: {
    color: '#ffffff',
  },
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  placeholderImage: {
    width: '100%',
    height: 120,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  placeholderText: {
    height: 16,
    borderRadius: 4,
    marginBottom: 4,
  },
  placeholderCaption: {
    height: 12,
    borderRadius: 4,
  },
  placeholderCaption60: {
    width: '60%',
  },
  placeholderCaption40: {
    width: '40%',
    marginTop: 8,
  },
  placeholderCaption30: {
    width: '30%',
    height: 14,
  },
  placeholderListImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default ProductList;
