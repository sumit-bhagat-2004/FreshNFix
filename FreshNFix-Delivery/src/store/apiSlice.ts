/**
 * RTK Query API Slice for Authentication and Product Catalog
 * Handles API calls for phone authentication with AWS Cognito and product data
 */

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
// MODIFIED: Import RootState from store
import { RootState } from './store';
import { Product, ProductCategory } from '../types/product';
// 1. Import our new cart types
import { ShoppingCart } from '../types/cart';
// Import the new Order type for order history
import { Order, OrderStatusEvent } from '../types/order';
// Import Amplify outputs
import amplifyOutputs from '../../amplify_outputs.json';

// --- ADD THESE NEW TYPES ---
// This is the data we will send TO the Lambda
interface CreateSupportTicketData {
  userId: string;
  orderId: string;
  subject: string;
  description: string;
}

// This is the response we expect FROM the Lambda
interface SupportTicketResponse {
  message: string;
  ticket: {
    ticketId: string;
    userId: string;
    orderId: string;
    subject: string;
    description: string;
    status: string;
    createdAt: number;
  };
}

// Support Ticket interface for list view
export interface SupportTicket {
  ticketId: string;
  userId: string;
  orderId: string;
  subject: string;
  description: string;
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  createdAt: number;
}

interface GetSupportTicketsResponse {
  tickets: SupportTicket[];
  count: number;
}

// --- ADD THESE NEW TYPES ---
// This is the data we expect from our 'getProfile' Lambda
export interface UserProfile {
  userId: string;
  createdAt: number;
  name: string;
  email: string;
  addresses: any[];
  paymentMethods: (PaymentMethodData & { id: string })[]; // Add this from Step 61/64
  notificationPreferences: NotificationPreferences; // <-- ADD THIS
  profileImageUrl: string; // <-- ADD THIS
  language: string; // <-- ADD THIS
  accessibilityPreferences: AccessibilityPreferences; // <-- ADD THIS
  referralCode: string; // <-- ADD THIS
  referredBy: string | null; // <-- ADD THIS
}

// --- ADD THIS NEW TYPE ---
// This is the data we will send TO the updateProfile Lambda
// It contains only the fields we are allowed to change.
export interface UpdateProfileData {
  name?: string;
  email?: string;
  addresses?: any[]; // We can make a specific Address type later
  profileImageUrl?: string; // <-- ADD THIS
  language?: string; // <-- ADD THIS
  accessibilityPreferences?: AccessibilityPreferences; // <-- ADD THIS
  notificationPreferences?: NotificationPreferences; // <-- ADD THIS
}

// --- ADD THESE NEW TYPES ---
// This is the (mock) data we will send TO the Lambda
// In a real app, this would be a token, not card details.
export interface PaymentMethodData {
  type: 'card';
  last4: string;
  brand: string;
  expiry: string;
  tokenId?: string; // Razorpay token ID (production)
  customerId?: string; // Razorpay customer ID (production)
}

// This is the data we will send TO the mutation hook
export interface AddPaymentMethodData {
  userId: string;
  paymentMethod: PaymentMethodData;
}

// --- NEW TYPES FOR RAZORPAY TOKENIZATION (PRODUCTION) ---
export interface CreateRazorpayTokenData {
  userId: string;
  email: string;
  phone: string;
  name: string;
  cardNumber: string;
  cardExpiry: string; // MM/YY format
  cardCvv: string;
}

export interface RazorpayTokenResponse {
  success: boolean;
  customerId: string;
  tokenId: string;
  cardDetails: {
    last4: string;
    brand: string;
    type: string;
    issuer: string;
    expiry: string;
  };
  message?: string;
}

// --- NEW TYPE FOR NOTIFICATION SETTINGS ---
export interface NotificationPreferences {
  promotionalEmails: boolean;
  orderUpdates: boolean;
}

// --- NEW TYPES FOR FCM TOKEN REGISTRATION ---
export interface RegisterFCMTokenData {
  userId: string;
  fcmToken: string;
  deviceType: 'ios' | 'android';
  deviceId?: string;
}

export interface RegisterFCMTokenResponse {
  success: boolean;
  message: string;
}

