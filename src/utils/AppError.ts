/**
 * Enhanced Error Class
 * Creates structured errors with additional context for better debugging
 */

import crashlytics from '@react-native-firebase/crashlytics';
import { AppError as AppErrorType, ErrorType, ErrorSeverity } from '../types/errorBoundary';

/**
 * Custom AppError class with enhanced debugging information
 */
export class AppError extends Error implements AppErrorType {
  type: ErrorType;
  severity: ErrorSeverity;
  code?: string | number;
  context?: Record<string, any>;
  timestamp: number;
  userId?: string;
  retryable: boolean;
  cause?: Error;

  constructor(
    message: string,
    type: ErrorType = 'unknown',
    severity: ErrorSeverity = 'medium',
    options: {
      code?: string | number;
      context?: Record<string, any>;
      userId?: string;
      retryable?: boolean;
      cause?: Error;
    } = {}
  ) {
    super(message);

    this.name = 'AppError';
    this.type = type;
    this.severity = severity;
    if (options.code !== undefined) this.code = options.code;
    if (options.context !== undefined) this.context = options.context;
    this.timestamp = Date.now();
    if (options.userId !== undefined) this.userId = options.userId;
    this.retryable = options.retryable ?? this.isRetryableByDefault(type);

    // Maintain proper stack trace in V8 environments
    if (typeof (Error as any).captureStackTrace === 'function') {
      (Error as any).captureStackTrace(this, AppError);
    }

    // Chain the cause if provided
    if (options.cause) {
      this.cause = options.cause;
    }

    // Log error to console in development
    if (__DEV__) {
      this.logToDevelopment();
    }

    // Report to Crashlytics in production
    this.reportToCrashlytics();
  }

  /**
   * Determine if error type is retryable by default
   */
  private isRetryableByDefault(type: ErrorType): boolean {
    switch (type) {
      case 'network':
      case 'api':
        return true;
      case 'javascript':
      case 'permission':
      case 'storage':
        return false;
      default:
        return false;
    }
  }

  /**
   * Log comprehensive error details in development
   */
  private logToDevelopment(): void {
    const logLevel = this.severity === 'critical' ? 'error' : 'warn';

    console.group(`🚨 AppError [${this.severity.toUpperCase()}]`);
    console[logLevel]('Message:', this.message);
    console[logLevel]('Type:', this.type);
    console[logLevel]('Code:', this.code);
    console[logLevel]('Retryable:', this.retryable);
    console[logLevel]('Timestamp:', new Date(this.timestamp).toISOString());

    if (this.context && Object.keys(this.context).length > 0) {
      console[logLevel]('Context:', this.context);
    }

    if (this.userId) {
      console[logLevel]('User ID:', this.userId);
    }

    console[logLevel]('Stack:', this.stack);
    console.groupEnd();
  }

  /**
   * Report error to Firebase Crashlytics
   */
  private async reportToCrashlytics(): Promise<void> {
    try {
      // Set custom attributes for better debugging
      await crashlytics().setAttributes({
        error_type: this.type,
        error_severity: this.severity,
        error_code: this.code?.toString() || 'none',
        error_retryable: this.retryable.toString(),
        error_timestamp: this.timestamp.toString(),
      });

      // Set user ID if available
      if (this.userId) {
        await crashlytics().setUserId(this.userId);
      }

      // Add context as custom keys
      if (this.context) {
        for (const [key, value] of Object.entries(this.context)) {
          await crashlytics().setAttribute(
            `context_${key}`,
            typeof value === 'object' ? JSON.stringify(value) : String(value)
          );
        }
      }

      // Log the error to Crashlytics
      await crashlytics().log(`AppError [${this.type}]: ${this.message}`);

      // Record the error (non-fatal)
      crashlytics().recordError(this);

      if (__DEV__) {
        console.log('✅ Error reported to Crashlytics');
      }
    } catch (reportingError) {
      if (__DEV__) {
        console.error('❌ Failed to report error to Crashlytics:', reportingError);
      }
    }
  }

  /**
   * Convert to JSON for logging/storage
   */
  toJSON(): object {
    return {
      name: this.name,
      message: this.message,
      type: this.type,
      severity: this.severity,
      code: this.code,
      context: this.context,
      timestamp: this.timestamp,
      userId: this.userId,
      retryable: this.retryable,
      stack: this.stack,
    };
  }

  /**
   * Factory methods for common error types
   */

  static network(
    message: string,
    options?: { code?: string | number; context?: Record<string, any> }
  ): AppError {
    return new AppError(message, 'network', 'medium', {
      retryable: true,
      ...options,
    });
  }

  static api(message: string, statusCode?: number, context?: Record<string, any>): AppError {
    const options: any = {
      retryable: statusCode ? statusCode >= 500 : true, // Server errors are retryable
    };
    if (statusCode !== undefined) options.code = statusCode;
    if (context !== undefined) options.context = context;
    return new AppError(message, 'api', 'medium', options);
  }

  static javascript(message: string, originalError?: Error): AppError {
    const options: any = {
      retryable: false,
    };
    if (originalError !== undefined) options.cause = originalError;
    return new AppError(message, 'javascript', 'high', options);
  }

  static permission(message: string, permissionType: string): AppError {
    return new AppError(message, 'permission', 'medium', {
      context: { permissionType },
      retryable: false,
    });
  }

  static storage(message: string, operation: string): AppError {
    return new AppError(message, 'storage', 'medium', {
      context: { operation },
      retryable: true,
    });
  }
}

/**
 * Utility function to wrap existing errors
 */
export const wrapError = (
  error: Error | unknown,
  type: ErrorType = 'unknown',
  severity: ErrorSeverity = 'medium',
  context?: Record<string, any>
): AppError => {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof Error) {
    const options: any = {
      cause: error,
    };
    if (context !== undefined) options.context = context;
    return new AppError(error.message, type, severity, options);
  }

  // Handle non-Error objects
  const message = String(error) || 'Unknown error occurred';
  const options: any = {};
  if (context !== undefined) options.context = context;
  return new AppError(message, type, severity, options);
};
