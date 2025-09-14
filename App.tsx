/**
 * Final App Component
 * Integrates all features: Architecture, Theme, Design System, Error Boundaries, and Loading
 */

import React, { useState } from 'react';
import { StatusBar, Alert } from 'react-native';
import { ThemeProvider, useTheme } from './src/contexts/ThemeContext';
import { LoadingProvider, useLoading } from './src/contexts/LoadingContext';
import { GlobalErrorBoundary } from './src/components/ErrorBoundary/GlobalErrorBoundary';
import {
  Typography,
  Heading1,
  BodyText,
} from './src/components/Typography/Typography';
import {
  Layout,
  Center,
  Card,
  Spacer,
  SafeLayout,
} from './src/components/Layout/Layout';

/**
 * A component designed to test the error boundary.
 */
const ErrorTestComponent = () => {
  const [shouldThrow, setShouldThrow] = useState(false);

  if (shouldThrow) {
    throw new Error('This is a test error to check the boundary!');
  }

  return (
    <Card>
      <BodyText style={{ marginBottom: 16, textAlign: 'center' }} color="textSecondary">
        Click the button below to trigger a harmless crash.
      </BodyText>
      <Card
        backgroundColor="error"
        onPress={() => setShouldThrow(true)}
        style={{ padding: 12, alignItems: 'center' }}
      >
        <Typography variant="button" color="white">
          Trigger Error
        </Typography>
      </Card>
    </Card>
  );
};

/**
 * A component to test the global loading overlay.
 */
const LoadingTestComponent = () => {
  const { showLoading, hideLoading, updateProgress } = useLoading();

  const handleTestLoading = async () => {
    // Show a loading overlay with a message
    showLoading({ 
      message: 'Simulating a process...', 
      progress: 0, 
      allowCancel: true, 
      onCancel: () => {
        Alert.alert("Cancelled!", "The loading process was cancelled.");
        hideLoading();
      }
    });

    // Simulate a process with progress updates
    for (let i = 0; i <= 100; i += 10) {
      updateProgress(i);
      // Wait for 300 milliseconds
      await new Promise<void>(resolve => setTimeout(resolve, 300));
    }
    
    // Hide the loading overlay
    hideLoading();
    Alert.alert("Success!", "The simulated process completed.");
  };

  return (
    <Card>
      <BodyText style={{ marginBottom: 16, textAlign: 'center' }} color="textSecondary">
        Click the button below to test the global loading overlay.
      </BodyText>
      <Card
        backgroundColor="primary"
        onPress={handleTestLoading}
        style={{ padding: 12, alignItems: 'center' }}
      >
        <Typography variant="button" color="white">
          Test Loading
        </Typography>
      </Card>
    </Card>
  );
};

/**
 * The main content of our app.
 */
const AppContent: React.FC = () => {
  const { theme, isDarkMode } = useTheme();

  return (
    <>
      <StatusBar
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />
      <SafeLayout>
        <Layout padding="lg">
          <Center>
            <Heading1>✅ All Features Complete!</Heading1>
          </Center>
          <Spacer size="lg" />
          <ErrorTestComponent />
          <Spacer size="lg" />
          <LoadingTestComponent />
        </Layout>
      </SafeLayout>
    </>
  );
};

/**
 * The root component, wrapping everything in our providers.
 */
const App: React.FC = () => {
  return (
    <ThemeProvider>
      <GlobalErrorBoundary>
        <LoadingProvider>
          <AppContent />
        </LoadingProvider>
      </GlobalErrorBoundary>
    </ThemeProvider>
  );
};

export default App;