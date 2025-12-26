// @ts-ignore - react-native-push-notification doesn't have proper TypeScript definitions
import PushNotification from 'react-native-push-notification';
import messaging from '@react-native-firebase/messaging';
import { Platform, PermissionsAndroid } from 'react-native';

// @ts-ignore - react-native-push-notification doesn't have proper TypeScript definitions
const PushNotificationIOS: any = PushNotification;

class NotificationService {
  private fcmToken: string | null = null;
  private onTokenCallback: ((token: string) => void) | null = null;

  public async configure(onTokenReceived?: (token: string) => void): Promise<void> {
    console.log('🔔 NotificationService: configure() called');
    
    if (onTokenReceived) {
      this.onTokenCallback = onTokenReceived;
    }

    // Request Android notification permission first (Android 13+)
    await this.requestAndroidNotificationPermission();
    
    // Request FCM permission and get token
    this.requestFCMPermission();
    
    PushNotification.configure({
      // (required) Called when a remote is received or opened, or local notification is opened
      onNotification: function (notification: any) {
        console.log('🔔 NOTIFICATION RECEIVED:', notification);

        // Process the notification
        // This is where you would handle navigation if the app is in the foreground
        // e.g., if (notification.userInteraction) { navigation.navigate(...) }

        // (required) Call this when processing is done
        notification.finish(PushNotificationIOS.FetchResult.NoData);
      },

      // Called when Token is generated (iOS and Android)
      onRegister: (token: any) => {
        console.log('🔔 FCM TOKEN:', token);
        this.fcmToken = token.token;
        if (this.onTokenCallback) {
          this.onTokenCallback(token.token);
        }
      },

      // (optional) Called when the user fails to register for remote notifications.
      onRegistrationError: function (err: any) {
        console.error('🔔 Notification registration error:', err.message, err);
      },

      // iOS only (optional): default: all - Permissions to register.
      permissions: {
        alert: true,
        badge: true,
        sound: true,
      },

      // Should the initial notification be popped automatically
      popInitialNotification: true,

      /**
       * (optional) default: true
       * - Specified if permissions (ios) and token (android and ios) will requested or not,
       * - if not, you must call PushNotificationsHandler.requestPermissions() later
       */
      requestPermissions: Platform.OS === 'ios',
    });

    // --- Create Android Notification Channels ---
    // This is mandatory for Android 8.0 (API 26) and above.
    // We create a channel for general order updates.
    PushNotification.createChannel(
      {
        channelId: 'order-updates', // (required)
        channelName: 'Order Updates', // (required)
        channelDescription: 'Notifications for order status changes', // (optional)
        soundName: 'default', // (optional)
        importance: 4, // (optional) default: 4. (High)
        vibrate: true, // (optional) default: true.
      },
      (created: boolean) => {
        console.log(`🔔 createChannel 'order-updates' returned '${created}'`);
        if (!created) {
          console.log('⚠️ Channel may already exist or failed to create');
        }
      }
    );

    // Request notification permissions for Android 13+
    if (Platform.OS === 'android') {
      PushNotification.requestPermissions();
      console.log('🔔 Requested Android notification permissions');
    }

    // Setup FCM background message handler
    this.setupBackgroundMessageHandler();
  }

