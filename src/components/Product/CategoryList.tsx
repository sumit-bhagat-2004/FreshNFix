/**
 * Category List Component
 * Displays product categories in a visually appealing horizontal list with icons.
 */

import React from 'react';
import {
  ScrollView,
  View,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useGetCategoriesQuery } from '../../store/apiSlice'; // Adjust path if needed
import { ProductCategory } from '../../types/product'; // Adjust path if needed
import { Layout, Card, Row, Column } from '../Layout/Layout'; // Adjust path if needed
import { useTheme } from '../../contexts/ThemeContext'; // Adjust path if needed
import { Typography } from '../Typography/Typography'; // Adjust path if needed

const CategoryList: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const { data: categories, isLoading, isError } = useGetCategoriesQuery();

  if (isLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <Typography variant="body2" color="textSecondary">
          Could not load categories.
        </Typography>
      </View>
    );
  }

  const handleCategoryPress = (category: ProductCategory): void => {
    console.log('Pressed category:', category.name);
    // Navigate to CategoryProductsScreen with category details
    // @ts-ignore - Navigation typing issue
    navigation.navigate('CategoryProducts', {
      categoryId: category.id,
      categoryName: category.name,
    });
  };

  return (
    <Layout padding="sm">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollView}
      >
        <Row gap="md">
          {categories?.map(category => (
            <TouchableOpacity
              key={category.id}
              onPress={() => handleCategoryPress(category)}
              style={styles.categoryItem}
            >
              <Column align="center" gap="xs">
                {/* Icon Container - Now individually clickable */}
                <Card
                  style={[
                    styles.iconContainer,
                    { backgroundColor: category.color || theme.colors.surface },
                  ]}
                >
                  <Image
                    source={{ uri: category.icon }}
                    style={styles.iconImage}
                    resizeMode="cover"
                  />
                </Card>

                {/* Category Name - Also clickable */}
                <Typography variant="caption" numberOfLines={1}>
                  {category.name}
                </Typography>
              </Column>
            </TouchableOpacity>
          ))}
        </Row>
      </ScrollView>
    </Layout>
  );
};

const styles = StyleSheet.create({
  loader: {
    height: 90,
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {
    height: 90,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    paddingHorizontal: 8,
  },
  categoryItem: {
    width: 70, // Set a fixed width for each item
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30, // Makes it a circle
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2, // Adds a subtle shadow on Android
    shadowColor: '#000', // Adds a subtle shadow on iOS
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    borderWidth: 0, // Remove any default borders
  },
  iconImage: {
    width: 40,
    height: 40,
    borderRadius: 20, // Make image circular
  },
});

export default CategoryList;
