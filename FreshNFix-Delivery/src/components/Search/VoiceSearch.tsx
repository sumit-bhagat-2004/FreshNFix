import React, { useState, useEffect } from 'react';
import { TouchableOpacity, StyleSheet, Platform } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { useTheme } from '../../contexts/ThemeContext';
import VoiceListeningModal from './VoiceListeningModal';
import Voice from '@appcitor/react-native-voice-to-text';

interface VoiceSearchProps {
  onVoiceResult: (result: string) => void;
}

const VoiceSearch: React.FC<VoiceSearchProps> = ({ onVoiceResult }) => {
  const { theme } = useTheme();
  const [isListening, setIsListening] = useState(false);
  const [partialText, setPartialText] = useState('');
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    // Set up voice recognition event listeners
    Voice.onSpeechStart = () => {
      setIsListening(true);
    };

    Voice.onSpeechEnd = () => {
      setIsListening(false);
    };

    Voice.onSpeechResults = (event: any) => {
      if (event.value && event.value.length > 0) {
        const result = event.value[0];
        onVoiceResult(result);
        setShowModal(false);
        setPartialText('');
      }
    };

    Voice.onSpeechPartialResults = (event: any) => {
      if (event.value && event.value.length > 0) {
        setPartialText(event.value[0]);
      }
    };

    Voice.onSpeechError = (event: any) => {
      console.error('Speech recognition error:', event);
      setIsListening(false);
      setShowModal(false);
      setPartialText('');
    };

    return () => {
      // Cleanup
      Voice.destroy().then(Voice.removeAllListeners);
    };
  }, [onVoiceResult]);

  const startVoiceRecognition = async () => {
    try {
      setPartialText('');
      setShowModal(true);
      await Voice.start(Platform.OS === 'ios' ? 'en-US' : 'en-US');
    } catch (error) {
      console.error('Failed to start voice recognition:', error);
      setShowModal(false);
    }
  };

  const stopVoiceRecognition = async () => {
    try {
      await Voice.stop();
      setShowModal(false);
      setIsListening(false);
      setPartialText('');
    } catch (error) {
      console.error('Failed to stop voice recognition:', error);
    }
  };

  return (
    <>
      <TouchableOpacity onPress={startVoiceRecognition} style={styles.voiceButton}>
        <Icon name="mic" size={20} color={theme.colors.textSecondary} />
      </TouchableOpacity>

      <VoiceListeningModal
        visible={showModal}
        onClose={stopVoiceRecognition}
        partialText={partialText}
        isListening={isListening}
      />
    </>
  );
};

const styles = StyleSheet.create({
  voiceButton: {
    padding: 8,
    marginLeft: 4,
  },
});

export default VoiceSearch;
