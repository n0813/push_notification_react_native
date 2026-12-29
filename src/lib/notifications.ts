import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

export const DEFAULT_ANDROID_CHANNEL_ID = 'default';

export type PushNotificationData = Record<string, unknown>;

export type PushNotificationMessage = {
  title: string;
  body: string;
  data?: PushNotificationData;
};

export class PushNotificationsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PushNotificationsError';
  }
}

export function isPushNotificationsSupported() {
  return Platform.OS !== 'web';
}

// Show notifications while the app is in the foreground.
if (isPushNotificationsSupported()) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/**
 * EAS project ID used to attribute the Expo push token to this project.
 * It is read from `expo.extra.eas.projectId` in app.json or from the build manifest.
 */
export function getEasProjectId(): string | undefined {
  return Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
}

export async function registerForPushNotificationsAsync(): Promise<string> {
  if (!isPushNotificationsSupported()) {
    throw new PushNotificationsError(
      'Las notificaciones push solo funcionan en Android, iOS o un development build.'
    );
  }

  if (Platform.OS === 'android') {
    // The channel must exist before requesting permissions on Android 13+.
    await Notifications.setNotificationChannelAsync(DEFAULT_ANDROID_CHANNEL_ID, {
      name: 'default',
      importance: AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') {
    throw new PushNotificationsError(
      'Permiso para notificaciones denegado. Actívalo en los ajustes del dispositivo.'
    );
  }

  const projectId = getEasProjectId();
  if (!projectId) {
    throw new PushNotificationsError(
      'No se encontró el projectId de EAS. Ejecuta "eas init" o agrégalo en app.json -> expo.extra.eas.projectId.'
    );
  }

  try {
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    return data;
  } catch (error) {
    throw new PushNotificationsError(
      `No se pudo obtener el ExpoPushToken: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

/**
 * Sends a push notification through the Expo Push Service.
 * https://docs.expo.dev/push-notifications/sending-notifications/
 */
export async function sendPushNotification(
  expoPushToken: string,
  message: PushNotificationMessage = {
    title: '¡Hola desde Expo!',
    body: 'Esta es una notificación push de prueba.',
    data: { url: '/explore' },
  }
): Promise<unknown> {
  const response = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Accept-Encoding': 'gzip, deflate',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: expoPushToken,
      sound: 'default',
      title: message.title,
      body: message.body,
      data: message.data ?? {},
    }),
  });

  const payload = (await response.json().catch(() => null)) as {
    data?: { status?: string; message?: string };
  } | null;

  if (!response.ok) {
    throw new PushNotificationsError(
      `Error al enviar la notificación (${response.status}): ${payload?.data?.message ?? 'respuesta inválida'}`
    );
  }

  if (payload?.data?.status === 'error') {
    throw new PushNotificationsError(payload.data.message ?? 'Expo rechazó la notificación.');
  }

  return payload;
}
