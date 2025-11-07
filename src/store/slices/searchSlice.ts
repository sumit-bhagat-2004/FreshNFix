/**
 * Search Slice
 * Manages search state, filters, and user interactions
 */

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  SearchState,
  SearchFilters,
  SearchSorting,
  SearchLocation,
  SearchSuggestion,
  VoiceSearchResult,
  BarcodeScanResult,
  SearchResult,
  SearchHistoryItem,
} from '../../types/search';

// Initial state from the guide
const initialState: SearchState = {
  // Current search
  currentQuery: '',
  currentFilters: {},
  currentSorting: { sortBy: 'relevance', order: 'desc' },

  // Results
  results: [],
  totalCount: 0,
  hasMore: false,
  isLoading: false,
  error: null,

  // UI state
  showFilters: false,
  activeFilterCount: 0,

  // Suggestions
  suggestions: [],
  showSuggestions: false,

  // History and saved searches
  searchHistory: [],
  savedSearches: [],

  // Voice search
  isVoiceSearchActive: false,

  // Barcode scanning
  isBarcodeScanning: false,
};

/**
 * Search Slice Definition
 */
const searchSlice = createSlice({
  name: 'search',
  initialState,
  reducers: {
    // Set search query
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.currentQuery = action.payload;
      // Clear results when query changes
      if (action.payload !== state.currentQuery) {
        state.results = [];
        state.totalCount = 0;
        state.hasMore = false;
      }
    },

    // Set search filters
    setSearchFilters: (state, action: PayloadAction<Partial<SearchFilters>>) => {
      state.currentFilters = { ...state.currentFilters, ...action.payload };
      // Calculate active filter count by checking each filter property
      let count = 0;
      const filters = state.currentFilters;

      if (filters.categories?.length) count++;
      if (filters.restaurants?.length) count++;
      if (filters.priceRange) count++;
      if (filters.minRating !== undefined) count++;
      if (filters.maxDeliveryTime !== undefined) count++;
      if (filters.maxDeliveryFee !== undefined) count++;
      if (filters.freeDeliveryOnly) count++;
      if (filters.dietary && Object.values(filters.dietary).some(v => v)) count++;
      if (filters.availableOnly) count++;
      if (filters.openNow) count++;
      if (filters.maxDistance !== undefined) count++;
      if (filters.onSaleOnly) count++;
      if (filters.hasOffers) count++;

      state.activeFilterCount = count;

      // Clear results when filters change
      state.results = [];
      state.totalCount = 0;
      state.hasMore = false;
    },

    // Clear all filters
    clearSearchFilters: state => {
      state.currentFilters = {};
      state.activeFilterCount = 0;
      state.results = [];
      state.totalCount = 0;
      state.hasMore = false;
    },

    // Set search sorting
    setSearchSorting: (state, action: PayloadAction<SearchSorting>) => {
      state.currentSorting = action.payload;
      // Clear results when sorting changes
      state.results = [];
      state.totalCount = 0;
      state.hasMore = false;
    },

    // Set search location
    setSearchLocation: (state, action: PayloadAction<SearchLocation | undefined>) => {
      if (action.payload === undefined) {
        state.currentLocation = undefined as any;
      } else {
        state.currentLocation = action.payload;
      }
      // Clear results when location changes
      state.results = [];
      state.totalCount = 0;
      state.hasMore = false;
    },

    // Toggle filters panel
    toggleFilters: state => {
      state.showFilters = !state.showFilters;
    },

    // Set filters visibility
    setShowFilters: (state, action: PayloadAction<boolean>) => {
      state.showFilters = action.payload;
    },

    // Set suggestions
    setSuggestions: (state, action: PayloadAction<SearchSuggestion[]>) => {
      state.suggestions = action.payload;
    },

    // Toggle suggestions visibility
    setShowSuggestions: (state, action: PayloadAction<boolean>) => {
      state.showSuggestions = action.payload;
    },

    // Select suggestion
    selectSuggestion: (state, action: PayloadAction<SearchSuggestion>) => {
      state.currentQuery = action.payload.text;
      state.showSuggestions = false;
    },

    // **VOICE SEARCH ACTIONS**
    startVoiceSearch: state => {
      state.isVoiceSearchActive = true;
      delete state.voiceSearchResult;
    },
    stopVoiceSearch: state => {
      state.isVoiceSearchActive = false;
    },
    setVoiceSearchResult: (state, action: PayloadAction<VoiceSearchResult>) => {
      state.voiceSearchResult = action.payload;
      state.currentQuery = action.payload.text;
      state.isVoiceSearchActive = false;
    },
    clearVoiceSearchResult: state => {
      delete state.voiceSearchResult;
    },

    // **BARCODE SCANNING ACTIONS**
    startBarcodeScanning: state => {
      state.isBarcodeScanning = true;
      delete state.barcodeScanResult;
    },
    stopBarcodeScanning: state => {
      state.isBarcodeScanning = false;
    },
    setBarcodeScanResult: (state, action: PayloadAction<BarcodeScanResult>) => {
      state.barcodeScanResult = action.payload;
      state.isBarcodeScanning = false;
    },
    clearBarcodeScanResult: state => {
      delete state.barcodeScanResult;
    },

    // **SEARCH HISTORY ACTIONS**
    addToSearchHistory: (
      state,
      action: PayloadAction<{
        query: string;
        resultCount: number;
      }>
    ) => {
      const historyItem = {
        id: Date.now().toString(),
        query: action.payload.query,
        timestamp: new Date().toISOString(),
        resultCount: action.payload.resultCount,
      };
      state.searchHistory = state.searchHistory.filter(item => item.query !== action.payload.query);
      state.searchHistory.unshift(historyItem);
      state.searchHistory = state.searchHistory.slice(0, 20);
    },
    removeFromSearchHistory: (state, action: PayloadAction<string>) => {
      state.searchHistory = state.searchHistory.filter(item => item.id !== action.payload);
    },
    clearSearchHistory: state => {
      state.searchHistory = [];
    },

    // **RESET ACTIONS**
    resetSearch: state => {
      state.currentQuery = '';
      state.currentFilters = {};
      state.currentSorting = { sortBy: 'relevance', order: 'desc' };
      state.results = [];
      state.totalCount = 0;
      state.hasMore = false;
      state.isLoading = false;
      state.error = null;
      state.activeFilterCount = 0;
      state.showSuggestions = false;
    },
    resetSearchUI: state => {
      state.showFilters = false;
      state.showSuggestions = false;
      state.isVoiceSearchActive = false;
      state.isBarcodeScanning = false;
    },
  },
});

