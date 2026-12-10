import { Stack } from 'expo-router';

import { useOccurrenceNotifications } from '@/notifications/useOccurrenceNotifications';

export default function CommonLayout() {
    useOccurrenceNotifications();
    return <Stack screenOptions={{ headerShown: false }} />;
}
