/**
 * Loading Components
 * Provides consistent loading indicators across the app
 * Integrated with theme system and typography
 */

import React, { useEffect, useState } from 'react'
import { View, Animated, Easing, ActivityIndicator, Pressable, Platform } from 'react-native'
import { useTheme } from '../../contexts/ThemeContext'
import { Typography, BodyText, Caption } from '../Typography/Typography'
import { Column, Row, Center, Card } from '../Layout/Layout'
import { LoadingConfig } from '../../types/errorBoundary'
import { Theme } from '../../types/theme'

/**
 * Basic Spinner Component
 * Simple animated loading indicator
 */
interface SpinnerProps {
  size?: 'small' | 'large'
  color?: keyof Theme['colors']
  message?: string
}

export const Spinner: React.FC<SpinnerProps> = ({ 
  size = 'large', 
  color = 'primary',
  message 
}) => {
  const { theme } = useTheme()
  
  return (
    <Column gap="md" align="center">
      <ActivityIndicator 
        size={size} 
        color={theme.colors[color]} 
        animating={true}
      />
      {message && (
        <BodyText style={{ textAlign: 'center' }} color="textSecondary">
          {message}
        </BodyText>
      )}
    </Column>
  )
}

/**
 * Progress Bar Component
 * Shows completion progress from 0-100%
 */
interface ProgressBarProps {
  progress: number // 0-100
  message?: string
  showPercentage?: boolean
  color?: keyof Theme['colors']
  backgroundColor?: keyof Theme['colors']
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  message,
  showPercentage = true,
  color = 'primary',
  backgroundColor = 'surface',
}) => {
  const { theme } = useTheme()
  const animatedProgress = React.useRef(new Animated.Value(0)).current;

  // Animate progress changes
  useEffect(() => {
    Animated.timing(animatedProgress, {
      toValue: Math.max(0, Math.min(100, progress)),
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start()
  }, [progress, animatedProgress])

  return (
    <Column gap="sm">
      
      {/* Progress message */}
      {message && (
        <BodyText style={{ textAlign: 'center' }}>
          {message}
        </BodyText>
      )}
      
      {/* Progress bar container */}
      <View
        style={{
          height: 8,
          backgroundColor: theme.colors[backgroundColor],
          borderRadius: theme.borderRadius.sm,
          overflow: 'hidden',
        }}
      >
        {/* Progress bar fill */}
        <Animated.View
          style={{
            height: '100%',
            backgroundColor: theme.colors[color],
            borderRadius: theme.borderRadius.sm,
            width: animatedProgress.interpolate({
              inputRange: [0, 100],
              outputRange: ['0%', '100%'],
              extrapolate: 'clamp',
            }),
          }}
        />
      </View>
      
      {/* Percentage display */}
      {showPercentage && (
        <Caption style={{ textAlign: 'center' }} color="textSecondary">
          {Math.round(progress)}%
        </Caption>
      )}
      
    </Column>
  )
}

/**
 * Skeleton Loading Component
 * Shows placeholder content while data loads
 */
interface SkeletonProps {
  width?: number | string
  height?: number
  borderRadius?: keyof Theme['borderRadius'] | number
  animated?: boolean
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 20,
  borderRadius = 'sm',
  animated = true,
}) => {
  const { theme } = useTheme()
  const fadeAnim = React.useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    if (!animated) return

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
    )

    pulse.start()

    return () => pulse.stop()
  }, [animated, fadeAnim])

  const radiusValue = typeof borderRadius === 'number' 
    ? borderRadius 
    : theme.borderRadius[borderRadius]

  return (
    <Animated.View
      style={{
        width: width as any,
        height,
        backgroundColor: theme.colors.border,
        borderRadius: radiusValue,
        opacity: animated ? fadeAnim : 0.3,
      }}
    />
  )
}

/**
 * Loading Overlay Component
 * Covers the entire screen with loading indicator
 */
interface LoadingOverlayProps extends LoadingConfig {
  children?: React.ReactNode
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  show,
  message,
  progress,
  allowCancel,
  onCancel,
  children,
}) => {
  const { theme, isDarkMode } = useTheme()

  if (!show) {
    return <>{children}</>
  }

  return (
    <View style={{ flex: 1 }}>
      {/* Background content (dimmed) */}
      {children && (
        <View style={{ flex: 1, opacity: 0.5 }}>
          {children}
        </View>
      )}

      {/* Loading overlay */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: isDarkMode 
            ? 'rgba(0, 0, 0, 0.7)' 
            : 'rgba(255, 255, 255, 0.9)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 24,
        }}
      >
        <Card 
          elevation="heavy" 
          style={{ 
            minWidth: 200,
            maxWidth: 300,
            padding: 32,
          }}
        >
          <Column gap="lg" align="center">
            
            {/* Loading indicator */}
            {typeof progress === 'number' ? (
              <ProgressBar 
                progress={progress} 
                {...(message && { message })}
              />
            ) : (
              <Spinner {...(message && { message })} />
            )}
            
            {/* Cancel button */}
            {allowCancel && onCancel && (
              <Pressable
                onPress={onCancel}
                style={{ marginTop: 24 }}
              >
                <Typography variant="button" color="textSecondary">
                  Cancel
                </Typography>
              </Pressable>
            )}
            
          </Column>
        </Card>
      </View>
    </View>
  )
}

/**
 * Empty State Component
 * Shows when there's no data to display
 */
interface EmptyStateProps {
  icon?: string
  title: string
  description?: string
  actionText?: string
  onAction?: () => void
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = '📭',
  title,
  description,
  actionText,
  onAction,
}) => {
  return (
    <Center style={{ flex: 1, padding: 32 }}>
      <Column gap="lg" align="center">
        
        <Typography variant="h1" style={{ fontSize: 64 }}>
          {icon}
        </Typography>
        
        <Column gap="sm" align="center">
          <Typography variant="h4" style={{ textAlign: 'center' }}>
            {title}
          </Typography>
          
          {description && (
            <BodyText style={{ textAlign: 'center' }} color="textSecondary">
              {description}
            </BodyText>
          )}
        </Column>
        
        {actionText && onAction && (
          <Card 
            backgroundColor="primary"
            style={{ padding: 16, paddingHorizontal: 32 }}
            onPress={onAction}
          >
            <Typography variant="button" color="white">
              {actionText}
            </Typography>
          </Card>
        )}
        
      </Column>
    </Center>
  )
}