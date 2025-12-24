/**
 * Shopping Cart Type Definitions
 * Comprehensive types for cart and checkout functionality
 */

// We'll need to import types from our existing files
import { Product, ProductVariant, ProductAddon } from './product';
// We also need an Address type, which we can assume is in a 'user' type file
// If not, we'll define it later.
import { Address } from './user'; // Or './auth' if that's where it's defined

// Cart item with all customization options
export interface CartItem {
  id: string;
  productId: string;
  product: Product;
  quantity: number;

  // Product customization
  selectedVariant?: ProductVariant;
  selectedAddons: Array<{
    addon: ProductAddon;
    quantity: number;
  }>;
  specialInstructions?: string;

  // Pricing
  basePrice: number;
  variantPrice: number;
  addonsPrice: number;
  totalItemPrice: number;

  // Metadata
  addedAt: string;
  updatedAt: string;
  restaurantId: string;

  // Availability check
  isAvailable: boolean;
  availabilityMessage?: string;

  // Group ordering
  addedBy?: string; // user ID for group orders
  giftMessage?: string;
}

// Cart totals and pricing breakdown
export interface CartTotals {
  subtotal: number;

  // Discounts
  itemDiscounts: number;
  couponDiscount: number;
  loyaltyDiscount: number;
  totalDiscount: number;

  // Fees and taxes
  deliveryFee: number;
  serviceFee: number;
  taxAmount: number;

  // Final totals
  totalBeforeTax: number;
  totalAmount: number;

  // Savings summary
  totalSavings: number;
  savingsPercentage: number;
}

// Shopping cart state
export interface ShoppingCart {
  id: string;
  userId: string;
  items: CartItem[];
  totals: CartTotals;

  // Applied discounts
  appliedCoupon?: AppliedCoupon;
  loyaltyPointsUsed: number;

  // Delivery information
  deliveryAddress?: Address;
  deliveryInstructions?: string;
  estimatedDeliveryTime?: string;
  deliverySchedule?: DeliverySchedule;

  // Restaurant grouping
  restaurantGroups: RestaurantGroup[];

  // Cart metadata
  createdAt: string;
  updatedAt: string;
  expiresAt?: string; // for temporary/guest carts

  // Status
  isActive: boolean;
  isProcessing: boolean;
}

// Applied coupon information
export interface AppliedCoupon {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'fixed_amount' | 'free_delivery';
  discountValue: number;
  appliedAmount: number;
  minimumOrderAmount?: number;
  maximumDiscountAmount?: number;
  validUntil?: string;
}

// Delivery scheduling
export interface DeliverySchedule {
  type: 'now' | 'scheduled';
  scheduledTime?: string;
  timeSlot?: {
    start: string;
    end: string;
  };
  instructions?: string;
}

// Restaurant grouping for multi-restaurant orders
export interface RestaurantGroup {
  restaurantId: string;
  restaurantName: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  minimumOrderAmount: number;
  hasMetMinimum: boolean;
  estimatedDeliveryTime: string;
}

// Checkout process state
export interface CheckoutState {
  currentStep: 'cart' | 'address' | 'payment' | 'review' | 'processing' | 'confirmation';

  // Address selection
  selectedAddress?: Address;
  isAddressValid: boolean;

  // Payment method
  selectedPaymentMethod?: PaymentMethod;
  paymentMethods: PaymentMethod[];

  // Order details
  orderSummary?: OrderSummary;

  // Processing state
  isLoading: boolean;
  error?: string;

  // Express checkout
  isExpressCheckout: boolean;
  savePaymentMethod: boolean;

  // Order confirmation
  confirmedOrder?: {
    orderId: string;
    orderNumber: string;
    estimatedDeliveryTime: string;
  };
}

// Payment methods
export interface PaymentMethod {
  id: string;
  type: 'credit_card' | 'debit_card' | 'apple_pay' | 'google_pay' | 'paypal' | 'cash_on_delivery';

  // Card details (encrypted/tokenized)
  last4?: string;
  brand?: string;
  expiryMonth?: number;
  expiryYear?: number;

  // Digital wallet info
  email?: string; // for PayPal

  // Display info
  displayName: string;
  icon: string;

  // Status
  isDefault: boolean;
  isAvailable: boolean;

  // Metadata
  addedAt: string;
}

// Order summary for checkout review
export interface OrderSummary {
  items: CartItem[];
  totals: CartTotals;
  deliveryAddress: Address;
  paymentMethod: PaymentMethod;
  deliverySchedule: DeliverySchedule;
  specialInstructions?: string;

  // Confirmation details
  estimatedDeliveryTime: string;
  orderTotal: number;
  paymentAmount: number;
}

// Order type for API responses
export interface ProcessedOrder {
  orderId: string;
  orderNumber: string;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled';
  items: CartItem[];
  totals: CartTotals;
  deliveryAddress: Address;
  paymentMethod: PaymentMethod;
  deliverySchedule: DeliverySchedule;
  specialInstructions?: string;
  estimatedDeliveryTime: string;
  createdAt: string;
  updatedAt: string;
}

// Cart actions for Redux
export interface CartAction {
  type:
    | 'add_item'
    | 'remove_item'
    | 'update_quantity'
    | 'clear_cart'
    | 'apply_coupon'
    | 'remove_coupon';
  payload: any;
}

// Save for later functionality
export interface SavedItem {
  id: string;
  cartItem: CartItem;
  savedAt: string;
  userId: string;
  notes?: string;
}

// Quick reorder functionality
export interface QuickReorderItem {
  id: string;
  name: string;
  items: CartItem[];
  totalAmount: number;
  lastOrderedAt: string;
  frequency: number; // how many times ordered
}

// Cart analytics for business intelligence
export interface CartAnalytics {
  cartId: string;
  userId?: string;

  // Session tracking
  sessionId: string;
  sessionStartTime: string;
  timeSpentInCart: number;

  // Item analytics
  itemsAdded: number;
  itemsRemoved: number;
  quantityChanges: number;

  // Conversion tracking
  reachedCheckout: boolean;
  completedPurchase: boolean;
  abandonedAt?: string;
  abandonmentReason?: string;

  // Coupon usage
  couponsAttempted: string[];
  couponsApplied: string[];

  // Performance metrics
  loadTime: number;
  errorCount: number;
}

// Cart state for Redux store
export interface CartState {
  // Current cart
  currentCart: ShoppingCart | null;

  // UI state
  isLoading: boolean;
  error: string | null;

  // Checkout state
  checkout: CheckoutState;

  // Saved items
  savedItems: SavedItem[];

  // Quick reorder
  quickReorderItems: QuickReorderItem[];

  // Coupon state
  availableCoupons: AppliedCoupon[];
  couponValidation: {
    isValidating: boolean;
    validationError?: string;
  };

  // Payment methods
  savedPaymentMethods: PaymentMethod[];

  // Analytics
  analytics: CartAnalytics | null;
}
