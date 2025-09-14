/**
 * Navigation Theme Integration
 * Connects React Navigation with our app theme system
 */

import { DefaultTheme, DarkTheme, Theme as NavigationTheme } from '@react-navigation/native';
import { Theme } from '../types/theme';

/**
 * Create React Navigation theme from our app theme
 */
export const createNavigationTheme = (appTheme: Theme, isDark: boolean): NavigationTheme => {
  const baseTheme = isDark ? DarkTheme : DefaultTheme;

  return {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: appTheme.colors.primary,
      background: appTheme.colors.background,
      card: appTheme.colors.surface,
      text: appTheme.colors.text,
      border: appTheme.colors.border,
      notification: appTheme.colors.error,
    },
  };
};
