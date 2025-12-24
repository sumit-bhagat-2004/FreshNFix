import React, { useState } from 'react'; // NEW: Import useState
import { FlatList, View } from 'react-native';
import { Layout, Box, Card, SafeLayout } from '../../components/Layout/Layout';
import {
  useGetCategoriesQuery,
  useGetProductsQuery,
  // NEW: Import our advanced search hook
  useAdvancedSearchQuery,
} from '../../store/apiSlice';
import { useAppSelector, useAppDispatch } from '../../hooks/redux';
import ProductList from '../../components/Product/ProductList';
import CategoryList from '../../components/Product/CategoryList';
import { FullScreenLoader, Spinner, GroceryLoader } from '../../components/Loading/LoadingComponents';
import { Typography } from '../../components/Typography/Typography';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../types/navigation';
import FastImage from 'react-native-fast-image';

// NEW: Import advanced search components and state
import SearchInput from '../../components/Search/SearchInput';
import SearchFiltersComponent from '../../components/Search/SearchFilters';
import { selectSearchState, setShowFilters, setSearchQuery } from '../../store/slices/searchSlice';
import { SearchResult } from '../../types/search';

// Define props for navigation
interface HomeScreenProps {}

// Image styles
const imageStyle = { width: 60, height: 60, borderRadius: 8 };

// --- NEW: Updated SearchResultItem ---
// This now renders the more complex SearchResult type
const SearchResultItem: React.FC<{
  item: SearchResult;
  onPress: () => void;
}> = ({ item, onPress }) => {
  if (item.type === 'product' && item.product) {
    return (
      <Card
        onPress={onPress}
        marginHorizontal="md"
        marginBottom="sm"
        padding="sm"
        direction="row"
        align="center"
      >
        <FastImage
          source={{
            uri:
              item.product.images?.[0]?.url ||
              item.product.images?.[0]?.thumbnailUrl ||
              'https://via.placeholder.com/60x60',
            priority: FastImage.priority.normal,
          }}
          style={imageStyle}
          resizeMode={FastImage.resizeMode.cover}
        />
        <Box marginLeft="sm" flex={1}>
          <Typography variant="body1" numberOfLines={1}>
            {item.product.name}
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Product • ₹{item.product.price?.toFixed(2)}
          </Typography>
        </Box>
      </Card>
    );
  }

  if (item.type === 'restaurant' && item.restaurant) {
    return (
      <Card
        onPress={onPress}
        marginHorizontal="md"
        marginBottom="sm"
        padding="sm"
        direction="row"
        align="center"
      >
        <FastImage
          source={{
            uri: item.restaurant.logo || 'https://via.placeholder.com/60x60',
            priority: FastImage.priority.normal,
          }}
          style={imageStyle}
          resizeMode={FastImage.resizeMode.cover}
        />
        <Box marginLeft="sm" flex={1}>
          <Typography variant="body1" numberOfLines={1}>
            {item.restaurant.name}
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Restaurant • {item.restaurant.rating?.toFixed(1)} ⭐
          </Typography>
        </Box>
      </Card>
    );
  }

  return null;
};

