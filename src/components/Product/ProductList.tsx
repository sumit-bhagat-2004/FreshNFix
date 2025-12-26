/**
 * Product List Components
 * Displays products in grid or list format with all necessary information
 */

import React, { useRef } from 'react';
import { FlatList, View, Dimensions, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import FastImage from 'react-native-fast-image';
import { useNavigation } from '@react-navigation/native';
import { Product } from '../../types/product';
import { Typography, Caption } from '../Typography/Typography';
import { Layout, Column, Row, Card } from '../Layout/Layout';
import { useTheme } from '../../contexts/ThemeContext';
import { apiSlice, useUpdateCartMutation } from '../../store/apiSlice';
import { useAuthUser, useAppDispatch, useAppSelector } from '../../hooks/redux';
import { addItem, selectCurrentCart, updateQuantity, removeItem } from '../../store/slices/cartSlice';
import { CartItem } from '../../types/cart';
import type { RootStackParamList } from '../../types/navigation';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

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
  const renderProduct = ({ item }: { item: Product }): React.JSX.Element =>
    viewMode === 'grid' ? <ProductGridItem product={item} key={`${item.id}-${item.isFavorite}`} /> : <ProductListItem product={item} key={`${item.id}-${item.isFavorite}`} />;

  const keyExtractor = (item: Product): string => `${item.id}-${item.isFavorite}`;

  return (
    <FlatList
      data={products}
      renderItem={renderProduct}
      keyExtractor={keyExtractor}
      numColumns={viewMode === 'grid' ? numColumns : 1}
      extraData={products}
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
  const dispatch = useAppDispatch();
  const currentCart = useAppSelector(selectCurrentCart);
  const [toggleFavorite, { isLoading: isTogglingFavorite }] = useToggleProductFavoriteMutation();
  const [updateCart] = useUpdateCartMutation();
  
  // Animation for Add to Cart button
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const screenWidth = Dimensions.get('window').width;
  const itemWidth = (screenWidth - 32) / 2; // Account for padding and gap

  // Get quantity of this product in cart
  const itemInCart = currentCart?.items.find(item => item.productId === product.id);
  const quantityInCart = itemInCart?.quantity || 0;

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

  const handleIncreaseQuantity = async (): Promise<void> => {
    if (!currentUser || !product.isAvailable || !currentCart) return;

    // Trigger button press animation
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    if (itemInCart) {
      // Item already in cart, increase quantity
      dispatch(updateQuantity({ itemId: itemInCart.id, quantity: itemInCart.quantity + 1 }));
      
      const updatedCart = {
        ...currentCart,
        items: currentCart.items.map(item => 
          item.id === itemInCart.id 
            ? { ...item, quantity: item.quantity + 1, totalItemPrice: item.basePrice * (item.quantity + 1) }
            : item
        ),
        updatedAt: new Date().toISOString(),
      };
      updateCart(updatedCart);
      return;
    }

    // First time adding to cart
    const cartItem: CartItem = {
      id: `${product.id}_${Date.now()}`,
      productId: product.id,
      product: product,
      quantity: 1,
      selectedAddons: [],
      specialInstructions: '',
      basePrice: product.price,
      variantPrice: 0,
      addonsPrice: 0,
      totalItemPrice: product.price,
      addedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      restaurantId: product.restaurant?.id || '',
      isAvailable: product.isAvailable,
    };

    // Add to local cart state (instant UI update)
    dispatch(addItem(cartItem));

    // Update cart in backend (background sync)
    const updatedCartForBackend = {
      ...currentCart,
      items: [...currentCart.items, cartItem],
      updatedAt: new Date().toISOString(),
    };

    try {
      updateCart(updatedCartForBackend);
    } catch (error) {
      console.error('Failed to update cart:', error);
    }
  };

  const handleDecreaseQuantity = async (): Promise<void> => {
    if (!currentUser || !itemInCart || !currentCart) return;

    if (itemInCart.quantity === 1) {
      // Remove from cart if quantity is 1
      dispatch(removeItem(itemInCart.id));
      
      const updatedCart = {
        ...currentCart,
        items: currentCart.items.filter(item => item.id !== itemInCart.id),
        updatedAt: new Date().toISOString(),
      };
      updateCart(updatedCart);
    } else {
      // Decrease quantity
      dispatch(updateQuantity({ itemId: itemInCart.id, quantity: itemInCart.quantity - 1 }));
      
      const updatedCart = {
        ...currentCart,
        items: currentCart.items.map(item => 
          item.id === itemInCart.id 
            ? { ...item, quantity: item.quantity - 1, totalItemPrice: item.basePrice * (item.quantity - 1) }
            : item
        ),
        updatedAt: new Date().toISOString(),
      };
      updateCart(updatedCart);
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

          {/* Add to Cart Button - Moved here below price */}
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            {quantityInCart > 0 ? (
              <Row align="center" gap="xs" style={styles.quantityStepperContainer}>
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={handleDecreaseQuantity}
                  disabled={!product.isAvailable}
                >
                  <Icon name="minus" size={16} color="#FFFFFF" />
                </TouchableOpacity>
                
                <View style={styles.quantityDisplayContainer}>
                  <Typography variant="subtitle2" style={styles.quantityDisplayText}>
                    {quantityInCart}
                  </Typography>
                </View>
                
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={handleIncreaseQuantity}
                  disabled={!product.isAvailable}
                >
                  <Icon name="plus" size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </Row>
            ) : (
              <TouchableOpacity
                style={styles.cartButtonBottom}
                onPress={handleIncreaseQuantity}
                disabled={!product.isAvailable}
              >
                <Row align="center" gap="xs" justify="center">
                  <Icon name="cart-plus" size={16} color="#FFFFFF" />
                  <Typography variant="caption" color="white" style={styles.addToCartText}>
                    Add
                  </Typography>
                </Row>
              </TouchableOpacity>
            )}
          </Animated.View>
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
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  favoriteButtonInner: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  favoriteButtonActive: {
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  favoriteTextActive: {
    color: '#FF0000',
  },
  cartButtonBottom: {
    marginTop: 8,
    backgroundColor: '#4A9EFF',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityStepperContainer: {
    marginTop: 8,
    backgroundColor: '#28A745',
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  quantityButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 6,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityDisplayContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  quantityDisplayText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  addToCartText: {
    fontWeight: 'bold',
    fontSize: 12,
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
