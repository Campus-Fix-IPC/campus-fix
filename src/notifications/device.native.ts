import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import type { PushHandlers } from './device';

const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
export const pushAvailable = Boolean(projectId)
    && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient
    && (Platform.OS === 'ios' || Platform.OS === 'android');

export async function requestPushToken() {
    if (!pushAvailable) return null;
    const notifications = await import('expo-notifications');
    if (Platform.OS === 'android') {
        await notifications.setNotificationChannelAsync('ocorrencias', {
            name: 'Atualizações de ocorrências',
            importance: notifications.AndroidImportance.DEFAULT,
        });
    }

    const allowsPush = (permission: Awaited<ReturnType<typeof notifications.getPermissionsAsync>>) =>
        permission.granted || permission.ios?.status === notifications.IosAuthorizationStatus.PROVISIONAL;

    let permission = await notifications.getPermissionsAsync();
    if (!allowsPush(permission) && permission.canAskAgain) {
        permission = await notifications.requestPermissionsAsync();
    }
    if (!allowsPush(permission)) return null;

    return (await notifications.getExpoPushTokenAsync({ projectId })).data;
}

export function observePush(handlers: PushHandlers) {
    if (!pushAvailable) return () => {};
    let disposed = false;
    let cleanup = () => {};
    void import('expo-notifications').then((notifications) => {
        if (disposed) return;
        notifications.setNotificationHandler({
            handleNotification: async () => ({
                shouldShowBanner: true,
                shouldShowList: true,
                shouldPlaySound: true,
                shouldSetBadge: false,
            }),
        });

        function receiveResponse(response: Awaited<ReturnType<typeof notifications.getLastNotificationResponse>>) {
            if (!response) return;
            notifications.clearLastNotificationResponse();
            if (response.actionIdentifier === notifications.DEFAULT_ACTION_IDENTIFIER) {
                const data = response.notification.request.content.data;
                if (data) handlers.onOpen(data);
            }
        }

        const responses = notifications.addNotificationResponseReceivedListener(receiveResponse);
        const received = notifications.addNotificationReceivedListener(handlers.onReceive);
        const tokens = notifications.addPushTokenListener((devicePushToken) => {
            void notifications.getExpoPushTokenAsync({ projectId, devicePushToken })
                .then(({ data }) => { if (!disposed) handlers.onTokenChange(data); })
                .catch(() => {});
        });
        receiveResponse(notifications.getLastNotificationResponse());
        cleanup = () => {
            responses.remove();
            received.remove();
            tokens.remove();
            notifications.setNotificationHandler(null);
        };
    }).catch(() => {});

    return () => {
        disposed = true;
        cleanup();
    };
}
