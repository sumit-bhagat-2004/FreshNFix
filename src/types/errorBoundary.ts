/**
 * Error Boundary Type Definitions
 * Defines types for error handling across the app
 */

import { ReactNode } from 'react'

// Types of errors our app can encounter
export type ErrorType = 
  | 'javascript'     // Code errors, crashes
  | 'network'        // Internet connection problems  
  | 'api'           // Server/API errors
  | 'permission'    // Device permission errors
  | 'storage'       // Local storage errors
  | 'unknown'       // Unidentified errors

// Error severity levels
export type ErrorSeverity = 'low' | 'medium' | 'high' | 'critical'

// Custom error object with additional context
export interface AppError extends Error {
  type: ErrorType
  severity: ErrorSeverity
  code?: string | number
  context?: Record<string, any>
  timestamp: number
  userId?: string
  retryable: boolean
}

// Error boundary component props
export interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
  onError?: (error: AppError, errorInfo: React.ErrorInfo) => void
  resetOnPropsChange?: boolean
  resetKeys?: Array<string | number | boolean | null | undefined>
}

// Error information from React
export interface ErrorInfo {
  componentStack: string | null
}

// Loading state types
export type LoadingState = 'idle' | 'loading' | 'success' | 'error'

export interface LoadingConfig {
  show: boolean
  message?: string
  progress?: number // 0-100 for progress bars
  allowCancel?: boolean
  onCancel?: () => void
}

// Network status
export interface NetworkState {
  isConnected: boolean | null
  type: string | null
  isInternetReachable: boolean | null
}

// Global app state for errors and loading
export interface AppState {
  loading: LoadingConfig
  error: AppError | null
  network: NetworkState
  retryCount: number
}