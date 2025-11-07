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

// DARK THEME - A deep blue palette for low light
export const darkTheme: Theme = {
  ...lightTheme, // Start with the same spacing, etc.
  colors: {
    ...lightTheme.colors, // Keep the same primary, error, success colors
    primaryMuted: '#1E3A5F', // A muted blue for dark theme backgrounds

    // Override background colors for a deep blue dark mode
    background: '#0B132B', // A very dark navy blue
    surface: '#1C2541', // A slightly lighter navy/gray for cards

    // Override text colors for high contrast
    text: '#FFFFFF', // Pure white for main text
    textSecondary: '#A9B4C2', // A light blue-gray for secondary text

    // Override UI colors
    border: '#3A506B', // A muted blue-gray for borders
  },
};
