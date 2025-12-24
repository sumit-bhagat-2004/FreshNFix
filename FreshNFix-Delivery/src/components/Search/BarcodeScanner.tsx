import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Alert,
  View,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
} from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  useCodeScanner,
} from 'react-native-vision-camera';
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
  const [isScanning, setIsScanning] = useState(true);
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');

  // Request camera permission on mount
  useEffect(() => {
    if (isVisible && !hasPermission) {
      requestPermission().then(granted => {
        if (!granted) {
          Alert.alert(
            'Camera Permission Required',
            'Please grant camera access in settings to scan barcodes.',
            [
              { text: 'Cancel', style: 'cancel', onPress: onClose },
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
  }, [isVisible, hasPermission, requestPermission, onClose]);

  // Configure barcode scanner
  const codeScanner = useCodeScanner({
    codeTypes: ['qr', 'ean-13', 'ean-8', 'code-128', 'code-39', 'upc-a', 'upc-e'],
    onCodeScanned: (codes): void => {
      if (isScanning && codes.length > 0) {
        const scannedCode = codes[0];
        console.log('Barcode scanned:', scannedCode?.value);

        // Prevent multiple rapid scans
        setIsScanning(false);

        // Call the handler
        onBarcodeScanned(scannedCode?.value || '');

        // Re-enable scanning after delay
        setTimeout(() => setIsScanning(true), 2000);
      }
    },
  });

  if (!isVisible) return null;

  // Handle loading states
  if (!hasPermission) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Typography variant="body1" style={styles.permissionText}>
          Requesting camera permission...
        </Typography>
      </View>
    );
  }

  if (device == null) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Icon name="camera-off" size={48} color={theme.colors.error} />
        <Typography variant="h3" color="error" style={styles.permissionText}>
          No Camera Found
        </Typography>
        <Typography variant="body2" color="textSecondary" style={styles.permissionText}>
          Unable to access camera device
        </Typography>
        <TouchableOpacity onPress={onClose} style={styles.closeButtonCenter}>
          <Typography variant="button" color="primary">
            Close
          </Typography>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera
        style={styles.camera}
        device={device}
        isActive={isVisible && isScanning}
        codeScanner={codeScanner}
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
              {!isScanning && (
                <Typography variant="h3" color="warning" style={styles.processingText}>
                  Processing...
                </Typography>
              )}
              {isScanning && (
                <>
                  <Typography variant="h3" color="white" style={styles.instructionText}>
                    Scan Barcode
                  </Typography>
                  <Typography variant="body2" color="white" style={styles.instructionSubtext}>
                    Position the barcode within the frame
                  </Typography>
                </>
              )}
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
      </Camera>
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
  processingText: {
    textAlign: 'center',
    marginBottom: 8,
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
  closeButtonCenter: {
    marginTop: 24,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#007AFF',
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
