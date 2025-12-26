/**
 * Complete Inventory Management Screen
 * Admin interface for managing products, categories, and restaurants with full CRUD
 */

import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, FlatList, Alert, RefreshControl } from 'react-native';
import { Typography } from '../../components/Typography/Typography';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeLayout, Box, Row, Card } from '../../components/Layout/Layout';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {
  useGetProductsQuery,
  useGetCategoriesQuery,
  useGetRestaurantsQuery,
} from '../../store/apiSlice';
import { GroceryLoader } from '../../components/Loading/LoadingComponents';
import SearchInput from '../../components/Search/SearchInput';
import { AdminProductCard } from '../../components/Product/AdminProductCard';
import FastImage from 'react-native-fast-image';
import InventoryService from '../../services/InventoryService';
import InventoryModal from './InventoryModal';

type TabType = 'products' | 'categories' | 'restaurants';

export const InventoryScreen: React.FC = () => {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState<TabType>('products');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const {
    data: productsData,
    isLoading: isLoadingProducts,
    refetch: refetchProducts,
  } = useGetProductsQuery({ userId: null });
  const {
    data: categoriesData,
    isLoading: isLoadingCategories,
    refetch: refetchCategories,
  } = useGetCategoriesQuery();
  const {
    data: restaurantsData,
    isLoading: isLoadingRestaurants,
    refetch: refetchRestaurants,
  } = useGetRestaurantsQuery({ latitude: 0, longitude: 0 });

  // Extract arrays from potential wrapped responses
  const products = (productsData as any)?.products || productsData || [];
  const categories = (categoriesData as any)?.categories || categoriesData || [];
  const restaurants = (restaurantsData as any)?.restaurants || restaurantsData || [];

  const filteredProducts = products.filter(
    (product: any) =>
      product.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.restaurant?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredCategories = categories.filter(
    (category: any) =>
      category.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      category.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredRestaurants = restaurants.filter(
    (restaurant: any) =>
      restaurant.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      restaurant.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      restaurant.cuisineTypes?.some((cuisine: string) =>
        cuisine.toLowerCase().includes(searchQuery.toLowerCase())
      )
  );

  const handleAdd = () => {
    setEditingItem(null);
    setShowAddModal(true);
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setShowAddModal(true);
  };

  const handleDelete = async (itemId: string) => {
    const itemType =
      activeTab === 'products' ? 'Product' : activeTab === 'categories' ? 'Category' : 'Restaurant';

    Alert.alert(
      `Delete ${itemType}`,
      `Are you sure you want to delete this ${itemType.toLowerCase()}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (activeTab === 'products') {
                await InventoryService.deleteProduct(itemId);
                refetchProducts();
              } else if (activeTab === 'categories') {
                await InventoryService.deleteCategory(itemId);
                refetchCategories();
              } else {
                await InventoryService.deleteRestaurant(itemId);
                refetchRestaurants();
              }
              Alert.alert('Success', `${itemType} deleted successfully`);
            } catch (error: any) {
              Alert.alert('Error', error.message || `Failed to delete ${itemType.toLowerCase()}`);
            }
          },
        },
      ]
    );
  };

  const handleModalSave = () => {
    setShowAddModal(false);
    setEditingItem(null);
    // Refetch data based on active tab
    if (activeTab === 'products') refetchProducts();
    else if (activeTab === 'categories') refetchCategories();
    else refetchRestaurants();
  };

  const handleVoiceResult = (result: string) => {
    setSearchQuery(result);
  };

  const handleBarcodeResult = (result: string) => {
    setSearchQuery(result);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      if (activeTab === 'products') {
        await refetchProducts();
      } else if (activeTab === 'categories') {
        await refetchCategories();
      } else if (activeTab === 'restaurants') {
        await refetchRestaurants();
      }
    } catch (error) {
      console.error('Error refreshing:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const renderProductItem = ({ item }: { item: any }) => (
    <AdminProductCard
      product={item}
      onEdit={() => handleEdit(item)}
      onDelete={() => handleDelete(item.id)}
    />
  );

  const renderCategoryItem = ({ item }: { item: any }) => (
    <Card style={styles.gridItem}>
      <FastImage
        source={{ uri: item.icon || item.image || 'https://via.placeholder.com/300' }}
        style={styles.categoryImage}
        resizeMode={FastImage.resizeMode.cover}
      />
      <Box padding={12}>
        <Typography variant="h6" numberOfLines={1}>
          {item.name}
        </Typography>
        {item.description && (
          <Typography
            variant="caption"
            color="textSecondary"
            numberOfLines={2}
            style={{ marginTop: 4 }}
          >
            {item.description}
          </Typography>
        )}
        <Typography variant="caption" color="textSecondary" style={{ marginTop: 4 }}>
          {item.productCount || 0} products
        </Typography>
        <Row gap={8} marginTop={12}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => handleEdit(item)}
          >
            <Icon name="pencil" size={16} color="#fff" />
            <Typography variant="caption" color="white" style={{ marginLeft: 4 }}>
              Edit
            </Typography>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.colors.error }]}
            onPress={() => handleDelete(item.id)}
          >
            <Icon name="delete" size={16} color="#fff" />
            <Typography variant="caption" color="white" style={{ marginLeft: 4 }}>
              Delete
            </Typography>
          </TouchableOpacity>
        </Row>
      </Box>
    </Card>
  );

  const renderRestaurantItem = ({ item }: { item: any }) => (
    <Card style={styles.gridItem}>
      <FastImage
        source={{ uri: item.image || item.logo || 'https://via.placeholder.com/300' }}
        style={styles.restaurantImage}
        resizeMode={FastImage.resizeMode.cover}
      />
      <Box padding={12}>
        <Typography variant="h6" numberOfLines={1}>
          {item.name}
        </Typography>
        <Row alignItems="center" gap={4} marginTop={4}>
          <Icon name="star" size={16} color="#FFB800" />
          <Typography variant="caption">{item.rating || '0.0'}</Typography>
          {item.deliveryTime && (
            <>
              <Typography variant="caption" color="textSecondary">
                {' '}
                •{' '}
              </Typography>
              <Typography variant="caption" color="textSecondary">
                {item.deliveryTime}
              </Typography>
            </>
          )}
        </Row>
        {item.description && (
          <Typography
            variant="caption"
            color="textSecondary"
            numberOfLines={2}
            style={{ marginTop: 4 }}
          >
            {item.description}
          </Typography>
        )}
        <Row gap={8} marginTop={12}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => handleEdit(item)}
          >
            <Icon name="pencil" size={16} color="#fff" />
            <Typography variant="caption" color="white" style={{ marginLeft: 4 }}>
              Edit
            </Typography>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.colors.error }]}
            onPress={() => handleDelete(item.id)}
          >
            <Icon name="delete" size={16} color="#fff" />
            <Typography variant="caption" color="white" style={{ marginLeft: 4 }}>
              Delete
            </Typography>
          </TouchableOpacity>
        </Row>
      </Box>
    </Card>
  );

  const isLoading = isLoadingProducts || isLoadingCategories || isLoadingRestaurants;

  if (isLoading) {
    return (
      <SafeLayout edges={['top', 'bottom']}>
        <Box flex={1} justifyContent="center" alignItems="center">
          <GroceryLoader size={80} message="Loading inventory..." centered />
        </Box>
      </SafeLayout>
    );
  }

  return (
    <SafeLayout edges={['top', 'bottom']}>
      {/* Header */}
      <Box
        style={[
          styles.header,
          {
            backgroundColor: theme.colors.surface,
            borderBottomWidth: 1,
            borderBottomColor: theme.colors.border,
          },
        ]}
        padding={16}
      >
        <Row alignItems="center" justifyContent="space-between" marginBottom={12}>
          <Typography variant="h4">Inventory Management</Typography>
        </Row>

        {/* Search */}
        <Box marginBottom={12}>
          <SearchInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={`Search ${activeTab}...`}
            onVoiceResult={handleVoiceResult}
            onBarcodeResult={handleBarcodeResult}
            showVoiceSearch={true}
            showBarcodeScanner={true}
          />
        </Box>

        {/* Tabs */}
        <Row style={styles.tabs}>
          {[
            { key: 'products', label: 'Products', icon: 'package-variant' },
            { key: 'categories', label: 'Categories', icon: 'shape' },
            { key: 'restaurants', label: 'Restaurants', icon: 'store' },
          ].map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tab,
                activeTab === tab.key && [
                  styles.activeTab,
                  { borderBottomColor: theme.colors.primary },
                ],
              ]}
              onPress={() => setActiveTab(tab.key as TabType)}
            >
              <Icon
                name={tab.icon}
                size={20}
                color={activeTab === tab.key ? theme.colors.primary : theme.colors.textSecondary}
              />
              <Typography
                variant="body2"
                color={activeTab === tab.key ? 'primary' : 'textSecondary'}
                style={{ marginLeft: 6 }}
              >
                {tab.label}
              </Typography>
            </TouchableOpacity>
          ))}
        </Row>
      </Box>

      {/* Content based on active tab */}
      {activeTab === 'products' &&
        (filteredProducts.length === 0 ? (
          <Box flex={1} justifyContent="center" alignItems="center" padding={24}>
            <Icon name="package-variant-closed" size={64} color={theme.colors.textSecondary} />
            <Typography variant="h6" color="textSecondary" style={{ marginTop: 16 }}>
              No products found
            </Typography>
            <Typography
              variant="body2"
              color="textSecondary"
              style={{ marginTop: 8, textAlign: 'center' }}
            >
              {searchQuery ? 'Try adjusting your search' : 'Add your first product to get started'}
            </Typography>
          </Box>
        ) : (
          <FlatList
            data={filteredProducts}
            renderItem={renderProductItem}
            keyExtractor={item => item.id}
            numColumns={2}
            columnWrapperStyle={styles.row}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[theme.colors.primary]}
                tintColor={theme.colors.primary}
              />
            }
          />
        ))}

      {activeTab === 'categories' &&
        (filteredCategories.length === 0 ? (
          <Box flex={1} justifyContent="center" alignItems="center" padding={24}>
            <Icon name="shape" size={64} color={theme.colors.textSecondary} />
            <Typography variant="h6" color="textSecondary" style={{ marginTop: 16 }}>
              No categories found
            </Typography>
            <Typography
              variant="body2"
              color="textSecondary"
              style={{ marginTop: 8, textAlign: 'center' }}
            >
              {searchQuery ? 'Try adjusting your search' : 'Add your first category to get started'}
            </Typography>
          </Box>
        ) : (
          <FlatList
            data={filteredCategories}
            renderItem={renderCategoryItem}
            keyExtractor={item => item.id}
            numColumns={2}
            columnWrapperStyle={styles.row}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[theme.colors.primary]}
                tintColor={theme.colors.primary}
              />
            }
          />
        ))}

      {activeTab === 'restaurants' &&
        (filteredRestaurants.length === 0 ? (
          <Box flex={1} justifyContent="center" alignItems="center" padding={24}>
            <Icon name="store" size={64} color={theme.colors.textSecondary} />
            <Typography variant="h6" color="textSecondary" style={{ marginTop: 16 }}>
              No restaurants found
            </Typography>
            <Typography
              variant="body2"
              color="textSecondary"
              style={{ marginTop: 8, textAlign: 'center' }}
            >
              {searchQuery
                ? 'Try adjusting your search'
                : 'Add your first restaurant to get started'}
            </Typography>
          </Box>
        ) : (
          <FlatList
            data={filteredRestaurants}
            renderItem={renderRestaurantItem}
            keyExtractor={item => item.id}
            numColumns={2}
            columnWrapperStyle={styles.row}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[theme.colors.primary]}
                tintColor={theme.colors.primary}
              />
            }
          />
        ))}

      {/* Floating Add Button */}
      <TouchableOpacity
        style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
        onPress={handleAdd}
      >
        <Icon name="plus" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Inventory Modal */}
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
        onSave={handleModalSave}
      />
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
  tabs: {
    gap: 12,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomWidth: 2,
  },
  listContent: {
    padding: 8,
    paddingBottom: 100,
  },
  row: {
    justifyContent: 'flex-start',
    paddingHorizontal: 4,
  },
  gridItem: {
    flex: 1,
    marginHorizontal: 4,
    marginBottom: 12,
    maxWidth: '48%',
  },
  categoryImage: {
    width: '100%',
    height: 120,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  restaurantImage: {
    width: '100%',
    height: 120,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButton: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});