// --- NEW: HomeScreen completely refactored ---
const HomeScreen: React.FC<HomeScreenProps> = () => {
  const dispatch = useAppDispatch();
  const userId = useAppSelector(state => state.auth.user?.id || null);

  // Use navigation hook for proper typing
  const rootNavigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  // --- NEW: State for pagination and category filter ---
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>('all');

  // 1. Get all search state from our new Redux slice
  const { currentQuery, currentFilters, currentSorting, showFilters } =
    useAppSelector(selectSearchState);

  // 2. Use the new advanced search query hook
  const {
    data: searchData,
    isLoading: isSearchLoading,
    isFetching: isSearchFetching,
    isError: isSearchError,
  } = useAdvancedSearchQuery(
    {
      query: currentQuery,
      userId: userId, // Add userId parameter
      filters: currentFilters,
      sorting: currentSorting,
      page: currentPage, // Use the state variable for page number
    },
    {
      // Skip the query if the search text is empty
      skip: currentQuery.length === 0,
      // Keep previous data while fetching next page for smoother scroll
      refetchOnMountOrArgChange: true,
    }
  );

  // Reset page to 1 when query/filters/sort change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [currentQuery, currentFilters, currentSorting]);

  const searchResults = searchData?.results || [];
  const hasMoreResults = searchData?.hasMore || false;

  // 3. Use the original queries for the default home screen
  const {
    data: allProducts,
    isLoading: isProductsLoading,
    isError: isProductsError,
  } = useGetProductsQuery(
    { userId },
    {
      // Skip if we ARE searching
      skip: currentQuery.length > 0,
    }
  );

  const {
    data: categories,
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
  } = useGetCategoriesQuery(undefined, {
    // Skip if we ARE searching
    skip: currentQuery.length > 0,
  });

  // Filter products based on selected category
  const products = React.useMemo(() => {
    if (!allProducts || selectedCategoryId === 'all') {
      return allProducts || [];
    }
    return allProducts.filter(product => product.category?.id === selectedCategoryId);
  }, [allProducts, selectedCategoryId]);

  // Handle category selection
  const handleCategorySelect = (categoryId: string | null): void => {
    setSelectedCategoryId(categoryId);
  };

  // --- Loading/Error for initial load ---
  if (isProductsLoading || isCategoriesLoading) {
    return <FullScreenLoader message="Loading products..." />;
  }
  if (
    (isProductsError || isCategoriesError || !products || !categories) &&
    currentQuery.length === 0
  ) {
    return (
      <Layout>
        <Typography variant="body1" color="error">
          Error loading data
        </Typography>
      </Layout>
    );
  }

  // --- Render Functions ---
  const renderItem = ({ item }: { item: SearchResult }): React.ReactElement => (
    <SearchResultItem
      item={item}
      onPress={() => {
        if (item.type === 'product' && item.product) {
          rootNavigation.navigate('ProductDetails', { productId: item.product.id });
        }
        // Add navigation for restaurant details later
      }}
    />
  );

  // --- NEW: Function to load the next page ---
  const loadMoreResults = (): void => {
    // Don't fetch if already fetching, or if there are no more results
    if (isSearchFetching || !hasMoreResults) {
      return;
    }
    console.log('Loading next page:', currentPage + 1);
    setCurrentPage(prevPage => prevPage + 1);
  };

  // --- MODIFIED: renderListHeader ---
  const renderListHeader = (): React.ReactElement | null => {
    // If we are searching, show search status only on page 1
    if (currentQuery.length > 0 && currentPage === 1) {
      // Show initial loading spinner ONLY on page 1
      if (isSearchLoading && !searchData) {
        // Check if we have NO data yet
        return (
          <Box flex={1} justifyContent="center" alignItems="center" paddingTop="xxl">
            <Spinner useGroceryLoader={true} message="Searching..." />
          </Box>
        );
      }
      if (isSearchError) {
        return (
          <Box flex={1} justifyContent="center" alignItems="center" paddingTop="xxl">
            <Typography variant="body1" color="error">
              Error finding results.
            </Typography>
          </Box>
        );
      }
      if (!isSearchLoading && searchResults.length === 0) {
        return (
          <Box flex={1} justifyContent="center" alignItems="center" paddingTop="xxl">
            <Typography variant="body1">No results found for "{currentQuery}"</Typography>
          </Box>
        );
      }
      return null; // Results are in the list
    }

    // --- Default content if not searching ---
    return (
      <>
        {/* Categories Section */}
        <View style={{ marginVertical: 8 }}>
          <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
            <Typography variant="h2" style={{ fontSize: 22, fontWeight: '700' }}>
              Categories
            </Typography>
          </View>
          <CategoryList
            onCategorySelect={handleCategorySelect}
            selectedCategoryId={selectedCategoryId}
          />
        </View>

        {/* Products Section - Shows filtered products */}
        <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}>
          <Typography variant="h2" style={{ fontSize: 22, fontWeight: '700', marginBottom: 12 }}>
            {selectedCategoryId === 'all'
              ? 'All Products'
              : categories?.find(c => c.id === selectedCategoryId)?.name || 'Products'}
          </Typography>
          {products.length === 0 ? (
            <Box paddingVertical="xl" alignItems="center">
              <Typography variant="body1" color="textSecondary">
                No products found in this category
              </Typography>
            </Box>
          ) : (
            <ProductList products={products} />
          )}
        </View>
      </>
    );
  };

  // --- NEW: Render Footer for Loading Indicator ---
  const renderListFooter = (): React.ReactElement | null => {
    // Show loading spinner at the bottom if fetching next page
    if (isSearchFetching && currentPage > 1) {
      return (
        <Box paddingVertical="md" alignItems="center">
          <GroceryLoader size={40} />
        </Box>
      );
    }
    return null;
  };

  return (
    <SafeLayout>
      {/* 1. The new advanced SearchInput */}
      <Box paddingHorizontal="md" paddingVertical="sm" backgroundColor="background">
        <SearchInput
          // The component is now fully controlled by Redux!
          // We just tell it when to open the filter modal.
          onFilterPress={() => dispatch(setShowFilters(true))}
          onVoiceResult={(result: string) => {
            // When voice search returns a result, update the search query
            dispatch(setSearchQuery(result));
          }}
          onBarcodeResult={(barcode: string) => {
            // When barcode scan returns a result, update the search query
            dispatch(setSearchQuery(barcode));
          }}
          showVoiceSearch={true}
          showBarcodeScanner={true}
        />
      </Box>

      {/* 2. The main list, driven by Redux state */}
      <FlatList
        data={currentQuery.length > 0 ? searchResults : []}
        renderItem={renderItem}
        keyExtractor={(item, index) => `${item.id}-${index}`} // Ensure keys are unique if IDs repeat across types
        ListHeaderComponent={renderListHeader}
        ListFooterComponent={renderListFooter} // Add footer
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        // --- Infinite Scroll Props ---
        onEndReached={loadMoreResults} // Function to call when end is near
        onEndReachedThreshold={0.5} // How close to the end (0.5 means halfway through the last visible item)
      />

      {/* 3. The new advanced Filter Modal */}
      <SearchFiltersComponent
        visible={showFilters}
        onClose={() => dispatch(setShowFilters(false))}
      />
    </SafeLayout>
  );
};

export default HomeScreen;
