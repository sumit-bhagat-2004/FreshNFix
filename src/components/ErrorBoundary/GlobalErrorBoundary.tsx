/**
 * Global Error Boundary
 * Catches all unhandled JavaScript errors and provides user-friendly fallback UI
 * Built with React 18 best practices and enhanced with our design system
 */

import React, { ErrorInfo, ReactNode } from 'react';
import { Alert, BackHandler, Platform, StyleSheet } from 'react-native';
import { ErrorBoundary as ReactErrorBoundary } from 'react-error-boundary';
import crashlytics from '@react-native-firebase/crashlytics';
import { AppError, wrapError } from '../../utils/AppError';
import { Typography, Heading2, BodyText, Caption } from '../Typography/Typography';
import { Column, Center, Card, Spacer, Layout } from '../Layout/Layout';
import { ErrorBoundaryProps } from '../../types/errorBoundary';

/**
 * Error Fallback Component
 * Shows when an error is caught by the error boundary
 */
interface ErrorFallbackProps {
  error: Error;
  resetErrorBoundary: () => void;
}

const ErrorFallback: React.FC<ErrorFallbackProps> = ({ error, resetErrorBoundary }) => {
  const appError = error instanceof AppError ? error : wrapError(error, 'javascript', 'high');

  const handleRestart = (): void => {
    Alert.alert('Restart App', 'This will restart the application to recover from the error.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Restart',
        style: 'destructive',
        onPress: (): void => {
          resetErrorBoundary();
          // In a real app, you might use a library like react-native-restart
          if (Platform.OS === 'android') {
            BackHandler.exitApp();
          }
        },
      },
    ]);
  };

  const handleRetry = (): void => {
    resetErrorBoundary();
  };

  const handleReport = (): void => {
    Alert.alert(
      'Report Problem',
      'Error details have been automatically sent to our team for investigation.',
      [{ text: 'OK' }]
    );
  };

  return (
    <Layout padding="lg" style={styles.layout}>
      <Center style={styles.center}>
        <Card elevation="medium" style={styles.errorCard}>
          {/* Error Icon and Title */}
          <Center style={styles.iconCenter}>
            <Typography variant="h1" style={styles.errorIcon}>
              😵
            </Typography>
            <Heading2 style={styles.errorTitle}>Oops! Something went wrong</Heading2>
          </Center>

          {/* Error Details */}
          <Column gap="sm" style={styles.errorDetails}>
            <BodyText style={styles.errorMessage} color="textSecondary">
              {appError.retryable
                ? "Don't worry, this can usually be fixed by trying again."
                : "We've encountered an unexpected problem."}
            </BodyText>

            {/* Show error type and code if available */}
            {appError.code && (
              <Caption style={styles.errorCode} color="textSecondary">
                Error Code: {appError.code}
              </Caption>
            )}

            {/* Development mode: show detailed error */}
            {__DEV__ && (
              <Card backgroundColor="error" style={styles.devErrorCard}>
                <Typography variant="caption" color="white" style={styles.devErrorText}>
                  {appError.message}
                </Typography>
              </Card>
            )}
          </Column>

          {/* Action Buttons */}
          <Column gap="sm">
            {/* Retry button (only for retryable errors) */}
            {appError.retryable && (
              <Card backgroundColor="primary" style={styles.retryButton} onPress={handleRetry}>
                <Typography variant="button" color="white">
                  🔄 Try Again
                </Typography>
              </Card>
            )}

            {/* Report button */}
            <Card backgroundColor="surface" style={styles.reportButton} onPress={handleReport}>
              <Typography variant="button" color="textSecondary">
                📧 Report Problem
              </Typography>
            </Card>

            {/* Restart button (last resort) */}
            <Card backgroundColor="error" style={styles.restartButton} onPress={handleRestart}>
              <Typography variant="button" color="white">
                🔄 Restart App
              </Typography>
            </Card>
          </Column>

          {/* Footer message */}
          <Spacer size="md" />
          <Caption style={styles.footerMessage} color="textSecondary">
            Error details have been automatically reported to help us fix this issue.
          </Caption>
        </Card>
      </Center>
    </Layout>
  );
};

/**
 * Global Error Boundary Component
 * Wraps the entire app to catch any unhandled errors
 */
interface GlobalErrorBoundaryProps {
  children: ReactNode;
}

