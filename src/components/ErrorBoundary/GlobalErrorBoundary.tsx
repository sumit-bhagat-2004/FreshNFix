/**
 * Global Error Boundary
 * Catches all unhandled JavaScript errors and provides user-friendly fallback UI
 * Built with React 18 best practices and enhanced with our design system
 */

import React, { ErrorInfo, ReactNode } from 'react'
import { Alert, BackHandler, Platform } from 'react-native'
import { ErrorBoundary as ReactErrorBoundary } from 'react-error-boundary'
import crashlytics from '@react-native-firebase/crashlytics'
import { AppError, wrapError } from '../../utils/AppError'
import { Typography, Heading2, BodyText, Caption } from '../Typography/Typography'
import { Column, Center, Card, Spacer, Layout } from '../Layout/Layout'
import { ErrorBoundaryProps } from '../../types/errorBoundary'

/**
 * Error Fallback Component
 * Shows when an error is caught by the error boundary
 */
interface ErrorFallbackProps {
  error: Error
  resetErrorBoundary: () => void
}

const ErrorFallback: React.FC<ErrorFallbackProps> = ({ error, resetErrorBoundary }) => {
  const appError = error instanceof AppError ? error : wrapError(error, 'javascript', 'high')

  const handleRestart = () => {
    Alert.alert(
      'Restart App',
      'This will restart the application to recover from the error.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Restart',
          style: 'destructive',
          onPress: () => {
            resetErrorBoundary()
            // In a real app, you might use a library like react-native-restart
            if (Platform.OS === 'android') {
              BackHandler.exitApp()
            }
          }
        }
      ]
    )
  }

  const handleRetry = () => {
    resetErrorBoundary()
  }

  const handleReport = () => {
    Alert.alert(
      'Report Problem',
      'Error details have been automatically sent to our team for investigation.',
      [{ text: 'OK' }]
    )
  }

  return (
    <Layout padding="lg" style={{ flex: 1, backgroundColor: '#FFFFFF' /* A safe fallback color */ }}>
      <Center style={{ flex: 1 }}>
        <Card elevation="medium" style={{ maxWidth: 400, width: '100%' }}>
          
          {/* Error Icon and Title */}
          <Center style={{ marginBottom: 24 }}>
            <Typography variant="h1" style={{ fontSize: 48, marginBottom: 16 }}>
              😵
            </Typography>
            <Heading2 style={{ textAlign: 'center' }}>
              Oops! Something went wrong
            </Heading2>
          </Center>

          {/* Error Details */}
          <Column gap="sm" style={{ marginBottom: 24 }}>
            <BodyText style={{ textAlign: 'center' }} color="textSecondary">
              {appError.retryable 
                ? "Don't worry, this can usually be fixed by trying again."
                : "We've encountered an unexpected problem."
              }
            </BodyText>

            {/* Show error type and code if available */}
            {appError.code && (
              <Caption style={{ textAlign: 'center' }} color="textSecondary">
                Error Code: {appError.code}
              </Caption>
            )}

            {/* Development mode: show detailed error */}
            {__DEV__ && (
              <Card backgroundColor="error" style={{ marginTop: 16, padding: 12 }}>
                <Typography variant="caption" color="white" style={{ fontFamily: 'monospace' }}>
                  {appError.message}
                </Typography>
              </Card>
            )}
          </Column>

          {/* Action Buttons */}
          <Column gap="sm">
            
            {/* Retry button (only for retryable errors) */}
            {appError.retryable && (
              <Card 
                backgroundColor="primary" 
                style={{ padding: 16, alignItems: 'center' }}
                onPress={handleRetry}
              >
                <Typography variant="button" color="white">
                  🔄 Try Again
                </Typography>
              </Card>
            )}

            {/* Report button */}
            <Card 
              backgroundColor="surface" 
              style={{ 
                padding: 16, 
                alignItems: 'center',
                borderWidth: 1,
                borderColor: 'rgba(0,0,0,0.1)'
              }}
              onPress={handleReport}
            >
              <Typography variant="button" color="textSecondary">
                📧 Report Problem
              </Typography>
            </Card>

            {/* Restart button (last resort) */}
            <Card 
              backgroundColor="error" 
              style={{ padding: 16, alignItems: 'center' }}
              onPress={handleRestart}
            >
              <Typography variant="button" color="white">
                🔄 Restart App
              </Typography>
            </Card>

          </Column>

          {/* Footer message */}
          <Spacer size="md" />
          <Caption style={{ textAlign: 'center' }} color="textSecondary">
            Error details have been automatically reported to help us fix this issue.
          </Caption>

        </Card>
      </Center>
    </Layout>
  )
}

