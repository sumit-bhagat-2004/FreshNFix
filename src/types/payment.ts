/**
 * Payment Integration and Security Type Definitions
 * Based on Feature 13, but adapted for our existing architecture.
 */

// A secure, tokenized payment method (like a saved card)
// This is what we will store in our UserProfilesTable
export interface SecurePaymentMethod {
  id: string; // Our unique ID (e.g., 'pay_abc123')
  type: 'card'; // We'll start with just cards
  displayName: string; // e.g., "Visa •••• 4242"
  last4: string;
  brand: string;
  expiry: string; // e.g., "12/28"

  // In a real system, this would be a token from Razorpay,
  // not the card details themselves.
  // We are storing this mock data in our 'paymentMethods'
  // array in the UserProfilesTable.
}

// Defines the data needed to perform a biometric check
export interface BiometricVerificationRequest {
  promptMessage: string;
}

// Defines the successful result of a biometric check
export interface BiometricVerificationResponse {
  success: boolean;
  signature?: string; // Some biometric systems provide a signature
}