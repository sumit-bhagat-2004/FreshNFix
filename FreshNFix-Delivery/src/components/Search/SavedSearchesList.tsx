import React from 'react';
import { FlatList, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useAppSelector, useAppDispatch } from '../../hooks/redux';
import { useGetSavedSearchesQuery, useDeleteSavedSearchMutation } from '../../store/apiSlice';
import {
  setSearchQuery,
  setSearchFilters,
  setSearchSorting,
  setShowSuggestions,
} from '../../store/slices/searchSlice';
import { Typography } from '../Typography/Typography';
import { Box, Card } from '../Layout/Layout';
import { useTheme } from '../../contexts/ThemeContext';
import Icon from 'react-native-vector-icons/Feather';
import { SavedSearch } from '../../types/search';

const SavedSearchesList: React.FC = () => {
  const { theme } = useTheme();
  const dispatch = useAppDispatch();
  const userId = useAppSelector(state => state.auth.user?.id);

  // Fetch saved searches
  const { data: savedSearches, isLoading } = useGetSavedSearchesQuery(userId || '', {
    skip: !userId,
  });

  // Mutation to delete a saved search
  const [deleteSearch, { isLoading: isDeleting }] = useDeleteSavedSearchMutation();

  const handleSavedSearchPress = (savedSearch: SavedSearch): void => {
    // Apply the saved query, filters, and sorting
    dispatch(setSearchQuery(savedSearch.query.text));
    dispatch(setSearchFilters(savedSearch.query.filters));
    dispatch(setSearchSorting(savedSearch.query.sorting));
    dispatch(setShowSuggestions(false)); // Hide the list
    // The HomeScreen will automatically trigger the search with these new settings
  };

  const handleDeletePress = (searchId: string): void => {
    Alert.alert('Delete Saved Search', 'Are you sure you want to delete this saved search?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async (): Promise<void> => {
          if (userId) {
            try {
              await deleteSearch({ userId, searchId }).unwrap();
            } catch (error) {
              console.error('Failed to delete saved search:', error);
              Alert.alert('Error', 'Could not delete the saved search.');
            }
          }
        },
      },
    ]);
  };

  if (!userId || isLoading || !savedSearches || savedSearches.length === 0) {
    return null; // Don't show if loading, not logged in, or no saved searches
  }

  return (
    <Box style={{ marginTop: theme.spacing.md }}>
      <Card
        elevation="medium"
        style={[
          styles.container,
          {
            borderColor: theme.colors.border,
            borderRadius: theme.borderRadius.md,
          },
        ]}
      >
        <Box
          flexDirection="row"
          justifyContent="space-between"
          alignItems="center"
          paddingHorizontal="md"
          paddingVertical="sm"
          style={StyleSheet.flatten([
            styles.header,
            {
              borderBottomColor: theme.colors.border,
            },
          ])}
        >
          <Typography variant="subtitle2">Saved Searches</Typography>
          {/* Maybe add an "Edit" button later */}
        </Box>
        <FlatList
          data={savedSearches}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.listItem,
                {
                  paddingVertical: theme.spacing.sm,
                  paddingHorizontal: theme.spacing.md,
                  borderBottomColor: theme.colors.border,
                },
              ]}
              onPress={() => handleSavedSearchPress(item)}
            >
              <Box
                flexDirection="row"
                alignItems="center"
                style={StyleSheet.flatten([
                  styles.itemContent,
                  {
                    marginRight: theme.spacing.sm,
                    gap: theme.spacing.sm,
                  },
                ])}
              >
                <Icon name="save" size={16} color={theme.colors.textSecondary} />
                <Typography variant="body2" style={styles.itemText} numberOfLines={1}>
                  {item.name}
                </Typography>
              </Box>
              <TouchableOpacity
                onPress={() => handleDeletePress(item.id)}
                disabled={isDeleting}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Icon name="trash-2" size={18} color={theme.colors.error} />
              </TouchableOpacity>
            </TouchableOpacity>
          )}
        />
      </Card>
    </Box>
  );
};

const styles = StyleSheet.create({
  container: {
    maxHeight: 250,
    borderWidth: 1,
  },
  header: {
    borderBottomWidth: 1,
  },
  listItem: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemContent: {
    flex: 1,
    marginRight: 8,
    gap: 8,
  },
  itemText: {
    flex: 1,
  },
});

export default SavedSearchesList;
