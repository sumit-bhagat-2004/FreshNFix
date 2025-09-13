/**
 * Typography Scale - WCAG 2.1 Compliant
 * This defines all text styles with accessibility in mind
 * Based on Material Design 3 and iOS Human Interface Guidelines
 */

import { TypographyScale } from '../types/typography'

/**
 * Typography scale following modern design principles
 * - Line height is calculated for optimal readability (1.3-1.6 ratio)
 * - Letter spacing follows platform conventions
 * - Font weights are chosen for accessibility and hierarchy
 */
export const typography: TypographyScale = {
  // HEADINGS - For page titles, section headers
  h1: {
    fontSize: 32,              // Large impact text
    fontWeight: '700',         // Bold for maximum hierarchy
    lineHeight: 40,            // 125% ratio for readability
    letterSpacing: -0.5,       // Tight spacing for large text
  },
  
  h2: {
    fontSize: 28,              // Section titles
    fontWeight: '700',         
    lineHeight: 36,            // 128% ratio
    letterSpacing: -0.25,      
  },
  
  h3: {
    fontSize: 24,              // Subsection titles
    fontWeight: '600',         // Semi-bold for good hierarchy
    lineHeight: 32,            // 133% ratio
    letterSpacing: 0,          
  },
  
  h4: {
    fontSize: 20,              // Card titles, smaller headings
    fontWeight: '600',
    lineHeight: 28,            // 140% ratio
    letterSpacing: 0.15,       
  },
  
  h5: {
    fontSize: 18,              // List item titles
    fontWeight: '500',         // Medium weight
    lineHeight: 26,            // 144% ratio
    letterSpacing: 0,
  },
  
  h6: {
    fontSize: 16,              // Small section titles
    fontWeight: '500',
    lineHeight: 24,            // 150% ratio
    letterSpacing: 0.15,
  },
  
  // BODY TEXT - For readable content
  body1: {
    fontSize: 16,              // Main reading text
    fontWeight: '400',         // Regular weight for readability
    lineHeight: 24,            // 150% ratio - optimal for reading
    letterSpacing: 0.15,       
  },
  
  body2: {
    fontSize: 14,              // Secondary text, descriptions
    fontWeight: '400',
    lineHeight: 20,            // 143% ratio
    letterSpacing: 0.25,
  },
  
  // SPECIALIZED TEXT
  subtitle1: {
    fontSize: 16,              // Large subtitles under headings
    fontWeight: '500',         // Slightly heavier than body
    lineHeight: 24,
    letterSpacing: 0.15,
  },
  
  subtitle2: {
    fontSize: 14,              // Small subtitles
    fontWeight: '500',
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  
  caption: {
    fontSize: 12,              // Photo captions, small notes
    fontWeight: '400',
    lineHeight: 16,            // 133% ratio
    letterSpacing: 0.4,        // More spacing for small text
  },
  
  overline: {
    fontSize: 10,              // Uppercase labels, categories
    fontWeight: '500',
    lineHeight: 14,            // 140% ratio
    letterSpacing: 1.5,        // Very wide spacing for small caps
    textTransform: 'uppercase',
  },
  
  button: {
    fontSize: 14,              // Button text
    fontWeight: '500',         // Medium weight for emphasis
    lineHeight: 20,
    letterSpacing: 1.25,       // Wide spacing for buttons
    textTransform: 'uppercase',
  },
}

/**
 * Font scaling configuration for accessibility
 * Respects user's system font size preferences
 */
export const fontScalingConfig = {
  // Allow font scaling up to 200% (WCAG AA requirement)
  maxFontSizeMultiplier: 2.0,
  
  // Minimum scale to prevent text from becoming unreadable
  minFontSizeMultiplier: 0.85,
  
  // Default scaling behavior
  allowFontScaling: true,
}

/**
 * Utility function to get responsive font size
 * Automatically adjusts based on screen size and user preferences
 */
export const getResponsiveFontSize = (baseFontSize: number, screenWidth: number): number => {
  // Scale factor based on screen width
  // Base: iPhone 14 Pro (393px width)
  const baseWidth = 393
  const scaleFactor = screenWidth / baseWidth
  
  // Apply scaling with limits to prevent too small/large text
  const scaledSize = baseFontSize * scaleFactor
  
  // Clamp to reasonable bounds
  return Math.max(
    Math.min(scaledSize, baseFontSize * 1.3), // Max 130% of base size
    baseFontSize * 0.8  // Min 80% of base size
  )
}

/**
 * Line height calculation utility
 * Ensures optimal readability across different font sizes
 */
export const calculateLineHeight = (fontSize: number): number => {
  if (fontSize <= 12) return fontSize * 1.4      // Small text needs more line height
  if (fontSize <= 16) return fontSize * 1.5      // Body text optimal ratio
  if (fontSize <= 24) return fontSize * 1.33     // Headings need less spacing
  return fontSize * 1.25                         // Large headings
}