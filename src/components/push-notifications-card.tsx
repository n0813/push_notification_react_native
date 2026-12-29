import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePushNotifications } from '@/hooks/use-push-notifications';

export function PushNotificationsCard() {
  const theme = useTheme();
  const {
    token,
    error,
    isRegistering,
    isSending,
    lastNotification,
    register,
    sendTestNotification,
    supported,
  } = usePushNotifications();

  const canSend = Boolean(token) && !isSending && !isRegistering;

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.headerRow}>
        <ThemedText type="default" style={styles.cardTitle}>
          Push notifications
        </ThemedText>
        {isRegistering ? <ActivityIndicator size="small" color={theme.textSecondary} /> : null}
      </View>

      {supported ? (
        <>
          <View style={styles.field}>
            <ThemedText type="small" themeColor="textSecondary">
              ExpoPushToken
            </ThemedText>
            <ThemedText type="code" selectable style={styles.token}>
              {token ?? 'Sin token todavía'}
            </ThemedText>
          </View>

          <View style={styles.buttonRow}>
            <Pressable
              accessibilityRole="button"
              onPress={register}
              disabled={isRegistering}
              style={({ pressed }) => [
                styles.button,
                styles.primaryButton,
                pressed && styles.pressed,
                isRegistering && styles.disabled,
              ]}>
              <ThemedText type="smallBold" style={styles.primaryButtonText}>
                {token ? 'Renovar token' : 'Activar notificaciones'}
              </ThemedText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={sendTestNotification}
              disabled={!canSend}
              style={({ pressed }) => [
                styles.button,
                { backgroundColor: theme.backgroundSelected },
                pressed && styles.pressed,
                !canSend && styles.disabled,
              ]}>
              <ThemedText type="smallBold">
                {isSending ? 'Enviando…' : 'Enviar prueba'}
              </ThemedText>
            </Pressable>
          </View>
        </>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Las notificaciones push no están disponibles en la web. Usa un development build en
          Android o iOS.
        </ThemedText>
      )}

      {error ? (
        <ThemedText type="small" style={styles.error}>
          {error}
        </ThemedText>
      ) : null}

      {lastNotification ? (
        <View style={styles.field}>
          <ThemedText type="small" themeColor="textSecondary">
            Última notificación recibida
          </ThemedText>
          <ThemedText type="smallBold">
            {lastNotification.request.content.title ?? 'Sin título'}
          </ThemedText>
          <ThemedText type="small">
            {lastNotification.request.content.body ?? 'Sin cuerpo'}
          </ThemedText>
          <ThemedText type="code">
            {JSON.stringify(lastNotification.request.content.data ?? {})}
          </ThemedText>
        </View>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.four,
    borderRadius: Spacing.four,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontWeight: '700',
  },
  field: {
    gap: Spacing.one,
  },
  token: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Spacing.two,
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  button: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.five,
  },
  primaryButton: {
    backgroundColor: '#208AEF',
  },
  primaryButtonText: {
    color: '#ffffff',
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.4,
  },
  error: {
    color: '#D93025',
  },
});
