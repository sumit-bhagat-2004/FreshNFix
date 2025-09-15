/**
 * RTK Query API Slice for Authentication
 * Handles API calls for phone authentication with AWS Cognito
 */

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { RootState } from './types';

// Base query configuration
const baseQuery = fetchBaseQuery({
  baseUrl: '', // No base URL needed for Cognito direct calls
  prepareHeaders: (headers, { getState }) => {
    // Add auth headers if needed
    const token = (getState() as RootState).auth.tokens.accessToken;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

// API slice for authentication endpoints
export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery,
  endpoints: (builder) => ({
    // Example endpoint for user profile (can be expanded)
    getUserProfile: builder.query({
      query: () => ({
        url: '/user/profile',
        method: 'GET',
      }),
    }),

    // Example endpoint for updating user profile
    updateUserProfile: builder.mutation({
      query: (profileData) => ({
        url: '/user/profile',
        method: 'PUT',
        body: profileData,
      }),
    }),

    // Add more authentication-related endpoints here as needed
    // For now, most auth operations are handled directly in the auth slice
    // with Amplify SDK calls
  }),
});

// Export hooks for usage in components
export const {
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
} = apiSlice;

// Export the reducer
export default apiSlice.reducer;