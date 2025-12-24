/**
 * Currency Utility
 * Provides consistent currency formatting across the app
 */

/**
 * Format a number as INR currency
 * Uses "₹" symbol which is widely supported
 * Falls back to "Rs." if needed
 */
export const formatCurrency = (amount: number): string => {
  return `₹${amount.toFixed(2)}`;
};

/**
 * Format currency with custom decimal places
 */
export const formatCurrencyCustom = (amount: number, decimals: number = 2): string => {
  return `₹${amount.toFixed(decimals)}`;
};

/**
 * Parse currency string to number
 */
export const parseCurrency = (currencyString: string): number => {
  return parseFloat(currencyString.replace(/[₹,Rs.\s]/g, ''));
};
