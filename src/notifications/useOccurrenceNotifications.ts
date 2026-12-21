import { useEffect } from 'react';
import { router } from 'expo-router';

import { remoteCampusStore, useCampus } from '@/data/useCampus';

import { observePush, pushAvailable } from './device';

export function useOccurrenceNotifications() {
    const { user } = useCampus();
    const userId = user?.role === 'common' ? user.id : undefined;

    useEffect(() => {
        const store = remoteCampusStore;
        if (!store || !pushAvailable || !userId) return;

        const refresh = () => {
            void store.refreshOccurrences().catch(() => {});
        };

        return observePush({
            onOpen: async ({ occurrenceId, reporterId }) => {
                if (reporterId !== userId || store.getSnapshot().user?.id !== userId
                    || typeof occurrenceId !== 'string' || !/^CF-\d+$/.test(occurrenceId)) return;
                await store.refreshOccurrences().catch(() => {});
                const current = store.getSnapshot();
                if (current.user?.id !== userId) return;
                if (current.occurrences.some(({ id, reporterId }) => id === occurrenceId && reporterId === userId)) {
                    router.navigate({ pathname: '/minhas-ocorrencias/[id]', params: { id: occurrenceId } });
                } else {
                    router.navigate('/inicio');
                }
            },
            onReceive: refresh,
            onTokenChange: (token) => {
                void store.enablePush(token, userId, true).catch(() => {});
            },
        });
    }, [userId]);
}
