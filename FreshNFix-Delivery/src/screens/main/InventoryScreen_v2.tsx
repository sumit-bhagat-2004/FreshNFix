/**
 * Complete Inventory Management Screen
 * Manages Products, Categories, and Restaurants with full CRUD operations
 */

import React, { useState } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  FlatList,
  View,
  TextInput,
  Image,
  Platform,
} from 'react-native';
import { Typography } from '../../components/Typography/Typography';
import { useTheme } from '../../contexts/ThemeContext';
import { useGetProductsQuery, useGetCategoriesQuery, useGetRestaurantsQuery } from '../../store/apiSlice';
import { Product, ProductCategory } from '../../types/product';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AdminProductCard } from '../../components/Product';
import InventoryService from '../../services/InventoryService';
import { SafeLayout, Box, Row, Column, Card } from '../../components/Layout/Layout';
import { GroceryLoader } from '../../components/Loading/LoadingComponents';
import SearchInput from '../../components/Search/SearchInput';
import FastImage from 'react-native-fast-image';
import { launchImageLibrary } from 'react-native-image-picker';

type TabType = 'products' | 'categories' | 'restaurants';

interface Restaurant {
  id: string;
  name: string;
  description?: string;
  address?: any;
  phone?: string;
  email?: string;
  image?: string;
  logo?: string;
  rating?: number;
  cuisineTypes?: string[];
  isActive?: boolean;
  deliveryTime?: string;
  minimumOrder?: number;
}