  // Request Android notification permission (Android 13+)
  private async requestAndroidNotificationPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return true;
    }

    try {
      if (Platform.Version >= 33) {
        console.log('🔔 Android 13+ detected, requesting POST_NOTIFICATIONS permission');
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
          {
            title: 'Notification Permission',
            message: 'FreshNFix needs permission to send you notifications about your orders',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        
        const isGranted = granted === PermissionsAndroid.RESULTS.GRANTED;
        console.log(`🔔 POST_NOTIFICATIONS permission: ${isGranted ? 'GRANTED' : 'DENIED'}`);
        return isGranted;
      } else {
        console.log('🔔 Android < 13, notifications enabled by default');
        return true;
      }
    } catch (err) {
      console.error('🔔 Error requesting notification permission:', err);
      return false;
    }
  }

  // Request FCM permission and get token
  private async requestFCMPermission(): Promise<void> {
    try {
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (enabled) {
        console.log('🔔 FCM Authorization status:', authStatus);
        await this.getFCMToken();
      } else {
        console.warn('🔔 FCM permission denied');
      }
    } catch (error) {
      console.error('🔔 Error requesting FCM permission:', error);
    }
  }

  // Get FCM token
  private async getFCMToken(): Promise<string | null> {
    try {
      const token = await messaging().getToken();
      console.log('🔔 FCM Token retrieved:', token);
      this.fcmToken = token;
      
      if (this.onTokenCallback && token) {
        this.onTokenCallback(token);
      }

      // Listen for token refresh
      messaging().onTokenRefresh(newToken => {
        console.log('🔔 FCM Token refreshed:', newToken);
        this.fcmToken = newToken;
        if (this.onTokenCallback) {
          this.onTokenCallback(newToken);
        }
      });

      return token;
    } catch (error) {
      console.error('🔔 Error getting FCM token:', error);
      return null;
    }
  }

  // Setup background message handler for FCM
  private setupBackgroundMessageHandler(): void {
    console.log('🔔 Setting up notification handlers...');
    
    // Handle background messages
    messaging().setBackgroundMessageHandler(async remoteMessage => {
      console.log('🔔 ===== BACKGROUND MESSAGE RECEIVED =====');
      console.log('🔔 Full message:', JSON.stringify(remoteMessage, null, 2));
      console.log('🔔 Notification:', remoteMessage.notification);
      console.log('🔔 Data:', remoteMessage.data);
      
      // You can show a local notification here
      if (remoteMessage.notification) {
        console.log('🔔 Showing local notification for background message');
        PushNotification.localNotification({
          channelId: 'order-updates',
          title: remoteMessage.notification.title || 'Notification',
          message: remoteMessage.notification.body || '',
          playSound: true,
          soundName: 'default',
          importance: 'high',
          priority: 'high',
          vibrate: true,
          vibration: 300,
          data: remoteMessage.data,
          userInfo: remoteMessage.data, // iOS
        });
        console.log('🔔 Local notification sent');
      } else {
        console.log('⚠️ No notification payload in background message');
      }
    });

    // Handle foreground messages
    messaging().onMessage(async remoteMessage => {
      console.log('🔔 ===== FOREGROUND MESSAGE RECEIVED =====');
      console.log('🔔 Full message:', JSON.stringify(remoteMessage, null, 2));
      console.log('🔔 Notification:', remoteMessage.notification);
      console.log('🔔 Data:', remoteMessage.data);
      
      // Show notification even when app is in foreground
      if (remoteMessage.notification) {
        console.log('🔔 Showing local notification for foreground message');
        PushNotification.localNotification({
          channelId: 'order-updates',
          title: remoteMessage.notification.title || 'Notification',
          message: remoteMessage.notification.body || '',
          playSound: true,
          soundName: 'default',
          importance: 'high',
          priority: 'high',
          vibrate: true,
          vibration: 300,
          data: remoteMessage.data,
          userInfo: remoteMessage.data, // iOS
        });
        console.log('🔔 Local notification sent');
      } else {
        console.log('⚠️ No notification payload in foreground message');
      }
    });
    
    console.log('✅ Notification handlers setup complete');
  }

  // Get current FCM token
  public getToken(): string | null {
    return this.fcmToken;
  }

  // Manually refresh FCM token
  public async refreshToken(): Promise<string | null> {
    return await this.getFCMToken();
  }

  // --- Local Notification Helper ---
  // We can use this to test notifications locally
  public testLocalNotification(): void {
    console.log('🔔 NotificationService: testLocalNotification called');
    
    try {
      PushNotification.localNotification({
        channelId: 'order-updates', // Use the channel we just created
        title: 'Order Status Update',
        message: 'Your order is now out for delivery!',
        largeIcon: 'ic_launcher', // (optional)
        smallIcon: 'ic_launcher', // (optional)
      });
      
      console.log('🔔 NotificationService: localNotification sent successfully');
    } catch (error) {
      console.error('🔔 NotificationService: Error sending local notification:', error);
    }
  }
}

export const notificationService = new NotificationService();
