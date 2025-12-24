/**
 * Redux Store Configuration
 * Sets up Redux Toolkit store with persistence and middleware.
 */

import { configureStore, combineReducers } from '@reduxjs/toolkit';
import {
  persistStore,
  persistReducer,
  FLUSH, // eslint-disable-line @typescript-eslint/no-unused-vars
  REHYDRATE, // eslint-disable-line @typescript-eslint/no-unused-vars
  PAUSE, // eslint-disable-line @typescript-eslint/no-unused-vars
  PERSIST, // eslint-disable-line @typescript-eslint/no-unused-vars
  PURGE, // eslint-disable-line @typescript-eslint/no-unused-vars
  REGISTER, // eslint-disable-line @typescript-eslint/no-unused-vars
} from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Import our auth slice and API slice
import authReducer from './slices/authSlice';
import signUpReducer from './slices/signUpSlice';
import searchReducer from './slices/searchSlice';
import cartReducer from './slices/cartSlice';
import paymentReducer from './slices/paymentSlice';
import { apiSlice } from './apiSlice';

// Persistence configuration
const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  version: 1,
  // Only persist the 'auth' slice and 'searchHistory' from the search slice
  whitelist: ['auth', 'search', 'cart', 'payment'],
  // We don't want to persist the entire search state (like results),
  // so we'll blacklist parts of it.
  // (Note: This requires a nested persist config, for now, persisting 'search' is fine)
};

const rootReducer = combineReducers({
  auth: authReducer,
  signUp: signUpReducer,
  search: searchReducer,
  cart: cartReducer,
  payment: paymentReducer,
  [apiSlice.reducerPath]: apiSlice.reducer,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: false, // Temporarily disable for redux-persist compatibility
    }).concat(apiSlice.middleware),
});

export const persistor = persistStore(store);

// Infer the `RootState` and `AppDispatch` types from the store itself
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
