import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, TextInput, Alert, Modal, Linking } from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCodeScanner,
  useCameraPermission,
} from 'react-native-vision-camera';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { Typography } from '../../components/Typography/Typography';
import { apiSlice } from '../../store/apiSlice';
import { GroceryLoader } from '../../components/Loading/LoadingComponents';
import type { RootStackParamList } from '../../types/navigation';

const BarcodeScannerScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [isProcessing, setIsProcessing] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const [isScanning, setIsScanning] = useState(true);

  // Camera permissions and device
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');

  // Use a "lazy" query. This gives us a function to call manually.
  const [triggerLookup, { isLoading, isFetching }] = apiSlice.useLazyLookupProductByBarcodeQuery();

  // Request camera permission on mount
  React.useEffect(() => {
    if (!hasPermission) {
      requestPermission().then(granted => {
        if (!granted) {
          Alert.alert(
            'Camera Permission Required',
            'Please grant camera access in settings to scan barcodes.',
            [
              { text: 'Cancel', style: 'cancel', onPress: (): void => navigation.goBack() },
              {
                text: 'Open Settings',
                onPress: async (): Promise<void> => {
                  await Linking.openSettings();
                },
              },
            ]
          );
        }
      });
    }
  }, [hasPermission, requestPermission, navigation]);

  // Configure barcode scanner
  const codeScanner = useCodeScanner({
    codeTypes: ['qr', 'ean-13', 'ean-8', 'code-128', 'code-39', 'upc-a', 'upc-e'],
    onCodeScanned: (codes): void => {
      if (isScanning && codes.length > 0 && !isProcessing && !isLoading && !isFetching) {
        const barcode = codes[0]?.value;
        if (barcode) {
          handleBarCodeRead(barcode);
        }
      }
    },
  });

  const handleBarCodeRead = async (barcode: string): Promise<void> => {
    // Prevent multiple simultaneous processing
    if (isProcessing || isLoading || isFetching || !barcode) return;

    console.log('Barcode scanned:', barcode);
    setIsProcessing(true);
    setIsScanning(false);

    try {
      // Call our API to look up the product
      const product = await triggerLookup(barcode).unwrap();

      // We found it!
      Alert.alert('Product Found!', product.name, [
        {
          text: 'View Product',
          onPress: (): void => {
            // Navigate to the product's detail page
            navigation.navigate('ProductDetails', { productId: product.id });
          },
        },
        {
          text: 'Scan Another',
          onPress: (): void => {
            // Stay in scanner for another scan
            setIsProcessing(false);
          },
          style: 'default',
        },
      ]);
    } catch (error) {
      // API returned an error (e.g., 404 Not Found)
      console.error('Barcode lookup failed:', error);
      Alert.alert(
        'Product Not Found',
        "Sorry, we don't have this product in our catalog. Would you like to try scanning again?",
        [
          {
            text: 'Scan Again',
            onPress: (): void => {
              // Reactivate scanner for another attempt
              setIsProcessing(false);
              setIsScanning(true);
            },
          },
          {
            text: 'Manual Entry',
            onPress: (): void => {
              setIsProcessing(false);
              setShowManualEntry(true);
            },
          },
          {
            text: 'Cancel',
            onPress: (): void => {
              navigation.goBack();
            },
            style: 'cancel',
          },
        ]
      );
    }
  };

  const handleManualLookup = async (): Promise<void> => {
    if (!manualBarcode.trim()) {
      Alert.alert('Error', 'Please enter a barcode');
      return;
    }

    setIsProcessing(true);
    setShowManualEntry(false);

    try {
      const product = await triggerLookup(manualBarcode.trim()).unwrap();
      Alert.alert('Product Found!', product.name, [
        {
          text: 'View Product',
          onPress: (): void => {
            navigation.navigate('ProductDetails', { productId: product.id });
          },
        },
      ]);
    } catch (error) {
      console.error('Manual barcode lookup failed:', error);
      Alert.alert('Product Not Found', "Sorry, we don't have this product in our catalog.", [
        {
          text: 'Try Again',
          onPress: (): void => {
            setManualBarcode('');
            setShowManualEntry(true);
          },
        },
        {
          text: 'Cancel',
          onPress: (): void => {
            navigation.goBack();
          },
          style: 'cancel',
        },
      ]);
    }
  };

  const handleCancel = (): void => {
    navigation.goBack();
  };

  // Loading or no permission states
  if (!hasPermission) {
    return (
      <View style={styles.container}>
        <View style={styles.permissionContainer}>
          <GroceryLoader size={60} message="Requesting Camera Permission..." />
        </View>
      </View>
    );
  }

  if (device == null) {
    return (
      <View style={styles.container}>
        <View style={styles.permissionContainer}>
          <Icon name="camera-off" size={64} color="#FF3B30" />
          <Typography variant="h3" style={styles.permissionText}>
            No Camera Found
          </Typography>
          <TouchableOpacity style={styles.primaryButton} onPress={handleCancel}>
            <Typography variant="body1" style={styles.buttonText}>
              Go Back
            </Typography>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera
        style={styles.camera}
        device={device}
        isActive={!isProcessing && !showManualEntry}
        codeScanner={codeScanner}
      >
        {/* Top content */}
        <View style={styles.topContent}>
          <Typography variant="h2" color="white" style={styles.centerText}>
            Scan Product Barcode
          </Typography>
          <Typography variant="body2" color="white" style={styles.subtitleText}>
            Position the barcode within the frame
          </Typography>
        </View>

        {/* Scanning frame marker */}
        <View style={styles.markerContainer}>
          <View style={styles.marker} />
        </View>

        {/* Bottom content */}
        <View style={styles.bottomContent}>
          {isProcessing && (
            <View style={styles.processingContainer}>
              <GroceryLoader size={50} message="Looking up product..." />
            </View>
          )}
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => setShowManualEntry(true)}
              disabled={isProcessing}
            >
              <Icon
                name="edit"
                size={16}
                color={isProcessing ? 'rgba(255,255,255,0.5)' : 'white'}
              />
              <Typography
                variant="body2"
                style={
                  isProcessing
                    ? [styles.secondaryButtonText, styles.disabledText]
                    : styles.secondaryButtonText
                }
              >
                Manual
              </Typography>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleCancel}
              disabled={isProcessing}
            >
              <Typography
                variant="body1"
                style={[styles.buttonText, ...(isProcessing ? [styles.disabledText] : [])]}
              >
                Cancel
              </Typography>
            </TouchableOpacity>
          </View>
        </View>
      </Camera>

      {/* Manual Entry Modal */}
      <Modal
        visible={showManualEntry}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowManualEntry(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Typography variant="h3" style={styles.modalTitle}>
              Enter Barcode Manually
            </Typography>
            <TextInput
              style={styles.manualInput}
              placeholder="Enter barcode number"
              value={manualBarcode}
              onChangeText={setManualBarcode}
              keyboardType="numeric"
              autoFocus={true}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => {
                  setShowManualEntry(false);
                  setManualBarcode('');
                }}
              >
                <Typography variant="button" color="textSecondary">
                  Cancel
                </Typography>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSubmitButton} onPress={handleManualLookup}>
                <Typography variant="button" color="white">
                  Look Up
                </Typography>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  permissionText: {
    textAlign: 'center',
    color: '#fff',
    marginTop: 20,
  },
  topContent: {
    padding: 16,
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  centerText: {
    textAlign: 'center',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitleText: {
    textAlign: 'center',
    opacity: 0.9,
  },
  markerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  marker: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: '#00FF00',
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  bottomContent: {
    padding: 16,
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  processingContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  processingText: {
    marginTop: 8,
    textAlign: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 32,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  primaryButton: {
    backgroundColor: 'rgba(0, 122, 255, 0.8)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  secondaryButtonText: {
    color: 'white',
    fontSize: 14,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  disabledText: {
    opacity: 0.5,
  },
  cameraNormal: {
    flex: 1,
  },
  cameraProcessing: {
    flex: 1,
    opacity: 0.7,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 24,
    width: '80%',
    maxWidth: 400,
  },
  modalTitle: {
    textAlign: 'center',
    marginBottom: 16,
    fontWeight: '600',
  },
  manualInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginRight: 8,
    alignItems: 'center',
  },
  modalSubmitButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginLeft: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
});

export default BarcodeScannerScreen;
