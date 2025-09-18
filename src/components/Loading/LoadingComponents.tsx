/**
 * Loading Components
 * Provides consistent loading indicators across the app
 * Integrated with theme system and typography
 */

import React, { useEffect } from 'react';
import { View, Animated, Easing, ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { Typography, BodyText, Caption } from '../Typography/Typography';
import { Column, Center, Card } from '../Layout/Layout';
import { LoadingConfig } from '../../types/errorBoundary';
import { Theme } from '../../types/theme';

/**
 * Basic Spinner Component
 * Simple animated loading indicator
 */
interface SpinnerProps {
  size?: 'small' | 'large';
  color?: keyof Theme['colors'];
  message?: string;
}

export const Spinner: React.FC<SpinnerProps> = ({ size = 'large', color = 'primary', message }) => {
  const { theme } = useTheme();

  return (
    <Column gap="md" align="center">
      <ActivityIndicator size={size} color={theme.colors[color]} animating={true} />
      {message && (
        <BodyText style={styles.spinnerMessage} color="textSecondary">
          {message}
        </BodyText>
      )}
    </Column>
  );
};

/**
 * Progress Bar Component
 * Shows completion progress from 0-100%
 */
interface ProgressBarProps {
  progress: number; // 0-100
  message?: string;
  showPercentage?: boolean;
  color?: keyof Theme['colors'];
  backgroundColor?: keyof Theme['colors'];
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  message,
  showPercentage = true,
  color = 'primary',
  backgroundColor = 'surface',
}) => {
  const { theme } = useTheme();
  const animatedProgress = React.useRef(new Animated.Value(0)).current;

  // Animate progress changes
  useEffect(() => {
    Animated.timing(animatedProgress, {
      toValue: Math.max(0, Math.min(100, progress)),
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progress, animatedProgress]);

  return (
    <Column gap="sm">
      {/* Progress message */}
      {message && <BodyText style={styles.progressMessage}>{message}</BodyText>}

      {/* Progress bar container */}
      <View
        style={[
          styles.progressBarContainer,
          {
            backgroundColor: theme.colors[backgroundColor],
            borderRadius: theme.borderRadius.sm,
          },
        ]}
      >
        {/* Progress bar fill */}
        <Animated.View
          style={[
            styles.progressBarFill,
            {
              backgroundColor: theme.colors[color],
              borderRadius: theme.borderRadius.sm,
              width: animatedProgress.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
                extrapolate: 'clamp',
              }),
            },
          ]}
        />
      </View>

      {/* Percentage display */}
      {showPercentage && (
        <Caption style={styles.progressPercentage} color="textSecondary">
          {Math.round(progress)}%
        </Caption>
      )}
    </Column>
  );
};

/**
 * Skeleton Loading Component
 * Shows placeholder content while data loads
 */
interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: keyof Theme['borderRadius'] | number;
  animated?: boolean;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 20,
  borderRadius = 'sm',
  animated = true,
}) => {
  const { theme } = useTheme();
  const fadeAnim = React.useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    if (!animated) return;

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0.7,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0.3,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    pulse.start();

    return (): void => pulse.stop();
  }, [animated, fadeAnim]);

  const radiusValue =
    typeof borderRadius === 'number' ? borderRadius : theme.borderRadius[borderRadius];

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width: width as any,
          height,
          backgroundColor: theme.colors.border,
          borderRadius: radiusValue,
        },
        animated ? { opacity: fadeAnim } : styles.skeletonAnimated,
      ]}
    />
  );
};

/**
 * Loading Overlay Component
 * Covers the entire screen with loading indicator
 */
interface LoadingOverlayProps extends LoadingConfig {
  children?: React.ReactNode;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  show,
  message,
  progress,
  allowCancel,
  onCancel,
  children,
}) => {
  const { isDarkMode } = useTheme();

  if (!show) {
    return <>{children}</>;
  }

  return (
    <View style={styles.loadingOverlay}>
      {/* Background content (dimmed) */}
      {children && <View style={styles.loadingBackground}>{children}</View>}

      {/* Loading overlay */}
      <View
        style={[
          styles.loadingModal,
          isDarkMode ? styles.loadingModalDark : styles.loadingModalLight,
        ]}
      >
        <Card elevation="heavy" style={styles.loadingCard}>
          <Column gap="lg" align="center">
            {/* Loading indicator */}
            {typeof progress === 'number' ? (
              <ProgressBar progress={progress} {...(message && { message })} />
            ) : (
              <Spinner {...(message && { message })} />
            )}

            {/* Cancel button */}
            {allowCancel && onCancel && (
              <Pressable onPress={onCancel} style={styles.cancelButton}>
                <Typography variant="button" color="textSecondary">
                  Cancel
                </Typography>
              </Pressable>
            )}
          </Column>
        </Card>
      </View>
    </View>
  );
};

/**
 * Empty State Component
 * Shows when there's no data to display
 */
interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  actionText?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = '📭',
  title,
  description,
  actionText,
  onAction,
}) => {
  return (
    <Center style={styles.emptyStateContainer}>
      <Column gap="lg" align="center">
        <Typography variant="h1" style={styles.emptyStateIcon}>
          {icon}
        </Typography>

        <Column gap="sm" align="center">
          <Typography variant="h4" style={styles.emptyStateTitle}>
            {title}
          </Typography>

          {description && (
            <BodyText style={styles.emptyStateDescription} color="textSecondary">
              {description}
            </BodyText>
          )}
        </Column>

        {actionText && onAction && (
          <Card backgroundColor="primary" style={styles.emptyStateAction} onPress={onAction}>
            <Typography variant="button" color="white">
              {actionText}
            </Typography>
          </Card>
        )}
      </Column>
    </Center>
  );
};

const styles = StyleSheet.create({
  spinnerMessage: {
    textAlign: 'center',
  },
  progressMessage: {
    textAlign: 'center',
  },
  progressBarContainer: {
    height: 8,
    borderRadius: 4, // Will be overridden by theme
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4, // Will be overridden by theme
  },
  progressPercentage: {
    textAlign: 'center',
  },
  skeleton: {
    backgroundColor: 'transparent', // Will be overridden by theme
    borderRadius: 4, // Will be overridden by theme
  },
  skeletonAnimated: {
    opacity: 0.3, // Base opacity for non-animated
  },
  loadingOverlay: {
    flex: 1,
  },
  loadingBackground: {
    flex: 1,
    opacity: 0.5,
  },
  loadingModal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingModalDark: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  loadingModalLight: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  loadingCard: {
    minWidth: 200,
    maxWidth: 300,
    padding: 32,
  },
  cancelButton: {
    marginTop: 24,
  },
  emptyStateContainer: {
    flex: 1,
    padding: 32,
  },
  emptyStateIcon: {
    fontSize: 64,
  },
  emptyStateTitle: {
    textAlign: 'center',
  },
  emptyStateDescription: {
    textAlign: 'center',
  },
  emptyStateAction: {
    padding: 16,
    paddingHorizontal: 32,
  },
});
