/**
 * Typed Redux Hooks for Authentication
 * Provides strongly typed hooks for accessing Redux store and dispatching actions
 */

import { useDispatch, useSelector, TypedUseSelectorHook } from 'react-redux';
import type { RootState, AppDispatch } from '../store/store';
import type { AuthState, AuthUser, PhoneAuthState, SignUpState } from '../store/types';

// Use throughout your app instead of plain `useDispatch` and `useSelector`
export const useAppDispatch = (): AppDispatch => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

// Authentication-specific hooks
export const useAuth = (): AuthState => {
  return useAppSelector(state => state.auth);
};

export const useAuthUser = (): AuthUser | null => {
  return useAppSelector(state => state.auth.user);
};

export const useIsAuthenticated = (): boolean => {
  return useAppSelector(state => state.auth.isAuthenticated);
};

export const useAuthLoading = (): boolean => {
  return useAppSelector(state => state.auth.isLoading);
};

export const useAuthError = (): string | null => {
  return useAppSelector(state => state.auth.error);
};

export const usePhoneAuth = (): PhoneAuthState => {
  return useAppSelector(state => state.auth.phoneAuth);
};

export const useAuthTokens = (): {
  accessToken?: string;
  idToken?: string;
  refreshToken?: string;
} => {
  return useAppSelector(state => state.auth.tokens);
};

// SignUp-specific hooks
export const useSignUp = (): SignUpState => {
  return useAppSelector(state => state.signUp);
};
