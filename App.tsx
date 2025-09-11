/**
 * Main App Component with Theme Support
 * This is the root of your app with theme system integrated
 */

import React from 'react'
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  Pressable,
} from 'react-native'

// Import our theme system
import { ThemeProvider, useTheme, useThemedStyles } from './src/contexts/ThemeContext'
import { Theme } from './src/types/theme'

/**
 * Main App Content Component
 * This component can access the theme because it's wrapped by ThemeProvider
 */
const AppContent: React.FC = () => {
  // Get theme data and functions
  const { theme, themeMode, setThemeMode, isDarkMode, isSystemThemeAvailable } = useTheme()
  
  // Create styles that automatically use theme colors
  const styles = useThemedStyles(createStyles)
  
  /**
   * Handle theme toggle button press
   */
  const handleThemeToggle = (): void => {
    if (themeMode === 'light') {
      setThemeMode('dark')
    } else if (themeMode === 'dark') {
      if (isSystemThemeAvailable) {
        setThemeMode('system')
      } else {
        setThemeMode('light')
      }
    } else { // system
      setThemeMode('light')
    }
  }
  
  /**
   * Get current theme description for display
   */
  const getThemeDescription = (): string => {
    switch (themeMode) {
      case 'light':
        return 'Light Mode ☀️'
      case 'dark':
        return 'Dark Mode 🌙'
      case 'system':
        return `System Mode 📱 (${isDarkMode ? 'Dark' : 'Light'})`
      default:
        return 'Unknown'
    }
  }
  
  return (
    <>
      {/* Status bar with theme-appropriate style */}
      <StatusBar
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />
      
      <SafeAreaView style={styles.container}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          style={styles.scrollView}
        >
          <View style={styles.content}>
            
            {/* Welcome Header */}
            <Text style={styles.title}>
              🎨 Theme System Demo
            </Text>
            
            <Text style={styles.subtitle}>
              Your theme system is working! Try the button below to switch themes.
            </Text>
            
            {/* Current Theme Display */}
            <View style={styles.themeCard}>
              <Text style={styles.cardTitle}>Current Theme</Text>
              <Text style={styles.cardDescription}>
                {getThemeDescription()}
              </Text>
            </View>
            
            {/* Theme Toggle Button */}
            <Pressable
              style={({ pressed }) => [
                styles.toggleButton,
                pressed && styles.toggleButtonPressed,
              ]}
              onPress={handleThemeToggle}
            >
              <Text style={styles.toggleButtonText}>
                Toggle Theme
              </Text>
            </Pressable>
            
            {/* Color Palette Preview */}
            <View style={styles.colorPalette}>
              <Text style={styles.cardTitle}>Color Palette</Text>
              
              {/* Primary Colors */}
              <View style={styles.colorRow}>
                <View style={[styles.colorSwatch, { backgroundColor: theme.colors.primary }]} />
                <Text style={styles.colorLabel}>Primary</Text>
              </View>
              
              <View style={styles.colorRow}>
                <View style={[styles.colorSwatch, { backgroundColor: theme.colors.secondary }]} />
                <Text style={styles.colorLabel}>Secondary</Text>
              </View>
              
              <View style={styles.colorRow}>
                <View style={[styles.colorSwatch, { backgroundColor: theme.colors.surface }]} />
                <Text style={styles.colorLabel}>Surface</Text>
              </View>
              
              <View style={styles.colorRow}>
                <View style={[styles.colorSwatch, { backgroundColor: theme.colors.error }]} />
                <Text style={styles.colorLabel}>Error</Text>
              </View>
              
              <View style={styles.colorRow}>
                <View style={[styles.colorSwatch, { backgroundColor: theme.colors.success }]} />
                <Text style={styles.colorLabel}>Success</Text>
              </View>
            </View>
            
            {/* System Info */}
            <View style={styles.infoCard}>
              <Text style={styles.cardTitle}>System Information</Text>
              <Text style={styles.infoText}>
                System Theme Available: {isSystemThemeAvailable ? '✅ Yes' : '❌ No'}
              </Text>
              <Text style={styles.infoText}>
                Current System Theme: {isDarkMode ? 'Dark' : 'Light'}
              </Text>
              <Text style={styles.infoText}>
                Selected Mode: {themeMode}
              </Text>
            </View>
            
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  )
}

/**
 * Create styles function that uses theme colors
 * This function receives the current theme and returns styled objects
 */
const createStyles = (theme: Theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.lg,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
  subtitle: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.xl,
    lineHeight: 24,
  },
  themeCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.light,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  cardDescription: {
    fontSize: 16,
    color: theme.colors.textSecondary,
  },
  toggleButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.xl,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
    ...theme.shadows.medium,
  },
  toggleButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  toggleButtonText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  colorPalette: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.light,
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  colorSwatch: {
    width: 32,
    height: 32,
    borderRadius: theme.borderRadius.sm,
    marginRight: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  colorLabel: {
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: '500',
  },
  infoCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    ...theme.shadows.light,
  },
  infoText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
})

/**
 * Root App Component
 * This wraps the entire app with ThemeProvider
 */
const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  )
}

export default App