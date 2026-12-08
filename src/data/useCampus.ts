import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';

import { createCampusStore, occurrencesKey } from './campusStore';
import { createRemoteCampusStore } from './remoteCampusStore';

const apiUrl = process.env.EXPO_PUBLIC_CAMPUS_API_URL?.trim().replace(/\/+$/, '');
export const remoteCampusStore = apiUrl ? createRemoteCampusStore(apiUrl) : null;

const localCampusStore = createCampusStore(AsyncStorage, (operation) => {
    if (Platform.OS === 'web' && globalThis.navigator?.locks) {
        return navigator.locks.request(occurrencesKey, operation);
    }
    return operation();
});

export const campusStore = remoteCampusStore ?? localCampusStore;

export function observeCampusChanges() {
    if (remoteCampusStore) {
        function refresh() {
            void campusStore.refreshOccurrences().catch(() => {
                // A próxima tentativa mantém a última lista enquanto a ligação está indisponível.
            });
        }
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') refresh();
        });
        const timer = setInterval(() => {
            if (AppState.currentState === 'active') refresh();
        }, 20_000);
        return () => {
            subscription.remove();
            clearInterval(timer);
        };
    }

    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    function onStorage(event: StorageEvent) {
        if (event.key === occurrencesKey) {
            void campusStore.refreshOccurrences().catch((error: unknown) => {
                console.error('Não foi possível sincronizar as ocorrências locais.', error);
            });
        }
    }

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
}

export function useCampus() {
    return useSyncExternalStore(campusStore.subscribe, campusStore.getSnapshot, campusStore.getSnapshot);
}