export const InventoryScreen: React.FC = () => {
  const { theme } = useTheme();
  const { data: productsData, isLoading: productsLoading, refetch: refetchProducts } = useGetProductsQuery({ userId: null });
  const { data: categoriesData, isLoading: categoriesLoading, refetch: refetchCategories } = useGetCategoriesQuery();
  const { data: restaurantsData, isLoading: restaurantsLoading, refetch: refetchRestaurants } = useGetRestaurantsQuery();

  const [activeTab, setActiveTab] = useState<TabType>('products');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  const products = (productsData as any)?.products || productsData || [];
  const categories = (categoriesData as any)?.categories || categoriesData || [];
  const restaurants = (restaurantsData as any)?.restaurants || restaurantsData || [];

  const isLoading = productsLoading || categoriesLoading || restaurantsLoading;

  // Filter logic
  const filteredProducts = products.filter((product: Product) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      product.name.toLowerCase().includes(query) ||
      product.description?.toLowerCase().includes(query) ||
      product.category?.name.toLowerCase().includes(query) ||
      product.restaurant?.name.toLowerCase().includes(query)
    );
  });

  const filteredCategories = categories.filter((category: ProductCategory) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return category.name.toLowerCase().includes(query) || category.description?.toLowerCase().includes(query);
  });

  const filteredRestaurants = restaurants.filter((restaurant: Restaurant) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return restaurant.name.toLowerCase().includes(query) || restaurant.description?.toLowerCase().includes(query);
  });

  const handleAdd = (): void => {
    setEditingItem(null);
    setShowAddModal(true);
  };

  const handleEdit = (item: any): void => {
    setEditingItem(item);
    setShowAddModal(true);
  };

  const handleDelete = async (type: TabType, id: string): Promise<void> => {
    const typeName = type === 'products' ? 'Product' : type === 'categories' ? 'Category' : 'Restaurant';
    
    Alert.alert(
      `Delete ${typeName}`,
      `Are you sure you want to delete this ${typeName.toLowerCase()}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async (): Promise<void> => {
            try {
              if (type === 'products') {
                await InventoryService.deleteProduct(id);
                refetchProducts();
              } else if (type === 'categories') {
                await InventoryService.deleteCategory(id);
                refetchCategories();
              } else {
                await InventoryService.deleteRestaurant(id);
                refetchRestaurants();
              }
              Alert.alert('Success', `${typeName} deleted successfully`);
            } catch (err: any) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  };

  const handleVoiceResult = (result: string): void => {
    setSearchQuery(result);
  };

  const handleBarcodeResult = (result: string): void => {
    setSearchQuery(result);
  };

  if (isLoading) {
    return (
      <SafeLayout edges={['top', 'bottom']}>
        <Box flex={1} justifyContent="center" alignItems="center">
          <GroceryLoader size={80} message="Loading inventory..." centered />
        </Box>
      </SafeLayout>
    );
  }

  const renderProductItem = ({ item }: { item: Product }) => (
    <AdminProductCard
      product={item}
      onEdit={() => handleEdit(item)}
      onDelete={() => handleDelete('products', item.id)}
    />
  );

  const renderCategoryItem = ({ item }: { item: ProductCategory }) => (
    <Card
      style={[styles.gridItem, { backgroundColor: theme.colors.surface }]}
      onPress={() => handleEdit(item)}
    >
      <FastImage
        source={{ uri: item.image || 'https://via.placeholder.com/150' }}
        style={styles.categoryImage}
        resizeMode={FastImage.resizeMode.cover}
      />
      <Box padding={12}>
        <Typography variant="h6" numberOfLines={1}>{item.name}</Typography>
        <Typography variant="caption" color="textSecondary" numberOfLines={2}>
          {item.description || 'No description'}
        </Typography>
        <Row marginTop={8} justifyContent="space-between" alignItems="center">
          <Typography variant="caption" color="primary">
            {item.productCount || 0} products
          </Typography>
          <Row gap={8}>
            <TouchableOpacity onPress={() => handleEdit(item)}>
              <Icon name="pencil" size={20} color={theme.colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete('categories', item.id)}>
              <Icon name="delete" size={20} color={theme.colors.error} />
            </TouchableOpacity>
          </Row>
        </Row>
      </Box>
    </Card>
  );

  const renderRestaurantItem = ({ item }: { item: Restaurant }) => (
    <Card
      style={[styles.gridItem, { backgroundColor: theme.colors.surface }]}
      onPress={() => handleEdit(item)}
    >
      <FastImage
        source={{ uri: item.image || item.logo || 'https://via.placeholder.com/150' }}
        style={styles.restaurantImage}
        resizeMode={FastImage.resizeMode.cover}
      />
      <Box padding={12}>
        <Typography variant="h6" numberOfLines={1}>{item.name}</Typography>
        <Typography variant="caption" color="textSecondary" numberOfLines={2}>
          {item.description || 'No description'}
        </Typography>
        <Row marginTop={8} justifyContent="space-between" alignItems="center">
          <Row gap={4} alignItems="center">
            <Icon name="star" size={14} color="#FFB800" />
            <Typography variant="caption">{item.rating?.toFixed(1) || 'N/A'}</Typography>
          </Row>
          <Row gap={8}>
            <TouchableOpacity onPress={() => handleEdit(item)}>
              <Icon name="pencil" size={20} color={theme.colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete('restaurants', item.id)}>
              <Icon name="delete" size={20} color={theme.colors.error} />
            </TouchableOpacity>
          </Row>
        </Row>
      </Box>
    </Card>
  );

  return (
    <SafeLayout edges={['top', 'bottom']}>
      {/* Header */}
      <Box
        style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomWidth: 1, borderBottomColor: theme.colors.border }]}
        padding={16}
      >
        <Row alignItems="center" justifyContent="space-between" marginBottom={16}>
          <Column>
            <Typography variant="h4">Inventory</Typography>
            <Typography variant="body2" color="textSecondary">
              {activeTab === 'products'
                ? `${filteredProducts.length} products`
                : activeTab === 'categories'
                ? `${filteredCategories.length} categories`
                : `${filteredRestaurants.length} restaurants`}
            </Typography>
          </Column>
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
            onPress={handleAdd}
          >
            <Icon name="plus" size={24} color="#fff" />
          </TouchableOpacity>
        </Row>

        {/* Search Bar */}
        <Box marginBottom={16}>
          <SearchInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={`Search ${activeTab}...`}
            onVoiceResult={handleVoiceResult}
            onBarcodeResult={handleBarcodeResult}
            showVoiceSearch={true}
            showBarcodeScanner={activeTab === 'products'}
          />
        </Box>

        {/* Tabs */}
        <Row gap={12}>
          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'products' && styles.activeTab,
              { borderBottomColor: theme.colors.primary },
            ]}
            onPress={() => setActiveTab('products')}
          >
            <Icon 
              name="package-variant" 
              size={20} 
              color={activeTab === 'products' ? theme.colors.primary : theme.colors.textSecondary} 
            />
            <Typography
              variant="button"
              color={activeTab === 'products' ? 'primary' : 'textSecondary'}
              style={styles.tabText}
            >
              Products
            </Typography>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'categories' && styles.activeTab,
              { borderBottomColor: theme.colors.primary },
            ]}
            onPress={() => setActiveTab('categories')}
          >
            <Icon 
              name="shape" 
              size={20} 
              color={activeTab === 'categories' ? theme.colors.primary : theme.colors.textSecondary} 
            />
            <Typography
              variant="button"
              color={activeTab === 'categories' ? 'primary' : 'textSecondary'}
              style={styles.tabText}
            >
              Categories
            </Typography>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'restaurants' && styles.activeTab,
              { borderBottomColor: theme.colors.primary },
            ]}
            onPress={() => setActiveTab('restaurants')}
          >
            <Icon 
              name="store" 
              size={20} 
              color={activeTab === 'restaurants' ? theme.colors.primary : theme.colors.textSecondary} 
            />
            <Typography
              variant="button"
              color={activeTab === 'restaurants' ? 'primary' : 'textSecondary'}
              style={styles.tabText}
            >
              Restaurants
            </Typography>
          </TouchableOpacity>
        </Row>
      </Box>

      {/* Content */}
      {activeTab === 'products' && (
        <FlatList
          data={filteredProducts}
          renderItem={renderProductItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.productsGrid}
          columnWrapperStyle={styles.columnWrapper}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <Box flex={1} justifyContent="center" alignItems="center" padding={32}>
              <Icon name="package-variant" size={64} color={theme.colors.textSecondary} />
              <Typography variant="h6" color="textSecondary" style={styles.emptyText}>
                No products found
              </Typography>
            </Box>
          }
        />
      )}

      {activeTab === 'categories' && (
        <FlatList
          data={filteredCategories}
          renderItem={renderCategoryItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.productsGrid}
          columnWrapperStyle={styles.columnWrapper}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <Box flex={1} justifyContent="center" alignItems="center" padding={32}>
              <Icon name="shape" size={64} color={theme.colors.textSecondary} />
              <Typography variant="h6" color="textSecondary" style={styles.emptyText}>
                No categories found
              </Typography>
            </Box>
          }
        />
      )}

      {activeTab === 'restaurants' && (
        <FlatList
          data={filteredRestaurants}
          renderItem={renderRestaurantItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.productsGrid}
          columnWrapperStyle={styles.columnWrapper}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <Box flex={1} justifyContent="center" alignItems="center" padding={32}>
              <Icon name="store" size={64} color={theme.colors.textSecondary} />
              <Typography variant="h6" color="textSecondary" style={styles.emptyText}>
                No restaurants found
              </Typography>
            </Box>
          }
        />
      )}

      {/* Add/Edit Modal */}
      {showAddModal && (
        <InventoryModal
          visible={showAddModal}
          type={activeTab}
          item={editingItem}
          categories={categories}
          restaurants={restaurants}
          onClose={() => {
            setShowAddModal(false);
            setEditingItem(null);
          }}
          onSave={() => {
            setShowAddModal(false);
            setEditingItem(null);
            if (activeTab === 'products') refetchProducts();
            else if (activeTab === 'categories') refetchCategories();
            else refetchRestaurants();
          }}
        />
      )}
    </SafeLayout>
  );
};

const styles = StyleSheet.create({
  header: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingBottom: 12,
    gap: 6,
  },
  activeTab: {
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: 14,
  },
  productsGrid: {
    padding: 8,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  gridItem: {
    width: '48%',
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  categoryImage: {
    width: '100%',
    height: 120,
  },
  restaurantImage: {
    width: '100%',
    height: 120,
  },
  emptyText: {
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
});

// Import the modal component
import InventoryModal from './InventoryModal';
