/**
 * Layout Components with Yoga 3.0 Optimization
 * These components leverage React Native 0.74's improved layout engine
 * for predictable and performant layouts
 */

import React, { useMemo } from 'react'
import { View, ViewStyle, Pressable } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTheme } from '../../contexts/ThemeContext'
import { LayoutProps } from '../../types/typography'
import { Theme } from '../../types/theme'

/**
 * Main Layout Component
 * Provides consistent spacing and layout patterns
 * Optimized for Yoga 3.0's improved flexbox implementation
 */
export const Layout: React.FC<LayoutProps> = ({
  children,
  padding,
  margin,
  gap,
  direction = 'column',
  align = 'stretch',
  justify = 'flex-start',
  wrap = 'nowrap',
  style,
  testID,
  ...props
}) => {
  const { theme } = useTheme()
  
  // Create optimized layout style using Yoga 3.0 features
  const layoutStyle = useMemo((): ViewStyle => {
    const computedStyle: ViewStyle = {
      // Flexbox properties (Yoga 3.0 optimized)
      flexDirection: direction,
      alignItems: align,
      justifyContent: justify,
      flexWrap: wrap,
    }
    
    // Apply spacing using theme values or numbers
    if (padding !== undefined) {
      const paddingValue = typeof padding === 'number' ? padding : theme.spacing[padding]
      computedStyle.padding = paddingValue
    }
    
    if (margin !== undefined) {
      const marginValue = typeof margin === 'number' ? margin : theme.spacing[margin]
      computedStyle.margin = marginValue
    }
    
    // Yoga 3.0 improved gap support
    if (gap !== undefined) {
      const gapValue = typeof gap === 'number' ? gap : theme.spacing[gap]
      computedStyle.gap = gapValue
    }
    
    return computedStyle
  }, [padding, margin, gap, direction, align, justify, wrap, theme.spacing])
  
  return (
    <View 
      style={[layoutStyle, style]} 
      testID={testID}
      {...props}
    >
      {children}
    </View>
  )
}

/**
 * Row Layout - Horizontal arrangement
 */
export const Row: React.FC<Omit<LayoutProps, 'direction'>> = (props) => (
  <Layout direction="row" {...props} />
)

/**
 * Column Layout - Vertical arrangement (default)
 */
export const Column: React.FC<Omit<LayoutProps, 'direction'>> = (props) => (
  <Layout direction="column" {...props} />
)

/**
 * Center Layout - Centers content both horizontally and vertically
 */
export const Center: React.FC<Omit<LayoutProps, 'align' | 'justify'>> = (props) => (
  <Layout align="center" justify="center" {...props} />
)

/**
 * Spacer Component - Creates flexible or fixed space
 * Useful for pushing elements apart in flex layouts
 */
interface SpacerProps {
  size?: keyof Theme['spacing'] | number
  direction?: 'horizontal' | 'vertical'
  flex?: number
}

export const Spacer: React.FC<SpacerProps> = ({ 
  size, 
  direction = 'vertical',
  flex
}) => {
  const { theme } = useTheme()
  
  const spacerStyle = useMemo((): ViewStyle => {
    if (flex) {
      return { flex }
    }
    
    if (size !== undefined) {
      const spacerSize = typeof size === 'number' ? size : theme.spacing[size]
      return {
        width: direction === 'horizontal' ? spacerSize : undefined,
        height: direction === 'vertical' ? spacerSize : undefined,
      }
    }
    
    return {}
  }, [size, direction, flex, theme.spacing])
  
  return <View style={spacerStyle} />
}

/**
 * Card Component - Content container with elevation
 * Uses theme shadows and border radius for consistent appearance
 */
interface CardProps extends Omit<LayoutProps, 'style'> {
  elevation?: 'none' | 'light' | 'medium' | 'heavy'
  backgroundColor?: keyof Theme['colors']
  borderRadius?: keyof Theme['borderRadius'] | number
  style?: ViewStyle
  onPress?: () => void;
}

export const Card: React.FC<CardProps> = ({
  children,
  elevation = 'light',
  backgroundColor = 'surface',
  borderRadius = 'md',
  style,
  padding = 'md',
  onPress,
  ...props
}) => {
  const { theme } = useTheme()
  
  const cardStyle = useMemo((): ViewStyle => {
    const radiusValue = typeof borderRadius === 'number' 
      ? borderRadius 
      : theme.borderRadius[borderRadius]
    
    return {
      backgroundColor: theme.colors[backgroundColor],
      borderRadius: radiusValue,
      ...(elevation !== 'none' && theme.shadows[elevation]),
    }
  }, [theme, backgroundColor, borderRadius, elevation])
  
  const Wrapper = onPress ? Pressable : View;

  return (
    <Wrapper 
      style={[cardStyle, style]} 
      onPress={onPress}
    >
      <Layout 
        padding={padding}
        {...props}
      >
        {children}
      </Layout>
    </Wrapper>
  )
}

/**
 * Divider Component - Visual separator
 */
interface DividerProps {
  orientation?: 'horizontal' | 'vertical'
  thickness?: number
  color?: keyof Theme['colors']
  length?: number | string
  style?: ViewStyle
}

export const Divider: React.FC<DividerProps> = ({
  orientation = 'horizontal',
  thickness = 1,
  color = 'border',
  length = '100%',
  style,
}) => {
  const { theme } = useTheme()
  
  const dividerStyle = useMemo((): ViewStyle => ({
    backgroundColor: theme.colors[color],
    width: orientation === 'horizontal' ? (length as any) : thickness,
    height: orientation === 'vertical' ? (length as any) : thickness,
  }), [theme.colors, color, orientation, thickness, length])
  
  return <View style={[dividerStyle, style]} />
}

/**
 * Safe area wrapper that respects device safe areas
 * Important for devices with notches, rounded corners, etc.
 */
interface SafeLayoutProps extends LayoutProps {
  edges?: ('top' | 'bottom' | 'left' | 'right')[]
}

export const SafeLayout: React.FC<SafeLayoutProps> = ({
  edges = ['top', 'bottom'],
  style,
  ...props
}) => {
  const { theme } = useTheme()
  
  const safeStyle = useMemo((): ViewStyle => ({
    flex: 1,
    backgroundColor: theme.colors.background,
  }), [theme.colors.background])

  // In a real app, you'd use the SafeAreaView component from react-native-safe-area-context
  // for more granular control. For this guide, we'll keep it simple.
  
  return (
    <SafeAreaView style={[safeStyle, style]}>
      <Layout {...props} />
    </SafeAreaView>
  )
}