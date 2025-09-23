/**
 * Onboarding Screen - Introduces app value for phone-OTP authentication
 */

import React, { useState, useRef } from 'react';
import { ScrollView, Dimensions, Animated, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Typography, Heading1, BodyText } from '../../components/Typography/Typography';
import { Layout, Column, Row, Card, Center } from '../../components/Layout/Layout';
import { useTheme } from '../../contexts/ThemeContext';
import { Theme } from '../../types/theme'; // Import Theme type

interface OnboardingScreenProps {
  onComplete: () => void;
}

interface OnboardingSlide {
  id: string;
  title: string;
  description: string;
  iconName: string;
  backgroundColor: keyof Theme['colors'];
}

const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
  const { theme } = useTheme();
  const scrollViewRef = useRef<ScrollView>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const { width: screenWidth } = Dimensions.get('window');

  const onboardingSlides: OnboardingSlide[] = [
    {
      id: 'welcome',
      title: 'Welcome to FreshNFix',
      description:
        'Order delicious food from your favorite restaurants and get it delivered right to your door in minutes.',
      iconName: 'fast-food-outline',
      backgroundColor: 'primary',
    },
    {
      id: 'phone-auth',
      title: 'Quick Phone Sign-In',
      description:
        'Sign up in seconds with just your phone number. No passwords to remember, just fast and secure.',
      iconName: 'phone-portrait-outline',
      backgroundColor: 'secondary',
    },
    {
      id: 'fast-delivery',
      title: 'Fast Delivery',
      description:
        'Get your food delivered in 30 minutes or less. Track your order in real-time from kitchen to your door.',
      iconName: 'rocket-outline',
      backgroundColor: 'success',
    },
    {
      id: 'quality',
      title: 'Premium Quality',
      description:
        'All our restaurant partners are carefully selected for quality, hygiene, and customer satisfaction.',
      iconName: 'star-outline',
      backgroundColor: 'warning',
    },
  ];

  const handleScroll = (event: any): void => {
    const slide = Math.round(event.nativeEvent.contentOffset.x / screenWidth);
    setCurrentSlide(slide);
  };

  const goToNextSlide = (): void => {
    const nextSlide = currentSlide + 1;
    if (nextSlide < onboardingSlides.length) {
      scrollViewRef.current?.scrollTo({ x: nextSlide * screenWidth, animated: true });
    } else {
      completeOnboarding();
    }
  };

  const skipOnboarding = (): void => {
    completeOnboarding();
  };

  const completeOnboarding = (): void => {
    onComplete();
  };

  const renderSlide = (slide: OnboardingSlide): React.JSX.Element => (
    <Layout key={slide.id} style={{ width: screenWidth }} padding="xl">
      <Center style={styles.slideCenter}>
        <Card
          style={StyleSheet.flatten([
            styles.iconContainer,
            { backgroundColor: theme.colors[slide.backgroundColor] },
          ])}
        >
          <Ionicons name={slide.iconName} size={64} color="white" />
        </Card>
        <Column gap="lg" align="center" style={styles.slideContent}>
          <Heading1 style={styles.slideTitle}>{slide.title}</Heading1>
          <BodyText style={styles.slideDescription} color="textSecondary">
            {slide.description}
          </BodyText>
        </Column>
      </Center>
    </Layout>
  );

  const getPaginationDotStyle = (index: number): any => {
    return StyleSheet.flatten([
      styles.paginationDot,
      {
        backgroundColor: currentSlide === index ? theme.colors.primary : theme.colors.border,
        width: currentSlide === index ? 28 : 8,
      },
    ]);
  };

  const renderPagination = (): React.JSX.Element => (
    <Row gap="xs" justify="center" style={styles.paginationContainer}>
      {onboardingSlides.map((_, index) => (
        <Animated.View key={index} style={getPaginationDotStyle(index)} />
      ))}
    </Row>
  );

  return (
    <Layout style={styles.mainLayout}>
      <Row justify="flex-end" style={styles.skipContainer}>
        <Card onPress={skipOnboarding} style={styles.skipButton}>
          <Typography variant="body1" color="textSecondary">
            Skip
          </Typography>
        </Card>
      </Row>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.scrollView}
      >
        {onboardingSlides.map(renderSlide)}
      </ScrollView>
      <Layout padding="xl">
        {renderPagination()}
        <Row gap="md">
          {currentSlide < onboardingSlides.length - 1 ? (
            <>
              <Card style={styles.secondaryButtonWithBorder} onPress={skipOnboarding}>
                <Typography variant="button" color="textSecondary">
                  Skip
                </Typography>
              </Card>
              <Card backgroundColor="primary" style={styles.primaryButton} onPress={goToNextSlide}>
                <Typography variant="button" color="white">
                  Next
                </Typography>
              </Card>
            </>
          ) : (
            <Card
              backgroundColor="primary"
              style={styles.primaryButtonFullWidth}
              onPress={goToNextSlide}
            >
              <Typography variant="button" color="white">
                Get Started with Phone Sign-In
              </Typography>
            </Card>
          )}
        </Row>
      </Layout>
    </Layout>
  );
};

const styles = StyleSheet.create({
  skipContainer: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
  },
  skipButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  slideCenter: {
    flex: 1,
    justifyContent: 'center',
  },
  emojiText: {
    fontSize: 48,
  },
  slideContent: {
    marginTop: 48,
  },
  slideTitle: {
    textAlign: 'center',
    maxWidth: 320,
  },
  slideDescription: {
    textAlign: 'center',
    lineHeight: 26,
    maxWidth: 300,
    fontSize: 16,
  },
  paginationContainer: {
    marginBottom: 48,
  },
  paginationDot: {
    height: 8,
    borderRadius: 4,
  },
  mainLayout: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  primaryButton: {
    flex: 2,
    paddingVertical: 18,
    alignItems: 'center',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonFull: {
    flex: 1,
    paddingVertical: 18,
    alignItems: 'center',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  secondaryButton: {
    flex: 1,
    paddingVertical: 18,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryButtonWithBorder: {
    flex: 1,
    paddingVertical: 18,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
  },
  primaryButtonFullWidth: {
    flex: 1,
    paddingVertical: 18,
    alignItems: 'center',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
});

export default OnboardingScreen;
