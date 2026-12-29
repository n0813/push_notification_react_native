import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';

import { isPushNotificationsSupported } from '@/lib/notifications';

function redirect(notification: Notifications.Notification) {
  const url = notification.request.content.data?.url;
  if (typeof url === 'string' && url.startsWith('/')) {
    router.push(url as Href);
  }
  Notifications.clearLastNotificationResponse();
}

/**
 * Handles deep links from push notifications, including the notification
 * that opened the app. Pass a `url` in the notification's `data` payload.
 */
export function useNotificationObserver() {
  useEffect(() => {
    if (!isPushNotificationsSupported()) {
      return;
    }

    const response = Notifications.getLastNotificationResponse();
    if (response?.notification) {
      redirect(response.notification);
    }

    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      redirect(response.notification);
    });

    return () => {
      subscription.remove();
    };
  }, []);
}
