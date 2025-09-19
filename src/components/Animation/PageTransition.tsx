/**
 * Page Transition - Smooth animated transitions between screens
 */

import React, { useRef, useEffect } from 'react';
import { Animated, Dimensions, ViewStyle } from 'react-native';

interface PageTransitionProps {
  children: React.ReactNode;
  type?: 'fade' | 'slide' | 'scale' | 'slideUp';
  duration?: number;
  delay?: number;
  style?: ViewStyle;
}

const { width, height } = Dimensions.get('window');

const defaultStyle = { flex: 1 };

const PageTransition: React.FC<PageTransitionProps> = ({
  children,
  type = 'fade',
  duration = 300,
  delay = 0,
  style,
}) => {
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(animatedValue, {
      toValue: 1,
      duration,
      delay,
      useNativeDriver: true,
    });

    animation.start();

    return (): void => {
      animation.stop();
    };
  }, [animatedValue, duration, delay]);

  const getAnimatedStyle = (): ViewStyle => {
    switch (type) {
      case 'fade':
        return {
          opacity: animatedValue,
        };

      case 'slide':
        return {
          opacity: animatedValue,
          transform: [
            {
              translateX: animatedValue.interpolate({
                inputRange: [0, 1],
                outputRange: [width, 0],
              }),
            },
          ],
        };

      case 'slideUp':
        return {
          opacity: animatedValue,
          transform: [
            {
              translateY: animatedValue.interpolate({
                inputRange: [0, 1],
                outputRange: [height * 0.1, 0],
              }),
            },
          ],
        };

      case 'scale':
        return {
          opacity: animatedValue,
          transform: [
            {
              scale: animatedValue.interpolate({
                inputRange: [0, 1],
                outputRange: [0.9, 1],
              }),
            },
          ],
        };

      default:
        return {
          opacity: animatedValue,
        };
    }
  };

  return (
    <Animated.View style={[defaultStyle, getAnimatedStyle(), style]}>{children}</Animated.View>
  );
};

export default PageTransition;
