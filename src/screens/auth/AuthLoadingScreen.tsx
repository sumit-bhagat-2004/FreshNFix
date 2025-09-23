/**
 * Auth Loading Screen - Checks authentication status on app start
 */

import * as React from 'react';
import { StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppDispatch, useAuth } from '../../hooks/redux';
import { checkAuthStatus, setInitializationComplete } from '../../store/slices/authSlice';
import { Typography } from '../../components/Typography/Typography';
import { Layout, Center, Column } from '../../components/Layout/Layout';
import { Spinner } from '../../components/Loading/LoadingComponents';
import { useTheme } from '../../contexts/ThemeContext';
import type { AuthStackParamList } from '../../types/navigation';

type AuthLoadingNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'AuthLoading'>;

const AuthLoadingScreen: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation<AuthLoadingNavigationProp>();
  const dispatch = useAppDispatch();
  const { isAuthenticated, isInitializing, user } = useAuth();

  const styles = React.useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          backgroundColor: theme.colors.background,
        },
        center: {
          flex: 1,
        },
        icon: {
          marginBottom: 16,
        },
        title: {
          marginBottom: theme.spacing.sm,
        },
        subtitle: {
          marginBottom: theme.spacing.xl,
        },
      }),
    [theme]
  );

  React.useEffect(() => {
    const checkAuth = async (): Promise<void> => {
      try {
        console.log('🔐 Checking authentication status...');
        await dispatch(checkAuthStatus()).unwrap();
      } catch (error) {
        console.log('ℹ️ No existing authentication found');
      } finally {
        dispatch(setInitializationComplete());
      }
    };

    checkAuth();
  }, [dispatch]);

  React.useEffect(() => {
    if (!isInitializing) {
      if (isAuthenticated && user) {
        console.log('✅ User authenticated, navigation handled by AppNavigator');
        // Navigation to main app will be handled by AppNavigator based on auth state
      } else {
        console.log('ℹ️ User not authenticated, starting phone entry');
        // Navigate to phone entry screen within the auth flow
        navigation.replace('PhoneEntry');
      }
    }
  }, [isInitializing, isAuthenticated, user, navigation]);

  return (
    <Layout style={styles.container}>
      <Center style={styles.center}>
        <Column gap="lg" align="center">
          <Ionicons
            name="fast-food-outline"
            size={64}
            color={theme.colors.primary}
            style={styles.icon}
          />
          <Typography variant="h2" style={styles.title}>
            FreshNFix
          </Typography>
          <Typography variant="body1" color="textSecondary" style={styles.subtitle}>
            Loading your delicious experience...
          </Typography>
          <Spinner size="large" />
        </Column>
      </Center>
    </Layout>
  );
};

export default AuthLoadingScreen;
