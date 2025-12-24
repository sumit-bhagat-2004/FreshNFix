/**
 * Animated Button - Smooth button with press animations and haptic feedback
 */

import React, { useRef } from 'react';
import {
  TouchableOpacity,
  Animated,
  ViewStyle,
  TextStyle,
  Vibration,
  Platform,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import EnhancedTypography from '../Typography/EnhancedTypography';

interface AnimatedButtonProps {
  onPress: () => void;
  title: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'text';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  hapticFeedback?: boolean;
}

const AnimatedButton: React.FC<AnimatedButtonProps> = ({
  onPress,
  title,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
  textStyle,
  hapticFeedback = true,
}) => {
  const { theme } = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = (): void => {
    if (disabled || loading) return;

    if (hapticFeedback && Platform.OS === 'ios') {
      Vibration.vibrate(10);
    }

    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 0.95,
        useNativeDriver: true,
        tension: 150,
        friction: 8,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0.8,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = (): void => {
    if (disabled || loading) return;

    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 150,
        friction: 8,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const getButtonStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: theme.borderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      ...theme.shadows.light,
    };

    // Size styles
    const sizeStyles: Record<string, ViewStyle> = {
      small: {
        paddingVertical: theme.spacing.sm,
        paddingHorizontal: theme.spacing.md,
        minHeight: 36,
      },
      medium: {
        paddingVertical: theme.spacing.md,
        paddingHorizontal: theme.spacing.lg,
        minHeight: 48,
      },
      large: {
        paddingVertical: theme.spacing.lg,
        paddingHorizontal: theme.spacing.xl,
        minHeight: 56,
      },
    };

    // Variant styles
    const variantStyles: Record<string, ViewStyle> = {
      primary: {
        backgroundColor: theme.colors.primary,
      },
      secondary: {
        backgroundColor: theme.colors.secondary,
      },
      outline: {
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderColor: theme.colors.primary,
      },
      text: {
        backgroundColor: 'transparent',
        ...theme.shadows.light,
        shadowOpacity: 0,
        elevation: 0,
      },
    };

    // Disabled styles
    const disabledStyle: ViewStyle = disabled
      ? {
          backgroundColor: theme.colors.disabled,
          opacity: 0.6,
        }
      : {};

    // Full width
    const fullWidthStyle: ViewStyle = fullWidth ? { alignSelf: 'stretch' } : {};

    return {
      ...baseStyle,
      ...sizeStyles[size],
      ...variantStyles[variant],
      ...disabledStyle,
      ...fullWidthStyle,
    };
  };

  const getTextColor = (): 'white' | 'primary' | 'text' => {
    if (disabled) return 'text';

    switch (variant) {
      case 'primary':
      case 'secondary':
        return 'white';
      case 'outline':
      case 'text':
        return 'primary';
      default:
        return 'white';
    }
  };

  const getTextVariant = (): 'button' | 'body1' | 'body2' => {
    switch (size) {
      case 'small':
        return 'body2';
      case 'medium':
        return 'button';
      case 'large':
        return 'button';
      default:
        return 'button';
    }
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
    >
      <Animated.View
        style={[
          getButtonStyle(),
          {
            transform: [{ scale: scaleAnim }],
            opacity: opacityAnim,
          },
          style,
        ]}
      >
        <EnhancedTypography
          variant={getTextVariant()}
          color={getTextColor()}
          weight="semibold"
          style={textStyle || {}}
        >
          {loading ? 'Loading...' : title}
        </EnhancedTypography>
      </Animated.View>
    </TouchableOpacity>
  );
};

export default AnimatedButton;
