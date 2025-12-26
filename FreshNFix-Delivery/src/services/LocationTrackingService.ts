import Geolocation from '@react-native-community/geolocation';
import { Platform, PermissionsAndroid, AppState, AppStateStatus } from 'react-native';

interface LocationUpdate {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

type LocationCallback = (location: LocationUpdate) => void;
type ErrorCallback = (error: string) => void;

class LocationTrackingService {
  private watchId: number | null = null;
  private isTracking: boolean = false;
  private callbacks: LocationCallback[] = [];
  private errorCallbacks: ErrorCallback[] = [];
  private appState: AppStateStatus = AppState.currentState;

  constructor() {
    // Listen to app state changes
    AppState.addEventListener('change', this.handleAppStateChange);
  }

  private handleAppStateChange = (nextAppState: AppStateStatus) => {
    if (
      this.appState.match(/inactive|background/) &&
      nextAppState === 'active' &&
      this.isTracking
    ) {
      // App has come to the foreground, restart tracking
      console.log('App foregrounded, restarting location tracking');
      this.startTracking();
    }
    this.appState = nextAppState;
  };

  /**
   * Request location permissions (Android)
   */
  private async requestLocationPermission(): Promise<boolean> {
    if (Platform.OS === 'ios') {
      return true; // iOS permissions handled via Info.plist
    }

    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Location Permission',
          message: 'FreshNFix Delivery needs access to your location to track deliveries',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        }
      );

      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        console.log('Location permission granted');
        return true;
      } else {
        console.log('Location permission denied');
        return false;
      }
    } catch (err) {
      console.warn('Error requesting location permission:', err);
      return false;
    }
  }

  /**
   * Subscribe to location updates
   */
  public subscribe(callback: LocationCallback): () => void {
    this.callbacks.push(callback);
    console.log('📝 Callback registered. Total callbacks:', this.callbacks.length);
    
    // Return unsubscribe function
    return () => {
      const lengthBefore = this.callbacks.length;
      this.callbacks = this.callbacks.filter(cb => cb !== callback);
      console.log('🗑️ Callback unregistered. Callbacks:', lengthBefore, '→', this.callbacks.length);
    };
  }

  /**
   * Subscribe to location errors
   */
  public subscribeToErrors(callback: ErrorCallback): () => void {
    this.errorCallbacks.push(callback);
    
    return () => {
      this.errorCallbacks = this.errorCallbacks.filter(cb => cb !== callback);
    };
  }

  /**
   * Get current location once
   */
  public async getCurrentLocation(): Promise<LocationUpdate> {
    const hasPermission = await this.requestLocationPermission();
    
    if (!hasPermission) {
      throw new Error('Location permission not granted');
    }

    return new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        position => {
          const location: LocationUpdate = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp,
          };
          resolve(location);
        },
        error => {
          console.error('Error getting current location:', error);
          reject(error.message);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
        }
      );
    });
  }

  /**
   * Start continuous location tracking
   */
  public async startTracking(): Promise<void> {
    if (this.isTracking) {
      console.log('Already tracking location');
      return;
    }

    const hasPermission = await this.requestLocationPermission();
    
    if (!hasPermission) {
      const error = 'Location permission not granted';
      this.errorCallbacks.forEach(cb => cb(error));
      throw new Error(error);
    }

    // Stop any existing watch
    if (this.watchId !== null) {
      Geolocation.clearWatch(this.watchId);
    }

    this.watchId = Geolocation.watchPosition(
      position => {
        const location: LocationUpdate = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        };

        console.log('Location update:', location);
        console.log('🔔 Notifying callbacks:', {
          callbackCount: this.callbacks.length,
          callbacks: this.callbacks.map((cb, i) => `callback_${i}`)
        });
        
        // Notify all subscribers
        this.callbacks.forEach((callback, index) => {
          console.log(`📞 Calling callback ${index}...`);
          try {
            callback(location);
            console.log(`✅ Callback ${index} completed`);
          } catch (error) {
            console.error(`❌ Callback ${index} error:`, error);
          }
        });
      },
      error => {
        console.error('Location tracking error:', error);
        const errorMsg = error.message || 'Unknown location error';
        this.errorCallbacks.forEach(cb => cb(errorMsg));
      },
      {
        enableHighAccuracy: true,
        distanceFilter: 10, // Update every 10 meters
        interval: 10000, // Update every 10 seconds (Android)
        fastestInterval: 5000, // Fastest update: 5 seconds (Android)
        showsBackgroundLocationIndicator: true, // iOS
      }
    );

    this.isTracking = true;
    console.log('Started location tracking with watchId:', this.watchId);
  }

  /**
   * Stop location tracking
   */
  public stopTracking(): void {
    if (this.watchId !== null) {
      Geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    
    this.isTracking = false;
    console.log('Stopped location tracking');
  }

  /**
   * Check if currently tracking
   */
  public isCurrentlyTracking(): boolean {
    return this.isTracking;
  }

  /**
   * Cleanup
   */
  public cleanup(): void {
    this.stopTracking();
    this.callbacks = [];
    this.errorCallbacks = [];
    AppState.removeEventListener('change', this.handleAppStateChange);
  }
}

// Singleton instance
export default new LocationTrackingService();
