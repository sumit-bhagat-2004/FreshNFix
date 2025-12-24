/**
 * Design Token Utilities
 * Helper functions for working with our design system
 */

import { useWindowDimensions } from 'react-native';
import { Theme } from '../types/theme';

/**
 * Get spacing value from theme or number
 */
export const getSpacing = (size: keyof Theme['spacing'] | number, theme: Theme): number => {
  return typeof size === 'number' ? size : theme.spacing[size];
};

/**
 * Get border radius value from theme
 */
export const getBorderRadius = (
  size: keyof Theme['borderRadius'] | number,
  theme: Theme
): number => {
  return typeof size === 'number' ? size : theme.borderRadius[size];
};

/**
 * Get shadow style from theme
 */
export const getShadow = (intensity: keyof Theme['shadows'], theme: Theme): object => {
  return theme.shadows[intensity];
};

/**
 * Responsive breakpoints for different screen sizes
 */
export const breakpoints = {
  small: 576, // Small phones
  medium: 768, // Large phones, small tablets
  large: 992, // Tablets
  xlarge: 1200, // Large tablets, small laptops
};

/**
 * Hook for responsive design
 * Returns current screen category and helpers
 */
export const useResponsive = (): {
  width: number;
  height: number;
  screenType: string;
  isSmall: boolean;
  isMedium: boolean;
  isLarge: boolean;
  isTablet: boolean;
  isPhone: boolean;
  aspectRatio: number;
  isLandscape: boolean;
  isPortrait: boolean;
} => {
  const { width, height } = useWindowDimensions();

  const getScreenType = (): string => {
    if (width < breakpoints.small) return 'xs';
    if (width < breakpoints.medium) return 'sm';
    if (width < breakpoints.large) return 'md';
    if (width < breakpoints.xlarge) return 'lg';
    return 'xl';
  };

  const screenType = getScreenType();

  return {
    width,
    height,
    screenType,
    isSmall: width < breakpoints.medium,
    isMedium: width >= breakpoints.medium && width < breakpoints.large,
    isLarge: width >= breakpoints.large,
    isTablet: width >= breakpoints.medium,
    isPhone: width < breakpoints.medium,
    aspectRatio: width / height,
    isLandscape: width > height,
    isPortrait: height >= width,
  };
};

/**
 * Generate responsive font sizes based on screen width
 */
export const getResponsiveFontSizes = (
  screenWidth: number
): {
  h1: number;
  h2: number;
  h3: number;
  h4: number;
  h5: number;
  h6: number;
  body1: number;
  body2: number;
  caption: number;
} => {
  const scale = screenWidth / 375; // Base iPhone width
  const clampedScale = Math.max(0.8, Math.min(1.3, scale)); // Limit scaling

  return {
    h1: Math.round(32 * clampedScale),
    h2: Math.round(28 * clampedScale),
    h3: Math.round(24 * clampedScale),
    h4: Math.round(20 * clampedScale),
    h5: Math.round(18 * clampedScale),
    h6: Math.round(16 * clampedScale),
    body1: Math.round(16 * clampedScale),
    body2: Math.round(14 * clampedScale),
    caption: Math.round(12 * clampedScale),
  };
};

/**
 * Calculate appropriate number of grid columns based on screen width
 */
export const getGridColumns = (screenWidth: number, minItemWidth: number = 150): number => {
  return Math.floor(screenWidth / minItemWidth);
};

/**
 * WCAG 2.1 Color Contrast Utilities
 */

/**
 * Calculate relative luminance of a color
 * Used for WCAG contrast ratio calculations
 */
export const getRelativeLuminance = (hexColor: string): number => {
  const rgb = hexToRgb(hexColor);
  if (!rgb) return 0;

  const { r, g, b } = rgb;

  // Convert to sRGB
  const rsRGB = r / 255;
  const gsRGB = g / 255;
  const bsRGB = b / 255;

  // Apply gamma correction
  const rLinear = rsRGB <= 0.03928 ? rsRGB / 12.92 : Math.pow((rsRGB + 0.055) / 1.055, 2.4);
  const gLinear = gsRGB <= 0.03928 ? gsRGB / 12.92 : Math.pow((gsRGB + 0.055) / 1.055, 2.4);
  const bLinear = bsRGB <= 0.03928 ? bsRGB / 12.92 : Math.pow((bsRGB + 0.055) / 1.055, 2.4);

  // Calculate relative luminance
  return 0.2126 * rLinear + 0.7152 * gLinear + 0.0722 * bLinear;
};

/**
 * Calculate contrast ratio between two colors
 */
export const getContrastRatio = (color1: string, color2: string): number => {
  const lum1 = getRelativeLuminance(color1);
  const lum2 = getRelativeLuminance(color2);

  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);

  return (lighter + 0.05) / (darker + 0.05);
};

/**
 * Check if color combination meets WCAG AA standard (4.5:1)
 */
export const meetsWCAGAA = (foreground: string, background: string): boolean => {
  return getContrastRatio(foreground, background) >= 4.5;
};

/**
 * Check if color combination meets WCAG AAA standard (7:1)
 */
export const meetsWCAGAAA = (foreground: string, background: string): boolean => {
  return getContrastRatio(foreground, background) >= 7;
};

/**
 * Convert hex color to RGB object
 */
const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const result = /^#?([a-f\d]{1,2})([a-f\d]{1,2})([a-f\d]{1,2})$/i.exec(hex);
  if (!result) return null;

  const [, rStr, gStr, bStr] = result;
  const r = rStr!.length === 1 ? parseInt(rStr! + rStr!, 16) : parseInt(rStr!, 16);
  const g = gStr!.length === 1 ? parseInt(gStr! + gStr!, 16) : parseInt(gStr!, 16);
  const b = bStr!.length === 1 ? parseInt(bStr! + bStr!, 16) : parseInt(bStr!, 16);

  return { r, g, b };
};

/**
 * Get accessible text color for a given background
 */
export const getAccessibleTextColor = (backgroundColor: string): 'light' | 'dark' => {
  const luminance = getRelativeLuminance(backgroundColor);
  return luminance > 0.5 ? 'dark' : 'light';
};
