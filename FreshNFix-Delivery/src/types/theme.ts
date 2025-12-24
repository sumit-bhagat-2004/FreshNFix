/**
 * Theme Type Definitions
 * This file defines what colors and properties our themes can have
 */

// What theme modes are available
export type ThemeMode = 'light' | 'dark' | 'system';

// What colors every theme must have
export interface Theme {
  // Basic colors
  colors: {
    primary: string; // Main app color (buttons, links)
    primaryDark: string; // Darker version of primary
    primaryMuted: string; // Muted version of primary for backgrounds
    secondary: string; // Secondary accent color
    background: string; // Main background color
    surface: string; // Card/container backgrounds
    text: string; // Primary text color
    textSecondary: string; // Less important text
    border: string; // Lines and borders
    error: string; // Error messages
    success: string; // Success messages
    warning: string; // Warning messages
    disabled: string; // Disabled elements
    white: string; // Pure white
    black: string; // Pure black
  };

  // Spacing system (margins, padding)
  spacing: {
    xs: number; // 4px - Very small
    sm: number; // 8px - Small
    md: number; // 16px - Medium (most common)
    lg: number; // 24px - Large
    xl: number; // 32px - Extra large
    xxl: number; // 48px - Extra extra large
  };

  // Corner roundness
  borderRadius: {
    sm: number; // 4px - Slightly rounded
    md: number; // 8px - Medium rounded
    lg: number; // 12px - Very rounded
    xl: number; // 16px - Extra rounded
  };

  // Drop shadows (for cards, buttons)
  shadows: {
    light: {
      shadowColor: string;
      shadowOffset: { width: number; height: number };
      shadowOpacity: number;
      shadowRadius: number;
      elevation: number; // Android shadow
    };
    medium: {
      shadowColor: string;
      shadowOffset: { width: number; height: number };
      shadowOpacity: number;
      shadowRadius: number;
      elevation: number;
    };
    heavy: {
      shadowColor: string;
      shadowOffset: { width: number; height: number };
      shadowOpacity: number;
      shadowRadius: number;
      elevation: number;
    };
  };
}
