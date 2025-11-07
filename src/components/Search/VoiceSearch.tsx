import React, { useState, useEffect } from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
  PermissionsAndroid,
  Linking,
} from 'react-native';
import Voice from '@react-native-voice/voice';
import Icon from 'react-native-vector-icons/Feather';
import { useTheme } from '../../contexts/ThemeContext';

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

  const isListening = externalIsListening !== undefined ? externalIsListening : internalIsListening;
  const setIsListening = onListeningChange || setInternalIsListening;

  useEffect(() => {
    // Add a small delay to ensure native modules are fully loaded
    const initializeVoice = (): void => {
      console.log('VoiceSearch: Initializing voice after delay...');

      // Check if Voice module is available
      console.log('VoiceSearch: Checking Voice module availability...');
      console.log('VoiceSearch: Voice object:', Voice);

      if (!Voice) {
        console.error('VoiceSearch: Voice module is not available - Voice is null/undefined');
        return;
      }

      // Set up voice event listeners
      if (Voice) {
        console.log('VoiceSearch: Setting up voice event listeners');
        Voice.onSpeechStart = (): void => {
          console.log('VoiceSearch: Speech started');
          setIsListening(true);
        };
        Voice.onSpeechEnd = (): void => {
          console.log('VoiceSearch: Speech ended');
          setIsListening(false);
        };
        Voice.onSpeechResults = (event): void => {
          console.log('VoiceSearch: Speech results received:', event);
          if (event.value && event.value.length > 0 && event.value[0]) {
            onVoiceResult(event.value[0]);
          }
        };
        Voice.onSpeechError = (error): void => {
          console.error('VoiceSearch: Voice recognition error:', error);
          setIsListening(false);
          Alert.alert('Voice Search Error', 'Failed to recognize speech. Please try again.');
        };
      }
    };

    // Delay initialization to ensure native modules are ready
    const timeoutId = setTimeout(initializeVoice, 1000);

    return (): void => {
      clearTimeout(timeoutId);
      if (Voice) {
        console.log('VoiceSearch: Cleaning up voice listeners');
        Voice.destroy().then(Voice.removeAllListeners);
      }
    };
  }, [onVoiceResult, setIsListening]);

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
            message: 'FreshNFix needs access to your microphone for voice search.',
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

      if (!Voice) {
        console.error('VoiceSearch: Voice module is null when trying to start');
        Alert.alert('Voice Search Unavailable', 'Voice recognition module is not loaded.');
        return;
      }

      // 1) Permissions
      console.log('VoiceSearch: Requesting microphone permission...');
      const hasPermission = await requestMicrophonePermission();
      if (!hasPermission) {
        console.log('VoiceSearch: Microphone permission denied');
        Alert.alert('Permission Required', 'Microphone permission is required for voice search.');
        return;
      }

      // 2) Availability
      console.log('VoiceSearch: Checking voice availability before starting...');
      const voiceAvailable =
        Voice && typeof Voice.isAvailable === 'function'
          ? await Voice.isAvailable().catch(() => false)
          : false;
      console.log('VoiceSearch: Voice availability check result:', voiceAvailable);

      if (!voiceAvailable) {
        console.log('VoiceSearch: Voice not available on device');
        await handleUnavailableRecognizer();
        return;
      }

      // 3) Enumerate engines and prefer Google if present (Android)
      let options: Record<string, unknown> = {};
      if (Platform.OS === 'android' && (Voice as any).getSpeechRecognitionServices) {
        try {
          const services: string[] = await (Voice as any).getSpeechRecognitionServices();
          console.log('VoiceSearch: Available speech recognition services:', services);
          const googleEngine = services.find((s: string) =>
            s.includes('com.google.android.googlequicksearchbox')
          );
          if (googleEngine) {
            options = { RECOGNIZER_ENGINE: 'com.google.android.googlequicksearchbox' };
            console.log('VoiceSearch: Using Google speech recognition engine');
          }
        } catch (error) {
          console.warn('VoiceSearch: Failed to enumerate engines:', error);
        }
      }

      // 4) Start recognition
      console.log('VoiceSearch: Starting voice recognition with Voice.start()');
      setIsListening(true);
      await Voice.start('en-US', options);
      console.log('VoiceSearch: Voice.start() completed successfully');
    } catch (error) {
      console.error('VoiceSearch: Failed to start voice search:', error);
      console.error('VoiceSearch: Error details:', {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        error,
      });
      setIsListening(false);

      // Fallback guidance if start fails due to missing/disabled Google app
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
      if (Voice) {
        await Voice.stop();
      }
    } catch (error) {
      console.error('Failed to stop voice search:', error);
    }
  };

  const handlePress = (): void => {
    if (isListening) {
      stopVoiceSearch();
    } else {
      startVoiceSearch();
    }
  };

  return (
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
  );
};

const styles = StyleSheet.create({
  container: {
    paddingLeft: 8,
  },
});

export default VoiceSearch;
