import React, { useState, useEffect } from 'react';
import {
  TextInput,
  StyleSheet,
  TextInputProps,
  TouchableOpacity,
  FlatList,
  View,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import Icon from 'react-native-vector-icons/Feather';
import { Box } from '../Layout/Layout';
import VoiceSearch from './VoiceSearch';
import SearchHistoryList from './SearchHistoryList';
import SavedSearchesList from './SavedSearchesList';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types/navigation';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import {
  startBarcodeScanning,
  setSearchQuery,
  setShowSuggestions,
  selectSearchState,
  selectSearchQuery,
} from '../../store/slices/searchSlice';
import { useGetSearchSuggestionsQuery } from '../../store/apiSlice';
import { Typography } from '../Typography/Typography';

// Define the props for our component
interface SearchInputProps extends TextInputProps {
  onFilterPress?: () => void;
  onVoiceResult?: (result: string) => void;
  onBarcodeResult?: (result: string) => void;
  showVoiceSearch?: boolean;
  showBarcodeScanner?: boolean;
}

// MODIFIED: Wrap the component in React.forwardRef
const SearchInput = React.forwardRef<TextInput, SearchInputProps>(
  (
    {
      onFilterPress,
      onVoiceResult,
      onBarcodeResult,
      showVoiceSearch = true,
      showBarcodeScanner = true,
      ...props
    },
    ref
  ) => {
    const { theme } = useTheme();
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
    const dispatch = useAppDispatch();

    // Get search state from Redux
    const currentQuery = useAppSelector(selectSearchQuery);
    const { showSuggestions } = useAppSelector(selectSearchState);

    // Local state for input value and focus
    const [inputValue, setInputValue] = useState(currentQuery);
    const [isFocused, setIsFocused] = useState(false);
    
    // Sync local input value with Redux state (for voice/barcode results)
    // Only update if the change came from outside (not from typing)
    useEffect(() => {
      // Only sync if currentQuery changed and is different from our local state
      if (currentQuery && currentQuery !== inputValue) {
        console.log('SearchInput: Syncing inputValue with Redux currentQuery:', currentQuery);
        setInputValue(currentQuery);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentQuery]); // Intentionally omitting inputValue to avoid infinite loop
    
    // Voice search enabled with @appcitor/react-native-voice-to-text
    // Compatible with React Native 0.81 New Architecture
    const [isSpeechRecognitionAvailable, setIsSpeechRecognitionAvailable] = useState(false);

    // Check voice recognition availability on mount
    useEffect(() => {
      const checkVoiceAvailability = async (): Promise<void> => {
        try {
          const VoiceToText = (await import('@appcitor/react-native-voice-to-text')).default;
          const isAvailable = await VoiceToText.isRecognitionAvailable();
          setIsSpeechRecognitionAvailable(isAvailable);
        } catch (error) {
          console.log('Voice recognition not available:', error);
          setIsSpeechRecognitionAvailable(false);
        }
      };
      checkVoiceAvailability();
    }, []);

    // Fetch suggestions when input has 2+ characters
    const { data: suggestionsData } = useGetSearchSuggestionsQuery(inputValue, {
      skip: inputValue.length < 2,
    });

    // Handle input change
    const handleInputChange = (text: string): void => {
      setInputValue(text);
      dispatch(setSearchQuery(text));
      if (text.length >= 2) {
        dispatch(setShowSuggestions(true));
      } else {
        dispatch(setShowSuggestions(false));
      }
    };

    // Handle suggestion press
    const handleSuggestionPress = (suggestion: string): void => {
      setInputValue(suggestion);
      dispatch(setSearchQuery(suggestion));
      dispatch(setShowSuggestions(false));
      setIsFocused(false);
    };

    // Handle barcode scanner
    const handleBarcodeScanner = (): void => {
      dispatch(startBarcodeScanning());
      navigation.navigate('BarcodeScanner');
    };

    // Determine what to show
    const shouldShowSuggestions =
      isFocused &&
      showSuggestions &&
      inputValue.length >= 2 &&
      suggestionsData &&
      suggestionsData.length > 0;
    // MODIFIED: Show history/saved only if input is empty and suggestions aren't showing
    const shouldShowHistoryAndSaved =
      isFocused && inputValue.length === 0 && !shouldShowSuggestions;

    return (
      <View style={styles.wrapper}>
        <Box
          flexDirection="row"
          alignItems="center"
          backgroundColor="surface"
          borderRadius="lg"
          paddingHorizontal="md"
          style={styles.container}
        >
          {/* Search Icon */}
          <Icon name="search" size={20} color={theme.colors.textSecondary} style={styles.icon} />

          {/* TextInput */}
          <TextInput
            ref={ref}
            style={[
              styles.input,
              {
                color: theme.colors.text,
              },
            ]}
            placeholderTextColor={theme.colors.textSecondary}
            placeholder="Search for products or restaurants..."
            returnKeyType="search"
            clearButtonMode="while-editing"
            value={inputValue}
            onChangeText={handleInputChange}
            onFocus={() => {
              setIsFocused(true);
              if (inputValue.length >= 2) {
                dispatch(setShowSuggestions(true));
              }
            }}
            onBlur={() => {
              // Delay hiding to allow presses on suggestions/history
              setTimeout(() => {
                setIsFocused(false);
                dispatch(setShowSuggestions(false));
              }, 200);
            }}
            {...props}
          />

          {/* Voice Search Button */}
          {showVoiceSearch && onVoiceResult && isSpeechRecognitionAvailable && (
            <VoiceSearch onVoiceResult={onVoiceResult} />
          )}

          {/* Barcode Scanner Button */}
          {showBarcodeScanner && onBarcodeResult && (
            <TouchableOpacity onPress={handleBarcodeScanner} style={styles.barcodeButton}>
              <Icon name="camera" size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          )}

          {/* Filter Button */}
          {onFilterPress && (
            <TouchableOpacity onPress={onFilterPress} style={styles.filterButton}>
              <Icon name="filter" size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          )}
        </Box>

        {/* Suggestions List */}
        {shouldShowSuggestions && (
          <Box style={styles.listContainer}>
            <Box
              backgroundColor="surface"
              borderRadius="md"
              style={StyleSheet.flatten([
                styles.suggestionsContainer,
                {
                  borderColor: theme.colors.border,
                },
              ])}
            >
              <FlatList
                data={suggestionsData?.slice(0, 8)}
                keyExtractor={item => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.listItem,
                      {
                        borderBottomColor: theme.colors.border,
                      },
                    ]}
                    onPress={() => handleSuggestionPress(item.text)}
                  >
                    <Box style={styles.suggestionRow}>
                      <Icon name="search" size={16} color={theme.colors.textSecondary} />
                      <Typography variant="body2" numberOfLines={1} style={styles.suggestionText}>
                        {item.text}
                      </Typography>
                    </Box>
                  </TouchableOpacity>
                )}
              />
            </Box>
          </Box>
        )}

        {/* History List */}
        {shouldShowHistoryAndSaved && (
          <Box style={styles.listContainer}>
            <SearchHistoryList />
            {/* NEW: Render Saved Searches below History */}
            <SavedSearchesList />
          </Box>
        )}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    zIndex: 1,
  },
  container: {
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  icon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: 48,
    paddingVertical: 12,
  },
  barcodeButton: {
    paddingLeft: 8,
  },
  filterButton: {
    paddingLeft: 12,
  },
  listContainer: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    zIndex: 1000,
    marginTop: 4,
  },
  listItem: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  suggestionText: {
    flex: 1,
  },
  suggestionsContainer: {
    maxHeight: 250,
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
});

export default SearchInput;
