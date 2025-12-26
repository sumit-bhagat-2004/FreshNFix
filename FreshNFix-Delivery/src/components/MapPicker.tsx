/**
 * Map Picker Component
 * Allows users to select location by tapping on map
 */

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { Typography } from './Typography/Typography';
import { useTheme } from '../contexts/ThemeContext';
import { SafeLayout, Box, Row } from './Layout/Layout';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useLocation } from '../hooks/useLocation';

interface MapPickerProps {
  visible: boolean;
  initialLatitude?: number;
  initialLongitude?: number;
  onLocationSelect: (latitude: number, longitude: number) => void;
  onClose: () => void;
}

const MapPicker: React.FC<MapPickerProps> = ({
  visible,
  initialLatitude = 28.6139, // Default to Delhi
  initialLongitude = 77.2090,
  onLocationSelect,
  onClose,
}) => {
  const { theme } = useTheme();
  const { location, getCurrentLocation } = useLocation();

  const [selectedLocation, setSelectedLocation] = useState({
    latitude: initialLatitude,
    longitude: initialLongitude,
  });

  const [currentLocation, setCurrentLocation] = useState({
    latitude: initialLatitude,
    longitude: initialLongitude,
  });

  useEffect(() => {
    if (visible) {
      setSelectedLocation({
        latitude: initialLatitude,
        longitude: initialLongitude,
      });
      setCurrentLocation({
        latitude: initialLatitude,
        longitude: initialLongitude,
      });
    }
  }, [visible, initialLatitude, initialLongitude]);

  const handleMapPress = (event: any) => {
    const { coordinate } = event.nativeEvent;
    setSelectedLocation(coordinate);
  };

  const handleUseCurrentLocation = async () => {
    try {
      const currentLoc = await getCurrentLocation();
      if (currentLoc) {
        const newLocation = {
          latitude: currentLoc.latitude,
          longitude: currentLoc.longitude,
        };
        setSelectedLocation(newLocation);
        setCurrentLocation(newLocation);
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to get current location: ' + error.message);
    }
  };

  const handleConfirm = () => {
    onLocationSelect(selectedLocation.latitude, selectedLocation.longitude);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeLayout edges={['top', 'bottom']}>
        {/* Header */}
        <Box
          style={{
            backgroundColor: theme.colors.surface,
            borderBottomWidth: 1,
            borderBottomColor: theme.colors.border,
          }}
          padding={16}
        >
          <Row alignItems="center" justifyContent="space-between">
            <Typography variant="h5">Select Location</Typography>
            <TouchableOpacity onPress={onClose}>
              <Icon name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </Row>
        </Box>

        {/* Map */}
        <View style={styles.mapContainer}>
          <MapView
            provider={PROVIDER_GOOGLE}
            style={styles.map}
            initialRegion={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            }}
            onPress={handleMapPress}
            showsUserLocation={true}
            showsMyLocationButton={true}
          >
            <Marker
              coordinate={selectedLocation}
              title="Selected Location"
              description={`Lat: ${selectedLocation.latitude.toFixed(6)}, Lng: ${selectedLocation.longitude.toFixed(6)}`}
            />
          </MapView>
        </View>

        {/* Controls */}
        <Box
          style={{
            backgroundColor: theme.colors.surface,
            borderTopWidth: 1,
            borderTopColor: theme.colors.border,
          }}
          padding={16}
        >
          <Row gap={12} marginBottom={12}>
            <TouchableOpacity
              style={[
                styles.controlButton,
                { backgroundColor: theme.colors.secondary },
              ]}
              onPress={handleUseCurrentLocation}
            >
              <Icon name="crosshairs-gps" size={20} color="#fff" />
              <Typography variant="button" color="white" style={{ marginLeft: 8 }}>
                Current Location
              </Typography>
            </TouchableOpacity>
          </Row>

          <Typography variant="caption" style={{ marginBottom: 8, textAlign: 'center' }}>
            Selected: {selectedLocation.latitude.toFixed(6)}, {selectedLocation.longitude.toFixed(6)}
          </Typography>

          <TouchableOpacity
            style={[
              styles.confirmButton,
              { backgroundColor: theme.colors.primary },
            ]}
            onPress={handleConfirm}
          >
            <Typography variant="button" color="white">
              Confirm Location
            </Typography>
          </TouchableOpacity>
        </Box>
      </SafeLayout>
    </Modal>
  );
};

const styles = StyleSheet.create({
  mapContainer: {
    flex: 1,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  controlButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
  },
  confirmButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
});

export default MapPicker;