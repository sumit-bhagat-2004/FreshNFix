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
} from '../../store/slices/cartSlice';
import { CartItem } from '../../types/cart';
import { Typography, Heading1, Heading2, BodyText, Caption } from '../Typography/Typography';
import { Layout, Column, Row, Card, Center, Spacer } from '../Layout/Layout';
import { useTheme } from '../../contexts/ThemeContext';
import FastImage from 'react-native-fast-image';
import { RootStackParamList } from '../../types/navigation';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Spinner } from '../Loading/LoadingComponents'; // From Feature 4

type CartNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const ShoppingCart: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation<CartNavigationProp>();
  const dispatch = useAppDispatch();

  // 4. Setup all our Redux state and API hooks
  const currentUser = useAuthUser();

  // This hook automatically fetches the cart
  const { data: cart, isLoading: isCartLoading } = useGetCartQuery(currentUser?.id || '', {
    skip: !currentUser?.id, // Don't run the query if we don't have a user yet
  });

  // This hook gives us the 'updateCart' function to call our API
  const [updateCart] = useUpdateCartMutation();

  // We still read from the local Redux state for all UI
  const currentCart = useAppSelector(selectCurrentCart);
  const cartItems = useAppSelector(selectCartItems);
  const cartTotals = useAppSelector(selectCartTotals);
  const itemCount = useAppSelector(selectCartItemCount);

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
    if (cartItems.length === 0) {
      Alert.alert('Empty Cart', 'Please add items to your cart.');
      return;
    }
    if (!cart?.id) {
      Alert.alert('Error', 'Unable to proceed to checkout. Please try again.');
      return;
    }
    dispatch(setCheckoutStep('address'));
    navigation.navigate('Checkout', { cartId: cart.id });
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
      <Layout style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Layout padding="lg">
          {/* Header */}
          <Row align="center" justify="space-between" style={{ marginBottom: theme.spacing.xl }}>
            <Heading1>Your Cart</Heading1>
            <Card
              style={{
                paddingHorizontal: theme.spacing.sm,
                paddingVertical: theme.spacing.xs,
                backgroundColor: theme.colors.surface,
                borderRadius: theme.borderRadius.xl,
              }}
            >
              <Caption color="textSecondary">{itemCount} items</Caption>
            </Card>
          </Row>

          {/* Empty State */}
          <Center style={styles.emptyState}>
            <Typography variant="h1" style={styles.emptyIcon}>
              🛒
            </Typography>
            <Heading2 style={styles.emptyTitle}>Your cart is empty</Heading2>
            <BodyText color="textSecondary" style={styles.emptyText}>
              Add some items to your cart and they'll show up here.
            </BodyText>

            <TouchableOpacity
              style={{
                backgroundColor: theme.colors.primary,
                paddingVertical: theme.spacing.md,
                paddingHorizontal: theme.spacing.xl,
                borderRadius: theme.borderRadius.md,
              }}
              onPress={() => navigation.goBack()}
            >
              <Typography variant="button" color="onPrimary">
                Start Shopping
              </Typography>
            </TouchableOpacity>
          </Center>
        </Layout>
      </Layout>
    );
  }

  // Default state: show the cart
  return (
    <Layout style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <Card style={styles.headerCard}>
        <Row align="center" justify="space-between">
          <Heading1>Your Cart</Heading1>
          <Row align="center" gap="md">
            <Card
              style={{
                paddingHorizontal: theme.spacing.sm,
                paddingVertical: theme.spacing.xs,
                backgroundColor: theme.colors.surface,
                borderRadius: theme.borderRadius.xl,
              }}
            >
              <Caption color="textSecondary">{itemCount} items</Caption>
            </Card>
            <TouchableOpacity onPress={handleClearCart}>
              <Typography variant="body2" color="error">
                Clear All
              </Typography>
            </TouchableOpacity>
          </Row>
        </Row>
      </Card>

      {/* Cart Items */}
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <Layout padding="md">
          <Column gap="sm">
            {cartItems.map(item => (
              <CartItemComponent
                key={item.id}
                item={item}
                onQuantityChange={handleQuantityChange}
                onSaveForLater={handleSaveForLater}
              />
            ))}
          </Column>

          <Spacer size="xl" />

          {/* Order Summary */}
          {cartTotals && (
            <Card elevation="light" style={{ marginBottom: theme.spacing.xl }}>
              <Layout padding="lg">
                <Heading2 style={{ marginBottom: theme.spacing.lg }}>Order Summary</Heading2>

                <Column gap="sm">
                  <Row justify="space-between">
                    <BodyText>Subtotal</BodyText>
                    <BodyText>₹{cartTotals.subtotal.toFixed(2)}</BodyText>
                  </Row>
                  {cartTotals.couponDiscount > 0 && (
                    <Row justify="space-between">
                      <BodyText color="success">Coupon Discount</BodyText>
                      <BodyText color="success">-₹{cartTotals.couponDiscount.toFixed(2)}</BodyText>
                    </Row>
                  )}
                  <Row justify="space-between">
                    <BodyText>Delivery Fee</BodyText>
                    <BodyText>
                      {cartTotals.deliveryFee === 0
                        ? 'FREE'
                        : `₹${cartTotals.deliveryFee.toFixed(2)}`}
                    </BodyText>
                  </Row>
                  <Row justify="space-between">
                    <BodyText>Service Fee</BodyText>
                    <BodyText>₹{cartTotals.serviceFee.toFixed(2)}</BodyText>
                  </Row>
                  <Row justify="space-between">
                    <BodyText>Tax</BodyText>
                    <BodyText>₹{cartTotals.taxAmount.toFixed(2)}</BodyText>
                  </Row>
                  {cartTotals.totalSavings > 0 && (
                    <Row justify="space-between">
                      <BodyText color="success">Total Savings</BodyText>
                      <BodyText color="success">-₹{cartTotals.totalSavings.toFixed(2)}</BodyText>
                    </Row>
                  )}
                  <View style={styles.divider} />
                  <Row justify="space-between">
                    <Typography variant="h5">Total</Typography>
                    <Typography variant="h5" color="primary">
                      ₹{cartTotals.totalAmount.toFixed(2)}
                    </Typography>
                  </Row>
                </Column>
              </Layout>
            </Card>
          )}
        </Layout>
      </ScrollView>

      {/* Checkout Button */}
      <Card style={styles.checkoutCard} elevation="heavy">
        <Layout padding="lg">
          <TouchableOpacity style={styles.checkoutButton} onPress={handleProceedToCheckout}>
            <Typography variant="button" color="onPrimary">
              Proceed to Checkout • ₹{cartTotals?.totalAmount.toFixed(2)}
            </Typography>
          </TouchableOpacity>
        </Layout>
      </Card>
    </Layout>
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
  return (
    <Card elevation="light" style={styles.cartItemCard}>
      <Layout padding="md">
        <Row gap="md" align="flex-start">
          {/* ... (Image) ... */}
          <FastImage
            source={{
              uri: item.product.images[0]?.url || 'https://via.placeholder.com/80x80',
              priority: FastImage.priority.normal,
            }}
            style={styles.productImage}
            resizeMode={FastImage.resizeMode.cover}
          />
          <Column style={styles.productDetails} gap="xs">
            <Typography variant="h6" numberOfLines={2}>
              {item.product.name}
            </Typography>
            <Caption color="textSecondary">from {item.product.restaurant.name}</Caption>
            {item.selectedVariant && (
              <Caption color="textSecondary">Size: {item.selectedVariant.name}</Caption>
            )}
            {item.selectedAddons.length > 0 && (
              <Caption color="textSecondary">
                Add-ons: {item.selectedAddons.map(addon => addon.addon.name).join(', ')}
              </Caption>
            )}
            {item.specialInstructions && (
              <Caption color="textSecondary" numberOfLines={2}>
                Note: {item.specialInstructions}
              </Caption>
            )}
            {/* ... (Quantity Controls & Price) ... */}
            <Row align="center" justify="space-between" style={styles.quantityControls}>
              <Row align="center" gap="sm">
                <TouchableOpacity
                  style={[styles.quantityButton, styles.minusButton]}
                  onPress={() => onQuantityChange(item.id, item.quantity - 1)}
                >
                  <Typography variant="h6">−</Typography>
                </TouchableOpacity>

                <Typography variant="h5" style={styles.quantityText}>
                  {item.quantity}
                </Typography>

                <TouchableOpacity
                  style={[styles.quantityButton, styles.plusButton]}
                  onPress={() => onQuantityChange(item.id, item.quantity + 1)}
                >
                  <Typography variant="h6" color="onPrimary">
                    +
                  </Typography>
                </TouchableOpacity>
              </Row>
              <Column align="flex-end">
                <Typography variant="h5" color="primary">
                  ₹{item.totalItemPrice.toFixed(2)}
                </Typography>
                {item.quantity > 1 && (
                  <Caption color="textSecondary">
                    ₹{(item.totalItemPrice / item.quantity).toFixed(2)} each
                  </Caption>
                )}
              </Column>
            </Row>
            {/* ... (Actions) ... */}
            <Row gap="md" style={styles.saveForLater}>
              <TouchableOpacity onPress={() => onSaveForLater(item.id, item.product.name)}>
                <Caption color="primary">💾 Save for Later</Caption>
              </TouchableOpacity>
            </Row>
          </Column>
        </Row>
      </Layout>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
  },
  headerCard: {
    borderRadius: 0,
    paddingTop: 20,
  },
  scrollView: {
    flex: 1,
  },
  checkoutCard: {
    borderRadius: 0,
  },
  checkoutButton: {
    backgroundColor: 'primary', // Will be overridden by theme
    alignItems: 'center',
  },
  emptyState: {
    flex: 1,
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: 16, // Use numeric value
  },
  emptyTitle: {
    marginBottom: 8, // Use numeric value
    textAlign: 'center',
  },
  emptyText: {
    textAlign: 'center',
    marginBottom: 24, // Use numeric value
  },
  divider: {
    height: 1,
    marginVertical: 4, // Use numeric value
  },
  cartItemCard: {
    marginVertical: 4,
  },
  productImage: {
    width: 80,
    height: 80,
    borderRadius: 4, // Use numeric value instead of theme string
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  minusButton: {
    backgroundColor: 'surface', // Will be overridden by theme
    borderWidth: 1,
    borderColor: 'border', // Will be overridden by theme
  },
  plusButton: {
    backgroundColor: 'primary', // Will be overridden by theme
  },
  quantityText: {
    minWidth: 30,
    textAlign: 'center',
  },
  productDetails: {
    flex: 1,
  },
  quantityControls: {
    marginTop: 4, // Use numeric value
  },
  saveForLater: {
    marginTop: 4, // Use numeric value
  },
});

export default ShoppingCart;
