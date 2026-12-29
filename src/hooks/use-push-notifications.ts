import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  isPushNotificationsSupported,
  registerForPushNotificationsAsync,
  sendPushNotification,
} from '@/lib/notifications';

export function usePushNotifications() {
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [lastNotification, setLastNotification] = useState<Notifications.Notification | null>(null);
  const mountedRef = useRef(true);

  const register = useCallback(async () => {
    if (!isPushNotificationsSupported()) {
      setError(
        'Las notificaciones push no están disponibles en la web. Prueba en un development build de Android o iOS.'
      );
      return;
    }

    setIsRegistering(true);
    setError(null);
    try {
      const pushToken = await registerForPushNotificationsAsync();
      if (mountedRef.current) {
        setToken(pushToken);
      }
      console.log('ExpoPushToken:', pushToken);
    } catch (e) {
      if (mountedRef.current) {
        setToken(null);
        setError(e instanceof Error ? e.message : String(e));
      }
    } finally {
      if (mountedRef.current) {
        setIsRegistering(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    // Register on mount without blocking the first render.
    const timeout = isPushNotificationsSupported()
      ? setTimeout(() => {
          void register();
        }, 0)
      : undefined;

    if (!isPushNotificationsSupported()) {
      return () => {
        clearTimeout(timeout);
        mountedRef.current = false;
      };
    }

    const notificationListener = Notifications.addNotificationReceivedListener((notification) => {
      setLastNotification(notification);
    });

    const responseListener = Notifications.addNotificationResponseReceivedListener((response) => {
      setLastNotification(response.notification);
    });

    return () => {
      clearTimeout(timeout);
      mountedRef.current = false;
      notificationListener.remove();
      responseListener.remove();
    };
  }, [register]);

  const sendTestNotification = useCallback(async () => {
    if (!token) {
      setError('Primero activa las notificaciones para obtener tu ExpoPushToken.');
      return;
    }

    setIsSending(true);
    setError(null);
    try {
      await sendPushNotification(token);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsSending(false);
    }
  }, [token]);

  return {
    token,
    error,
    isRegistering,
    isSending,
    lastNotification,
    register,
    sendTestNotification,
    supported: isPushNotificationsSupported(),
  };
}
