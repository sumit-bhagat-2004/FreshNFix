import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Alert,
  View,
  TouchableOpacity,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import { RNCamera } from 'react-native-camera';
import Icon from 'react-native-vector-icons/Feather';
import { useTheme } from '../../contexts/ThemeContext';
import { Typography } from '../Typography/Typography';
import { Box } from '../Layout/Layout';

interface BarcodeScannerProps {
  onBarcodeScanned: (barcode: string) => void;
  onClose: () => void;
  isVisible: boolean;
}

const BarcodeScanner: React.FC<BarcodeScannerProps> = ({
  onBarcodeScanned,
  onClose,
  isVisible,
}) => {
  const { theme } = useTheme();
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isScanning, setIsScanning] = useState(true);
  const cameraRef = useRef<RNCamera>(null);

  React.useEffect(() => {
    if (isVisible) {
      requestCameraPermission();
    }
  }, [isVisible]);

  const requestCameraPermission = async (): Promise<void> => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
          title: 'Camera Permission',
          message: 'FreshNFix needs camera access to scan barcodes.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        });
        setHasPermission(granted === PermissionsAndroid.RESULTS.GRANTED);
      } catch (err) {
        console.warn('Permission request failed:', err);
        setHasPermission(false);
      }
    } else {
      // iOS permissions are handled in Info.plist
      setHasPermission(true);
    }
  };

  const handleBarcodeRead = (event: any): void => {
    if (!isScanning) return;

    const barcode = event.data || event.barcode;
    if (barcode) {
      setIsScanning(false);
      onBarcodeScanned(barcode);
    }
  };

  const handleError = (error: any): void => {
    console.error('Barcode scanner error:', error);
    Alert.alert('Scanner Error', 'Failed to access camera. Please try again.');
  };

  const toggleFlash = (): void => {
    // For now, we'll just show an alert that flash toggle is not implemented
    // RNCamera's flash mode handling is complex and version-dependent
    Alert.alert('Flash Toggle', 'Flash functionality will be available in a future update.');
  };

  if (!isVisible) return null;

  if (hasPermission === null) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Typography variant="body1">Requesting camera permission...</Typography>
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Typography variant="h2" color="error">
          Camera Permission Required
        </Typography>
        <Typography variant="body1" style={styles.permissionText}>
          Please enable camera access in your device settings to scan barcodes.
        </Typography>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Typography variant="button" color="primary">
            Close
          </Typography>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <RNCamera
        ref={cameraRef}
        style={styles.camera}
        type={RNCamera.Constants.Type.back}
        flashMode={RNCamera.Constants.FlashMode.off}
        captureAudio={false}
        onBarCodeRead={handleBarcodeRead}
        onMountError={handleError}
        barCodeTypes={[
          RNCamera.Constants.BarCodeType.qr,
          RNCamera.Constants.BarCodeType.code128,
          RNCamera.Constants.BarCodeType.code39,
          RNCamera.Constants.BarCodeType.ean13,
          RNCamera.Constants.BarCodeType.ean8,
          RNCamera.Constants.BarCodeType.upc_e,
        ]}
      >
        {/* Overlay with scanning frame */}
        <View style={styles.overlay}>
          <View style={styles.overlayTop} />
          <View style={styles.overlayMiddle}>
            <View style={styles.overlaySide} />
            <View style={styles.scanFrame}>
              <View style={styles.scanCorner} />
              <View style={[styles.scanCorner, styles.topRight]} />
              <View style={[styles.scanCorner, styles.bottomLeft]} />
              <View style={[styles.scanCorner, styles.bottomRight]} />
            </View>
            <View style={styles.overlaySide} />
          </View>
          <View style={styles.overlayBottom}>
            <Box paddingVertical="md" alignItems="center">
              <Typography variant="h3" color="white" style={styles.instructionText}>
                Scan Barcode
              </Typography>
              <Typography variant="body2" color="white" style={styles.instructionSubtext}>
                Position the barcode within the frame
              </Typography>
            </Box>
          </View>
        </View>

        {/* Close button */}
        <TouchableOpacity
          onPress={onClose}
          style={[styles.closeButton, { backgroundColor: theme.colors.surface }]}
        >
          <Icon name="x" size={24} color={theme.colors.text} />
        </TouchableOpacity>

        {/* Flash toggle button */}
        <TouchableOpacity
          onPress={toggleFlash}
          style={[styles.flashButton, { backgroundColor: theme.colors.surface }]}
        >
          <Icon name="zap" size={20} color={theme.colors.text} />
        </TouchableOpacity>
      </RNCamera>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  overlayTop: {
    flex: 1,
  },
  overlayMiddle: {
    flexDirection: 'row',
    height: 250,
  },
  overlayBottom: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  overlaySide: {
    flex: 1,
  },
  scanFrame: {
    width: 250,
    height: 250,
    position: 'relative',
  },
  scanCorner: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderColor: '#00FF00',
    borderWidth: 3,
  },
  topRight: {
    top: 0,
    right: 0,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderTopWidth: 0,
    borderRightWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderTopWidth: 0,
    borderLeftWidth: 0,
  },
  instructionText: {
    textAlign: 'center',
    marginBottom: 8,
  },
  instructionSubtext: {
    textAlign: 'center',
    opacity: 0.8,
  },
  closeButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  flashButton: {
    position: 'absolute',
    top: 40,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  permissionText: {
    textAlign: 'center',
    marginVertical: 16,
    paddingHorizontal: 32,
  },
});

export default BarcodeScanner;
