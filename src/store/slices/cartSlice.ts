/**
 * Cart Slice
 * Manages local shopping cart state, checkout process, and payment methods.
 * API calls are handled by apiSlice.ts.
 */

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  CartState,
  CartItem,
  ShoppingCart,
  CartTotals,
  PaymentMethod,
  CheckoutState,
  SavedItem,
} from '../../types/cart';
import { Address } from '../../types/user';
import { Order } from '../../types/order';
import { apiSlice } from '../apiSlice'; // Import the apiSlice itself

// Initial state remains the same
const initialState: CartState = {
  currentCart: null,
  isLoading: false,
  error: null,
  checkout: {
    currentStep: 'cart',
    isAddressValid: false,
    paymentMethods: [],
    isLoading: false,
    isExpressCheckout: false,
    savePaymentMethod: false,
  },
  savedItems: [],
  quickReorderItems: [],
  availableCoupons: [],
  couponValidation: {
    isValidating: false,
  },
  savedPaymentMethods: [],
  analytics: null,
};

// We are REMOVING all createAsyncThunk functions.
// They are now handled by apiSlice.ts.

/**
 * Cart Slice Definition
 */
const cartSlice = createSlice({
  name: 'cart',
  initialState,
  // We keep all the synchronous reducers from the guide
  reducers: {
    // Initialize cart (still useful)
    initializeCart: (state, action: PayloadAction<{ userId: string }>) => {
      if (!state.currentCart) {
        state.currentCart = {
          id: `cart_${action.payload.userId}_${Date.now()}`,
          userId: action.payload.userId,
          items: [],
          totals: {
            subtotal: 0,
            itemDiscounts: 0,
            couponDiscount: 0,
            loyaltyDiscount: 0,
            totalDiscount: 0,
            deliveryFee: 0,
            serviceFee: 0,
            taxAmount: 0,
            totalBeforeTax: 0,
            totalAmount: 0,
            totalSavings: 0,
            savingsPercentage: 0,
          },
          restaurantGroups: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          isActive: true,
          isProcessing: false,
          loyaltyPointsUsed: 0,
        };
      }
    },

    // NEW REDUCER: Adds an item to the local cart
    addItem: (state, action: PayloadAction<CartItem>) => {
      if (state.currentCart) {
        // Check if item already exists (same product, variant, addons)
        const newItem = action.payload;
        const existingItemIndex = state.currentCart.items.findIndex(
          item =>
            item.productId === newItem.productId &&
            JSON.stringify(item.selectedVariant) === JSON.stringify(newItem.selectedVariant) &&
            JSON.stringify(item.selectedAddons) === JSON.stringify(newItem.selectedAddons)
        );

        if (existingItemIndex !== -1) {
          // Update existing item quantity
          const existingItem = state.currentCart.items[existingItemIndex];
          if (existingItem) {
            existingItem.quantity += newItem.quantity;
            existingItem.totalItemPrice =
              (existingItem.basePrice + existingItem.variantPrice + existingItem.addonsPrice) *
              existingItem.quantity;
            existingItem.updatedAt = new Date().toISOString();
          }
        } else {
          // Add new item
          state.currentCart.items.push(newItem);
        }

        state.currentCart.updatedAt = new Date().toISOString();
        cartSlice.caseReducers.recalculateTotals(state);
      }
    },

    // NEW REDUCER: Updates quantity of an item in the local cart
    updateQuantity: (state, action: PayloadAction<{ itemId: string; quantity: number }>) => {
      if (state.currentCart) {
        const item = state.currentCart.items.find(
          cartItem => cartItem.id === action.payload.itemId
        );
        if (item) {
          if (action.payload.quantity === 0) {
            // Remove item if quantity is 0
            state.currentCart.items = state.currentCart.items.filter(
              cartItem => cartItem.id !== action.payload.itemId
            );
          } else {
            // Update quantity
            item.quantity = action.payload.quantity;
            item.totalItemPrice =
              (item.basePrice + item.variantPrice + item.addonsPrice) * item.quantity;
            item.updatedAt = new Date().toISOString();
          }
          state.currentCart.updatedAt = new Date().toISOString();
          cartSlice.caseReducers.recalculateTotals(state);
        }
      }
    },

    // Remove item from cart (still useful)
    removeItemFromCart: (state, action: PayloadAction<string>) => {
      if (state.currentCart) {
        state.currentCart.items = state.currentCart.items.filter(
          item => item.id !== action.payload
        );
        state.currentCart.updatedAt = new Date().toISOString();
        cartSlice.caseReducers.recalculateTotals(state);
      }
    },

    // Clear entire cart (still useful)
    clearCart: state => {
      if (state.currentCart) {
        state.currentCart.items = [];
        delete state.currentCart.appliedCoupon;
        state.currentCart.loyaltyPointsUsed = 0;
        state.currentCart.updatedAt = new Date().toISOString();
        cartSlice.caseReducers.recalculateTotals(state);
      }
    },

    // Save item for later (still useful)
    saveItemForLater: (state, action: PayloadAction<string>) => {
      if (state.currentCart) {
        const cartItem = state.currentCart.items.find(item => item.id === action.payload);
        if (cartItem) {
          state.savedItems.push({
            id: `saved_${Date.now()}`,
            cartItem: cartItem,
            savedAt: new Date().toISOString(),
            userId: state.currentCart.userId,
          });
          state.currentCart.items = state.currentCart.items.filter(
            item => item.id !== action.payload
          );
          cartSlice.caseReducers.recalculateTotals(state);
        }
      }
    },

    // Move saved item back to cart (still useful)
    moveToCart: (state, action: PayloadAction<string>) => {
      const savedItemIndex = state.savedItems.findIndex(item => item.id === action.payload);
      if (savedItemIndex !== -1 && state.currentCart) {
        const savedItem = state.savedItems[savedItemIndex];
        if (savedItem) {
          const cartItem: CartItem = {
            ...savedItem.cartItem,
            addedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          state.currentCart.items.push(cartItem);
          state.savedItems.splice(savedItemIndex, 1);
          cartSlice.caseReducers.recalculateTotals(state);
        }
      }
    },

    // Remove coupon (still useful)
    removeCoupon: state => {
      if (state.currentCart) {
        delete state.currentCart.appliedCoupon;
        cartSlice.caseReducers.recalculateTotals(state);
      }
    },

    // **CHECKOUT ACTIONS** (all still useful)
    setCheckoutStep: (state, action: PayloadAction<CheckoutState['currentStep']>) => {
      state.checkout.currentStep = action.payload;
    },
    setDeliveryAddress: (state, action: PayloadAction<Address>) => {
      if (state.currentCart) {
        state.currentCart.deliveryAddress = action.payload;
        state.checkout.selectedAddress = action.payload;
        state.checkout.isAddressValid = true;
      }
    },
    setPaymentMethod: (state, action: PayloadAction<PaymentMethod>) => {
      state.checkout.selectedPaymentMethod = action.payload;
    },
    setExpressCheckout: (state, action: PayloadAction<boolean>) => {
      state.checkout.isExpressCheckout = action.payload;
    },

    // **UTILITY REDUCERS** (all still useful)
    recalculateTotals: state => {
      // ... (The existing recalculateTotals logic is still perfect) ...
      // (No changes needed to this function)
      if (!state.currentCart) return;

      const items = state.currentCart.items;
      const subtotal = items.reduce((total, item) => total + item.totalItemPrice, 0);

      let couponDiscount = 0;
      if (state.currentCart.appliedCoupon) {
        const coupon = state.currentCart.appliedCoupon;
        if (coupon.discountType === 'percentage') {
          couponDiscount = (subtotal * coupon.discountValue) / 100;
          if (coupon.maximumDiscountAmount) {
            couponDiscount = Math.min(couponDiscount, coupon.maximumDiscountAmount);
          }
        } else if (coupon.discountType === 'fixed_amount') {
          couponDiscount = Math.min(coupon.discountValue, subtotal);
        }
      }

      const deliveryFee = subtotal >= 50 ? 0 : 5.99;
      const serviceFee = subtotal * 0.05;
      const taxAmount = (subtotal - couponDiscount + serviceFee) * 0.08;
      const totalDiscount = couponDiscount;
      const totalBeforeTax = subtotal - totalDiscount + deliveryFee + serviceFee;
      const totalAmount = totalBeforeTax + taxAmount;

      if (state.currentCart.appliedCoupon) {
        state.currentCart.appliedCoupon.appliedAmount = couponDiscount;
      }

      state.currentCart.totals = {
        subtotal,
        itemDiscounts: 0,
        couponDiscount,
        loyaltyDiscount: 0,
        totalDiscount,
        deliveryFee:
          state.currentCart.appliedCoupon?.discountType === 'free_delivery' ? 0 : deliveryFee,
        serviceFee,
        taxAmount,
        totalBeforeTax,
        totalAmount,
        totalSavings:
          totalDiscount +
          (state.currentCart.appliedCoupon?.discountType === 'free_delivery' ? deliveryFee : 0),
        savingsPercentage: subtotal > 0 ? (totalDiscount / subtotal) * 100 : 0,
      };
    },
    clearCartError: state => {
      state.error = null;
    },
    resetCheckout: state => {
      state.checkout = initialState.checkout;
    },
  },

  // We replace the old extraReducers with this new one
  // This listens for our apiSlice endpoints
  extraReducers: builder => {
    // When the `getCart` API call is successful,
    // we update our local slice with the data from the server.
    builder.addMatcher(
      apiSlice.endpoints.getCart.matchFulfilled,
      (state, { payload }: PayloadAction<ShoppingCart>) => {
        // Ensure the cart has an ID - generate one if missing
        const cartWithId = payload.id
          ? payload
          : {
              ...payload,
              id: `cart_${payload.userId}_${Date.now()}`,
            };
        state.currentCart = cartWithId;
        cartSlice.caseReducers.recalculateTotals(state);
        state.isLoading = false;
      }
    );
    // When getCart is pending, set loading
    builder.addMatcher(apiSlice.endpoints.getCart.matchPending, state => {
      state.isLoading = true;
    });
    // When getCart fails, set error
    builder.addMatcher(apiSlice.endpoints.getCart.matchRejected, (state, { payload }) => {
      state.isLoading = false;
      state.error = (payload as any)?.data?.error || 'Failed to fetch cart';
    });

    // When the `createOrder` API call is successful,
    // we clear our local cart and move to the confirmation step.
    builder.addMatcher(
      apiSlice.endpoints.createOrder.matchFulfilled,
      (state, { payload }: PayloadAction<Order>) => {
        state.currentCart = null; // Clear the cart
        state.checkout.isLoading = false;
        state.checkout.currentStep = 'confirmation';
        state.checkout.confirmedOrder = {
          orderId: payload.orderId,
          orderNumber: payload.orderId, // We can use orderId for now
          estimatedDeliveryTime: '30-45 minutes', // Placeholder
        };
      }
    );
    // When createOrder is pending
    builder.addMatcher(apiSlice.endpoints.createOrder.matchPending, state => {
      state.checkout.isLoading = true;
      state.checkout.currentStep = 'processing';
    });
    // When createOrder fails
    builder.addMatcher(apiSlice.endpoints.createOrder.matchRejected, (state, { payload }) => {
      state.checkout.isLoading = false;
      state.checkout.currentStep = 'review'; // Go back to review step
      state.checkout.error = (payload as any)?.data?.error || 'Order failed';
    });
  },
});

// Export all our synchronous actions
export const {
  initializeCart,
  addItem,
  updateQuantity,
  removeItemFromCart,
  clearCart,
  saveItemForLater,
  moveToCart,
  removeCoupon,
  setCheckoutStep,
  setDeliveryAddress,
  setPaymentMethod,
  setExpressCheckout,
  recalculateTotals,
  clearCartError,
  resetCheckout,
} = cartSlice.actions;

// Export all our selectors (no changes needed)
export const selectCartState = (state: { cart: CartState }): CartState => state.cart;

export const selectCurrentCart = (state: { cart: CartState }): ShoppingCart | null =>
  state.cart.currentCart;

export const selectCartItems = (state: { cart: CartState }): CartItem[] =>
  state.cart.currentCart?.items || [];

export const selectCartTotals = (state: { cart: CartState }): CartTotals | undefined =>
  state.cart.currentCart?.totals;

export const selectCartItemCount = (state: { cart: CartState }): number =>
  state.cart.currentCart?.items.reduce((total, item) => total + item.quantity, 0) || 0;

export const selectCheckoutState = (state: { cart: CartState }): CheckoutState =>
  state.cart.checkout;

export const selectSavedItems = (state: { cart: CartState }): SavedItem[] => state.cart.savedItems;

// Export the reducer
export default cartSlice.reducer;