// Export actions
export const {
  setSearchQuery,
  setSearchFilters,
  clearSearchFilters,
  setSearchSorting,
  setSearchLocation,
  toggleFilters,
  setShowFilters,
  setSuggestions,
  setShowSuggestions,
  selectSuggestion,
  startVoiceSearch,
  stopVoiceSearch,
  setVoiceSearchResult,
  clearVoiceSearchResult,
  startBarcodeScanning,
  stopBarcodeScanning,
  setBarcodeScanResult,
  clearBarcodeScanResult,
  addToSearchHistory,
  removeFromSearchHistory,
  clearSearchHistory,
  resetSearch,
  resetSearchUI,
} = searchSlice.actions;

// Export selectors
export const selectSearchState = (state: { search: SearchState }): SearchState => state.search;
export const selectSearchQuery = (state: { search: SearchState }): string =>
  state.search.currentQuery;
export const selectSearchFilters = (state: { search: SearchState }): SearchFilters =>
  state.search.currentFilters;
export const selectSearchResults = (state: { search: SearchState }): SearchResult[] =>
  state.search.results;
export const selectSearchSuggestions = (state: { search: SearchState }): SearchSuggestion[] =>
  state.search.suggestions;
export const selectSearchHistory = (state: { search: SearchState }): SearchHistoryItem[] =>
  state.search.searchHistory;

// Export reducer
export default searchSlice.reducer;
