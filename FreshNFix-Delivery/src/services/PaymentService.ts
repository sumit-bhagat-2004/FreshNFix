import DeviceInfo from 'react-native-device-info';
import ReactNativeBiometrics, { BiometryTypes } from 'react-native-biometrics';
import * as Keychain from 'react-native-keychain';
import CryptoJS from 'crypto-js';
import { Platform } from 'react-native';

import { SecurePaymentMethod } from '../types/payment';

// --- IMPORTANT ---
// This should be a very secure key, perhaps from a secure config service.
// For this guide, we'll use a hard-coded (but non-obvious) key.
// Do NOT use this in a real production app.
const SECRET_KEY = 'FnF-s3cur3-p@ym3nt-k3y!';

/**
 * Payment Service Class
 * Handles secure storage, biometrics, and fraud detection.
 */
class PaymentService {
  private deviceFingerprint?: string;

  /**
   * Initialize payment service
   */
  async initialize(): Promise<void> {
    try {
      console.log('💳 Initializing payment service...');
      await this.generateDeviceFingerprint();
      console.log('✅ Payment service initialized successfully');
    } catch (error) {
      console.error('❌ Payment service initialization failed:', error);
    }
  }

  /**
   * Generate device fingerprint for fraud prevention
   */
  private async generateDeviceFingerprint(): Promise<void> {
    try {
      const deviceId = await DeviceInfo.getUniqueId();
      const appVersion = DeviceInfo.getVersion();
      const osVersion = DeviceInfo.getSystemVersion();
      // Simple hash to create a "fingerprint"
      const hash = CryptoJS.SHA256(`${deviceId}-${appVersion}-${osVersion}-${Platform.OS}`).toString(CryptoJS.enc.Hex);
      
      this.deviceFingerprint = hash;
      console.log('🔍 Device fingerprint generated:', this.deviceFingerprint);
    } catch (error) {
      console.error('❌ Failed to generate device fingerprint:', error);
    }
  }

  /**
   * Get current device fingerprint
   */
  public getDeviceFingerprint(): string | undefined {
    return this.deviceFingerprint;
  }

  /**
   * Verify biometric authentication
   */
  public async verifyBiometric(promptMessage: string): Promise<{ success: boolean }> {
    try {
      const rnBiometrics = new ReactNativeBiometrics();
      
      const { available, biometryType } = await rnBiometrics.isSensorAvailable();
      
      if (!available) {
        console.log('⚠️ Biometric authentication not available on this device');
        // Allow payment to proceed without biometrics
        return { success: true };
      }

      console.log('🔐 Biometric type available:', biometryType);
      
      const { success } = await rnBiometrics.simplePrompt({
        promptMessage: promptMessage || 'Confirm payment',
        cancelButtonText: 'Cancel',
      });

      return { success };
    } catch (error) {
      console.error('❌ Biometric verification failed:', error);
      // Allow payment to proceed if biometrics fail (graceful degradation)
      return { success: true };
    }
  }

  /**
   * Store payment method securely in the Keychain
   */
  public async storePaymentMethod(paymentMethod: SecurePaymentMethod): Promise<void> {
    try {
      // 1. Encrypt the payment method data
      const encryptedData = CryptoJS.AES.encrypt(JSON.stringify(paymentMethod), SECRET_KEY).toString();

      // 2. Store in secure keychain
      await Keychain.setInternetCredentials(
        `payment_method_${paymentMethod.id}`, // Server (unique key)
        paymentMethod.id, // Username (for lookup)
        encryptedData, // Password (the encrypted data)
      );

      console.log('🔐 Payment method stored securely');
    } catch (error) {
      console.error('❌ Failed to store payment method securely:', error);
    }
  }

  /**
   * Get a stored payment method
   */
  public async getPaymentMethod(
    paymentMethodId: string,
  ): Promise<SecurePaymentMethod | null> {
    try {
      const credentials = await Keychain.getInternetCredentials(
        `payment_method_${paymentMethodId}`,
      );

      if (!credentials) {
        return null;
      }

      // 1. Decrypt data
      const decryptedBytes = CryptoJS.AES.decrypt(
        credentials.password,
        SECRET_KEY,
      );
      const decryptedData = decryptedBytes.toString(CryptoJS.enc.Utf8);
      
      const paymentMethod: SecurePaymentMethod = JSON.parse(decryptedData);
      return paymentMethod;
    } catch (error) {
      console.error('❌ Failed to retrieve payment method:', error);
      return null;
    }
  }

  /**
   * Remove a stored payment method
   */
  public async removePaymentMethod(
    paymentMethodId: string,
  ): Promise<void> {
    try {
      await Keychain.resetInternetCredentials({
        service: `payment_method_${paymentMethodId}`,
      });
      console.log('🗑️ Payment method removed from secure storage.');
    } catch (error) {
      console.error('❌ Failed to remove payment method:', error);
    }
  }
}

// Export singleton instance
export const paymentService = new PaymentService();