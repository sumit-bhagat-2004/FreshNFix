/**
 * Shopping Cart Component
 * Main cart interface with item management and totals.
 * Fetches cart from backend and syncs changes optimistically.
 */

import React, { useEffect, useRef } from 'react';
import { ScrollView, Alert, TouchableOpacity, View, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { useAuthUser } from '../../hooks/redux';
import { useDebounce } from '../../hooks/useDebounce';
import {
  // 1. Import our new API hooks
  useGetCartQuery,
  useUpdateCartMutation,
} from '../../store/apiSlice';
import {
  // 2. Import our selectors
  selectCurrentCart,
  selectCartItems,
  selectCartTotals,
  selectCartItemCount,
  // 3. Import our *local, synchronous* actions
  updateQuantity, // The one we just added
  removeItemFromCart,
  saveItemForLater,
  clearCart,
  setCheckoutStep,
  initializeCart,
} from '../../store/slices/cartSlice';
import { CartItem } from '../../types/cart';
import { Typography, Heading1, Heading2, BodyText, Caption } from '../Typography/Typography';
import { Layout, Row, SafeLayout } from '../Layout/Layout';
import { useTheme } from '../../contexts/ThemeContext';
import FastImage from 'react-native-fast-image';
import { RootStackParamList } from '../../types/navigation';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Spinner } from '../Loading/LoadingComponents'; // From Feature 4
import Icon from 'react-native-vector-icons/Ionicons';

type CartNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const ShoppingCart: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation<CartNavigationProp>();
  const dispatch = useAppDispatch();

  // 4. Setup all our Redux state and API hooks
  const currentUser = useAuthUser();

  // This hook automatically fetches the cart
  const { isLoading: isCartLoading, isError: isCartError } = useGetCartQuery(
    currentUser?.id || '',
    {
      skip: !currentUser?.id, // Don't run the query if we don't have a user yet
    }
  );

  // This hook gives us the 'updateCart' function to call our API
  const [updateCart] = useUpdateCartMutation();

  // We still read from the local Redux state for all UI
  const currentCart = useAppSelector(selectCurrentCart);
  const cartItems = useAppSelector(selectCartItems);
  const cartTotals = useAppSelector(selectCartTotals);
  const itemCount = useAppSelector(selectCartItemCount);

  // Initialize cart locally if it doesn't exist after loading
  useEffect(() => {
    if (!isCartLoading && !currentCart && currentUser?.id && !isCartError) {
      console.log('Cart not found in backend, initializing locally...');
      dispatch(initializeCart({ userId: currentUser.id }));
    }
  }, [isCartLoading, currentCart, currentUser?.id, isCartError, dispatch]);

  // 5. Debounce the cart state.
  // We don't want to call our API on *every* single quantity change.
  // We'll wait 1 second after the user stops tapping.
  const debouncedCart = useDebounce(currentCart, 1000);
  const isFirstLoad = useRef(true); // To prevent saving on first load

  // 6. This effect triggers the API save *after* changes have been debounced
  useEffect(() => {
    // Don't save on the first load (which happens when useGetCartQuery finishes)
    if (isFirstLoad.current) {
      return;
    }

    // If the debounced cart exists, save it to the backend
    if (debouncedCart) {
      console.log('Debounced save: Syncing cart to backend...');
      updateCart(debouncedCart);
    }
  }, [debouncedCart, updateCart]);

  // 7. This effect marks the "first load" as complete
  useEffect(() => {
    // When isLoading goes from true to false, the first load is done.
    if (!isCartLoading) {
      isFirstLoad.current = false;
    }
  }, [isCartLoading]);

  // 8. Update all our handler functions to be *optimistic*
  // They just dispatch local actions. The UI updates instantly.
  // The useEffect above handles the backend sync.

  const handleQuantityChange = (itemId: string, newQuantity: number): void => {
    if (newQuantity < 0) return;

    if (newQuantity === 0) {
      Alert.alert('Remove Item', 'Are you sure you want to remove this item?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: (): void => {
            dispatch(removeItemFromCart(itemId));
          },
        },
      ]);
    } else {
      // Just dispatch the local, synchronous action
      dispatch(updateQuantity({ itemId, quantity: newQuantity }));
    }
  };

  const handleSaveForLater = (itemId: string, itemName: string): void => {
    Alert.alert('Save for Later', `Save ${itemName} for later?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Save',
        onPress: (): void => {
          dispatch(saveItemForLater(itemId));
        },
      },
    ]);
  };

  const handleClearCart = (): void => {
    Alert.alert('Clear Cart', 'Are you sure you want to remove all items?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: (): void => {
          dispatch(clearCart());
        },
      },
    ]);
  };

  const handleProceedToCheckout = (): void => {
    console.log('🛒 handleProceedToCheckout called');
    console.log('Cart items length:', cartItems.length);
    console.log('Cart object:', currentCart);
    console.log('Cart ID:', currentCart?.id);

    if (cartItems.length === 0) {
      console.log('❌ Cart is empty, showing alert');
      Alert.alert('Empty Cart', 'Please add items to your cart.');
      return;
    }
    if (!currentCart?.id) {
      console.log('❌ No cart ID, showing error alert');
      Alert.alert('Error', 'Unable to proceed to checkout. Please try again.');
      return;
    }

    console.log('✅ Proceeding to checkout, dispatching setCheckoutStep');
    dispatch(setCheckoutStep('address'));

    console.log('✅ Navigating to Checkout screen with cartId:', currentCart.id);
    navigation.navigate('Checkout', { cartId: currentCart.id });
  };

  if (isCartLoading) {
    return (
      <Layout
        style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}
        align="center"
        justify="center"
      >
        <Spinner size="large" />
        <BodyText style={{ marginTop: theme.spacing.md }}>Loading Cart...</BodyText>
      </Layout>
    );
  }

  // Empty cart state
  if (!currentCart || cartItems.length === 0) {
    return (
      <SafeLayout edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Layout padding="lg">
          {/* Header */}
          <View style={styles.headerSection}>
            <Heading1 style={styles.headerTitle}>Your Cart</Heading1>
            <View
              style={[
                styles.itemCountBadge,
                {
                  backgroundColor: theme.colors.primary + '15',
                },
              ]}
            >
              <Caption color="primary" style={styles.itemCountText}>
                {itemCount} items
              </Caption>
            </View>
          </View>

          {/* Empty State */}
          <View style={styles.emptyState}>
            <View style={[styles.emptyIconContainer, { backgroundColor: theme.colors.surface }]}>
              <Icon name="cart-outline" size={64} color={theme.colors.primary} />
            </View>
            <Heading2 style={[styles.emptyTitle, { color: theme.colors.text }]}>Your cart is empty</Heading2>
            <BodyText style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              Add some items to your cart and they'll show up here.
            </BodyText>

            <TouchableOpacity
              style={[
                styles.startShoppingButton,
                {
                  backgroundColor: theme.colors.primary,
                },
              ]}
              onPress={() => navigation.goBack()}
              activeOpacity={0.8}
            >
              <Typography variant="button" style={[styles.checkoutButtonText, { color: theme.colors.white }]}>
                Start Shopping
              </Typography>
            </TouchableOpacity>
          </View>
        </Layout>
      </SafeLayout>
    );
  }

  // Default state: show the cart
  return (
    <SafeLayout edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <Layout padding="lg">
          {/* Header */}
          <View style={styles.headerSection}>
            <Heading1 style={styles.headerTitle}>Your Cart</Heading1>
            <Row align="center" gap="md" style={styles.headerActions}>
              <View
                style={[
                  styles.itemCountBadge,
                  {
                    backgroundColor: theme.colors.primary + '15',
                  },
                ]}
              >
                <Caption color="primary" style={styles.itemCountText}>
                  {itemCount} {itemCount === 1 ? 'item' : 'items'}
                </Caption>
              </View>
              <TouchableOpacity onPress={handleClearCart} style={styles.clearButton}>
                <Typography variant="body2" color="error" style={styles.clearButtonText}>
                  Clear All
                </Typography>
              </TouchableOpacity>
            </Row>
          </View>

          {/* Cart Items */}
          <View style={styles.cartItemsSection}>
            {cartItems
              .filter(item => item.product)
              .map(item => (
                <CartItemComponent
                  key={item.id}
                  item={item}
                  onQuantityChange={handleQuantityChange}
                  onSaveForLater={handleSaveForLater}
                />
              ))}
          </View>

          {/* Order Summary */}
          {cartTotals && (
            <View
              style={[
                styles.summaryCard,
                {
                  backgroundColor: theme.colors.surface,
                  ...theme.shadows.medium,
                },
              ]}
            >
              <Heading2 style={styles.summaryTitle}>Order Summary</Heading2>

              <View style={styles.summaryRow}>
                <BodyText color="textSecondary">Subtotal</BodyText>
                <BodyText style={styles.summaryValue}>₹{cartTotals.subtotal.toFixed(2)}</BodyText>
              </View>

              {cartTotals.couponDiscount > 0 && (
                <View style={styles.summaryRow}>
                  <BodyText color="success">Coupon Discount</BodyText>
                  <BodyText color="success" style={styles.summaryValue}>
                    -₹{cartTotals.couponDiscount.toFixed(2)}
                  </BodyText>
                </View>
              )}

              <View style={styles.summaryRow}>
                <BodyText color="textSecondary">Delivery Fee</BodyText>
                <BodyText style={styles.summaryValue}>
                  {cartTotals.deliveryFee === 0 ? (
                    <BodyText color="success" style={styles.freeText}>
                      FREE
                    </BodyText>
                  ) : (
                    `₹${cartTotals.deliveryFee.toFixed(2)}`
                  )}
                </BodyText>
              </View>

              <View style={styles.summaryRow}>
                <BodyText color="textSecondary">Service Fee</BodyText>
                <BodyText style={styles.summaryValue}>₹{cartTotals.serviceFee.toFixed(2)}</BodyText>
              </View>

              <View style={styles.summaryRow}>
                <BodyText color="textSecondary">Tax</BodyText>
                <BodyText style={styles.summaryValue}>₹{cartTotals.taxAmount.toFixed(2)}</BodyText>
              </View>

              {cartTotals.totalSavings > 0 && (
                <View style={styles.summaryRow}>
                  <BodyText color="success">Total Savings</BodyText>
                  <BodyText color="success" style={styles.summaryValue}>
                    -₹{cartTotals.totalSavings.toFixed(2)}
                  </BodyText>
                </View>
              )}

              <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

              <View style={styles.totalRow}>
                <Typography variant="h4" style={styles.totalLabel}>
                  Total
                </Typography>
                <Typography variant="h3" color="primary" style={styles.totalAmount}>
                  ₹{cartTotals.totalAmount.toFixed(2)}
                </Typography>
              </View>
            </View>
          )}

          {/* Bottom Spacer for Checkout Button */}
          <View style={styles.bottomSpacer} />
        </Layout>
      </ScrollView>

      {/* Floating Checkout Button */}
      <View
        style={[
          styles.checkoutContainer,
          {
            backgroundColor: theme.colors.background,
            ...theme.shadows.heavy,
          },
        ]}
      >
        <TouchableOpacity
          style={[styles.checkoutButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleProceedToCheckout}
          activeOpacity={0.8}
        >
          <Typography variant="button" color="onPrimary" style={styles.checkoutButtonText}>
            Proceed to Checkout
          </Typography>
          <Typography variant="button" color="onPrimary" style={styles.checkoutButtonPrice}>
            ₹{cartTotals?.totalAmount.toFixed(2)}
          </Typography>
        </TouchableOpacity>
      </View>
    </SafeLayout>
  );
};

/**
 * Individual Cart Item Component
 * (No changes needed here, it just receives props)
 */
interface CartItemComponentProps {
  item: CartItem;
  onQuantityChange: (itemId: string, quantity: number) => void;
  onSaveForLater: (itemId: string, itemName: string) => void;
}

const CartItemComponent: React.FC<CartItemComponentProps> = ({
  item,
  onQuantityChange,
  onSaveForLater,
}) => {
  const { theme } = useTheme();

  // Add null safety check for product
  if (!item.product) {
    console.warn('CartItem missing product data:', item);
    return null;
  }

  return (
    <View
      style={[
        styles.cartItemCard,
        {
          backgroundColor: theme.colors.surface,
          ...theme.shadows.light,
        },
      ]}
    >
      <Row gap="md" align="flex-start">
        {/* Product Image */}
        <View style={styles.imageContainer}>
          <FastImage
            source={{
              uri: item.product.images?.[0]?.url || 'https://via.placeholder.com/80x80',
              priority: FastImage.priority.normal,
            }}
            style={styles.productImage}
            resizeMode={FastImage.resizeMode.cover}
          />
        </View>

        {/* Product Details */}
        <View style={styles.productDetails}>
          <Typography variant="h6" numberOfLines={2} style={styles.productName}>
            {item.product.name}
          </Typography>
          <Caption color="textSecondary" style={styles.restaurantName}>
            from {item.product.restaurant?.name || 'Restaurant'}
          </Caption>
          
          {item.selectedVariant && (
            <Caption color="textSecondary" style={styles.variantText}>
              Size: {item.selectedVariant.name}
            </Caption>
          )}
          
          {item.selectedAddons.length > 0 && (
            <Caption color="textSecondary" numberOfLines={1} style={styles.addonsText}>
              Add-ons: {item.selectedAddons.map(addon => addon.addon.name).join(', ')}
            </Caption>
          )}
          
          {item.specialInstructions && (
            <Caption color="textSecondary" numberOfLines={2} style={styles.instructionsText}>
              Note: {item.specialInstructions}
            </Caption>
          )}

          {/* Quantity Controls & Price */}
          <Row align="center" justify="space-between" style={styles.quantityRow}>
            <View style={styles.quantityControls}>
              <TouchableOpacity
                style={[
                  styles.quantityButton,
                  {
                    backgroundColor: theme.colors.background,
                    borderColor: theme.colors.border,
                  },
                ]}
                onPress={() => onQuantityChange(item.id, item.quantity - 1)}
                activeOpacity={0.7}
              >
                <Typography variant="h6" color="text">
                  −
                </Typography>
              </TouchableOpacity>

              <Typography variant="h6" style={styles.quantityText}>
                {item.quantity}
              </Typography>

              <TouchableOpacity
                style={[
                  styles.quantityButton,
                  styles.plusButton,
                  { backgroundColor: theme.colors.primary },
                ]}
                onPress={() => onQuantityChange(item.id, item.quantity + 1)}
                activeOpacity={0.7}
              >
                <Typography variant="h6" color="onPrimary">
                  +
                </Typography>
              </TouchableOpacity>
            </View>

            <View style={styles.priceContainer}>
              <Typography variant="h5" color="primary" style={styles.itemPrice}>
                ₹{item.totalItemPrice.toFixed(2)}
              </Typography>
              {item.quantity > 1 && (
                <Caption color="textSecondary" style={styles.pricePerUnit}>
                  ₹{(item.totalItemPrice / item.quantity).toFixed(2)} each
                </Caption>
              )}
            </View>
          </Row>

          {/* Save for Later */}
          <TouchableOpacity
            onPress={() => onSaveForLater(item.id, item.product.name)}
            style={styles.saveForLaterButton}
          >
            <Caption color="primary" style={styles.saveForLaterText}>
              💾 Save for Later
            </Caption>
          </TouchableOpacity>
        </View>
      </Row>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  // Header Section
  headerSection: {
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 12,
  },
  headerActions: {
    marginTop: 8,
  },
  itemCountBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  itemCountText: {
    fontSize: 13,
    fontWeight: '600',
  },
  clearButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  // Cart Items Section
  cartItemsSection: {
    marginBottom: 24,
  },
  cartItemCard: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },
  imageContainer: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  productImage: {
    width: 90,
    height: 90,
    borderRadius: 16,
  },
  productDetails: {
    flex: 1,
  },
  productName: {
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 4,
    lineHeight: 22,
  },
  restaurantName: {
    fontSize: 13,
    marginBottom: 6,
  },
  variantText: {
    fontSize: 12,
    marginBottom: 2,
  },
  addonsText: {
    fontSize: 12,
    marginBottom: 2,
  },
  instructionsText: {
    fontSize: 12,
    marginBottom: 8,
    fontStyle: 'italic',
  },
  quantityRow: {
    marginTop: 12,
    marginBottom: 8,
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quantityButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  plusButton: {
    borderWidth: 0,
  },
  quantityText: {
    minWidth: 24,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  itemPrice: {
    fontSize: 18,
    fontWeight: '700',
  },
  pricePerUnit: {
    fontSize: 11,
    marginTop: 2,
  },
  saveForLaterButton: {
    marginTop: 4,
    paddingVertical: 4,
  },
  saveForLaterText: {
    fontSize: 13,
    fontWeight: '600',
  },
  // Order Summary
  summaryCard: {
    borderRadius: 24,
    padding: 20,
    marginBottom: 24,
  },
  summaryTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  freeText: {
    fontWeight: '700',
  },
  divider: {
    height: 1.5,
    marginVertical: 16,
    borderRadius: 1,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  totalLabel: {
    fontSize: 20,
    fontWeight: '700',
  },
  totalAmount: {
    fontSize: 26,
    fontWeight: '800',
  },
  // Checkout Section
  bottomSpacer: {
    height: 100,
  },
  checkoutContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingBottom: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  checkoutButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 16,
  },
  checkoutButtonText: {
    fontSize: 17,
    fontWeight: '700',
  },
  checkoutButtonPrice: {
    fontSize: 19,
    fontWeight: '800',
  },
  // Empty State
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: 16,
  },
  emptyTitle: {
    marginBottom: 8,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '700',
  },
  emptyText: {
    textAlign: 'center',
    marginBottom: 24,
    fontSize: 15,
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  startShoppingButton: {
    paddingVertical: 18,
    paddingHorizontal: 32,
    borderRadius: 16,
    marginTop: 8,
  },
});

export default ShoppingCart;
