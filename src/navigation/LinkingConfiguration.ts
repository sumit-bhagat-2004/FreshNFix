/**
 * Deep Linking Configuration
 * Handles all external links and navigation routing
 */

import { LinkingOptions } from '@react-navigation/native';
import { RootStackParamList } from '../types/navigation';

/**
 * URL prefixes that the app should handle
 */
const prefixes = [
  'freshnfix://', // Custom scheme for our app
  'https://www.freshnfix.com', // Universal link for our website
];

/**
 * Deep linking configuration
 */
export const linkingConfig: LinkingOptions<RootStackParamList> = {
  prefixes,
  config: {
    screens: {
      MainTabs: {
        screens: {
          HomeTab: {
            path: 'home',
            screens: {
              HomeScreen: '',
              CategoryList: 'category/:categoryId',
            },
          },
          SearchTab: 'search',
          CartTab: 'cart',
          OrdersTab: 'orders',
          ProfileTab: 'profile',
        },
      },
      ProductDetails: 'product/:productId',
      OrderDetails: 'order/:orderId',
      Settings: 'settings',
    },
  },
};
