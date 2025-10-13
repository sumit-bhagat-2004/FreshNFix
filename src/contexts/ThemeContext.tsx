/**
 * Theme Context
 * This provides theme data to all components in th      console.log('[TH      console.log(`[THEME] Theme preference saved: ${mode}`);ME] Loading saved theme preference...');     c        console      console.log(`[THEME] Theme preference saved: ${mode}`);log('[THEME] No saved theme found, using system default');nsole.log('[THEME] Loading saved theme preference...'); app
 * Uses React 18 patterns for best performance
 */

import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Theme, ThemeMode } from '../types/theme';
import { lightTheme, darkTheme } from '../themes/themes';

// What data the theme context provides
interface ThemeContextType {
  // Current theme object with all colors and styles
  theme: Theme;

  // Current theme mode setting
  themeMode: ThemeMode;

  // Function to change theme mode
  setThemeMode: (mode: ThemeMode) => void;

  // Is current theme dark?
  isDarkMode: boolean;

  // Is system theme detection available?
  isSystemThemeAvailable: boolean;
}

// Create the context (empty at first)
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Key for saving theme preference in AsyncStorage
const THEME_STORAGE_KEY = '@app_theme_mode';

// Props for the ThemeProvider component
interface ThemeProviderProps {
  children: ReactNode;
}

/**
 * ThemeProvider Component
 * Wrap your entire app with this to provide theme support
 */
export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  // Get system theme from device settings
  const systemColorScheme = useColorScheme();

  // Current theme mode state (default to system)
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');

  // Loading state for initial theme load
  const [isLoading, setIsLoading] = useState(true);

  // Load saved theme preference when app starts
  useEffect(() => {
    loadSavedThemeMode();
  }, []);

  // Save theme preference whenever it changes
  useEffect(() => {
    if (!isLoading) {
      saveThemeMode(themeMode);
    }
  }, [themeMode, isLoading]);

  /**
   * Load theme preference from device storage
   */
  const loadSavedThemeMode = async (): Promise<void> => {
    try {
      console.log('ðŸ“± Loading saved theme preference...');
      const savedMode = await AsyncStorage.getItem(THEME_STORAGE_KEY);

      if (savedMode && ['light', 'dark', 'system'].includes(savedMode)) {
        console.log(`[THEME] Found saved theme: ${savedMode}`);
        setThemeModeState(savedMode as ThemeMode);
      } else {
        console.log('â„¹ï¸ No saved theme found, using system default');
      }
    } catch (error) {
      console.error('âŒ Error loading theme preference:', error);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Save theme preference to device storage
   */
  const saveThemeMode = async (mode: ThemeMode): Promise<void> => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
      console.log(`ðŸ’¾ Theme preference saved: ${mode}`);
    } catch (error) {
      console.error('âŒ Error saving theme preference:', error);
    }
  };

  /**
   * Update theme mode with validation
   */
  const setThemeMode = (mode: ThemeMode): void => {
    console.log(`[THEME] Changing theme to: ${mode}`);
    setThemeModeState(mode);
  };

  // Calculate current theme based on mode and system setting
  const currentTheme = useMemo((): Theme => {
    let shouldUseDarkTheme = false;

    switch (themeMode) {
      case 'light':
        shouldUseDarkTheme = false;
        break;
      case 'dark':
        shouldUseDarkTheme = true;
        break;
      case 'system':
        shouldUseDarkTheme = systemColorScheme === 'dark';
        break;
    }

    const selectedTheme = shouldUseDarkTheme ? darkTheme : lightTheme;
    console.log(`[THEME] Using ${shouldUseDarkTheme ? 'dark' : 'light'} theme`);

    return selectedTheme;
  }, [themeMode, systemColorScheme]);

  // Check if current theme is dark
  const isDarkMode = useMemo((): boolean => {
    if (themeMode === 'system') {
      return systemColorScheme === 'dark';
    }
    return themeMode === 'dark';
  }, [themeMode, systemColorScheme]);

  // Check if system theme detection is available
  const isSystemThemeAvailable = useMemo((): boolean => {
    return systemColorScheme !== null;
  }, [systemColorScheme]);

  // Context value object (memoized for performance)
  const contextValue = useMemo(
    (): ThemeContextType => ({
      theme: currentTheme,
      themeMode,
      setThemeMode,
      isDarkMode,
      isSystemThemeAvailable,
    }),
    [currentTheme, themeMode, isDarkMode, isSystemThemeAvailable]
  );

  // Show loading screen while theme is being loaded
  if (isLoading) {
    // You can replace this with a proper loading component later
    return null;
  }

  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
};

/**
 * Hook to use theme in any component
 * Usage: const { theme, isDarkMode } = useTheme()
 */
export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      '[THEME] useTheme must be used within a ThemeProvider. ' +
        'Make sure to wrap your app with <ThemeProvider>...</ThemeProvider>'
    );
  }

  return context;
};

/**
 * Hook to create styles that automatically use theme colors
 * Usage: const styles = useThemedStyles(createStyles)
 */
export const useThemedStyles = <T,>(styleCreator: (theme: Theme) => T): T => {
  const { theme } = useTheme();
  return useMemo(() => styleCreator(theme), [theme, styleCreator]);
};
