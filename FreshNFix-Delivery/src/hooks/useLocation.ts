import { useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import { SearchLocation } from '../types/search';

interface LocationState {
  location: SearchLocation | null;
  loading: boolean;
  error: string | null;
  permissionGranted: boolean | null;
}

interface UseLocationReturn extends LocationState {
  getCurrentLocation: () => Promise<void>;
  requestLocationPermission: () => Promise<boolean>;
}

export const useLocation = (): UseLocationReturn => {
  const [locationState, setLocationState] = useState<LocationState>({
    location: null,
    loading: false,
    error: null,
    permissionGranted: null,
  });

  const requestLocationPermission = async (): Promise<boolean> => {
    console.log('🔍 Requesting location permission...');

    if (Platform.OS === 'ios') {
      console.log('📱 iOS: Requesting location authorization...');
      const auth = await Geolocation.requestAuthorization('whenInUse');
      console.log('📱 iOS: Authorization result:', auth);

      if (auth === 'granted') {
        setLocationState(prev => ({ ...prev, permissionGranted: true }));
        return true;
      } else {
        setLocationState(prev => ({
          ...prev,
          permissionGranted: false,
          error: 'Location permission denied.',
        }));
        return false;
      }
    }

    if (Platform.OS === 'android') {
      console.log('🤖 Android: Requesting location permission...');
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'This app needs access to your location for search results.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        console.log('🤖 Android: Permission result:', granted);

        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          setLocationState(prev => ({ ...prev, permissionGranted: true }));
          return true;
        } else {
          setLocationState(prev => ({
            ...prev,
            permissionGranted: false,
            error: 'Location permission denied.',
          }));
          return false;
        }
      } catch (err) {
        console.warn('❌ Android permission request error:', err);
        setLocationState(prev => ({
          ...prev,
          permissionGranted: false,
          error: 'Error requesting location permission.',
        }));
        return false;
      }
    }
    return false; // Should not reach here
  };

  const getCurrentLocation = async (): Promise<SearchLocation | null> => {
    console.log('📍 Getting current location...');
    setLocationState(prev => ({ ...prev, loading: true, error: null }));

    const hasPermission = await requestLocationPermission();
    console.log('📍 Permission result:', hasPermission);

    if (!hasPermission) {
      console.log('❌ No permission, stopping location fetch');
      setLocationState(prev => ({ ...prev, loading: false }));
      return null;
    }

    console.log('✅ Permission granted, fetching location...');
    return new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        position => {
          const { latitude, longitude } = position.coords;
          console.log('📍 Location fetched successfully:', { latitude, longitude });
          const currentLocation: SearchLocation = {
            latitude,
            longitude,
            radius: 10, // Default radius in KM, adjust as needed
          };
          setLocationState({
            location: currentLocation,
            loading: false,
            error: null,
            permissionGranted: true,
          });
          resolve(currentLocation);
        },
        error => {
          console.warn('⚠️ Geolocation Error:', error.code, error.message);
          
          // Provide more helpful error messages
          let errorMessage = 'Could not get location.';
          if (error.code === 3) {
            errorMessage = 'Location request timed out. Using default location.';
            console.log('📍 Using fallback location (timeout)');
          } else if (error.code === 2) {
            errorMessage = 'Location unavailable. Using default location.';
            console.log('📍 Using fallback location (unavailable)');
          } else if (error.code === 1) {
            errorMessage = 'Location permission denied.';
          }

          // Set a default location as fallback (you can customize this)
          // This prevents the app from breaking when location is unavailable
          const fallbackLocation: SearchLocation = {
            latitude: 28.6139, // Delhi coordinates as fallback
            longitude: 77.2090,
            radius: 10,
          };

          setLocationState({
            location: fallbackLocation,
            loading: false,
            error: errorMessage,
            permissionGranted: true,
          });
          resolve(fallbackLocation);
        },
        { 
          enableHighAccuracy: false, // Changed to false for faster response
          timeout: 10000, // Reduced from 15000 to 10000ms
          maximumAge: 60000, // Increased to allow cached location
          forceRequestLocation: true, // Force location request
        }
      );
    });
  };

  // Optional: Fetch location automatically on hook mount
  // useEffect(() => {
  //   getCurrentLocation();
  // }, []);

  return { ...locationState, getCurrentLocation, requestLocationPermission };
};
