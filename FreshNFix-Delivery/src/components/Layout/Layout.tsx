/**
 * Layout Components with Yoga 3.0 Optimization
 * These components leverage React Native 0.74's improved layout engine
 * for predictable and performant layouts
 */

import React, { useMemo } from 'react';
import { View, ViewStyle, ViewProps, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { LayoutProps } from '../../types/typography';
import { Theme } from '../../types/theme';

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
  const { theme } = useTheme();

  // Create optimized layout style using Yoga 3.0 features
  const layoutStyle = useMemo((): ViewStyle => {
    const computedStyle: ViewStyle = {
      // Flexbox properties (Yoga 3.0 optimized)
      flexDirection: direction,
      alignItems: align,
      justifyContent: justify,
      flexWrap: wrap,
    };

    // Apply spacing using theme values or numbers
    if (padding !== undefined) {
      const paddingValue = typeof padding === 'number' ? padding : theme.spacing[padding];
      computedStyle.padding = paddingValue;
    }

    if (margin !== undefined) {
      const marginValue = typeof margin === 'number' ? margin : theme.spacing[margin];
      computedStyle.margin = marginValue;
    }

    // Yoga 3.0 improved gap support
    if (gap !== undefined) {
      const gapValue = typeof gap === 'number' ? gap : theme.spacing[gap];
      computedStyle.gap = gapValue;
    }

    return computedStyle;
  }, [padding, margin, gap, direction, align, justify, wrap, theme.spacing]);

  return (
    <View style={[layoutStyle, style]} testID={testID} {...props}>
      {children}
    </View>
  );
};

/**
 * Row Layout - Horizontal arrangement
 */
export const Row: React.FC<Omit<LayoutProps, 'direction'>> = props => (
  <Layout direction="row" {...props} />
);

/**
 * Column Layout - Vertical arrangement (default)
 */
export const Column: React.FC<Omit<LayoutProps, 'direction'>> = props => (
  <Layout direction="column" {...props} />
);

/**
 * Center Layout - Centers content both horizontally and vertically
 */
export const Center: React.FC<Omit<LayoutProps, 'align' | 'justify'>> = props => (
  <Layout align="center" justify="center" {...props} />
);

/**
 * Spacer Component - Creates flexible or fixed space
 * Useful for pushing elements apart in flex layouts
 */
interface SpacerProps {
  size?: keyof Theme['spacing'] | number;
  direction?: 'horizontal' | 'vertical';
  flex?: number;
}

export const Spacer: React.FC<SpacerProps> = ({ size, direction = 'vertical', flex }) => {
  const { theme } = useTheme();

  const spacerStyle = useMemo((): ViewStyle => {
    if (flex) {
      return { flex };
    }

    if (size !== undefined) {
      const spacerSize = typeof size === 'number' ? size : theme.spacing[size];
      return {
        width: direction === 'horizontal' ? spacerSize : undefined,
        height: direction === 'vertical' ? spacerSize : undefined,
      };
    }

    return {};
  }, [size, direction, flex, theme.spacing]);

  return <View style={spacerStyle} />;
};

/**
 * Card Component - Content container with elevation
 * Uses theme shadows and border radius for consistent appearance
 */
interface CardProps extends Omit<LayoutProps, 'style'> {
  elevation?: 'none' | 'light' | 'medium' | 'heavy';
  backgroundColor?: keyof Theme['colors'];
  borderRadius?: keyof Theme['borderRadius'] | number;
  style?: ViewStyle | ViewStyle[];
  onPress?: () => void;
  marginHorizontal?: keyof Theme['spacing'] | number;
  marginBottom?: keyof Theme['spacing'] | number;
}

export const Card: React.FC<CardProps> = ({
  children,
  elevation = 'light',
  backgroundColor = 'surface',
  borderRadius = 'md',
  style,
  padding = 'md',
  onPress,
  marginHorizontal,
  marginBottom,
  direction,
  align,
  justify,
  gap,
  wrap,
  ...props
}) => {
  const { theme } = useTheme();

  const cardStyle = useMemo((): ViewStyle => {
    const radiusValue =
      typeof borderRadius === 'number' ? borderRadius : theme.borderRadius[borderRadius];

    return {
      backgroundColor: theme.colors[backgroundColor],
      borderRadius: radiusValue,
      ...(elevation !== 'none' && theme.shadows[elevation]),
      marginHorizontal: marginHorizontal
        ? typeof marginHorizontal === 'number'
          ? marginHorizontal
          : theme.spacing[marginHorizontal]
        : undefined,
      marginBottom: marginBottom
        ? typeof marginBottom === 'number'
          ? marginBottom
          : theme.spacing[marginBottom]
        : undefined,
    };
  }, [theme, backgroundColor, borderRadius, elevation, marginHorizontal, marginBottom]);

  const Wrapper = onPress ? Pressable : View;

  const layoutProps = {
    padding,
    ...(direction && { direction }),
    ...(align && { align }),
    ...(justify && { justify }),
    ...(gap && { gap }),
    ...(wrap && { wrap }),
  };

  return (
    <Wrapper style={[cardStyle, style]} onPress={onPress}>
      <Layout {...layoutProps} {...props}>
        {children}
      </Layout>
    </Wrapper>
  );
};

