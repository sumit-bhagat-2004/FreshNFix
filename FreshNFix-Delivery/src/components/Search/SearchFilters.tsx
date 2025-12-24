/**
 * Search Filters Component
 * Comprehensive filtering interface for search results
 *
 */

import React, { useState, useEffect } from 'react';
import { ScrollView, TouchableOpacity, Modal, StyleSheet, Alert } from 'react-native';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import {
  setSearchFilters,
  clearSearchFilters,
  setSearchSorting,
  selectSearchFilters,
  selectSearchState,
} from '../../store/slices/searchSlice';
import { useGetSearchFacetsQuery, useSaveSearchMutation } from '../../store/apiSlice';
import { SearchFilters, SearchSorting } from '../../types/search';
import { Typography, Heading2, BodyText, Caption } from '../Typography/Typography';
import { Layout, Column, Row, Card, Spacer } from '../Layout/Layout';
import { useTheme } from '../../contexts/ThemeContext';
import AnimatedButton from '../Button/AnimatedButton';
import Icon from 'react-native-vector-icons/Feather';

interface SearchFiltersProps {
  visible: boolean;
  onClose: () => void;
}

export const SearchFiltersComponent: React.FC<SearchFiltersProps> = ({ visible, onClose }) => {
  const { theme } = useTheme();
  const dispatch = useAppDispatch();

  const searchState = useAppSelector(selectSearchState);
  const currentFilters = useAppSelector(selectSearchFilters);
  const userId = useAppSelector(state => state.auth.user?.id);

  // Local state to hold changes until "Apply" is pressed
  const [localFilters, setLocalFilters] = useState<SearchFilters>(currentFilters);
  // NEW: Local state for sorting, initialized from Redux
  const [localSorting, setLocalSorting] = useState<SearchSorting>(searchState.currentSorting);

  // Update local state if global state changes (e.g., a reset)
  useEffect(() => {
    setLocalFilters(currentFilters);
    setLocalSorting(searchState.currentSorting); // Sync sorting too
  }, [currentFilters, searchState.currentSorting]);

  // Get facets for filter options
  const { data: facetsData } = useGetSearchFacetsQuery({
    query: searchState.currentQuery,
    location: searchState.currentLocation,
  });

  // NEW: Mutation hook for saving searches
  const [saveSearch, { isLoading: isSaving }] = useSaveSearchMutation();

  // Update local filters
  const updateLocalFilter = (key: keyof SearchFilters, value: any): void => {
    setLocalFilters(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  // Apply filters AND sorting
  const handleApplyFilters = (): void => {
    dispatch(setSearchFilters(localFilters));
    dispatch(setSearchSorting(localSorting)); // Dispatch sorting changes
    onClose();
  };

  // Clear all filters AND reset sorting locally
  const handleClearFilters = (): void => {
    setLocalFilters({});
    // Reset local sorting to default ('relevance', 'desc')
    setLocalSorting({ sortBy: 'relevance', order: 'desc' });
    dispatch(clearSearchFilters());
  };

  // Reset to current filters (before modal was opened)
  const handleResetLocal = (): void => {
    setLocalFilters(currentFilters);
    setLocalSorting(searchState.currentSorting); // Reset sorting too
  };

  // NEW: Function to handle saving the search
  const handleSaveSearch = (): void => {
    if (!userId) {
      Alert.alert('Login Required', 'Please log in to save searches.');
      return;
    }
    // Simple prompt for the search name
    Alert.prompt(
      'Save Search',
      'Enter a name for this search:',
      async name => {
        if (name) {
          try {
            // Construct the SearchQuery object from current state
            const currentSearchQuery = {
              text: searchState.currentQuery,
              filters: localFilters, // Use local filters as they are about to be applied
              sorting: localSorting, // Use local sorting
              location: searchState.currentLocation,
            };

            await saveSearch({
              userId,
              name: name.trim(),
              query: currentSearchQuery,
            }).unwrap();

            Alert.alert('Success', 'Search saved!');
            // Optionally close the modal after saving?
            // onClose();
          } catch (error) {
            console.error('Failed to save search:', error);
            Alert.alert('Error', 'Could not save the search.');
          }
        }
      },
      'plain-text' // Input type
    );
  };

  // Helper for dietary options
  const dietaryOptions = [
    { key: 'vegetarian', label: '🥗 Vegetarian', emoji: '🥗' },
    { key: 'vegan', label: '🌱 Vegan', emoji: '🌱' },
    { key: 'glutenFree', label: '🌾 Gluten Free', emoji: '🌾' },
    { key: 'keto', label: '🥑 Keto', emoji: '🥑' },
    { key: 'halal', label: '☪️ Halal', emoji: '☪️' },
    { key: 'kosher', label: '✡️ Kosher', emoji: '✡️' },
  ];

  // Helper to render sort options
  const renderSortOption = (
    sortByValue: SearchSorting['sortBy'],
    title: string
  ): React.ReactElement => {
    const isSelected = localSorting.sortBy === sortByValue;
    return (
      <TouchableOpacity
        key={sortByValue}
        onPress={() => {
          // Determine default order for this sort type
          const defaultOrder = ['price_high', 'rating', 'popularity', 'newest'].includes(
            sortByValue
          )
            ? 'desc'
            : 'asc';
          setLocalSorting({ sortBy: sortByValue, order: defaultOrder });
        }}
        style={styles.selectableItem}
      >
        <Typography
          variant="body1"
          style={StyleSheet.flatten([
            isSelected ? styles.selectedText : styles.normalText,
            {
              color: isSelected ? theme.colors.primary : theme.colors.text,
            },
          ])}
        >
          {title}
        </Typography>
        {isSelected && <Icon name="check" size={20} color={theme.colors.primary} />}
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet" // Uses native iOS/Android modal style
      onRequestClose={onClose}
    >
      <Layout style={styles.flex1}>
        {/* Header */}
        <Card
          style={[
            styles.modalHeader,
            {
              borderColor: theme.colors.border,
              paddingTop: theme.spacing.md,
              paddingBottom: theme.spacing.md,
            },
          ]}
        >
          <Row
            align="center"
            justify="space-between"
            style={{ paddingHorizontal: theme.spacing.md }}
          >
            <TouchableOpacity onPress={onClose} style={styles.iconButton}>
              <Icon name="x" size={24} color={theme.colors.text} />
            </TouchableOpacity>

            <Heading2>Filters & Sort</Heading2>

            <TouchableOpacity onPress={handleClearFilters}>
              <Typography variant="body1" color="primary">
                Clear All
              </Typography>
            </TouchableOpacity>
          </Row>
        </Card>

        {/* Filter Content */}
        <ScrollView style={styles.scrollView}>
          <Layout padding="md">
            {/* --- Sort By Section --- */}
            <Column gap="md" style={{ marginBottom: theme.spacing.lg }}>
              <Typography variant="h3">Sort By</Typography>
              <Card padding="md">
                {renderSortOption('relevance', 'Relevance')}
                {renderSortOption('popularity', 'Popularity: High to Low')}
                {renderSortOption('price_low', 'Price: Low to High')}
                {renderSortOption('price_high', 'Price: High to Low')}
                {renderSortOption('rating', 'Rating: High to Low')}
                {renderSortOption('distance', 'Distance: Nearest First')}
              </Card>
            </Column>
            {/* --- End Sort By Section --- */}

            {/* Categories Filter */}
            {facetsData?.categories && facetsData.categories.length > 0 && (
              <Column gap="md" style={{ marginBottom: theme.spacing.lg }}>
                <Typography variant="h3">Categories</Typography>
                <Row style={StyleSheet.flatten([styles.filterRow, { gap: theme.spacing.sm }])}>
                  {facetsData.categories.map((category: any) => {
                    const isSelected =
                      localFilters.categories?.includes(category.categoryId) || false;

                    return (
                      <TouchableOpacity
                        key={category.categoryId}
                        onPress={() => {
                          const currentCategories = localFilters.categories || [];
                          const newCategories = isSelected
                            ? currentCategories.filter(id => id !== category.categoryId)
                            : [...currentCategories, category.categoryId];

                          updateLocalFilter(
                            'categories',
                            newCategories.length > 0 ? newCategories : undefined
                          );
                        }}
                      >
                        <Card
                          style={[
                            styles.filterChip,
                            {
                              backgroundColor: isSelected
                                ? theme.colors.primary
                                : theme.colors.surface,
                              borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                            },
                          ]}
                        >
                          <Row align="center" gap="xs">
                            <BodyText
                              color={isSelected ? 'onPrimary' : 'text'}
                              style={isSelected ? styles.selectedText : styles.normalText}
                            >
                              {category.categoryName}
                            </BodyText>
                            <Caption color={isSelected ? 'onPrimary' : 'textSecondary'}>
                              ({category.count})
                            </Caption>
                          </Row>
                        </Card>
                      </TouchableOpacity>
                    );
                  })}
                </Row>
              </Column>
            )}

            {/* Price Range Filter */}
            <Column gap="md" style={{ marginBottom: theme.spacing.lg }}>
              <Typography variant="h3">Price Range</Typography>
              <Row style={StyleSheet.flatten([styles.filterRow, { gap: theme.spacing.sm }])}>
                {[
                  { label: 'Under ₹10', min: 0, max: 10 },
                  { label: '₹10 - ₹20', min: 10, max: 20 },
                  { label: '₹20 - ₹30', min: 20, max: 30 },
                  { label: 'Over ₹30', min: 30, max: 999 },
                ].map(range => {
                  const isSelected =
                    localFilters.priceRange?.min === range.min &&
                    localFilters.priceRange?.max === range.max;

                  return (
                    <TouchableOpacity
                      key={range.label}
                      onPress={() => {
                        updateLocalFilter(
                          'priceRange',
                          isSelected ? undefined : { min: range.min, max: range.max }
                        );
                      }}
                    >
                      <Card
                        style={[
                          styles.filterChip,
                          {
                            backgroundColor: isSelected
                              ? theme.colors.primary
                              : theme.colors.surface,
                            borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                          },
                        ]}
                      >
                        <BodyText
                          color={isSelected ? 'onPrimary' : 'text'}
                          style={isSelected ? styles.selectedText : styles.normalText}
                        >
                          {range.label}
                        </BodyText>
                      </Card>
                    </TouchableOpacity>
                  );
                })}
              </Row>
            </Column>

            {/* Dietary Restrictions */}
            <Column gap="md" style={{ marginBottom: theme.spacing.lg }}>
              <Typography variant="h3">Dietary Preferences</Typography>
              <Column gap="sm">
                {dietaryOptions.map(diet => {
                  const isSelected =
                    localFilters.dietary?.[diet.key as keyof typeof localFilters.dietary] || false;

                  return (
                    <TouchableOpacity
                      key={diet.key}
                      onPress={() => {
                        const currentDietary = localFilters.dietary || {};
                        updateLocalFilter('dietary', {
                          ...currentDietary,
                          [diet.key]: !isSelected,
                        });
                      }}
                    >
                      <Card
                        style={[
                          styles.filterChip,
                          {
                            backgroundColor: isSelected
                              ? theme.colors.primary
                              : theme.colors.surface,
                            borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                          },
                        ]}
                      >
                        <Row align="center" justify="space-between">
                          <BodyText
                            color={isSelected ? 'onPrimary' : 'text'}
                            style={isSelected ? styles.selectedText : styles.normalText}
                          >
                            {diet.label}
                          </BodyText>
                          {isSelected && <Icon name="check" size={20} color={theme.colors.white} />}
                        </Row>
                      </Card>
                    </TouchableOpacity>
                  );
                })}
              </Column>
            </Column>

            <Spacer size="xl" />
          </Layout>
        </ScrollView>

        {/* Footer Actions (MODIFIED) */}
        <Card
          style={[
            styles.footerCard,
            {
              borderColor: theme.colors.border,
              paddingBottom: theme.spacing.md,
            },
          ]}
        >
          {/* Top Row: Reset & Save */}
          <Row gap="md" style={{ marginBottom: theme.spacing.sm }}>
            <AnimatedButton
              title="Reset"
              onPress={handleResetLocal}
              variant="outline"
              style={styles.flex1}
            />
            <AnimatedButton
              title={isSaving ? 'Saving...' : 'Save Search'}
              onPress={handleSaveSearch}
              variant="secondary"
              style={styles.flex1}
              disabled={isSaving || !searchState.currentQuery}
            />
          </Row>
          {/* Bottom Row: Apply */}
          <Row>
            <AnimatedButton
              title="Apply Filters & Sort"
              onPress={handleApplyFilters}
              variant="primary"
              style={styles.flex1}
            />
          </Row>
        </Card>
      </Layout>
    </Modal>
  );
};

const styles = StyleSheet.create({
  iconButton: {
    padding: 8,
  },
  selectableItem: {
    paddingVertical: 14,
    paddingHorizontal: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 8,
  },
  flex1: {
    flex: 1,
  },
  modalHeader: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomWidth: 1,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  scrollView: {
    flex: 1,
  },
  filterRow: {
    flexWrap: 'wrap',
    gap: 10,
  },
  filterChip: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderRadius: 20,
    minHeight: 44,
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  selectedText: {
    fontWeight: '700',
  },
  normalText: {
    fontWeight: '500',
  },
  footerCard: {
    borderTopWidth: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 16,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
});

export default SearchFiltersComponent;
