/**
 * User Type Definitions
 * Types related to user profiles, addresses, and preferences
 */

export interface Address {
  id: string;
  userId: string;
  type: 'home' | 'work' | 'other';
  label: string;

  // Address components
  streetAddress: string;
  apartment?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;

  // Coordinates for delivery optimization
  latitude?: number;
  longitude?: number;

  // Contact information
  contactName?: string;
  contactPhone?: string;

  // Delivery preferences
  deliveryInstructions?: string;
  isDefault: boolean;

  // Metadata
  createdAt: string;
  updatedAt: string;
  isVerified: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  phoneNumber: string;
  avatar?: string;

  // Role for staff management
  role: 'admin' | 'inventory_manager' | 'delivery_boy' | 'customer';

  // Preferences
  dietaryRestrictions: string[];
  favoriteCuisines: string[];
  preferredPaymentMethod?: string;

  // Loyalty program
  loyaltyPoints: number;
  loyaltyTier: 'bronze' | 'silver' | 'gold' | 'platinum';

  // Account settings
  notifications: {
    orderUpdates: boolean;
    promotions: boolean;
    deliveryUpdates: boolean;
    smsNotifications: boolean;
  };

  // Metadata
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
}

export interface Staff {
  id: string;
  userId: string; // Cognito user ID
  name: string;
  phoneNumber: string;
  email?: string;
  role: 'admin' | 'inventory_manager' | 'delivery_boy';
  isActive: boolean;
  assignedOrders?: string[]; // For delivery boys
  createdAt: string;
  updatedAt: string;
}
