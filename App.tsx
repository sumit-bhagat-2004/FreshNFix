/**
 * Final App Component
 * Integrates all features: Architecture, Theme, Design System, Error Boundaries,
 * Navigation, and State Management with Cognito Phone Auth.
 */

import React from 'react';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from './src/store/store';
import { initializeAmplify } from './src/utils/amplify-init';
import { ThemeProvider } from './src/contexts/ThemeContext';
import { LoadingProvider } from './src/contexts/LoadingContext';
import { GlobalErrorBoundary } from './src/components/ErrorBoundary/GlobalErrorBoundary';
import AppNavigator from './src/navigation/AppNavigator';
import { Amplify } from 'aws-amplify';
import awsConfig from './src/config/aws-config';

// Initialize AWS Amplify as soon as the app loads
Amplify.configure(awsConfig);
initializeAmplify();

const App: React.FC = () => {
  return (
    // Provide the Redux store to the app
    <Provider store={store}>
      {/* Persist and rehydrate the store on app launch */}
      <PersistGate loading={null} persistor={persistor}>
        {/* Provide the theme system */}
        <ThemeProvider>
          {/* Provide the error safety net */}
          <GlobalErrorBoundary>
            {/* Provide the global loading overlay */}
            <LoadingProvider>
              {/* Render the main navigation system */}
              <AppNavigator />
            </LoadingProvider>
          </GlobalErrorBoundary>
        </ThemeProvider>
      </PersistGate>
    </Provider>
  );
};

export default App;
