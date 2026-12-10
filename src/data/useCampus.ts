import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';

import { createCampusStore, occurrencesKey } from './campusStore';
import { createRemoteCampusStore } from './remoteCampusStore';

const localCampusStore = createCampusStore(AsyncStorage, (operation) => {
    if (Platform.OS === 'web' && globalThis.navigator?.locks) {
        return navigator.locks.request(occurrencesKey, operation);
    }
    return operation();
});

const remoteUrl = process.env.EXPO_PUBLIC_CAMPUS_API_URL?.trim().replace(/\/+$/, '');
export const remoteCampusStore = remoteUrl ? createRemoteCampusStore(remoteUrl) : undefined;
export const campusStore = remoteCampusStore ?? localCampusStore;

export function observeCampusChanges() {
    function refresh() {
        void campusStore.refreshOccurrences().catch(() => {
            // Uma falha temporária mantém o último estado disponível no ecrã.
        });
    }

    if (remoteCampusStore) {
        const timer = setInterval(() => {
            if (AppState.currentState === 'active') refresh();
        }, 5000);
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') refresh();
        });
        return () => {
            clearInterval(timer);
            subscription.remove();
        };
    }

    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    function onStorage(event: StorageEvent) {
        if (event.key === occurrencesKey) refresh();
    }

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
}

export function useCampus() {
    return useSyncExternalStore(campusStore.subscribe, campusStore.getSnapshot, campusStore.getSnapshot);
}
