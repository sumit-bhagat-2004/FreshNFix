/**
 * Final App Component
 * Integrates all features and renders the RootNavigator.
 */

import React from 'react';
import { ThemeProvider } from './src/contexts/ThemeContext';
import { LoadingProvider } from './src/contexts/LoadingContext';
import { GlobalErrorBoundary } from './src/components/ErrorBoundary/GlobalErrorBoundary';
import { RootNavigator } from './src/navigation/RootNavigator';

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <GlobalErrorBoundary>
        <LoadingProvider>
          <RootNavigator />
        </LoadingProvider>
      </GlobalErrorBoundary>
    </ThemeProvider>
  );
};

export default App;