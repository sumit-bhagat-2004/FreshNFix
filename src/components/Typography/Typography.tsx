/**
 * Typography Component
 * Provides consistent text styling across the app
 * Automatically supports themes, accessibility, and responsive sizing
 */

import React, { useMemo } from 'react';
import { Text, TextStyle, useWindowDimensions } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { typography, fontScalingConfig, getResponsiveFontSize } from '../../themes/typography';
import { TypographyProps } from '../../types/typography';
import { Theme } from '../../types/theme';

/**
 * Main Typography Component
 * Usage: <Typography variant="h1" color="primary">Hello World</Typography>
 */
export const Typography: React.FC<TypographyProps> = ({
  variant,
  color,
  children,
  style,
  numberOfLines,
  ellipsizeMode = 'tail',
  onPress,
  testID,
  accessible = true,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = 'text',
  allowFontScaling = fontScalingConfig.allowFontScaling,
  maxFontSizeMultiplier = fontScalingConfig.maxFontSizeMultiplier,
  ...props
}) => {
  const { theme } = useTheme();
  const { width: screenWidth } = useWindowDimensions();

  // Create responsive text style
  const textStyle = useMemo((): TextStyle | TextStyle[] => {
    const baseStyle = typography[variant];
    const responsiveFontSize = getResponsiveFontSize(baseStyle.fontSize!, screenWidth);

    // Determine the text color
    let textColor: string;
    if (color) {
      // Check if the color is a key of theme.colors
      if (Object.keys(theme.colors).includes(color as keyof Theme['colors'])) {
        textColor = theme.colors[color as keyof Theme['colors']];
      } else {
        // Otherwise, treat it as a direct color string
        textColor = color;
      }
    } else {
      // Default to theme.colors.text
      textColor = theme.colors.text;
    }

    const themeStyle: TextStyle = {
      ...baseStyle,
      fontSize: responsiveFontSize,
      color: textColor,
    };

    // If style is an array, combine it properly
    if (Array.isArray(style)) {
      return [themeStyle, ...style];
    }

    return {
      ...themeStyle,
      ...style,
    };
  }, [variant, color, theme.colors, screenWidth, style]);

  // Determine accessibility role based on variant
  const computedAccessibilityRole = useMemo(() => {
    if (onPress) return 'button';
    if (variant.startsWith('h')) return 'header';
    return accessibilityRole;
  }, [variant, onPress, accessibilityRole]);

  return (
    <Text
      style={textStyle}
      numberOfLines={numberOfLines}
      ellipsizeMode={ellipsizeMode}
      onPress={onPress}
      testID={testID}
      accessible={accessible}
      accessibilityLabel={
        accessibilityLabel || (typeof children === 'string' ? children : undefined)
      }
      accessibilityHint={accessibilityHint}
      accessibilityRole={computedAccessibilityRole}
      allowFontScaling={allowFontScaling}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      {...props}
    >
      {children}
    </Text>
  );
};

/**
 * Convenience components for common text variants
 * These provide type safety and make code more readable
 */

export const Heading1: React.FC<Omit<TypographyProps, 'variant'>> = props => (
  <Typography variant="h1" {...props} />
);

export const Heading2: React.FC<Omit<TypographyProps, 'variant'>> = props => (
  <Typography variant="h2" {...props} />
);

export const Heading3: React.FC<Omit<TypographyProps, 'variant'>> = props => (
  <Typography variant="h3" {...props} />
);

export const BodyText: React.FC<Omit<TypographyProps, 'variant'>> = props => (
  <Typography variant="body1" {...props} />
);

export const SmallText: React.FC<Omit<TypographyProps, 'variant'>> = props => (
  <Typography variant="body2" {...props} />
);

export const Caption: React.FC<Omit<TypographyProps, 'variant'>> = props => (
  <Typography variant="caption" {...props} />
);

/**
 * Specialized text components
 */

// For error messages
export const ErrorText: React.FC<Omit<TypographyProps, 'variant' | 'color'>> = props => (
  <Typography variant="body2" color="error" {...props} />
);

// For success messages
export const SuccessText: React.FC<Omit<TypographyProps, 'variant' | 'color'>> = props => (
  <Typography variant="body2" color="success" {...props} />
);

// For links (pressable text)
export const LinkText: React.FC<Omit<TypographyProps, 'variant' | 'color'>> = props => (
  <Typography variant="body1" color="primary" accessibilityRole="button" {...props} />
);
