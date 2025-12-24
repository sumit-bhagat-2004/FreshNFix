// @ts-ignore - react-native-push-notification doesn't have proper TypeScript definitions
import PushNotification from 'react-native-push-notification';

// @ts-ignore - react-native-push-notification doesn't have proper TypeScript definitions
const PushNotificationIOS: any = PushNotification;

class NotificationService {
  public configure(): void {
    console.log('🔔 NotificationService: configure() called');
    
    PushNotification.configure({
      // (required) Called when a remote is received or opened, or local notification is opened
      onNotification: function (notification: any) {
        console.log('NOTIFICATION:', notification);

        // Process the notification
        // This is where you would handle navigation if the app is in the foreground
        // e.g., if (notification.userInteraction) { navigation.navigate(...) }

        // (required) Call this when processing is done
        notification.finish(PushNotificationIOS.FetchResult.NoData);
      },

      // (optional) Called when the user fails to register for remote notifications.
      onRegistrationError: function (err: any) {
        console.error('Notification registration error:', err.message, err);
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
      requestPermissions: true,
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
      (created: boolean) => console.log(`createChannel 'order-updates' returned '${created}'`)
    );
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