// --- NEW TYPE FOR ACCESSIBILITY SETTINGS ---
export interface AccessibilityPreferences {
  reduceMotion: boolean;
}

// --- ADD THESE NEW TYPES ---
// This is the data we will send TO the Lambda
export interface DeleteAccountData {
  userId: string;
}

// This is the response we expect FROM the Lambda
export interface DeleteAccountResponse {
  message: string;
}

// --- ADD TYPES FOR IMAGE UPLOAD ---
export interface UploadImageData {
  imageData: string; // base64 encoded image
  imageType: 'profile' | 'product' | 'other';
  fileExtension: string;
}

export interface UploadImageResponse {
  success: boolean;
  imageUrl?: string;
  message?: string;
}

// --- ADD THIS NEW TYPE ---
export interface OrderStatusResponse {
  orderId: string;
  orderStatus: string;
  statusHistory: OrderStatusEvent[];
  address: any; // Replace 'any' with your Address type
  driverLocation: {
    latitude: number;
    longitude: number;
  };
  assignedDriver: {
    id: string;
    name: string;
    phone: string;
    rating: number;
    vehicle: {
      type: string;
      licensePlate: string;
    };
  };
}

// --- NEW TYPES FOR DELIVERY BOY MANAGEMENT ---
export interface DeliveryBoy {
  phoneNumber: string;
  userId: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  assignedOrders: Array<{
    orderId: string;
    userId: string;
    assignedAt: number;
  }>;
}

export interface GetActiveDeliveryBoysResponse {
  deliveryBoys: DeliveryBoy[];
  count: number;
}

export interface AssignOrderData {
  userId: string;
  orderId: string;
  deliveryBoyPhone: string;
  assignedBy: string;
}

export interface AssignOrderResponse {
  message: string;
  order: Order;
  deliveryBoy: {
    id: string;
    name: string;
    phone: string;
  };
}

export interface UpdateDeliveryBoyStatusData {
  phoneNumber: string;
  isActive: boolean;
}

export interface UpdateDeliveryBoyStatusResponse {
  message: string;
  staff: DeliveryBoy;
}

export interface GetMyOrdersResponse {
  orders: Order[];
  count: number;
}

export interface UpdateStaffDetailsData {
  phoneNumber: string;
  name?: string;
  email?: string;
  role?: string;
  userId?: string;
  updatedBy?: string;
}

export interface UpdateStaffDetailsResponse {
  message: string;
  staff: DeliveryBoy;
  synced: boolean;
}

export interface UpdateDeliveryLocationData {
  orderId: string;
  userId: string;
  phoneNumber: string;
  latitude: number;
  longitude: number;
}

export interface UpdateDeliveryLocationResponse {
  message: string;
  orderId: string;
  location: {
    latitude: number;
    longitude: number;
  };
  timestamp: number;
}

// Base query configuration (no change)
const baseQuery = fetchBaseQuery({
  baseUrl: amplifyOutputs.api?.rest?.['Product-Catalogue']?.endpoint || 'https://dix5cxhi5i.execute-api.ap-south-1.amazonaws.com/prod/', // Use Amplify config or fallback
  prepareHeaders: (headers, { getState }) => {
    // Add auth headers if needed - use idToken for AWS API Gateway Cognito authorizer
    const token = (getState() as RootState).auth.tokens.idToken;
    if (token) {
      headers.set('authorization', token);
    }
    return headers;
  },
});

  // API slice for authentication and product endpoints
