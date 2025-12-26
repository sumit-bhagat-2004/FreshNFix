import React, { useState, useEffect } from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
  PermissionsAndroid,
  Linking,
} from 'react-native';
import VoiceToText, { VoiceToTextEvents } from '@appcitor/react-native-voice-to-text';
import Icon from 'react-native-vector-icons/Feather';
import { useTheme } from '../../contexts/ThemeContext';
import VoiceListeningModal from './VoiceListeningModal';

interface VoiceSearchProps {
  onVoiceResult: (result: string) => void;
  isListening?: boolean;
  onListeningChange?: (listening: boolean) => void;
}

const VoiceSearch: React.FC<VoiceSearchProps> = ({
  onVoiceResult,
  isListening: externalIsListening,
  onListeningChange,
}) => {
  const { theme } = useTheme();
  const [internalIsListening, setInternalIsListening] = useState(false);
  const [partialText, setPartialText] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [listenersInitialized, setListenersInitialized] = useState(false);

  const isListening = externalIsListening !== undefined ? externalIsListening : internalIsListening;
  const setIsListening = onListeningChange || setInternalIsListening;

  // Initialize listeners only when first needed
  const initializeListeners = React.useCallback(() => {
    if (listenersInitialized) return;

    console.log('VoiceSearch: Initializing VoiceToText listeners on first use...');

    try {
      // Null check before setting up listeners
      if (!VoiceToText) {
        console.error('VoiceSearch: VoiceToText module is null/undefined');
        return;
      }

      // Verify addEventListener exists
      if (typeof VoiceToText.addEventListener !== 'function') {
        console.error('VoiceSearch: VoiceToText.addEventListener is not a function');
        return;
      }

      // Set up event listeners
      VoiceToText.addEventListener(VoiceToTextEvents.START, () => {
        try {
          console.log('VoiceSearch: Speech started');
          setIsListening(true);
          setShowModal(true);
          setPartialText('');
        } catch (error) {
          console.error('VoiceSearch: Error in START listener:', error);
        }
      });

      VoiceToText.addEventListener(VoiceToTextEvents.END, () => {
        try {
          console.log('VoiceSearch: Speech ended');
          setIsListening(false);
        } catch (error) {
          console.error('VoiceSearch: Error in END listener:', error);
        }
      });

      VoiceToText.addEventListener(VoiceToTextEvents.RESULTS, event => {
        try {
          console.log('VoiceSearch: Final results received:', event);
          if (event && event.value && typeof event.value === 'string') {
            console.log('VoiceSearch: Calling onVoiceResult with:', event.value);
            onVoiceResult(event.value);
            setShowModal(false);
            setPartialText('');
          }
        } catch (error) {
          console.error('VoiceSearch: Error in RESULTS listener:', error);
        }
      });

      VoiceToText.addEventListener(VoiceToTextEvents.PARTIAL_RESULTS, event => {
        try {
          console.log('VoiceSearch: Partial results received:', event);
          if (event && event.value && typeof event.value === 'string') {
            setPartialText(event.value);
          }
        } catch (error) {
          console.error('VoiceSearch: Error in PARTIAL_RESULTS listener:', error);
        }
      });

      VoiceToText.addEventListener(VoiceToTextEvents.ERROR, event => {
        try {
          console.error('VoiceSearch: Voice recognition error:', event);
          setIsListening(false);
          setShowModal(false);
          setPartialText('');

          if (event && event.code && event.code !== 7 && event.code !== 11) {
            Alert.alert('Voice Search Error', 'Failed to recognize speech. Please try again.');
          }
        } catch (error) {
          console.error('VoiceSearch: Error in ERROR listener:', error);
        }
      });

      // Set recognition language
      try {
        if (VoiceToText && typeof VoiceToText.setRecognitionLanguage === 'function') {
          VoiceToText.setRecognitionLanguage('en-US');
        }
      } catch (error) {
        console.error('VoiceSearch: Error setting recognition language:', error);
      }

      setListenersInitialized(true);
      console.log('VoiceSearch: Listeners initialized successfully');
    } catch (error) {
      console.error('VoiceSearch: Error initializing voice listeners:', error);
    }
  }, [listenersInitialized, onVoiceResult, setIsListening]);

  // Cleanup on unmount
  useEffect(() => {
    return (): void => {
      console.log('VoiceSearch: Component unmounting, cleaning up...');
      try {
        if (VoiceToText && typeof VoiceToText.destroy === 'function') {
          VoiceToText.destroy();
        }
      } catch (error) {
        console.error('VoiceSearch: Error during cleanup:', error);
      }
    };
  }, []);

  const requestMicrophonePermission = async (): Promise<boolean> => {
    if (Platform.OS === 'android') {
      try {
        console.log('VoiceSearch: Checking current RECORD_AUDIO permission...');
        const currentStatus = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
        );
        console.log('VoiceSearch: Current permission status:', currentStatus);

        if (currentStatus) {
          console.log('VoiceSearch: Permission already granted');
          return true;
        }

        console.log('VoiceSearch: Requesting RECORD_AUDIO permission...');
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
          {
            title: 'Microphone Permission',
            message: 'FreshNFix Delivery needs access to your microphone for voice search.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        console.log('VoiceSearch: Permission result:', granted);
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn('VoiceSearch: Permission request failed:', err);
        return false;
      }
    }
    return true; // iOS permissions are handled in Info.plist
  };

  const handleUnavailableRecognizer = async (msg?: string): Promise<void> => {
    Alert.alert(
      'Voice Recognition Unavailable',
      (msg ? `${msg}\n\n` : '') +
        'Install or enable the Google app, then set Google as the default voice input in system settings.',
      [
        {
          text: 'Open Play Store',
          onPress: async (): Promise<void> =>
            await Linking.openURL('market://details?id=com.google.android.googlequicksearchbox'),
        },
        { text: 'OK' },
      ]
    );
  };

  const startVoiceSearch: () => Promise<void> = async () => {
    try {
      console.log('VoiceSearch: Starting voice search...');

      // Initialize listeners on first use (lazy initialization)
      initializeListeners();

      // Null check for VoiceToText module
      if (!VoiceToText) {
        console.error('VoiceSearch: VoiceToText module is not available');
        Alert.alert('Voice Search Unavailable', 'Voice recognition module is not available.');
        return;
      }

      // 1) Request microphone permission
      console.log('VoiceSearch: Requesting microphone permission...');
      const hasPermission = await requestMicrophonePermission();
      if (!hasPermission) {
        console.log('VoiceSearch: Microphone permission denied');
        Alert.alert('Permission Required', 'Microphone permission is required for voice search.');
        return;
      }

      // 2) Check if speech recognition is available with null safety
      console.log('VoiceSearch: Checking voice recognition availability...');
      let isAvailable = false;
      try {
        if (VoiceToText && typeof VoiceToText.isRecognitionAvailable === 'function') {
          isAvailable = await VoiceToText.isRecognitionAvailable();
        }
      } catch (availError) {
        console.error('VoiceSearch: Error checking availability:', availError);
        isAvailable = false;
      }
      console.log('VoiceSearch: Voice recognition available:', isAvailable);

      if (!isAvailable) {
        console.log('VoiceSearch: Voice recognition not available on device');
        await handleUnavailableRecognizer();
        return;
      }

      // 3) Start listening with null safety
      console.log('VoiceSearch: Starting voice recognition...');
      setIsListening(true);
      
      if (VoiceToText && typeof VoiceToText.startListening === 'function') {
        await VoiceToText.startListening();
        console.log('VoiceSearch: Voice recognition started successfully');
      } else {
        throw new Error('VoiceToText.startListening is not available');
      }
    } catch (error) {
      console.error('VoiceSearch: Failed to start voice search:', error);
      console.error('VoiceSearch: Error details:', {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        error,
      });
      setIsListening(false);
      setShowModal(false);

      // Show error to user
      if (Platform.OS === 'android') {
        await handleUnavailableRecognizer(error instanceof Error ? error.message : 'Unknown error');
      } else {
        Alert.alert(
          'Error',
          `Failed to start voice search: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`
        );
      }
    }
  };

  const stopVoiceSearch = async (): Promise<void> => {
    try {
      console.log('VoiceSearch: Stopping voice recognition...');
      
      // Null safety check
      if (VoiceToText && typeof VoiceToText.stopListening === 'function') {
        await VoiceToText.stopListening();
      }
      
      setIsListening(false);
      setShowModal(false);
      setPartialText('');
      console.log('VoiceSearch: Voice recognition stopped successfully');
    } catch (error) {
      console.error('Failed to stop voice search:', error);
      // Always reset state even if stop fails
      setIsListening(false);
      setShowModal(false);
      setPartialText('');
    }
  };

  const handlePress = (): void => {
    if (isListening) {
      stopVoiceSearch();
    } else {
      startVoiceSearch();
    }
  };

  const handleModalClose = (): void => {
    stopVoiceSearch();
  };

  return (
    <>
      <TouchableOpacity
        onPress={handlePress}
        style={styles.container}
        accessibilityLabel={isListening ? 'Stop voice search' : 'Start voice search'}
        accessibilityHint="Tap to start or stop voice recognition for search"
      >
        <Icon
          name={isListening ? 'mic-off' : 'mic'}
          size={20}
          color={isListening ? theme.colors.error : theme.colors.textSecondary}
        />
      </TouchableOpacity>

      <VoiceListeningModal
        visible={showModal}
        onClose={handleModalClose}
        partialText={partialText}
        isListening={isListening}
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingLeft: 8,
  },
});

export default VoiceSearch;
