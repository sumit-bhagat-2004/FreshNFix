import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  View,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Modal,
} from 'react-native';
import QRCodeScanner from 'react-native-qrcode-scanner';
import { RNCamera } from 'react-native-camera';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { apiSlice } from '../../store/apiSlice';
import { useAppDispatch } from '../../hooks/redux';
import { stopBarcodeScanning } from '../../store/slices/searchSlice';
import { Typography } from '../../components/Typography/Typography';
import Icon from 'react-native-vector-icons/Feather';
import type { RootStackParamList } from '../../types/navigation';

const BarcodeScannerScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const dispatch = useAppDispatch();
  const [isProcessing, setIsProcessing] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const scannerRef = useRef<QRCodeScanner>(null);

  // Use a "lazy" query. This gives us a function to call manually.
  const [triggerLookup, { isLoading, isFetching }] = apiSlice.useLazyLookupProductByBarcodeQuery();

  const handleBarCodeRead = async (e: { data: string }): Promise<void> => {
    const barcode = e.data;

    // Prevent multiple simultaneous processing
    if (isProcessing || isLoading || isFetching) return;

    console.log('Barcode scanned:', barcode);
    setIsProcessing(true);

    try {
      // Call our API to look up the product
      const product = await triggerLookup(barcode).unwrap();

      // We found it!
      dispatch(stopBarcodeScanning());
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
      dispatch(stopBarcodeScanning());
      Alert.alert(
        'Product Not Found',
        "Sorry, we don't have this product in our catalog. Would you like to try scanning again?",
        [
          {
            text: 'Scan Again',
            onPress: (): void => {
              // Reactivate scanner for another attempt
              setIsProcessing(false);
              // Small delay to prevent immediate re-scan of same barcode
              setTimeout(() => {
                if (scannerRef.current) {
                  scannerRef.current.reactivate();
                }
              }, 1000);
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
      dispatch(stopBarcodeScanning());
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
      dispatch(stopBarcodeScanning());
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
    dispatch(stopBarcodeScanning());
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <QRCodeScanner
        ref={scannerRef}
        onRead={handleBarCodeRead}
        flashMode={RNCamera.Constants.FlashMode.auto}
        reactivate={false} // Disable auto-reactivation, we'll handle it manually
        reactivateTimeout={0} // No timeout needed
        topContent={
          <View style={styles.topContent}>
            <Typography variant="h2" color="white" style={styles.centerText}>
              Scan Product Barcode
            </Typography>
            <Typography variant="body2" color="white" style={styles.subtitleText}>
              Position the barcode within the frame
            </Typography>
          </View>
        }
        bottomContent={
          <View style={styles.bottomContent}>
            {isProcessing && (
              <View style={styles.processingContainer}>
                <ActivityIndicator size="large" color="#ffffff" />
                <Typography variant="body1" color="white" style={styles.processingText}>
                  Looking up product...
                </Typography>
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
        }
        cameraStyle={isProcessing ? styles.cameraProcessing : styles.cameraNormal}
        showMarker={true}
        markerStyle={styles.marker}
      />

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
  },
  topContent: {
    padding: 16,
    alignItems: 'center',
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
  bottomContent: {
    padding: 16,
    alignItems: 'center',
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
  marker: {
    borderColor: '#00FF00',
    borderWidth: 2,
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