/**
 * Global Error Boundary Component
 * Wraps the entire app to catch any unhandled errors
 */
interface GlobalErrorBoundaryProps {
  children: ReactNode
}

export const GlobalErrorBoundary: React.FC<GlobalErrorBoundaryProps> = ({ children }) => {
  
  const handleError = (error: Error, info: ErrorInfo) => {
    const appError = error instanceof AppError 
      ? error 
      : wrapError(error, 'javascript', 'critical', {
          componentStack: info.componentStack || '',
        })

    // Log to console in development
    if (__DEV__) {
      console.group('🚨 Global Error Boundary Caught Error')
      console.error('Error:', appError)
      console.error('Component Stack:', info.componentStack)
      console.groupEnd()
    }

    // Report to Crashlytics
    crashlytics().recordError(appError, info.componentStack || '');
  }

  return (
    <ReactErrorBoundary
      FallbackComponent={ErrorFallback}
      onError={handleError}
      onReset={() => {
        // Clear any error state when resetting
        console.log('🔄 Error boundary reset')
      }}
    >
      {children}
    </ReactErrorBoundary>
  )
}

/**
 * Feature-Level Error Boundary
 * Use this to wrap individual features/screens to prevent entire app crashes
 */
interface FeatureErrorBoundaryProps extends ErrorBoundaryProps {
  featureName: string
}

export const FeatureErrorBoundary: React.FC<FeatureErrorBoundaryProps> = ({ 
  children,
  featureName,
  fallback,
  onError,
  ...props 
}) => {
  
  const defaultFallback = ({ resetErrorBoundary }: {error: Error, resetErrorBoundary: () => void}) => (
    <Layout padding="md">
      <Card elevation="light" style={{ alignItems: 'center', padding: 24 }}>
        <Typography variant="h4" style={{ marginBottom: 8 }}>
          ⚠️ {featureName} Error
        </Typography>
        <BodyText style={{ textAlign: 'center', marginBottom: 16 }} color="textSecondary">
          This feature encountered a problem, but the rest of the app is still working.
        </BodyText>
        <Card 
          backgroundColor="primary" 
          style={{ padding: 12, paddingHorizontal: 24 }}
          onPress={resetErrorBoundary}
        >
          <Typography variant="button" color="white">
            Retry
          </Typography>
        </Card>
      </Card>
    </Layout>
  )

  const handleFeatureError = (error: Error, info: ErrorInfo) => {
    const appError = wrapError(error, 'javascript', 'medium', {
      feature: featureName,
      componentStack: info.componentStack || '',
    })

    if (__DEV__) {
      console.warn(`⚠️ Feature Error in ${featureName}:`, appError)
    }

    // Call custom error handler if provided
    if (onError) {
      onError(appError, info)
    }
  }

  return (
    <ReactErrorBoundary
      FallbackComponent={fallback ? () => <>{fallback}</> : defaultFallback}
      onError={handleFeatureError}
      {...props}
    >
      {children}
    </ReactErrorBoundary>
  )
}

/**
 * Hook to manually trigger error boundary reset
 * Note: useErrorHandler is not available in react-error-boundary v4+
 * Use the resetErrorBoundary function from the FallbackComponent instead
 */