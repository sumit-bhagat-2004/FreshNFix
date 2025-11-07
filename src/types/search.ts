/**
 * Search System Type Definitions
 * Comprehensive types for search and filtering functionality
 */

// Import existing types
import { Product, ProductCategory, Restaurant } from './product';

// Search query and parameters
export interface SearchQuery {
  text: string;
  filters: SearchFilters;
  sorting: SearchSorting;
  location?: SearchLocation;
}

// Comprehensive search filters
export interface SearchFilters {
  // Category filters
  categories?: string[];
  restaurants?: string[];

  // Price filters
  priceRange?: {
    min: number;
    max: number;
  };

  // Rating filter
  minRating?: number;

  // Delivery filters
  maxDeliveryTime?: number; // in minutes
  maxDeliveryFee?: number;
  freeDeliveryOnly?: boolean;

  // Dietary restrictions
  dietary?: {
    vegetarian?: boolean;
    vegan?: boolean;
    glutenFree?: boolean;
    keto?: boolean;
    halal?: boolean;
    kosher?: boolean;
    dairyFree?: boolean;
    nutFree?: boolean;
  };

  // Availability
  availableOnly?: boolean;
  openNow?: boolean;

  // Distance (for location-based search)
  maxDistance?: number; // in kilometers

  // Promotions
  onSaleOnly?: boolean;
  hasOffers?: boolean;
}

// Search sorting options
export interface SearchSorting {
  sortBy:
    | 'relevance'
    | 'price_low'
    | 'price_high'
    | 'rating'
    | 'distance'
    | 'delivery_time'
    | 'popularity'
    | 'newest';
  order: 'asc' | 'desc';
}

// Location for location-based search
export interface SearchLocation {
  latitude: number;
  longitude: number;
  radius: number;
  address?: string;
}

// Search results
export interface SearchResults {
  query: SearchQuery;
  results: SearchResult[];
  totalCount: number;
  hasMore: boolean;
  suggestions?: string[];
  correctedQuery?: string;
  searchTime: number;
  page: number;

  // Faceted search data
  facets: {
    categories: CategoryFacet[];
    priceRanges: PriceRangeFacet[];
    restaurants: RestaurantFacet[];
    ratings: RatingFacet[];
  };
}

// Individual search result
export interface SearchResult {
  id: string;
  type: 'product' | 'restaurant' | 'category';
  score: number; // relevance score

  // Product result
  product?: Product;

  // Restaurant result
  restaurant?: Restaurant;

  // Category result
  category?: ProductCategory;

  // Additional metadata
  matchedTerms: string[];
  highlightedTitle?: string;
  highlightedDescription?: string;
  distance?: number;
  estimatedDeliveryTime?: string;
}

// Search facets for filtering UI
export interface CategoryFacet {
  categoryId: string;
  categoryName: string;
  count: number;
  selected: boolean;
}

export interface PriceRangeFacet {
  range: string; // "0-10", "10-20", "20-30", "30+"
  min: number;
  max: number;
  count: number;
  selected: boolean;
}

export interface RestaurantFacet {
  restaurantId: string;
  restaurantName: string;
  count: number;
  selected: boolean;
}

export interface RatingFacet {
  rating: number; // 4, 3, 2, 1
  count: number;
  selected: boolean;
}

// Search suggestions
export interface SearchSuggestion {
  id: string;
  text: string;
  type: 'query' | 'product' | 'restaurant' | 'category';
  score: number;
  metadata?: Record<string, any>;
}

// Search history
export interface SearchHistoryItem {
  id: string;
  query: string;
  timestamp: string;
  resultCount: number;
  userId?: string;
}

// Saved searches
export interface SavedSearch {
  id: string;
  name: string;
  query: SearchQuery;
  userId: string;
  createdAt: string;
  lastUsed: string;
  useCount: number;
  notifications: boolean; // notify when new results match
}

// Voice search
export interface VoiceSearchResult {
  text: string;
  confidence: number;
  alternatives?: string[];
  language: string;
}

// Barcode scan result
export interface BarcodeScanResult {
  code: string;
  type: 'EAN13' | 'UPC' | 'QR' | 'CODE128';
  product?: Product;
}

// Search analytics
export interface SearchAnalytics {
  searchTerm: string;
  resultCount: number;
  clickThroughRate: number;
  averagePosition: number;
  conversionRate: number;
  popularQueries: string[];
  noResultQueries: string[];
}

// Search state for Redux
export interface SearchState {
  // Current search
  currentQuery: string;
  currentFilters: SearchFilters;
  currentSorting: SearchSorting;
  currentLocation?: SearchLocation;

  // Results
  results: SearchResult[];
  totalCount: number;
  hasMore: boolean;
  isLoading: boolean;
  error: string | null;

  // UI state
  showFilters: boolean;
  activeFilterCount: number;

  // Suggestions
  suggestions: SearchSuggestion[];
  showSuggestions: boolean;

  // History and saved searches
  searchHistory: SearchHistoryItem[];
  savedSearches: SavedSearch[];

  // Voice search
  isVoiceSearchActive: boolean;
  voiceSearchResult?: VoiceSearchResult;

  // Barcode scanning
  isBarcodeScanning: boolean;
  barcodeScanResult?: BarcodeScanResult;
}
