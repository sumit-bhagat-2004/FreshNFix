import React, { useEffect, useRef } from 'react';
import { Modal, View, StyleSheet, Animated, TouchableOpacity, Dimensions } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { useTheme } from '../../contexts/ThemeContext';
import { Typography } from '../Typography/Typography';
import { Box } from '../Layout/Layout';

interface VoiceListeningModalProps {
  visible: boolean;
  onClose: () => void;
  partialText: string;
  isListening: boolean;
}

const { width } = Dimensions.get('window');

const VoiceListeningModal: React.FC<VoiceListeningModalProps> = ({
  visible,
  onClose,
  partialText,
  isListening,
}) => {
  const { theme } = useTheme();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const waveAnim1 = useRef(new Animated.Value(0)).current;
  const waveAnim2 = useRef(new Animated.Value(0)).current;
  const waveAnim3 = useRef(new Animated.Value(0)).current;

  // Mic pulse animation
  useEffect(() => {
    if (isListening) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isListening, pulseAnim]);

  // Sound wave animations
  useEffect(() => {
    if (isListening) {
      const createWaveAnimation = (
        anim: Animated.Value,
        delay: number
      ): Animated.CompositeAnimation => {
        return Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(anim, {
              toValue: 1,
              duration: 1000,
              useNativeDriver: true,
            }),
            Animated.timing(anim, {
              toValue: 0,
              duration: 1000,
              useNativeDriver: true,
            }),
          ])
        );
      };

      Animated.parallel([
        createWaveAnimation(waveAnim1, 0),
        createWaveAnimation(waveAnim2, 200),
        createWaveAnimation(waveAnim3, 400),
      ]).start();
    } else {
      waveAnim1.setValue(0);
      waveAnim2.setValue(0);
      waveAnim3.setValue(0);
    }
  }, [isListening, waveAnim1, waveAnim2, waveAnim3]);

  const renderWave = (anim: Animated.Value, index: number): React.ReactElement => {
    const scaleY = anim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.3, 1],
    });

    return (
      <Animated.View
        key={index}
        style={[
          styles.wave,
          {
            backgroundColor: theme.colors.primary,
            transform: [{ scaleY }],
          },
        ]}
      />
    );
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.overlayTouchable} activeOpacity={1} onPress={onClose} />

        <Box
          backgroundColor="surface"
          borderRadius="xl"
          paddingHorizontal="xl"
          paddingVertical="xl"
          style={[styles.modalContent, { width: width * 0.85 }] as any}
        >
          {/* Close Button */}
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Icon name="x" size={24} color={theme.colors.textSecondary} />
          </TouchableOpacity>

          {/* Animated Mic Icon */}
          <View style={styles.micContainer}>
            <Animated.View
              style={[
                styles.micCircle,
                {
                  backgroundColor: `${theme.colors.primary}20`,
                  transform: [{ scale: pulseAnim }],
                },
              ]}
            >
              <View style={[styles.micInnerCircle, { backgroundColor: theme.colors.primary }]}>
                <Icon name="mic" size={40} color={theme.colors.background} />
              </View>
            </Animated.View>
          </View>

          {/* Sound Waves */}
          <View style={styles.wavesContainer}>
            {renderWave(waveAnim1, 1)}
            {renderWave(waveAnim2, 2)}
            {renderWave(waveAnim3, 3)}
          </View>

          {/* Status Text */}
          <View style={styles.statusTextContainer}>
            <Typography variant="h3" color="text">
              {isListening ? 'Listening...' : 'Processing...'}
            </Typography>
          </View>

          {/* Partial Text Display */}
          <View style={styles.textContainerWrapper}>
            <Box
              backgroundColor="background"
              borderRadius="md"
              paddingHorizontal="md"
              paddingVertical="md"
              style={styles.textContainer}
            >
              {partialText ? (
                <Typography variant="body1" color="text" style={styles.partialText}>
                  {partialText}
                </Typography>
              ) : (
                <Typography variant="body1" color="textSecondary" style={styles.placeholderText}>
                  Start speaking...
                </Typography>
              )}
            </Box>
          </View>

          {/* Helper Text */}
          <View style={styles.helperTextContainer}>
            <Typography variant="caption" color="textSecondary">
              Tap anywhere to cancel
            </Typography>
          </View>
        </Box>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlayTouchable: {
    ...StyleSheet.absoluteFillObject,
  },
  modalContent: {
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  closeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 1,
  },
  micContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  micCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micInnerCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wavesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 60,
    marginTop: 20,
  },
  wave: {
    width: 4,
    height: 40,
    borderRadius: 2,
  },
  statusTextContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
  textContainerWrapper: {
    marginTop: 20,
    width: '100%',
  },
  textContainer: {
    minHeight: 80,
    width: '100%',
    justifyContent: 'center',
  },
  partialText: {
    fontSize: 18,
    lineHeight: 26,
    textAlign: 'center',
  },
  placeholderText: {
    fontSize: 16,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  helperTextContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
});

export default VoiceListeningModal;
