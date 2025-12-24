/**
 * Theme Definitions
 * This file contains the actual colors and values for each theme
 * CUSTOMIZED with a blue and white color palette.
 */

import { Theme } from '../types/theme';

// LIGHT THEME - Clean blue and white palette
export const lightTheme: Theme = {
  colors: {
    // Main brand colors
    primary: '#158bd5', // Your primary blue
    primaryDark: '#106aa8', // A darker blue for pressed states
    primaryMuted: '#E3F2FD', // A very light blue for backgrounds
    secondary: '#6c757d', // A neutral gray for accents

    // Background colors
    background: '#F8F9FA', // A very light, soft gray for the main background
    surface: '#FFFFFF', // Pure white for cards and surfaces to make them pop

    // Text colors (high contrast for readability)
    text: '#212529', // Standard dark gray for main text
    textSecondary: '#6c757d', // Lighter gray for secondary text

    // UI element colors
    border: '#DEE2E6', // Light gray for borders
    error: '#DC3545', // Standard red for errors
    success: '#28A745', // Standard green for success
    warning: '#FFC107', // Standard yellow for warnings
    disabled: '#6c757d', // Gray for disabled elements

    // Absolute colors
    white: '#FFFFFF',
    black: '#000000',
  },

  // Spacing, border radius, and shadows remain consistent
  spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 },
  borderRadius: { sm: 4, md: 8, lg: 12, xl: 16 },
  shadows: {
    light: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      elevation: 1,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 4,
      elevation: 3,
    },
    heavy: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 6,
    },
  },
};

// DARK THEME - Enhanced deep blue palette for low light with better contrast
export const darkTheme: Theme = {
  ...lightTheme, // Start with the same spacing, etc.
  colors: {
    // Keep primary colors bright for visibility
    primary: '#4A9EFF', // Brighter blue for dark theme
    primaryDark: '#2680E8', // Darker blue for pressed states
    primaryMuted: '#1E3A5F', // A muted blue for dark theme backgrounds
    secondary: '#8B95A1', // Lighter gray for better visibility
    
    // Background colors with better depth
    background: '#0D1117', // Very dark blue-gray (GitHub dark inspired)
    surface: '#161B22', // Slightly lighter for cards (better contrast)

    // Text colors with excellent contrast
    text: '#E6EDF3', // Off-white for main text (easier on eyes than pure white)
    textSecondary: '#8B949E', // Medium gray for secondary text

    // UI element colors
    border: '#30363D', // Subtle border that's still visible
    error: '#F85149', // Brighter red for visibility
    success: '#56D364', // Brighter green for visibility
    warning: '#E3B341', // Brighter yellow for visibility
    disabled: '#6E7681', // Medium gray for disabled elements

    // Absolute colors
    white: '#FFFFFF',
    black: '#000000',
  },
  // Enhanced shadows for dark mode
  shadows: {
    light: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.3,
      shadowRadius: 2,
      elevation: 2,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.4,
      shadowRadius: 4,
      elevation: 4,
    },
    heavy: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.5,
      shadowRadius: 8,
      elevation: 8,
    },
  },
};
