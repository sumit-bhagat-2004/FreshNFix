/**
 * Typography Type Definitions
 * This defines all text styles available in our design system
 */

import React from 'react';
import { TextStyle, ViewStyle } from 'react-native';
import { Theme } from './theme';

// Available typography variants
export type TypographyVariant = 
  | 'h1'          // Large headings
  | 'h2'          // Section headings  
  | 'h3'          // Subsection headings
  | 'h4'          // Small headings
  | 'h5'          // Tiny headings
  | 'h6'          // Micro headings
  | 'body1'       // Main body text
  | 'body2'       // Secondary body text
  | 'caption'     // Small descriptive text
  | 'overline'    // Uppercase labels
  | 'button'      // Button text
  | 'subtitle1'   // Large subtitles
  | 'subtitle2'   // Small subtitles

// Typography scale interface
export type TypographyScale = {
  [K in TypographyVariant]: TextStyle;
};

// Typography component props
export interface TypographyProps {
  variant: TypographyVariant
  color?: keyof Theme['colors'] | string
  children: React.ReactNode
  style?: TextStyle
  numberOfLines?: number
  ellipsizeMode?: 'head' | 'middle' | 'tail' | 'clip'
  onPress?: () => void
  testID?: string
  
  // Accessibility props
  accessible?: boolean
  accessibilityLabel?: string
  accessibilityHint?: string
  accessibilityRole?: 'text' | 'header' | 'button'
  
  // Text scaling support
  allowFontScaling?: boolean
  maxFontSizeMultiplier?: number
}

// Layout component types
export interface LayoutProps {
  children: React.ReactNode
  padding?: keyof Theme['spacing'] | number
  margin?: keyof Theme['spacing'] | number
  gap?: keyof Theme['spacing'] | number
  direction?: 'row' | 'column'
  align?: 'flex-start' | 'center' | 'flex-end' | 'stretch'
  justify?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly'
  wrap?: 'nowrap' | 'wrap' | 'wrap-reverse'
  style?: ViewStyle
  testID?: string
}