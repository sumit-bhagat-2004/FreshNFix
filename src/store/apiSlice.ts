/**
 * RTK Query API Slice for Authentication and Product Catalog
 * Handles API calls for phone authentication with AWS Cognito and product data
 */

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
// MODIFIED: Import RootState from store
import { RootState } from './store';
import { Product, ProductCategory } from '../types/product';

// Base query configuration (no change)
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
  // MODIFIED: Added "Search" tag
  tagTypes: ['Product', 'Category', 'Store', 'User', 'Search'],
  endpoints: builder => ({
    // --- EXISTING AUTH ENDPOINTS (No Change) ---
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
      invalidatesTags: ['Product'],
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
} = apiSlice;

// Export the reducer
export default apiSlice.reducer;
