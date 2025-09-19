/**
 * Enhanced Loading Components - Beautiful loading animations and states
 */

import React, { useRef, useEffect } from 'react';
import { View, Animated, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import EnhancedTypography from '../Typography/EnhancedTypography';

interface AnimatedSpinnerProps {
  size?: 'small' | 'medium' | 'large';
  color?: string;
  style?: ViewStyle;
}

interface LoadingOverlayProps {
  visible: boolean;
  message?: string;
  backgroundColor?: string;
  opacity?: number;
}

const spinnerStyle = {
  borderTopColor: 'transparent' as const,
};

export const AnimatedSpinner: React.FC<AnimatedSpinnerProps> = ({
  size = 'medium',
  color,
  style,
}) => {
  const { theme } = useTheme();
  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const spinAnimation = Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      })
    );

    spinAnimation.start();

    return (): void => {
      spinAnimation.stop();
    };
  }, [spinValue]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const getSizeStyle = (): ViewStyle => {
    switch (size) {
      case 'small':
        return { width: 20, height: 20, borderWidth: 2 };
      case 'medium':
        return { width: 32, height: 32, borderWidth: 3 };
      case 'large':
        return { width: 48, height: 48, borderWidth: 4 };
      default:
        return { width: 32, height: 32, borderWidth: 3 };
    }
  };

  return (
    <Animated.View
      style={[
        styles.spinner,
        getSizeStyle(),
        {
          borderColor: color || theme.colors.primary,
          ...spinnerStyle,
          transform: [{ rotate: spin }],
        },
        style,
      ]}
    />
  );
};

export const PulsingDots: React.FC<{ color?: string }> = ({ color }) => {
  const { theme } = useTheme();
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const createPulseAnimation = (
      value: Animated.Value,
      delay: number
    ): Animated.CompositeAnimation =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(value, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0.3,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      );

    const animation1 = createPulseAnimation(dot1, 0);
    const animation2 = createPulseAnimation(dot2, 200);
    const animation3 = createPulseAnimation(dot3, 400);

    animation1.start();
    animation2.start();
    animation3.start();

    return (): void => {
      animation1.stop();
      animation2.stop();
      animation3.stop();
    };
  }, [dot1, dot2, dot3]);

  const dotColor = color || theme.colors.primary;

  return (
    <View style={styles.dotsContainer}>
      <Animated.View style={[styles.dot, { backgroundColor: dotColor, opacity: dot1 }]} />
      <Animated.View style={[styles.dot, { backgroundColor: dotColor, opacity: dot2 }]} />
      <Animated.View style={[styles.dot, { backgroundColor: dotColor, opacity: dot3 }]} />
    </View>
  );
};

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  visible,
  message = 'Loading...',
  backgroundColor,
  opacity = 0.8,
}) => {
  const { theme } = useTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, fadeAnim]);

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          backgroundColor: backgroundColor || theme.colors.background,
          opacity: fadeAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, opacity],
          }),
        },
      ]}
    >
      <View style={styles.loadingContent}>
        <AnimatedSpinner size="large" />
        <EnhancedTypography variant="body1" color="text" weight="medium" style={styles.loadingText}>
          {message}
        </EnhancedTypography>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  spinner: {
    borderRadius: 50,
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingContent: {
    alignItems: 'center',
    padding: 32,
    borderRadius: 16,
    gap: 16,
  },
  loadingText: {
    textAlign: 'center',
  },
});
