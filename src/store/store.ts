/**
 * Redux Store Configuration
 * Sets up Redux Toolkit store with persistence and middleware.
 */

import { configureStore, combineReducers } from '@reduxjs/toolkit';
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Import our auth slice and API slice
import authReducer from './slices/authSlice';
import signUpReducer from './slices/signUpSlice';
import searchReducer from './slices/searchSlice';
import cartReducer from './slices/cartSlice';
import { apiSlice } from './apiSlice';

// Persistence configuration
const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  version: 1,
  // Only persist the 'auth' slice and 'searchHistory' from the search slice
  whitelist: ['auth', 'search', 'cart'],
  // We don't want to persist the entire search state (like results),
  // so we'll blacklist parts of it.
  // (Note: This requires a nested persist config, for now, persisting 'search' is fine)
};

const rootReducer = combineReducers({
  auth: authReducer,
  signUp: signUpReducer,
  search: searchReducer,
  cart: cartReducer,
  [apiSlice.reducerPath]: apiSlice.reducer,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [
          FLUSH,
          REHYDRATE,
          PAUSE,
          PERSIST,
          PURGE,
          REGISTER,
          'cart/addItem/fulfilled',
        ],
        ignoredPaths: ['cart.currentCart.items'], // Ignoring non-serializable data in cart items if any
      },
    }).concat(apiSlice.middleware),
});

export const persistor = persistStore(store);

// Infer the `RootState` and `AppDispatch` types from the store itself
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
