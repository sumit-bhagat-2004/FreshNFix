import React from 'react';
import { FlatList, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useAppSelector, useAppDispatch } from '../../hooks/redux';
import { useGetUserSearchHistoryQuery, useClearSearchHistoryMutation } from '../../store/apiSlice';
import { setSearchQuery, setShowSuggestions } from '../../store/slices/searchSlice';
import { Typography } from '../Typography/Typography';
import { Box } from '../Layout/Layout';
import { useTheme } from '../../contexts/ThemeContext';
import Icon from 'react-native-vector-icons/Feather';

const SearchHistoryList: React.FC = () => {
  const { theme } = useTheme();
  const dispatch = useAppDispatch();
  const userId = useAppSelector(state => state.auth.user?.id);

  // Fetch search history for the current user
  const { data: history, isLoading } = useGetUserSearchHistoryQuery(userId || '', {
    skip: !userId, // Don't fetch if not logged in
  });

  // Mutation to clear history
  const [clearHistory, { isLoading: isClearing }] = useClearSearchHistoryMutation();

  const handleHistoryItemPress = (query: string): void => {
    dispatch(setSearchQuery(query));
    dispatch(setShowSuggestions(false)); // Hide suggestions/history list
    // The HomeScreen will automatically trigger the search
  };

  const handleClearHistory = (): void => {
    Alert.alert(
      'Clear Search History',
      'Are you sure you want to clear your entire search history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async (): Promise<void> => {
            if (userId) {
              try {
                await clearHistory(userId).unwrap();
              } catch (error) {
                console.error('Failed to clear history:', error);
                Alert.alert('Error', 'Could not clear search history.');
              }
            }
          },
        },
      ]
    );
  };

  if (!userId || isLoading || !history || history.length === 0) {
    // Don't show anything if loading, not logged in, or no history
    return null;
  }

  return (
    <Box style={{ marginTop: theme.spacing.sm }}>
      <Box
        backgroundColor="surface"
        borderRadius="md"
        style={StyleSheet.flatten([
          styles.container,
          {
            borderColor: theme.colors.border,
            borderRadius: theme.borderRadius.md,
          },
        ])}
      >
        <Box
          flexDirection="row"
          justifyContent="space-between"
          alignItems="center"
          paddingHorizontal="md"
          paddingVertical="sm"
          style={StyleSheet.flatten([styles.header, { borderBottomColor: theme.colors.border }])}
        >
          <Typography variant="subtitle2">Recent Searches</Typography>
          <TouchableOpacity onPress={handleClearHistory} disabled={isClearing}>
            <Typography variant="caption" color="primary">
              {isClearing ? 'Clearing...' : 'Clear All'}
            </Typography>
          </TouchableOpacity>
        </Box>
        <FlatList
          data={history}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={StyleSheet.flatten([
                styles.historyItem,
                {
                  borderBottomColor: theme.colors.border,
                  paddingHorizontal: theme.spacing.md,
                  paddingVertical: theme.spacing.sm,
                },
              ])}
              onPress={() => handleHistoryItemPress(item.query)}
            >
              <Box style={styles.rowContainer}>
                <Icon name="clock" size={16} color={theme.colors.textSecondary} />
                <Typography variant="body2" style={styles.queryText}>
                  {item.query}
                </Typography>
              </Box>
            </TouchableOpacity>
          )}
        />
      </Box>
    </Box>
  );
};

const styles = StyleSheet.create({
  container: {
    maxHeight: 250, // Limit height
    borderWidth: 1,
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  header: {
    borderBottomWidth: 1,
  },
  historyItem: {
    borderBottomWidth: 1,
  },
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  queryText: {
    flex: 1,
  },
});

export default SearchHistoryList;
