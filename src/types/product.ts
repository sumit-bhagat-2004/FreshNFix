/**
 * Product and Category Type Definitions
 * Comprehensive types for product catalog functionality
 */

// Base product interface
export interface Product {
  id: string;
  name: string;
  description: string;
  shortDescription?: string;
  price: number;
  originalPrice?: number; // For displaying discounts
  discountPercentage?: number;
  images: ProductImage[];
  category: ProductCategory;
  restaurant: Restaurant;

  // Ratings and reviews
  rating: number;
  reviewCount: number;

  // Availability
  isAvailable: boolean;
  estimatedDeliveryTime: string; // "30-45 min"

  // Dietary information
  dietary: DietaryInfo;
  nutritional?: NutritionalInfo;

  // Variants and customization
  variants?: ProductVariant[];
  addons?: ProductAddon[];

  // Inventory
  stockQuantity?: number;
  isLimitedQuantity: boolean;

  // Timestamps
  createdAt: string;
  updatedAt: string;

  // User-specific data
  isFavorite?: boolean;
  orderCount?: number; // How many times user has ordered this
}

export interface ProductImage {
  id: string;
  url: string;
  thumbnailUrl?: string;
  alt: string;
  isPrimary: boolean;
  order: number;
}

export interface ProductCategory {
  id: string;
  name: string;
  description?: string;
  icon: string; // emoji or icon name
  image?: string;
  color?: string;
  parentCategoryId?: string;
  subcategories?: ProductCategory[];
  productCount: number;
  isActive: boolean;
  displayOrder: number;
}

export interface Restaurant {
  id: string;
  name: string;
  description?: string;
  logo?: string;
  coverImage?: string;
  rating: number;
  reviewCount: number;
  deliveryFee: number;
  minimumOrder: number;
  estimatedDeliveryTime: string;
  isOpen: boolean;
  openingHours: OpeningHours[];
  cuisine: string[];
  address: RestaurantAddress;
  phone?: string;
}

export interface OpeningHours {
  dayOfWeek: number; // 0 = Sunday, 1 = Monday, etc.
  openTime: string; // "09:00"
  closeTime: string; // "22:00"
  isOpen: boolean;
}

export interface RestaurantAddress {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  deliveryRadius: number; // in kilometers
}

export interface DietaryInfo {
  isVegetarian: boolean;
  isVegan: boolean;
  isGlutenFree: boolean;
  isKeto: boolean;
  isHalal: boolean;
  isKosher: boolean;
  isDairyFree: boolean;
  isNutFree: boolean;
  spiceLevel: 'mild' | 'medium' | 'hot' | 'extra_hot';
  allergens: string[];
}

export interface NutritionalInfo {
  calories: number;
  protein: number; // grams
  carbs: number; // grams
  fat: number; // grams
  fiber: number; // grams
  sugar: number; // grams
  sodium: number; // mg
  servingSize: string;
}

export interface ProductVariant {
  id: string;
  name: string; // "Small", "Medium", "Large"
  priceModifier: number; // +2.00 for Large
  isDefault: boolean;
  isAvailable: boolean;
}

export interface ProductAddon {
  id: string;
  name: string;
  description?: string;
  price: number;
  category: 'extras' | 'sauces' | 'sides' | 'drinks';
  isRequired: boolean;
  maxQuantity: number;
  isAvailable: boolean;
}

// Search and filtering
export interface ProductFilter {
  categoryIds?: string[];
  restaurantIds?: string[];
  priceRange?: {
    min: number;
    max: number;
  };
  rating?: number; // minimum rating
  deliveryTime?: number; // maximum delivery time in minutes
  dietary?: Partial<DietaryInfo>;
  sortBy: 'relevance' | 'price_low' | 'price_high' | 'rating' | 'delivery_time' | 'popularity';
  onlyAvailable: boolean;
  onlyFavorites?: boolean;
}

export interface ProductSearchParams {
  query?: string;
  filters: ProductFilter;
  page: number;
  limit: number;
}

export interface ProductSearchResult {
  products: Product[];
  totalCount: number;
  hasMore: boolean;
  suggestions?: string[];
  filters: {
    categories: ProductCategory[];
    priceRange: { min: number; max: number };
    restaurants: Restaurant[];
  };
}

// Cart integration
export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  selectedVariant?: ProductVariant;
  selectedAddons: Array<{
    addon: ProductAddon;
    quantity: number;
  }>;
  specialInstructions?: string;
  totalPrice: number;
  addedAt: string;
}

// User preferences
export interface UserProductPreferences {
  favoriteCategories: string[];
  favoriteRestaurants: string[];
  dietaryRestrictions: Partial<DietaryInfo>;
  priceRange: { min: number; max: number };
  preferredDeliveryTime: 'fast' | 'scheduled';
  recentlyViewed: string[]; // product IDs
  searchHistory: string[];
}

// NEW: Define the shape of our combined search results
export type SearchResult = (Product & { type: 'product' }) | (Restaurant & { type: 'restaurant' });
