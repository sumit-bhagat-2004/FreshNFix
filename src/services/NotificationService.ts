// @ts-ignore - react-native-push-notification doesn't have proper TypeScript definitions
import PushNotification from 'react-native-push-notification';
import messaging from '@react-native-firebase/messaging';
import { Platform } from 'react-native';

// @ts-ignore - react-native-push-notification doesn't have proper TypeScript definitions
const PushNotificationIOS: any = PushNotification;

class NotificationService {
  private fcmToken: string | null = null;
  private onTokenCallback: ((token: string) => void) | null = null;

  public configure(onTokenReceived?: (token: string) => void): void {
    console.log('🔔 NotificationService: configure() called');
    
    if (onTokenReceived) {
      this.onTokenCallback = onTokenReceived;
    }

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
      (created: boolean) => console.log(`🔔 createChannel 'order-updates' returned '${created}'`)
    );

    // Setup FCM background message handler
    this.setupBackgroundMessageHandler();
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
    // Handle background messages
    messaging().setBackgroundMessageHandler(async remoteMessage => {
      console.log('🔔 Message handled in the background!', remoteMessage);
      
      // You can show a local notification here
      if (remoteMessage.notification) {
        PushNotification.localNotification({
          channelId: 'order-updates',
          title: remoteMessage.notification.title || 'Notification',
          message: remoteMessage.notification.body || '',
          data: remoteMessage.data,
        });
      }
    });

    // Handle foreground messages
    messaging().onMessage(async remoteMessage => {
      console.log('🔔 Message received in foreground!', remoteMessage);
      
      // Show notification even when app is in foreground
      if (remoteMessage.notification) {
        PushNotification.localNotification({
          channelId: 'order-updates',
          title: remoteMessage.notification.title || 'Notification',
          message: remoteMessage.notification.body || '',
          data: remoteMessage.data,
        });
      }
    });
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
