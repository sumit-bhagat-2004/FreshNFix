/**
 * Network Status Hook
 * Monitors internet connectivity and provides network state
 */

import { useEffect, useState } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { AppError } from '../utils/AppError';
import { NetworkState } from '../types/errorBoundary';

/**
 * Hook for monitoring network connectivity
 */
export const useNetworkStatus = (): {
  networkState: NetworkState;
  isOnline: boolean;
  isOffline: boolean;
  createNetworkError: () => AppError;
  waitForNetwork: (timeoutMs?: number) => Promise<boolean>;
} => {
  const [networkState, setNetworkState] = useState<NetworkState>({
    isConnected: true, // Assume connected initially
    type: 'unknown',
    isInternetReachable: true,
  });

  const isOnline =
    (networkState.isConnected ?? false) && (networkState.isInternetReachable ?? false);

  useEffect((): (() => void) => {
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      const newNetworkState: NetworkState = {
        isConnected: state.isConnected ?? false,
        type: state.type,
        isInternetReachable: state.isInternetReachable ?? false,
      };

      setNetworkState(newNetworkState);

      // Log network changes in development
      if (__DEV__) {
        console.log('📡 Network state changed:', {
          connected: newNetworkState.isConnected,
          type: newNetworkState.type,
          internet: newNetworkState.isInternetReachable,
        });
      }
    });

    return () => unsubscribe();
  }, []);

  /**
   * Create network error if offline
   */
  const createNetworkError = (): AppError => {
    return AppError.network(
      'No internet connection. Please check your network settings and try again.',
      {
        context: {
          networkType: networkState.type,
          isConnected: networkState.isConnected,
          isInternetReachable: networkState.isInternetReachable,
        },
      }
    );
  };

  /**
   * Wait for network to become available
   */
  const waitForNetwork = (timeoutMs: number = 10000): Promise<boolean> => {
    return new Promise((resolve, reject) => {
      if (isOnline) {
        resolve(true);
        return;
      }

      const timeout = setTimeout(() => {
        unsubscribe();
        reject(new AppError('Network timeout', 'network', 'medium'));
      }, timeoutMs);

      const unsubscribe = NetInfo.addEventListener(state => {
        if (state.isConnected && state.isInternetReachable) {
          clearTimeout(timeout);
          unsubscribe();
          resolve(true);
        }
      });
    });
  };

  return {
    networkState,
    isOnline,
    isOffline: !isOnline,
    createNetworkError,
    waitForNetwork,
  };
};

/**
 * Hook for network-aware operations
 */
export const useNetworkAwareOperation = (): {
  executeWhenOnline: <T>(
    operation: () => Promise<T>,
    options?: { waitForNetwork?: boolean; waitTimeoutMs?: number }
  ) => Promise<T>;
  isOnline: boolean;
} => {
  const { isOnline, createNetworkError, waitForNetwork } = useNetworkStatus();

  /**
   * Execute operation only when online
   */
  const executeWhenOnline = async <T>(
    operation: () => Promise<T>,
    options: {
      waitForNetwork?: boolean;
      waitTimeoutMs?: number;
    } = {}
  ): Promise<T> => {
    const { waitForNetwork: shouldWait = false, waitTimeoutMs = 10000 } = options;

    if (!isOnline) {
      if (shouldWait) {
        try {
          await waitForNetwork(waitTimeoutMs);
        } catch (error) {
          throw createNetworkError();
        }
      } else {
        throw createNetworkError();
      }
    }

    return operation();
  };

  return {
    executeWhenOnline,
    isOnline,
  };
};
