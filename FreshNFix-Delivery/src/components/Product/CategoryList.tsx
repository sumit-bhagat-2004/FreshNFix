/**
 * Category List Component
 * Displays product categories in a classy horizontal scrollable list
 * with elegant cards, smooth shadows, and selection indicators
 */

import React, { useState } from 'react';
import {
  ScrollView,
  View,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useGetCategoriesQuery } from '../../store/apiSlice';
import { ProductCategory } from '../../types/product';
import { useTheme } from '../../contexts/ThemeContext';
import { Typography } from '../Typography/Typography';
import Icon from 'react-native-vector-icons/Feather';

interface CategoryListProps {
  onCategorySelect?: (categoryId: string | null) => void;
  selectedCategoryId?: string | null;
}

const CategoryList: React.FC<CategoryListProps> = ({ onCategorySelect, selectedCategoryId }) => {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const { data: categories, isLoading, isError } = useGetCategoriesQuery();
  const [internalSelectedCategory, setInternalSelectedCategory] = useState<string | null>('all');
  
  // Use controlled or uncontrolled state
  const selectedCategory = selectedCategoryId !== undefined ? selectedCategoryId : internalSelectedCategory;

  if (isLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator color={theme.colors.primary} size="small" />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <Typography variant="caption" color="error">
          Could not load categories
        </Typography>
      </View>
    );
  }

  const handleCategoryPress = (categoryId: string | null): void => {
    // Update internal state if not controlled
    if (selectedCategoryId === undefined) {
      setInternalSelectedCategory(categoryId);
    }
    
    // Call parent callback if provided (for filtering on home screen)
    if (onCategorySelect) {
      onCategorySelect(categoryId);
    }
  };

  const handleCategoryLongPress = (category: ProductCategory): void => {
    // Navigate to separate CategoryProducts screen on long press
    // @ts-ignore
    navigation.navigate('CategoryProducts', {
      categoryId: category.id,
      categoryName: category.name,
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        decelerationRate="fast"
      >
        {/* All Products Category */}
        <TouchableOpacity
          onPress={() => handleCategoryPress('all')}
          activeOpacity={0.7}
          style={[styles.categoryCard, { marginLeft: theme.spacing.md }]}
        >
          <View
            style={[
              styles.cardContainer,
              {
                backgroundColor: theme.colors.surface,
                borderRadius: theme.borderRadius.lg,
                borderWidth: selectedCategory === 'all' ? 2 : 1,
                borderColor: selectedCategory === 'all' ? theme.colors.primary : theme.colors.border,
                ...theme.shadows.light,
              },
            ]}
          >
            {/* Image Container */}
            <View
              style={[
                styles.imageContainer,
                {
                  backgroundColor: theme.colors.primary + '20',
                  borderRadius: theme.borderRadius.md,
                },
              ]}
            >
              <Icon 
                name="grid" 
                size={40} 
                color={theme.colors.primary} 
              />
              
              {/* Selection Indicator */}
              {selectedCategory === 'all' && (
                <View
                  style={[
                    styles.selectionBadge,
                    {
                      backgroundColor: theme.colors.primary,
                      borderRadius: 12,
                    },
                  ]}
                >
                  <Icon name="check" size={14} color={theme.colors.white} />
                </View>
              )}
            </View>

            {/* Category Name */}
            <View style={styles.textContainer}>
              <Typography
                variant="caption"
                numberOfLines={1}
                style={[
                  styles.categoryName,
                  { color: selectedCategory === 'all' ? theme.colors.primary : theme.colors.text },
                ]}
              >
                All Products
              </Typography>
            </View>
          </View>
        </TouchableOpacity>

        {categories?.map(category => {
          const isSelected = selectedCategory === category.id;
          
          return (
            <TouchableOpacity
              key={category.id}
              onPress={() => handleCategoryPress(category.id)}
              onLongPress={() => handleCategoryLongPress(category)}
              activeOpacity={0.7}
              style={styles.categoryCard}
            >
              <View
                style={[
                  styles.cardContainer,
                  {
                    backgroundColor: theme.colors.surface,
                    borderRadius: theme.borderRadius.lg,
                    borderWidth: isSelected ? 2 : 1,
                    borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                    ...theme.shadows.light,
                  },
                ]}
              >
                {/* Image Container */}
                <View
                  style={[
                    styles.imageContainer,
                    {
                      backgroundColor: category.color || theme.colors.primaryMuted,
                      borderRadius: theme.borderRadius.md,
                    },
                  ]}
                >
                  <Image
                    source={{ uri: category.icon }}
                    style={styles.categoryImage}
                    resizeMode="cover"
                  />
                  
                  {/* Selection Indicator */}
                  {isSelected && (
                    <View
                      style={[
                        styles.selectionBadge,
                        {
                          backgroundColor: theme.colors.primary,
                          borderRadius: 12,
                        },
                      ]}
                    >
                      <Icon name="check" size={14} color={theme.colors.white} />
                    </View>
                  )}
                </View>

                {/* Category Name */}
                <View style={styles.textContainer}>
                  <Typography
                    variant="caption"
                    numberOfLines={1}
                    style={[
                      styles.categoryName,
                      { color: isSelected ? theme.colors.primary : theme.colors.text },
                    ]}
                  >
                    {category.name}
                  </Typography>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  loader: {
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingRight: 16,
    paddingVertical: 4,
  },
  categoryCard: {
    marginRight: 12,
  },
  cardContainer: {
    width: 100,
    padding: 12,
    alignItems: 'center',
  },
  imageContainer: {
    width: 70,
    height: 70,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  categoryImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  selectionBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  textContainer: {
    marginTop: 8,
    alignItems: 'center',
    width: '100%',
  },
  categoryName: {
    fontWeight: '600',
    textAlign: 'center',
    fontSize: 12,
  },
  productCount: {
    fontSize: 10,
    marginTop: 2,
  },
});

export default CategoryList;
