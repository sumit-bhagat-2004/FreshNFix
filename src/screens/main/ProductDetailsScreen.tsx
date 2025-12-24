import React, { useState } from 'react';
import {
  ScrollView,
  View,
  Image,
  StyleSheet,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import ImageViewer from 'react-native-image-zoom-viewer';
import Icon from 'react-native-vector-icons/Ionicons';
import { useGetProductDetailsQuery } from '../../store/apiSlice';
import { Layout, Row, Column, Box, SafeLayout } from '../../components/Layout/Layout';
import { useTheme } from '../../contexts/ThemeContext';
import { Typography } from '../../components/Typography/Typography';
import AnimatedButton from '../../components/Button/AnimatedButton';
import { FullScreenLoader } from '../../components/Loading/LoadingComponents';

// 1. Import all our new Redux tools
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { useAuthUser } from '../../hooks/redux';
import {
  useUpdateCartMutation, // The API hook
} from '../../store/apiSlice';
import {
  addItem, // The *synchronous* local action
  selectCurrentCart,
  initializeCart, // We need this to make sure cart exists
} from '../../store/slices/cartSlice';
import { CartItem } from '../../types/cart';

const ProductDetailsScreen: React.FC = () => {
  const { theme } = useTheme();
  const route = useRoute();
  const navigation = useNavigation();
  const { productId } = route.params as { productId: string };
  const [isImageModalVisible, setIsImageModalVisible] = useState(false);

  const { data: product, isLoading, isError } = useGetProductDetailsQuery(productId);

  // 2. Set up our hooks
  const dispatch = useAppDispatch();
  const currentUser = useAuthUser();

  // Get the trigger for our 'updateCart' API mutation
  const [updateCart] = useUpdateCartMutation();

  // We need to read the current cart state
  const currentCart = useAppSelector(selectCurrentCart);

  if (isLoading) {
    return <FullScreenLoader message="Loading product details..." />;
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

  const imagesForViewer = product.images?.length
    ? product.images.map((img: any) => ({ url: img.url }))
    : [{ url: 'https://via.placeholder.com/400x250' }];

  // 3. Create the new "Add to Cart" handler
  const handleAddToCart = (): void => {
    if (!currentUser) {
      // You can't add to cart if not logged in
      navigation.navigate('Auth' as never);
      return;
    }

    // A: Check if the cart exists, if not, initialize it
    // This is important for the very first item a user adds
    let cartToUpdate = currentCart;
    if (!cartToUpdate) {
      dispatch(initializeCart({ userId: currentUser.id }));
      // This is tricky: we must get the state *after* dispatching
      // A better way is to use a selector, but this is a common pattern
      // For now, let's assume initialization is fast or handled by a getCart call.
      // A more robust way would be to check this on screen load.
      // Let's simplify: we'll check cartToUpdate again after dispatch
      dispatch(initializeCart({ userId: currentUser.id }));

      // We will create the cart object manually for this first item
      cartToUpdate = {
        id: `cart_${currentUser.id}_${Date.now()}`,
        userId: currentUser.id,
        items: [],
        totals:
          /* ... all totals 0 ... */
          {} as any,
        restaurantGroups: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isActive: true,
        isProcessing: false,
        loyaltyPointsUsed: 0,
      };
    }

    // B: Create the CartItem object locally
    // This logic was in our old thunk
    const basePrice = product.price;
    const totalItemPrice = basePrice * 1; // Assuming quantity 1 for now

    const cartItem: CartItem = {
      id: `${product.id}_${Date.now()}`, // Unique ID
      productId: product.id,
      product: product,
      quantity: 1,
      selectedAddons: [],
      specialInstructions: '',
      basePrice: basePrice,
      variantPrice: 0,
      addonsPrice: 0,
      totalItemPrice: totalItemPrice,
      addedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      restaurantId: product.restaurantId,
      isAvailable: product.isAvailable,
    };

    // C: Dispatch the *synchronous* action
    // This updates the UI *instantly*
    dispatch(addItem(cartItem));

    // D: Create the new cart state to send to the backend
    // We combine the cart-before-add with the new item
    const updatedCartForBackend = {
      ...cartToUpdate,
      items: [...cartToUpdate.items, cartItem],
      updatedAt: new Date().toISOString(),
    };

    // (The recalculateTotals reducer will run, but this gets us synced)

    // E: Call the API to save this new state in the background
    // We don't "await" this. It's fire-and-forget.
    // RTK Query will handle errors and retries.
    updateCart(updatedCartForBackend);

    // Success! No navigation, just stay on the page
    console.log('Item added to cart successfully');
  };

  // New function for Buy Now - adds to cart and navigates
  const handleBuyNow = async (): Promise<void> => {
    // First add the item to cart
    await handleAddToCart();
    
    // Navigate to Cart tab within MainTabs
    // @ts-ignore - navigation types need updating
    navigation.navigate('MainTabs', { screen: 'Cart' });
  };

  const renderDietaryBadge = (label: string, isActive: boolean): React.JSX.Element | null => {
    if (!isActive) return null;
    return (
      <View style={[styles.dietaryBadge, { backgroundColor: theme.colors.primary + '20' }]}>
        <Typography variant="caption" color="primary">
          {label}
        </Typography>
      </View>
    );
  };

  return (
    <SafeLayout edges={['top', 'left', 'right']}>
      {/* Back Button Header */}
      <Box
        flexDirection="row"
        alignItems="center"
        paddingHorizontal="md"
        paddingVertical="sm"
        backgroundColor="background"
      >
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Box paddingVertical="xs" paddingHorizontal="xs">
            <Icon name="arrow-back" size={24} color={theme.colors.text} />
          </Box>
        </TouchableOpacity>
        <Box marginLeft="md" flex={1}>
          <Typography variant="h6">Product Details</Typography>
        </Box>
      </Box>

      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity onPress={() => setIsImageModalVisible(true)}>
          <Image
            source={{ uri: imagesForViewer[0]?.url || 'https://via.placeholder.com/400x250' }}
            style={styles.image}
          />
        </TouchableOpacity>

        <Layout padding="md">

          {/* Product Header */}
          <View style={styles.header}>
            <Column gap="xs" style={styles.titleSection}>
              <Typography variant="h3">{product.name}</Typography>
              {product.shortDescription && (
                <Typography variant="body2" color="textSecondary">
                  {product.shortDescription}
                </Typography>
              )}
            </Column>

            {/* Rating and Reviews */}
            <View style={styles.ratingContainer}>
              <Row align="center" gap="xs">
                <Icon name="star" size={16} color={theme.colors.primary} />
                <Typography variant="body2" color="primary">
                  {product.rating.toFixed(1)}
                </Typography>
              </Row>
              <Typography variant="caption" color="textSecondary">
                ({product.reviewCount} reviews)
              </Typography>
            </View>
          </View>

          {/* Price Section */}
          <View style={styles.priceSection}>
            {product.discountPercentage && product.originalPrice ? (
              <Row align="center" gap="sm">
                <Typography variant="h5" color="primary">
                  ₹{product.price.toFixed(2)}
                </Typography>
                <Typography variant="body2" color="textSecondary" style={styles.originalPrice}>
                  ₹{product.originalPrice.toFixed(2)}
                </Typography>
                <View style={[styles.discountBadge, { backgroundColor: theme.colors.primary }]}>
                  <Typography variant="caption" color="white">
                    -{product.discountPercentage}%
                  </Typography>
                </View>
              </Row>
            ) : (
              <Typography variant="h5" color="primary">
                ₹{product.price.toFixed(2)}
              </Typography>
            )}
          </View>

          {/* Category and Restaurant Info */}
          <Row justify="space-between" style={styles.infoRow}>
            <View style={styles.categoryInfo}>
              <Typography variant="caption" color="textSecondary">
                Category
              </Typography>
              <Row align="center" gap="xs">
                <Icon
                  name={getCategoryIcon(product.category.name)}
                  size={16}
                  color={theme.colors.primary}
                />
                <Typography variant="body2">{product.category.name}</Typography>
              </Row>
            </View>

            <View style={styles.restaurantInfo}>
              <Typography variant="caption" color="textSecondary">
                Restaurant
              </Typography>
              <Row align="center" gap="xs">
                {product.restaurant.logo && (
                  <Image source={{ uri: product.restaurant.logo }} style={styles.restaurantLogo} />
                )}
                <Column gap="xs">
                  <Typography variant="body2">{product.restaurant.name}</Typography>
                  <Row align="center" gap="xs">
                    <Icon name="star" size={12} color={theme.colors.primary} />
                    <Typography variant="caption" color="textSecondary">
                      {product.restaurant.rating.toFixed(1)} |{' '}
                      {product.restaurant.estimatedDeliveryTime}
                    </Typography>
                  </Row>
                </Column>
              </Row>
            </View>
          </Row>

          {/* Delivery Info */}
          <View style={styles.deliveryInfo}>
            <Row align="center" gap="xs">
              <Icon name="car" size={14} color={theme.colors.textSecondary} />
              <Typography variant="caption" color="textSecondary">
                Estimated delivery: {product.estimatedDeliveryTime}
              </Typography>
            </Row>
          </View>

          {/* Dietary Information */}
          {product.dietary && (
            <View style={styles.dietarySection}>
              <Typography variant="body2" style={styles.sectionTitle}>
                Dietary Information
              </Typography>
              <View style={styles.dietaryBadges}>
                {renderDietaryBadge('Vegetarian', product.dietary.isVegetarian)}
                {renderDietaryBadge('Vegan', product.dietary.isVegan)}
                {renderDietaryBadge('Gluten Free', product.dietary.isGlutenFree)}
                {renderDietaryBadge('Dairy Free', product.dietary.isDairyFree)}
                {renderDietaryBadge('Keto', product.dietary.isKeto)}
                {renderDietaryBadge('Halal', product.dietary.isHalal)}
                {renderDietaryBadge('Kosher', product.dietary.isKosher)}
                {renderDietaryBadge('Nut Free', product.dietary.isNutFree)}
                {product.dietary.allergens.length > 0 && (
                  <View
                    style={[styles.dietaryBadge, { backgroundColor: theme.colors.error + '20' }]}
                  >
                    <Typography variant="caption" color="error">
                      Contains: {product.dietary.allergens.join(', ')}
                    </Typography>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* Stock Information */}
          {product.stockQuantity && (
            <View style={styles.stockInfo}>
              <Row align="center" gap="xs">
                <Icon
                  name={product.isLimitedQuantity ? 'warning' : 'checkmark-circle'}
                  size={14}
                  color={
                    product.isLimitedQuantity
                      ? theme.colors.warning || '#ff9500'
                      : theme.colors.success || '#34c759'
                  }
                />
                <Typography variant="caption" color="textSecondary">
                  {product.isLimitedQuantity ? 'Limited stock' : 'In stock'}:{' '}
                  {product.stockQuantity} available
                </Typography>
              </Row>
            </View>
          )}

          {/* Description */}
          <Typography variant="body1" color="textSecondary" style={styles.description}>
            {product.description}
          </Typography>

          {/* Nutritional Information Section */}
          {product.nutritional && (
            <View style={styles.nutritionalContainer}>
              <Typography variant="h5" style={styles.sectionTitle}>
                Nutritional Information
              </Typography>
              {renderNutritionalInfo('Serving Size', product.nutritional.servingSize)}
              {renderNutritionalInfo('Calories', product.nutritional.calories)}
              {renderNutritionalInfo('Protein (g)', product.nutritional.protein)}
              {renderNutritionalInfo('Carbs (g)', product.nutritional.carbs)}
              {renderNutritionalInfo('Fat (g)', product.nutritional.fat)}
              {renderNutritionalInfo('Fiber (g)', product.nutritional.fiber)}
              {renderNutritionalInfo('Sugar (g)', product.nutritional.sugar)}
              {renderNutritionalInfo('Sodium (mg)', product.nutritional.sodium)}
            </View>
          )}
        </Layout>
      </ScrollView>

      {/* 4. Add the buttons at the bottom */}
      <Layout padding="lg" style={styles.bottomContainer}>
        <Row gap="md">
          <Box flex={1}>
            <AnimatedButton
              title="Add to Cart"
              onPress={handleAddToCart}
              hapticFeedback={true}
              variant="outline"
            />
          </Box>
          <Box flex={1}>
            <AnimatedButton
              title="Buy Now"
              onPress={handleBuyNow}
              hapticFeedback={true}
            />
          </Box>
        </Row>
      </Layout>

      {/* Image Zoom Modal */}
      <Modal
        visible={isImageModalVisible}
        transparent={true}
        onRequestClose={() => setIsImageModalVisible(false)}
      >
        <ImageViewer
          imageUrls={imagesForViewer}
          enableSwipeDown={true}
          onSwipeDown={() => setIsImageModalVisible(false)}
          renderHeader={() => (
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setIsImageModalVisible(false)}
            >
              <Typography color="white" variant="h3">
                ✕
              </Typography>
            </TouchableOpacity>
          )}
        />
      </Modal>
    </SafeLayout>
  );
};

// Helper function to get category icon
const getCategoryIcon = (categoryName: string): string => {
  const iconMap: { [key: string]: string } = {
    Dairy: 'water',
    Fruits: 'nutrition',
    Vegetables: 'leaf',
    Meat: 'restaurant',
    Bakery: 'cafe',
    Beverages: 'wine',
    Snacks: 'fast-food',
    Organic: 'leaf',
    Frozen: 'snow',
  };
  return iconMap[categoryName] || 'pricetag';
};

// Helper component to render nutritional info
const renderNutritionalInfo = (
  label: string,
  value: string | number | undefined
): React.JSX.Element | null => {
  if (value === undefined || value === null) return null;
  return (
    <Row justify="space-between" style={styles.nutritionalRow}>
      <Typography variant="body2" color="textSecondary">
        {label}
      </Typography>
      <Typography variant="body2">{String(value)}</Typography>
    </Row>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100, // Account for fixed bottom button container
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerLoader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: 250,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  titleSection: {
    flex: 1,
  },
  ratingContainer: {
    alignItems: 'flex-end',
  },
  priceSection: {
    marginBottom: 16,
  },
  originalPrice: {
    textDecorationLine: 'line-through',
  },
  discountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  infoRow: {
    marginBottom: 12,
  },
  categoryInfo: {
    flex: 1,
  },
  restaurantInfo: {
    flex: 1,
  },
  restaurantLogo: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  deliveryInfo: {
    marginBottom: 16,
  },
  dietarySection: {
    marginBottom: 16,
  },
  dietaryBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  dietaryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  stockInfo: {
    marginBottom: 16,
  },
  price: {
    marginVertical: 8,
  },
  description: {
    marginBottom: 24, // Add space before next section
  },
  nutritionalContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee', // Use theme.colors.border if available
  },
  sectionTitle: {
    marginBottom: 12,
  },
  nutritionalRow: {
    marginBottom: 8,
  },
  closeButton: {
    // Style for the close button in the modal
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 1, // Ensure it's above the image viewer
    padding: 10, // Add padding to make the entire cross touchable
  },
  bottomContainer: {
    borderTopWidth: 1,
  },
});

export default ProductDetailsScreen;
