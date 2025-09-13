/**
 * Responsive Grid System
 * Built on top of react-native-super-grid with our design tokens
 * Automatically adapts to different screen sizes
 */

import React, { useMemo } from 'react'
import { View, ViewStyle, Pressable, useWindowDimensions } from 'react-native'
import { FlatGrid, FlatGridProps } from 'react-native-super-grid'
import { useTheme } from '../../contexts/ThemeContext'
import { Theme } from '../../types/theme'

/**
 * Responsive Grid Component
 * Automatically calculates item size based on screen width
 */
interface ResponsiveGridProps<T> extends Omit<FlatGridProps<T>, 'itemDimension' | 'spacing'> {
  minItemWidth?: number
  maxItemWidth?: number
  spacing?: keyof Theme['spacing'] | number
  aspectRatio?: number
}

export function ResponsiveGrid<T>({
  minItemWidth = 150,
  maxItemWidth = 300,
  spacing = 'md',
  aspectRatio = 1,
  style,
  ...props
}: ResponsiveGridProps<T>) {
  const { theme } = useTheme()
  const { width: screenWidth } = useWindowDimensions()
  
  // Calculate optimal item width based on screen size
  const itemDimension = useMemo(() => {
    const spacingValue = typeof spacing === 'number' ? spacing : theme.spacing[spacing]
    const availableWidth = screenWidth - (spacingValue * 2) // Account for container padding
    
    // Calculate how many items can fit
    const itemsPerRow = Math.floor(availableWidth / minItemWidth)
    const itemWidth = (availableWidth - (spacingValue * (itemsPerRow - 1))) / itemsPerRow
    
    // Clamp to min/max bounds
    return Math.min(Math.max(itemWidth, minItemWidth), maxItemWidth)
  }, [screenWidth, minItemWidth, maxItemWidth, spacing, theme.spacing])
  
  const spacingValue = typeof spacing === 'number' ? spacing : theme.spacing[spacing]
  
  const gridStyle = useMemo((): ViewStyle => ({
    flex: 1, // Ensure the grid takes up available space
  }), [])
  
  return (
    <FlatGrid
      itemDimension={itemDimension}
      spacing={spacingValue}
      style={[gridStyle, style]}
      {...props}
    />
  )
}

/**
 * Grid Item Component
 * Consistent styling for grid items
 */
interface GridItemProps {
  children: React.ReactNode
  backgroundColor?: keyof Theme['colors']
  borderRadius?: keyof Theme['borderRadius']
  padding?: keyof Theme['spacing'] | number
  elevation?: 'none' | 'light' | 'medium' | 'heavy'
  aspectRatio?: number
  style?: ViewStyle
  onPress?: () => void
}

export const GridItem: React.FC<GridItemProps> = ({
  children,
  backgroundColor = 'surface',
  borderRadius = 'md',
  padding = 'md',
  elevation = 'light',
  aspectRatio = 1,
  style,
  onPress,
}) => {
  const { theme } = useTheme()
  
  const itemStyle = useMemo((): ViewStyle => {
    const radiusValue = typeof borderRadius === 'number' 
      ? borderRadius 
      : theme.borderRadius[borderRadius]
    
    const paddingValue = typeof padding === 'number' 
      ? padding 
      : theme.spacing[padding]
    
    return {
      backgroundColor: theme.colors[backgroundColor],
      borderRadius: radiusValue,
      padding: paddingValue,
      aspectRatio,
      ...(elevation !== 'none' && theme.shadows[elevation]),
    }
  }, [theme, backgroundColor, borderRadius, padding, aspectRatio, elevation])
  
  const Wrapper = onPress ? Pressable : View
  
  return (
    <Wrapper style={[itemStyle, style]} onPress={onPress}>
      {children}
    </Wrapper>
  )
}