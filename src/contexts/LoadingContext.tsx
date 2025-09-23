/**
 * Loading Context
 * Manages global loading states across the app
 */

import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { LoadingConfig, LoadingState } from '../types/errorBoundary';
import { LoadingOverlay } from '../components/Loading/LoadingComponents';

interface LoadingContextType {
  // Current loading state
  loadingState: LoadingState;
  loadingConfig: LoadingConfig;

  // Loading control functions
  showLoading: (config?: Partial<LoadingConfig>) => void;
  hideLoading: () => void;
  updateProgress: (progress: number) => void;
  setLoadingMessage: (message: string) => void;

  // Loading state helpers
  isLoading: boolean;
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

/**
 * Loading Provider Component
 */
interface LoadingProviderProps {
  children: ReactNode;
}

export const LoadingProvider: React.FC<LoadingProviderProps> = ({ children }) => {
  const [loadingState, setLoadingState] = useState<LoadingState>('idle');
  const [loadingConfig, setLoadingConfig] = useState<LoadingConfig>({
    show: false,
  });

  /**
   * Show global loading indicator
   */
  const showLoading = useCallback((config: Partial<LoadingConfig> = {}) => {
    setLoadingState('loading');
    setLoadingConfig(prev => ({
      ...prev,
      show: true,
      ...config,
    }));

    if (__DEV__) {
      console.log('🔄 Global loading started:', config.message || 'Loading...');
    }
  }, []);

  /**
   * Hide global loading indicator
   */
  const hideLoading = useCallback(() => {
    setLoadingState('idle');
    setLoadingConfig(prev => ({
      ...prev,
      show: false,
    }));

    if (__DEV__) {
      console.log('✅ Global loading stopped');
    }
  }, []);

  /**
   * Update loading progress
   */
  const updateProgress = useCallback((progress: number) => {
    setLoadingConfig(prev => ({
      ...prev,
      progress: Math.max(0, Math.min(100, progress)),
    }));
  }, []);

  /**
   * Set loading message
   */
  const setLoadingMessage = useCallback((message: string) => {
    setLoadingConfig(prev => ({
      ...prev,
      message,
    }));
  }, []);

  const contextValue: LoadingContextType = {
    loadingState,
    loadingConfig,
    showLoading,
    hideLoading,
    updateProgress,
    setLoadingMessage,
    isLoading: loadingState === 'loading',
  };

  return (
    <LoadingContext.Provider value={contextValue}>
      <LoadingOverlay {...loadingConfig}>{children}</LoadingOverlay>
    </LoadingContext.Provider>
  );
};

/**
 * Hook to use loading context
 */
export const useLoading = (): LoadingContextType => {
  const context = useContext(LoadingContext);

  if (!context) {
    throw new Error('useLoading must be used within LoadingProvider');
  }

  return context;
};

/**
 * Hook for managing async operations with loading states
 */
export const useAsyncOperation = <T = any, E = Error>(
  operation: (...args: any[]) => Promise<T>
): {
  execute: (...args: any[]) => Promise<T>;
  error: E | null;
  data: T | null;
  status: LoadingState;
  isLoading: boolean;
} => {
  const { showLoading, hideLoading } = useLoading();
  const [error, setError] = useState<E | null>(null);
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<LoadingState>('idle');

  const execute = useCallback(
    async (...args: any[]): Promise<T> => {
      setStatus('loading');
      setError(null);
      setData(null);
      showLoading();
      try {
        const result = await operation(...args);
        setData(result);
        setStatus('success');
        return result;
      } catch (err) {
        setError(err as E);
        setStatus('error');
        throw err;
      } finally {
        hideLoading();
      }
    },
    [operation, showLoading, hideLoading]
  );

  return {
    execute,
    error,
    data,
    status,
    isLoading: status === 'loading',
  };
};