export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery,
  // MODIFIED: Added "Search" tag and "Order" tag
  tagTypes: [
    'Product',
    'Category',
    'Store',
    'User',
    'Search',
    'Cart',
    'Order',
    'OrderStatus',
    'SupportTicket',
    'Profile',
    'PaymentMethod', // <-- ADD THIS
    'Account', // <-- ADD THIS
    'DeliveryBoy', // <-- ADD THIS
  ], // 2. Add 'Cart' and 'Order'
  endpoints: builder => ({
    // --- EXISTING AUTH ENDPOINTS (No Change) ---
    getUserProfile: builder.query({
      query: () => ({
        url: '/user/profile',
        method: 'GET',
      }),
    }),
    updateUserProfile: builder.mutation({
      query: ({ token, ...profileData }) => ({
        url: '/user/profile',
        method: 'PUT',
        body: profileData,
        headers: token ? { authorization: token } : {},
      }),
    }),

    // --- EXISTING PRODUCT CATALOG ENDPOINTS (No Change) ---
    getProducts: builder.query<Product[], { userId: string | null }>({
      query: ({ userId }) => ({
        url: 'products',
        params: userId ? { userId } : {},
      }),
      providesTags: ['Product'],
    }),
    getCategories: builder.query<ProductCategory[], void>({
      query: () => 'categories',
      providesTags: ['Category'],
    }),
    getCategoryWithProducts: builder.query({
      query: ({ categoryId, page = 1, limit = 20 }) => ({
        url: `categories/${categoryId}/products`,
        params: { page, limit },
      }),
      transformResponse: response => {
        if (response?.body && typeof response.body === 'string') {
          try {
            return JSON.parse(response.body);
          } catch (error) {
            console.error('Failed to parse Lambda response body:', error);
            return { category: null, products: [], totalCount: 0 };
          }
        }
        return response;
      },
      providesTags: ['Product', 'Category'],
    }),
    getFeaturedProducts: builder.query({
      query: ({ userId, limit = 10 }) => ({
        url: 'products/featured',
        params: { userId, limit },
      }),
      providesTags: ['Product'],
    }),
    getProductDetails: builder.query({
      query: productId => `products/${productId}`,
      providesTags: ['Product'],
    }),
    getRestaurants: builder.query({
      query: ({ latitude, longitude }) => ({
        url: 'restaurants',
        params: {
          lat: latitude,
          lng: longitude,
        },
      }),
      transformResponse: response => {
        if (response?.body && typeof response.body === 'string') {
          try {
            return JSON.parse(response.body);
          } catch (error) {
            console.error('Failed to parse restaurants Lambda response body:', error);
            return [];
          }
        }
        return response;
      },
      providesTags: ['Store'],
    }),
    getRestaurantWithMenu: builder.query({
      query: restaurantId => `restaurants/${restaurantId}/menu`,
      providesTags: ['Store', 'Product'],
    }),

    // --- EXISTING USER INTERACTION ENDPOINTS (No Change) ---
    toggleProductFavorite: builder.mutation({
      query: ({ userId, productId }) => ({
        url: `users/${userId}/favorites/${productId}`,
        method: 'POST',
      }),
      // Optimistic update for instant UI feedback across ALL caches
      async onQueryStarted({ userId: _userId, productId }, { dispatch, queryFulfilled, getState }) {
        console.log('🔄 [toggleProductFavorite] Starting optimistic update for:', productId);
        
        const patches: Array<{ undo: () => void }> = [];

        // Helper function to toggle isFavorite on a product
        const toggleProduct = (product: any): void => {
          if (product && product.id === productId) {
            const oldValue = product.isFavorite;
            product.isFavorite = !product.isFavorite;
            console.log(`✅ Updated ${productId}: ${oldValue} -> ${product.isFavorite}`);
          }
        };

        // 1. Update getProducts cache
        const state = getState() as any;
        const queries = state.api.queries;
        
        Object.keys(queries).forEach(key => {
          if (key.startsWith('getProducts(')) {
            const queryKey = JSON.parse(key.substring('getProducts('.length, key.length - 1));
            const patch = dispatch(
              apiSlice.util.updateQueryData('getProducts', queryKey, draft => {
                const product = draft.find(p => p.id === productId);
                toggleProduct(product);
              })
            );
            patches.push(patch);
          }
        });

        // 2. Update advancedSearch cache
        Object.keys(queries).forEach(key => {
          if (key.startsWith('advancedSearch(')) {
            const queryKey = JSON.parse(key.substring('advancedSearch('.length, key.length - 1));
            const patch = dispatch(
              apiSlice.util.updateQueryData('advancedSearch', queryKey, draft => {
                // advancedSearch returns { results, totalCount, hasMore }
                if (draft && draft.results) {
                  draft.results.forEach((result: any) => {
                    if (result.type === 'product' && result.product) {
                      toggleProduct(result.product);
                    }
                  });
                }
              })
            );
            patches.push(patch);
          }
        });

        // 3. Update getProductDetails cache (if viewing product details)
        const productDetailsPatch = dispatch(
          apiSlice.util.updateQueryData('getProductDetails', productId, draft => {
            toggleProduct(draft);
          })
        );
        patches.push(productDetailsPatch);

        try {
          await queryFulfilled;
          console.log('✅ [toggleProductFavorite] API call successful for:', productId);
        } catch (error) {
          console.log('❌ [toggleProductFavorite] API call failed, reverting for:', productId);
          // Revert ALL optimistic updates on error
          patches.forEach(patch => patch.undo());
        }
      },
      // Don't invalidate immediately - let the optimistic update stay
      // invalidatesTags: ['Product'],
    }),
    getUserFavorites: builder.query({
      query: userId => `users/${userId}/favorites`,
      providesTags: ['Product'],
    }),
    getUserProductPreferences: builder.query({
      query: userId => `users/${userId}/preferences/products`,
      providesTags: ['User'],
    }),
    updateUserProductPreferences: builder.mutation({
      query: ({ userId, preferences }) => ({
        url: `users/${userId}/preferences/products`,
        method: 'PATCH',
        body: preferences,
      }),
      invalidatesTags: ['User'],
    }),

    // +++ NEW ADVANCED SEARCH ENDPOINTS +++

    // Advanced search with filters and sorting
    advancedSearch: builder.query({
      query: ({
        query,
        userId,
        filters = {},
        sorting = { sortBy: 'relevance', order: 'desc' },
        location,
        page = 1,
        limit = 20,
      }) => ({
        // Use the advanced search endpoint and `q` param per backend contract
        url: 'search/advanced',
        params: {
          q: query,
          ...(userId ? { userId } : {}),
          page,
          limit,
          sort_by: sorting.sortBy,
          sort_order: sorting.order,
          ...filters,
          ...(location && {
            lat: location.latitude,
            lng: location.longitude,
            radius: location.radius,
          }),
        },
      }),
      providesTags: ['Product', 'Store'],
      // Transform the API response to match SearchResult interface
      transformResponse: (response: any) => {
        console.log('🔄 Raw API Response:', response);

        // The API is now returning data in the correct SearchResult format
        // Just ensure we have the expected structure
        if (!response || !response.results) {
          console.log('⚠️ No results in response, returning empty');
          return { results: [], totalCount: 0, hasMore: false };
        }

        console.log('✅ API returned properly formatted results:', response.results.length);

        // Return as-is since the API now matches our SearchResult interface
        return response;
      },
      // Merge results for infinite scroll
      serializeQueryArgs: ({ queryArgs }) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { page, ...otherArgs } = queryArgs;
        return JSON.stringify(otherArgs);
      },
      merge: (currentCache, newItems, { arg }) => {
        if (arg?.page === 1) {
          return newItems;
        }
        return {
          ...newItems,
          results: [...(currentCache?.results || []), ...newItems.results],
        };
      },
      forceRefetch({ currentArg, previousArg }) {
        return currentArg !== previousArg;
      },
    }),

    // Get search suggestions
    getSearchSuggestions: builder.query({
      query: ({ query, limit = 10 }) => ({
        url: 'search/suggestions',
        params: { q: query, limit },
      }),
    }),

    // Get popular searches
    getPopularSearches: builder.query({
      query: ({ limit = 10, category }) => ({
        url: 'search/popular',
        params: { limit, category },
      }),
      providesTags: ['Search'],
    }),

    // Get search facets for filtering
    getSearchFacets: builder.query({
      query: ({ query, location }) => ({
        url: 'search/facets',
        params: {
          q: query,
          ...(location && {
            lat: location.latitude,
            lng: location.longitude,
            radius: location.radius,
          }),
        },
      }),
      providesTags: ['Search'],
    }),

    // Get user search history
    getUserSearchHistory: builder.query({
      query: userId => `users/${userId}/search/history`,
      providesTags: ['User'],
    }),

    // Add search to history
    addSearchToHistory: builder.mutation({
      query: ({ userId, query, resultCount }) => ({
        url: `users/${userId}/search/history`,
        method: 'POST',
        body: { query, resultCount },
      }),
      invalidatesTags: ['User'],
    }),

    // Clear search history
    clearSearchHistory: builder.mutation({
      query: userId => ({
        url: `users/${userId}/search/history`,
        method: 'DELETE',
      }),
      invalidatesTags: ['User'],
    }),

    // Get saved searches
    getSavedSearches: builder.query({
      query: userId => `users/${userId}/search/saved`,
      providesTags: ['User'],
    }),

    // Save a search
    saveSearch: builder.mutation({
      query: ({ userId, name, query, notifications = false }) => ({
        url: `users/${userId}/search/saved`,
        method: 'POST',
        body: { name, query, notifications },
      }),
      invalidatesTags: ['User'],
    }),

    // Delete saved search
    deleteSavedSearch: builder.mutation({
      query: ({ userId, searchId }) => ({
        url: `users/${userId}/search/saved/${searchId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['User'],
    }),

    // Look up product by barcode
    lookupProductByBarcode: builder.query({
      query: barcode => `products/barcode/${barcode}`,
      providesTags: ['Product'],
    }),

    // Search by image (for future implementation)
    searchByImage: builder.mutation({
      query: ({ image, location }) => ({
        url: 'search/image',
        method: 'POST',
        body: {
          image,
          ...(location && {
            lat: location.latitude,
            lng: location.longitude,
            radius: location.radius,
          }),
        },
      }),
    }),

    // --- 3. ADD THE NEW CART & ORDER ENDPOINTS BELOW ---

    /**
     * Get Cart Endpoint
     * Corresponds to our `getCart` Lambda
     */
    getCart: builder.query<ShoppingCart, string>({
      query: userId => ({
        url: 'cart',
        method: 'GET',
        // This passes the userId as a query string: /cart?userId=...
        params: { userId },
      }),
      providesTags: ['Cart'], // Links this query to the 'Cart' tag
    }),

    /**
     * Update Cart Endpoint (No changes)
     * Corresponds to our `updateCart` Lambda
     */
    updateCart: builder.mutation<ShoppingCart, ShoppingCart>({
      query: cart => ({
        url: 'cart',
        method: 'POST',
        // The 'cart' object is automatically sent as the JSON body
        body: cart,
      }),
      invalidatesTags: ['Cart'], // Clears the 'Cart' cache, forcing a refetch
    }),

    // --- 1. ADD THIS NEW ENDPOINT ---
    /**
     * Create Razorpay Order Endpoint (with customer support)
     * Corresponds to our `createRazorpayOrder` Lambda
     */
    createRazorpayOrder: builder.mutation<
      { 
        orderId: string; 
        amount: number; 
        currency: string;
        customerId?: string; // Razorpay customer ID for saved cards
      },
      { 
        amount: number; 
        currency: string;
        userId?: string; // Our user ID
        customerName?: string; // User name for customer creation
        customerPhone?: string; // User phone for customer creation
        customerEmail?: string; // Optional email
      }
    >({
      query: (body) => ({
        url: 'createRazorpayOrder',
        method: 'POST',
        body,
      }),
      // This doesn't need to invalidate any tags
    }),

    /**
     * Create Razorpay Customer Endpoint
     * Creates or retrieves a Razorpay customer for saved cards
     */
    createRazorpayCustomer: builder.mutation<
      { 
        customerId: string;
        name: string;
        contact: string;
        email?: string;
        created: boolean;
      },
      { 
        userId: string;
        name: string;
        phone: string;
        email?: string;
      }
    >({
      query: (body) => ({
        url: 'createRazorpayCustomer',
        method: 'POST',
        body,
      }),
    }),

    /**
     * Get Razorpay Tokens Endpoint
     * Fetches saved payment tokens for a customer
     */
    getRazorpayTokens: builder.mutation<
      { 
        tokens: Array<{
          id: string;
          tokenId: string;
          customerId: string;
          last4: string;
          brand: string;
          type: string;
          issuer: string;
          expiryMonth: string;
          expiryYear: string;
          createdAt: number;
        }>;
        count: number;
      },
      { customerId: string }
    >({
      query: (body) => ({
        url: 'getRazorpayTokens',
        method: 'POST',
        body,
      }),
    }),

    // --- 2. UPDATE THIS EXISTING ENDPOINT ---
    /**
     * Create Order Endpoint (Now with signature verification)
     * Corresponds to our `createOrder` Lambda
     */
    createOrder: builder.mutation<
      Order, // What it returns
      {
        // What we send
        cart: ShoppingCart;
        razorpay_payment_id: string;
        razorpay_order_id: string;
        razorpay_signature: string;
        userPhone: string; // Add phone number
      }
    >({
      query: ({ cart, razorpay_payment_id, razorpay_order_id, razorpay_signature, userPhone }) => ({
        url: 'order',
        method: 'POST',
        body: {
          cart,
          razorpay_payment_id,
          razorpay_order_id,
          razorpay_signature,
          userPhone,
        },
      }),
      invalidatesTags: ['Cart', { type: 'Order', id: 'LIST' }], // MODIFIED: Also invalidate 'Order' list to refresh order history
    }),

    /**
     * Get Orders Endpoint
     * Corresponds to our `getOrders` Lambda for order history
     * Pass userId to filter by user, or null/undefined to get all orders
     */
    getOrders: builder.query<Order[], string | null | undefined>({
      query: userId => ({
        url: 'orders',
        method: 'GET',
        params: userId ? { userId } : {}, // Only add userId param if provided
      }),
      providesTags: (result, _error, _userId) =>
        result
          ? [
              ...result.map(({ orderId }) => ({ type: 'Order' as const, id: orderId })),
              { type: 'Order', id: 'LIST' },
            ]
          : [{ type: 'Order', id: 'LIST' }],
    }),

    // --- NEW ENDPOINT FOR REAL-TIME TRACKING ---
    getOrderStatus: builder.query<OrderStatusResponse, { userId: string; orderId: string }>({
      query: ({ userId, orderId }) => ({
        url: '/order-status', // This is the new endpoint we made in Step 12
        params: { userId, orderId },
      }),
      // This provides a specific tag for this order's status
      providesTags: (result, error, { orderId }) => [{ type: 'OrderStatus', id: orderId }],
    }),

    // --- NEW QUERY FOR USER PROFILE ---
    getProfile: builder.query<UserProfile, string>({
      query: userId => ({
        url: '/profile', // This is the new endpoint we made in Step 43
        params: { userId },
      }),
      // This provides a tag for the user's profile
      providesTags: (result, error, userId) => [{ type: 'Profile', id: userId }],
    }),

    // --- NEW MUTATION FOR UPDATING A USER'S PROFILE ---
    updateProfile: builder.mutation<UserProfile, { userId: string; profile: UpdateProfileData }>({
      query: body => ({
        url: '/profile', // This is the POST endpoint we made in Step 49
        method: 'POST',
        body: body, // Sends { userId, profile: { ...updates } }
      }),
      // This is the most important part!
      // When this succeeds, it tells RTK Query to refetch the profile.
      invalidatesTags: (result, error, arg) => [{ type: 'Profile', id: arg.userId }],
    }),

    // --- NEW MUTATION FOR ADDING A PAYMENT METHOD ---
    addPaymentMethod: builder.mutation<
      UserProfile, // The Lambda returns the updated attributes
      AddPaymentMethodData
    >({
      query: body => ({
        url: '/add-payment-method', // This is the new endpoint we made in Step 60
        method: 'POST',
        body: body, // Sends { userId, paymentMethod: { ... } }
      }),
      // When this succeeds, it invalidates the 'Profile' tag.
      // This will cause useGetProfileQuery to refetch the user's
      // profile, which now includes the new payment method.
      invalidatesTags: (result, error, arg) => [{ type: 'Profile', id: arg.userId }],
    }),

    // --- NEW MUTATION FOR RAZORPAY TOKENIZATION (PRODUCTION) ---
    createRazorpayToken: builder.mutation<RazorpayTokenResponse, CreateRazorpayTokenData>({
      query: body => ({
        url: '/payment/tokenize',
        method: 'POST',
        body: body,
      }),
      // No tags to invalidate - this is just tokenization
    }),

    // --- NEW MUTATION FOR DELETING A USER'S ACCOUNT ---
    deleteAccount: builder.mutation<DeleteAccountResponse, DeleteAccountData>({
      query: body => ({
        url: '/delete-account', // This is the new endpoint we made in Step 70
        method: 'POST',
        body: body, // Sends { userId }
      }),
      // Note: We don't need to invalidate tags here,
      // because the user will be logged out immediately.
    }),

    // --- NEW MUTATION FOR UPLOADING IMAGES TO S3 ---
    uploadImageToS3: builder.mutation<UploadImageResponse, UploadImageData>({
      query: body => ({
        url: '/images/upload', // This endpoint maps to uploadImageToS3 Lambda
        method: 'POST',
        body: body, // Sends { imageData, imageType, fileExtension }
      }),
      // No tags needed - we'll update the profile separately after getting the URL
    }),

    // --- NEW MUTATION FOR REGISTERING FCM TOKEN (DELIVERY APP) ---
    registerFCMToken: builder.mutation<RegisterFCMTokenResponse, RegisterFCMTokenData>({
      query: body => ({
        url: '/register-fcm-token-delivery', // Delivery app uses separate FCM table
        method: 'POST',
        body: body, // Sends { userId, fcmToken, deviceType, deviceId }
      }),
    }),

    // --- NEW DELIVERY BOY MANAGEMENT ENDPOINTS ---

    /**
     * Get Active Delivery Boys
     * Fetches all delivery personnel with isActive=true
     */
    getActiveDeliveryBoys: builder.query<GetActiveDeliveryBoysResponse, void>({
      query: () => ({
        url: '/delivery/active',
        method: 'GET',
      }),
      providesTags: ['DeliveryBoy'],
    }),

    /**
     * Assign Order to Delivery Boy
     * Updates order with delivery boy details and changes status to out_for_delivery
     */
    assignOrderToDeliveryBoy: builder.mutation<AssignOrderResponse, AssignOrderData>({
      query: body => ({
        url: '/delivery/assign',
        method: 'POST',
        body: body,
      }),
      invalidatesTags: ['Order', 'DeliveryBoy'],
    }),

    /**
     * Update Delivery Boy Active Status
     * Allows delivery boys to toggle their availability
     */
    updateDeliveryBoyStatus: builder.mutation<UpdateDeliveryBoyStatusResponse, UpdateDeliveryBoyStatusData>({
      query: body => ({
        url: '/delivery/status',
        method: 'PUT',
        body: body,
      }),
      invalidatesTags: ['DeliveryBoy'],
    }),

    /**
     * Get My Orders (for delivery boy)
     * Fetches orders assigned to a specific delivery boy
     */
    getMyOrders: builder.query<GetMyOrdersResponse, string>({
      query: phoneNumber => ({
        url: '/delivery/my-orders',
        method: 'GET',
        params: { phoneNumber },
      }),
      providesTags: (result, error, phoneNumber) => 
        result
          ? [
              ...result.orders.map(({ orderId }) => ({ type: 'Order' as const, id: orderId })),
              { type: 'Order', id: `DELIVERY-${phoneNumber}` },
            ]
          : [{ type: 'Order', id: `DELIVERY-${phoneNumber}` }],
    }),

    /**
     * Update Staff Details
     * Updates staff member details and syncs with UserProfilesTable
     */
    updateStaffDetails: builder.mutation<UpdateStaffDetailsResponse, UpdateStaffDetailsData>({
      query: body => ({
        url: '/staff/update-details',
        method: 'PUT',
        body: body,
      }),
      invalidatesTags: ['DeliveryBoy', 'Profile'],
    }),

    /**
     * Update Delivery Location
     * Updates the delivery boy's current location for real-time tracking
     */
    updateDeliveryLocation: builder.mutation<UpdateDeliveryLocationResponse, UpdateDeliveryLocationData>({
      query: body => ({
        url: '/delivery/update-location',
        method: 'POST',
        body: body,
      }),
      // Optionally invalidate Order tags to refetch order status
      invalidatesTags: (result, error, arg) => 
        result ? [{ type: 'Order', id: arg.orderId }] : [],
    }),

    // --- NEW MUTATION FOR CANCELLING AN ORDER ---
    cancelOrder: builder.mutation<{ message: string }, { userId: string; orderId: string }>({
      query: body => ({
        url: '/cancel-order', // This is the new endpoint we made in Step 29
        method: 'POST',
        body: body, // Sends { userId, orderId } in the body
      }),
      // This is the most important part!
      // When this succeeds, it tells RTK Query to refetch this data:
      invalidatesTags: (result, error, arg) => [
        { type: 'Order', id: 'LIST' }, // Refreshes the main order list
        { type: 'Order', id: arg.orderId }, // Refreshes this specific order
        { type: 'OrderStatus', id: arg.orderId }, // Refreshes the tracking screen
      ],
    }),

    // --- NEW MUTATION FOR CREATING A SUPPORT TICKET ---
    createSupportTicket: builder.mutation<SupportTicketResponse, CreateSupportTicketData>({
      query: body => ({
        url: '/create-support-ticket', // This is the new endpoint we made in Step 38
        method: 'POST',
        body: body, // Sends { userId, orderId, subject, description }
      }),
      // Invalidate support tickets list when a new ticket is created
      invalidatesTags: () => [{ type: 'SupportTicket', id: 'LIST' }],
    }),

    // --- NEW QUERY FOR GETTING SUPPORT TICKETS ---
    getSupportTickets: builder.query<GetSupportTicketsResponse, { userId: string }>({
      query: ({ userId }) => ({
        url: '/support-tickets',
        method: 'POST',
        body: { userId },
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.tickets.map(({ ticketId }) => ({
                type: 'SupportTicket' as const,
                id: ticketId,
              })),
              { type: 'SupportTicket', id: 'LIST' },
            ]
          : [{ type: 'SupportTicket', id: 'LIST' }],
    }),
  }),
});

// Export hooks for usage in components
export const {
  // Existing hooks
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
  useGetProductsQuery,
  useGetCategoriesQuery,
  useGetCategoryWithProductsQuery,
  useGetFeaturedProductsQuery,
  useGetProductDetailsQuery,
  useGetRestaurantsQuery,
  useGetRestaurantWithMenuQuery,
  useToggleProductFavoriteMutation,
  useCreateRazorpayCustomerMutation, // New hook for creating Razorpay customers
  useGetUserFavoritesQuery,
  useGetUserProductPreferencesQuery,
  useUpdateUserProductPreferencesMutation,

  // NEW: All the new search hooks
  useAdvancedSearchQuery,
  useGetSearchSuggestionsQuery,
  useGetPopularSearchesQuery,
  useGetSearchFacetsQuery,
  useGetUserSearchHistoryQuery,
  useAddSearchToHistoryMutation,
  useClearSearchHistoryMutation,
  useGetSavedSearchesQuery,
  useSaveSearchMutation,
  useDeleteSavedSearchMutation,
  useLookupProductByBarcodeQuery,
  useSearchByImageMutation,

  // 4. EXPORT THE NEW HOOKS
  useGetCartQuery,
  useUpdateCartMutation,
  useCreateRazorpayOrderMutation, // Add this
  useCreateOrderMutation, // This one was already here
  useGetOrdersQuery, // Add the new orders query hook
  useGetOrderStatusQuery, // <-- ADD THIS
  useCancelOrderMutation, // <-- ADD THIS
  useCreateSupportTicketMutation, // <-- ADD THIS
  useGetSupportTicketsQuery, // <-- ADD THIS
  useGetProfileQuery, // <-- ADD THIS
  useUpdateProfileMutation, // <-- ADD THIS
  useAddPaymentMethodMutation, // <-- ADD THIS
  useCreateRazorpayTokenMutation, // <-- ADD THIS (PRODUCTION)
  useGetRazorpayTokensMutation, // <-- ADD THIS (Fetch saved payment tokens)
  useDeleteAccountMutation, // <-- ADD THIS
  useUploadImageToS3Mutation, // <-- ADD THIS
  useRegisterFCMTokenMutation, // <-- ADD THIS
  useGetActiveDeliveryBoysQuery, // <-- ADD THIS
  useAssignOrderToDeliveryBoyMutation, // <-- ADD THIS
  useUpdateDeliveryBoyStatusMutation, // <-- ADD THIS
  useGetMyOrdersQuery, // <-- ADD THIS
  useUpdateStaffDetailsMutation, // <-- ADD THIS
  useUpdateDeliveryLocationMutation, // <-- ADD THIS for location tracking
} = apiSlice;

// Export the reducer
export default apiSlice.reducer;