export const GlobalErrorBoundary: React.FC<GlobalErrorBoundaryProps> = ({ children }) => {
  const handleError = (error: Error, info: ErrorInfo): void => {
    const appError =
      error instanceof AppError
        ? error
        : wrapError(error, 'javascript', 'critical', {
            componentStack: info.componentStack || '',
          });

    // Log to console in development
    if (__DEV__) {
      console.group('🚨 Global Error Boundary Caught Error');
      console.error('Error:', appError);
      console.error('Component Stack:', info.componentStack);
      console.groupEnd();
    }

    // Report to Crashlytics
    crashlytics().recordError(appError, info.componentStack || '');
  };

  return (
    <ReactErrorBoundary
      FallbackComponent={ErrorFallback}
      onError={handleError}
      onReset={() => {
        // Clear any error state when resetting
        console.log('🔄 Error boundary reset');
      }}
    >
      {children}
    </ReactErrorBoundary>
  );
};

/**
 * Feature-Level Error Boundary
 * Use this to wrap individual features/screens to prevent entire app crashes
 */
interface FeatureErrorBoundaryProps extends ErrorBoundaryProps {
  featureName: string;
}

const FeatureFallbackWrapper: React.FC<{
  error: Error;
  resetErrorBoundary: () => void;
  fallback?: React.ReactNode;
  featureName: string;
}> = ({ error: _error, resetErrorBoundary, fallback, featureName }) => {
  if (fallback) {
    return <>{fallback}</>;
  }

  return (
    <Layout padding="md">
      <Card elevation="light" style={styles.featureErrorCard}>
        <Typography variant="h4" style={styles.featureErrorTitle}>
          ⚠️ {featureName} Error
        </Typography>
        <BodyText style={styles.featureErrorMessage} color="textSecondary">
          This feature encountered a problem, but the rest of the app is still working.
        </BodyText>
        <Card
          backgroundColor="primary"
          style={styles.featureRetryButton}
          onPress={resetErrorBoundary}
        >
          <Typography variant="button" color="white">
            Retry
          </Typography>
        </Card>
      </Card>
    </Layout>
  );
};

const createFeatureErrorFallback = (
  fallback: React.ReactNode | undefined,
  featureName: string
): React.FC<{ error: Error; resetErrorBoundary: () => void }> => {
  const FeatureErrorFallback: React.FC<{ error: Error; resetErrorBoundary: () => void }> = ({
    error,
    resetErrorBoundary,
  }) => (
    <FeatureFallbackWrapper
      error={error}
      resetErrorBoundary={resetErrorBoundary}
      fallback={fallback}
      featureName={featureName}
    />
  );

  return FeatureErrorFallback;
};

export const FeatureErrorBoundary: React.FC<FeatureErrorBoundaryProps> = ({
  children,
  featureName,
  fallback,
  onError,
  ...props
}) => {
  const handleFeatureError = (error: Error, info: ErrorInfo): void => {
    const appError = wrapError(error, 'javascript', 'medium', {
      feature: featureName,
      componentStack: info.componentStack || '',
    });

    if (__DEV__) {
      console.warn(`⚠️ Feature Error in ${featureName}:`, appError);
    }

    // Call custom error handler if provided
    if (onError) {
      onError(appError, info);
    }
  };

  return (
    <ReactErrorBoundary
      FallbackComponent={createFeatureErrorFallback(fallback, featureName)}
      onError={handleFeatureError}
      {...props}
    >
      {children}
    </ReactErrorBoundary>
  );
};

/**
 * Hook to manually trigger error boundary reset
 * Note: useErrorHandler is not available in react-error-boundary v4+
 * Use the resetErrorBoundary function from the FallbackComponent instead
 */

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#f8f9fa',
  },
  errorCard: {
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    padding: 24,
  },
  errorTitle: {
    marginBottom: 16,
    textAlign: 'center',
  },
  errorMessage: {
    textAlign: 'center',
    marginBottom: 24,
  },
  errorActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  retryButton: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
  },
  reportButton: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
  },
  restartButton: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
  },
  featureErrorCard: {
    alignItems: 'center',
    padding: 24,
  },
  featureErrorTitle: {
    marginBottom: 8,
  },
  featureErrorMessage: {
    textAlign: 'center',
    marginBottom: 16,
  },
  featureRetryButton: {
    padding: 12,
    paddingHorizontal: 24,
  },
  layout: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
  },
  iconCenter: {
    alignItems: 'center',
    marginBottom: 16,
  },
  errorIcon: {
    fontSize: 48,
  },
  errorDetails: {
    alignItems: 'center',
  },
  errorCode: {
    fontFamily: 'monospace',
  },
  devErrorCard: {
    padding: 8,
    marginTop: 8,
  },
  devErrorText: {
    fontFamily: 'monospace',
    fontSize: 12,
  },
  footerMessage: {
    textAlign: 'center',
    marginTop: 16,
  },
});