/**
 * Divider Component - Visual separator
 */
interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  thickness?: number;
  color?: keyof Theme['colors'];
  length?: number | string;
  style?: ViewStyle;
}

export const Divider: React.FC<DividerProps> = ({
  orientation = 'horizontal',
  thickness = 1,
  color = 'border',
  length = '100%',
  style,
}) => {
  const { theme } = useTheme();

  const dividerStyle = useMemo(
    (): ViewStyle => ({
      backgroundColor: theme.colors[color],
      width: orientation === 'horizontal' ? (length as any) : thickness,
      height: orientation === 'vertical' ? (length as any) : thickness,
    }),
    [theme.colors, color, orientation, thickness, length]
  );

  return <View style={[dividerStyle, style]} />;
};

/**
 * Safe area wrapper that respects device safe areas
 * Important for devices with notches, rounded corners, etc.
 */
interface SafeLayoutProps extends LayoutProps {
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
}

export const SafeLayout: React.FC<SafeLayoutProps> = ({
  edges = ['top', 'bottom'],
  children,
  style,
  ...props
}) => {
  const { theme } = useTheme();

  const safeStyle = useMemo(
    (): ViewStyle => ({
      flex: 1,
      backgroundColor: theme.colors.background,
    }),
    [theme.colors.background]
  );

  return (
    <SafeAreaView style={[safeStyle, style]} edges={edges} {...props}>
      {children}
    </SafeAreaView>
  );
};

/**
 * Box Component - Flexible container with theme support
 * Similar to Layout but with additional styling props
 */
interface BoxProps extends ViewProps {
  flexDirection?: 'row' | 'column';
  alignItems?: 'center' | 'stretch' | 'flex-start' | 'flex-end';
  justifyContent?:
    | 'center'
    | 'flex-start'
    | 'flex-end'
    | 'space-between'
    | 'space-around'
    | 'space-evenly';
  backgroundColor?: keyof Theme['colors'];
  borderRadius?: keyof Theme['borderRadius'] | number;
  paddingHorizontal?: keyof Theme['spacing'] | number;
  paddingVertical?: keyof Theme['spacing'] | number;
  paddingTop?: keyof Theme['spacing'] | number;
  marginVertical?: keyof Theme['spacing'] | number;
  marginLeft?: keyof Theme['spacing'] | number;
  flex?: number;
  style?: ViewStyle;
}

export const Box: React.FC<BoxProps> = ({
  flexDirection = 'column',
  alignItems = 'stretch',
  justifyContent,
  backgroundColor,
  borderRadius,
  paddingHorizontal,
  paddingVertical,
  paddingTop,
  marginVertical,
  marginLeft,
  flex,
  style,
  children,
  ...props
}) => {
  const { theme } = useTheme();

  const boxStyle = useMemo(
    (): ViewStyle => ({
      flexDirection,
      alignItems,
      justifyContent,
      backgroundColor: backgroundColor ? theme.colors[backgroundColor] : undefined,
      borderRadius: borderRadius
        ? typeof borderRadius === 'number'
          ? borderRadius
          : theme.borderRadius[borderRadius]
        : undefined,
      paddingHorizontal: paddingHorizontal
        ? typeof paddingHorizontal === 'number'
          ? paddingHorizontal
          : theme.spacing[paddingHorizontal]
        : undefined,
      paddingVertical: paddingVertical
        ? typeof paddingVertical === 'number'
          ? paddingVertical
          : theme.spacing[paddingVertical]
        : undefined,
      paddingTop: paddingTop
        ? typeof paddingTop === 'number'
          ? paddingTop
          : theme.spacing[paddingTop]
        : undefined,
      marginVertical: marginVertical
        ? typeof marginVertical === 'number'
          ? marginVertical
          : theme.spacing[marginVertical]
        : undefined,
      marginLeft: marginLeft
        ? typeof marginLeft === 'number'
          ? marginLeft
          : theme.spacing[marginLeft]
        : undefined,
      flex,
    }),
    [
      flexDirection,
      alignItems,
      justifyContent,
      backgroundColor,
      borderRadius,
      paddingHorizontal,
      paddingVertical,
      paddingTop,
      marginVertical,
      marginLeft,
      flex,
      theme,
    ]
  );

  return (
    <View style={[boxStyle, style]} {...props}>
      {children}
    </View>
  );
};
