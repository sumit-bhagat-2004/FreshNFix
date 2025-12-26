/**
 * Inventory Screen - Redesigned with Product Cards
 * Shows products like customers see them with admin edit functionality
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
} from 'react-native';
import { Typography } from '../../components/Typography/Typography';
import { useTheme } from '../../contexts/ThemeContext';
import { useGetProductsQuery, useGetCategoriesQuery } from '../../store/apiSlice';
import { Product, ProductCategory } from '../../types/product';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AdminProductCard } from '../../components/Product';
import InventoryService from '../../services/InventoryService';
import { SafeLayout, Box, Row, Column } from '../../components/Layout/Layout';
import { GroceryLoader } from '../../components/Loading/LoadingComponents';
import SearchInput from '../../components/Search/SearchInput';

type TabType = 'all' | 'category' | 'restaurant';

export const InventoryScreen: React.FC = () => {
  const { theme } = useTheme();
  const { data: productsData, isLoading, error, refetch } = useGetProductsQuery({ userId: null });
  const { data: categoriesData } = useGetCategoriesQuery();

  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddProductModal, setShowAddProductModal] = useState(false);

  const products = (productsData as any)?.products || productsData || [];
  const categories = (categoriesData as any)?.categories || categoriesData || [];

  // Filter products based on active tab and selections
  const filteredProducts = products.filter((product: Product) => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        product.name.toLowerCase().includes(query) ||
        product.description?.toLowerCase().includes(query) ||
        product.category?.name.toLowerCase().includes(query) ||
        product.restaurant?.name.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }

    // Category filter
    if (activeTab === 'category' && selectedCategory) {
      return product.category?.id === selectedCategory;
    }

    return true;
  });

  const handleProductEdit = (product: Product): void => {
    // Navigate to edit screen or show edit modal
    console.log('Edit product:', product.id);
  };

  const handleProductDelete = async (productId: string): Promise<void> => {
    Alert.alert('Delete Product', 'Are you sure you want to delete this product?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async (): Promise<void> => {
          try {
            await InventoryService.deleteProduct(productId);
            Alert.alert('Success', 'Product deleted successfully');
            refetch();
          } catch (err: any) {
            Alert.alert('Error', err.message);
          }
        },
      },
    ]);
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

  if (error) {
    return (
      <SafeLayout edges={['top', 'bottom']}>
        <Box flex={1} justifyContent="center" alignItems="center" padding={20}>
          <Icon name="alert-circle-outline" size={64} color={theme.colors.error} />
          <Typography variant="h6" color="error" style={styles.errorText}>
            Error loading inventory
          </Typography>
          <TouchableOpacity onPress={refetch} style={styles.retryButton}>
            <Typography variant="button" color="primary">
              Retry
            </Typography>
          </TouchableOpacity>
        </Box>
      </SafeLayout>
    );
  }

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
              {filteredProducts.length} products
            </Typography>
          </Column>
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => setShowAddProductModal(true)}
          >
            <Icon name="plus" size={24} color="#fff" />
          </TouchableOpacity>
        </Row>

        {/* Search Bar with Voice & Barcode */}
        <Box marginBottom={16}>
          <SearchInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search products, categories, restaurants..."
            onVoiceResult={handleVoiceResult}
            onBarcodeResult={handleBarcodeResult}
            showVoiceSearch={true}
            showBarcodeScanner={true}
          />
        </Box>

        {/* Tabs */}
        <Row gap={24}>
          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'all' && styles.activeTab,
            ]}
            onPress={() => {
              setActiveTab('all');
              setSelectedCategory(null);
            }}
          >
            <Typography
              variant="button"
              color={activeTab === 'all' ? 'primary' : 'textSecondary'}
            >
              All Products
            </Typography>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'category' && styles.activeTab,
            ]}
            onPress={() => setActiveTab('category')}
          >
            <Typography
              variant="button"
              color={activeTab === 'category' ? 'primary' : 'textSecondary'}
            >
              Categories
            </Typography>
          </TouchableOpacity>
        </Row>

        {/* Category Filter */}
        {activeTab === 'category' && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoryScroll}
            contentContainerStyle={styles.categoryScrollContent}
          >
            <TouchableOpacity
              style={[
                styles.categoryChip,
                !selectedCategory && styles.categoryChipActive,
                { borderColor: theme.colors.border },
              ]}
              onPress={() => setSelectedCategory(null)}
            >
              <Typography
                variant="caption"
                color={!selectedCategory ? 'white' : 'textSecondary'}
              >
                All
              </Typography>
            </TouchableOpacity>

            {categories.map((category: ProductCategory) => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryChip,
                  selectedCategory === category.id && styles.categoryChipActive,
                  { borderColor: theme.colors.border },
                ]}
                onPress={() => setSelectedCategory(category.id)}
              >
                <Typography
                  variant="caption"
                  color={selectedCategory === category.id ? 'white' : 'textSecondary'}
                >
                  {category.name}
                </Typography>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </Box>

      {/* Products Grid - FlatList with 2 columns */}
      {filteredProducts.length === 0 ? (
        <Box flex={1} justifyContent="center" alignItems="center" padding={32}>
          <Icon name="package-variant" size={64} color={theme.colors.textSecondary} />
          <Typography variant="h6" color="textSecondary" style={styles.emptyText}>
            No products found
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {searchQuery
              ? 'Try adjusting your search'
              : 'Add your first product to get started'}
          </Typography>
        </Box>
      ) : (
        <FlatList
          data={filteredProducts}
          renderItem={({ item }) => (
            <AdminProductCard
              product={item}
              onEdit={handleProductEdit}
              onDelete={handleProductDelete}
            />
          )}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.productsGrid}
          columnWrapperStyle={styles.columnWrapper}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Add Product Modal (placeholder) */}
      <Modal
        visible={showAddProductModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddProductModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Row
              alignItems="center"
              justifyContent="space-between"
              padding={20}
              style={{ borderBottomWidth: 1, borderBottomColor: theme.colors.border }}
            >
              <Typography variant="h5">Add New Product</Typography>
              <TouchableOpacity onPress={() => setShowAddProductModal(false)}>
                <Icon name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </Row>

            <ScrollView style={styles.modalBody}>
              <Typography variant="body2" color="textSecondary">
                Add product form will be implemented here with:
                {'\n'}- Product name, description, price
                {'\n'}- Category & restaurant selection
                {'\n'}- Image upload (multiple images)
                {'\n'}- Stock quantity
                {'\n'}- Dietary & nutritional info
                {'\n'}- Barcode (optional)
              </Typography>
            </ScrollView>

            <Box
              padding={20}
              style={{ borderTopWidth: 1, borderTopColor: theme.colors.border }}
            >
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  { backgroundColor: theme.colors.primary },
                ]}
                onPress={() => {
                  // TODO: Implement add product
                  setShowAddProductModal(false);
                }}
              >
                <Typography variant="button" color="white">
                  Add Product
                </Typography>
              </TouchableOpacity>
            </Box>
          </View>
        </View>
      </Modal>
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
    paddingVertical: 8,
    paddingBottom: 12,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#4CAF50',
  },
  categoryScroll: {
    marginTop: 12,
  },
  categoryScrollContent: {
    gap: 8,
    paddingRight: 16,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  categoryChipActive: {
    backgroundColor: '#4CAF50',
  },
  productsGrid: {
    padding: 8,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  emptyText: {
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: {
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    backgroundColor: '#E3F2FD',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  modalBody: {
    padding: 20,
    maxHeight: 400,
  },
  modalButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
});
