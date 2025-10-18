/**
 * RTK Query API Slice for Authentication and Product Catalog
 * Handles API calls for phone authentication with AWS Cognito and product data
 */

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { RootState } from './types';
import {
  Product,
  ProductCategory,
  ProductSearchResult,
  ProductSearchParams,
  Restaurant,
  UserProductPreferences,
} from '../types/product';

// Base query configuration
const baseQuery = fetchBaseQuery({
  baseUrl: 'https://dix5cxhi5i.execute-api.ap-south-1.amazonaws.com/prod/', // Updated to REST API
  prepareHeaders: (headers, { getState }) => {
    // Add auth headers if needed
    const token = (getState() as RootState).auth.tokens.accessToken;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

// API slice for authentication and product endpoints
export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: ['Product', 'Category', 'Store', 'User'],
  endpoints: builder => ({
    // Existing authentication endpoints
    getUserProfile: builder.query({
      query: () => ({
        url: '/user/profile',
        method: 'GET',
      }),
    }),

    updateUserProfile: builder.mutation({
      query: profileData => ({
        url: '/user/profile',
        method: 'PUT',
        body: profileData,
      }),
    }),

    // **PRODUCT CATALOG ENDPOINTS**

    // This is the endpoint we created and tested!
    getProducts: builder.query<Product[], { userId: string | null }>({
      query: ({ userId }) => ({
        url: 'products',
        params: userId ? { userId } : {}, // Only add userId param if it exists
      }),
      providesTags: ['Product'],
    }),

    // Get all categories
    getCategories: builder.query<ProductCategory[], void>({
      query: () => 'categories',
      providesTags: ['Category'],
    }),

    // Get category details with products
    getCategoryWithProducts: builder.query<
      {
        category: ProductCategory;
        products: Product[];
        totalCount: number;
      },
      {
        categoryId: string;
        page?: number;
        limit?: number;
      }
    >({
      query: ({ categoryId, page = 1, limit = 20 }) => ({
        url: `categories/${categoryId}/products`,
        params: { page, limit },
      }),
      transformResponse: (response: any) => {
        // Handle AWS Lambda response format: { statusCode, headers, body }
        if (response?.body && typeof response.body === 'string') {
          try {
            return JSON.parse(response.body);
          } catch (error) {
            console.error('Failed to parse Lambda response body:', error);
            return { category: null, products: [], totalCount: 0 };
          }
        }
        // If response is already parsed, return as-is
        return response;
      },
      providesTags: ['Product', 'Category'],
    }),

    // Get featured/recommended products
    getFeaturedProducts: builder.query<
      Product[],
      {
        userId?: string;
        limit?: number;
      }
    >({
      query: ({ userId, limit = 10 }) => ({
        url: 'products/featured',
        params: { userId, limit },
      }),
      providesTags: ['Product'],
    }),

    // Get product details
    getProductDetails: builder.query<Product, string>({
      query: productId => `products/${productId}`,
      providesTags: ['Product'],
    }),

    // Search products with advanced filtering
    searchProducts: builder.query<ProductSearchResult, ProductSearchParams>({
      query: ({ query, filters, page, limit }) => ({
        url: 'products/search',
        params: {
          q: query,
          page,
          limit,
          ...filters,
        },
      }),
      providesTags: ['Product'],
    }),

    // Get all restaurants
    getRestaurants: builder.query<
      Restaurant[],
      {
        latitude?: number;
        longitude?: number;
      }
    >({
      query: ({ latitude, longitude }) => ({
        url: 'restaurants',
        params: {
          lat: latitude,
          lng: longitude,
        },
      }),
      transformResponse: (response: any) => {
        // Handle AWS Lambda response format: { statusCode, headers, body }
        if (response?.body && typeof response.body === 'string') {
          try {
            return JSON.parse(response.body);
          } catch (error) {
            console.error('Failed to parse restaurants Lambda response body:', error);
            return [];
          }
        }
        // If response is already parsed, return as-is
        return response;
      },
      providesTags: ['Store'],
    }),

    // Get restaurant details with menu
    getRestaurantWithMenu: builder.query<
      {
        restaurant: Restaurant;
        products: Product[];
      },
      string
    >({
      query: restaurantId => `restaurants/${restaurantId}/menu`,
      providesTags: ['Store', 'Product'],
    }),

    // **USER INTERACTION ENDPOINTS**

    // Toggle product favorite
    toggleProductFavorite: builder.mutation<
      { isFavorite: boolean },
      {
        userId: string;
        productId: string;
      }
    >({
      query: ({ userId, productId }) => ({
        url: `users/${userId}/favorites/${productId}`,
        method: 'POST',
      }),
      invalidatesTags: ['Product'],
    }),

    // Get user's favorite products
    getUserFavorites: builder.query<Product[], string>({
      query: userId => `users/${userId}/favorites`,
      providesTags: ['Product'],
    }),

    // Get user preferences for personalization
    getUserProductPreferences: builder.query<UserProductPreferences, string>({
      query: userId => `users/${userId}/preferences/products`,
      providesTags: ['User'],
    }),

    // Update user product preferences
    updateUserProductPreferences: builder.mutation<
      UserProductPreferences,
      {
        userId: string;
        preferences: Partial<UserProductPreferences>;
      }
    >({
      query: ({ userId, preferences }) => ({
        url: `users/${userId}/preferences/products`,
        method: 'PATCH',
        body: preferences,
      }),
      invalidatesTags: ['User'],
    }),
  }),
});

// Export hooks for usage in components
export const {
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
  // Product catalog hooks
  useGetProductsQuery,
  useGetCategoriesQuery,
  useGetCategoryWithProductsQuery,
  useGetFeaturedProductsQuery,
  useGetProductDetailsQuery,
  useSearchProductsQuery,
  useGetRestaurantsQuery,
  useGetRestaurantWithMenuQuery,
  useToggleProductFavoriteMutation,
  useGetUserFavoritesQuery,
  useGetUserProductPreferencesQuery,
  useUpdateUserProductPreferencesMutation,
} = apiSlice;

// Export the reducer
export default apiSlice.reducer;
