/**
 * Enhanced Typography - Beautiful text components with custom styling
 */

import React from 'react';
import { Text, TextStyle } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

interface TypographyProps {
  children: React.ReactNode;
  variant?: 'h1' | 'h2' | 'h3' | 'h4' | 'body1' | 'body2' | 'caption' | 'overline' | 'button';
  color?: 'primary' | 'text' | 'textSecondary' | 'white' | 'error' | 'success';
  weight?: 'light' | 'regular' | 'medium' | 'semibold' | 'bold';
  align?: 'left' | 'center' | 'right';
  style?: TextStyle;
  numberOfLines?: number;
  onPress?: () => void;
}

const EnhancedTypography: React.FC<TypographyProps> = ({
  children,
  variant = 'body1',
  color = 'text',
  weight = 'regular',
  align = 'left',
  style,
  numberOfLines,
  onPress,
}) => {
  const { theme } = useTheme();

  const getVariantStyle = (): TextStyle => {
    switch (variant) {
      case 'h1':
        return {
          fontSize: 32,
          lineHeight: 40,
          letterSpacing: -0.5,
        };
      case 'h2':
        return {
          fontSize: 28,
          lineHeight: 36,
          letterSpacing: -0.25,
        };
      case 'h3':
        return {
          fontSize: 24,
          lineHeight: 32,
          letterSpacing: 0,
        };
      case 'h4':
        return {
          fontSize: 20,
          lineHeight: 28,
          letterSpacing: 0.25,
        };
      case 'body1':
        return {
          fontSize: 16,
          lineHeight: 24,
          letterSpacing: 0.5,
        };
      case 'body2':
        return {
          fontSize: 14,
          lineHeight: 20,
          letterSpacing: 0.25,
        };
      case 'caption':
        return {
          fontSize: 12,
          lineHeight: 16,
          letterSpacing: 0.4,
        };
      case 'overline':
        return {
          fontSize: 10,
          lineHeight: 16,
          letterSpacing: 1.5,
          textTransform: 'uppercase',
        };
      case 'button':
        return {
          fontSize: 14,
          lineHeight: 20,
          letterSpacing: 1.25,
          textTransform: 'uppercase',
        };
      default:
        return {};
    }
  };

  const getWeightStyle = (): TextStyle => {
    switch (weight) {
      case 'light':
        return { fontWeight: '300' };
      case 'regular':
        return { fontWeight: '400' };
      case 'medium':
        return { fontWeight: '500' };
      case 'semibold':
        return { fontWeight: '600' };
      case 'bold':
        return { fontWeight: 'bold' };
      default:
        return {};
    }
  };

  const getColorStyle = (): TextStyle => {
    switch (color) {
      case 'primary':
        return { color: theme.colors.primary };
      case 'text':
        return { color: theme.colors.text };
      case 'textSecondary':
        return { color: theme.colors.textSecondary };
      case 'white':
        return { color: theme.colors.white };
      case 'error':
        return { color: theme.colors.error };
      case 'success':
        return { color: theme.colors.success };
      default:
        return { color: theme.colors.text };
    }
  };

  const combinedStyle: TextStyle = {
    ...getVariantStyle(),
    ...getWeightStyle(),
    ...getColorStyle(),
    textAlign: align,
    ...style,
  };

  return (
    <Text
      style={combinedStyle}
      numberOfLines={numberOfLines}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
    >
      {children}
    </Text>
  );
};

export default EnhancedTypography;
