import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { createCampusStore, occurrencesKey } from './campusStore';

export const campusStore = createCampusStore(AsyncStorage, (operation) => {
    if (Platform.OS === 'web' && globalThis.navigator?.locks) {
        return navigator.locks.request(occurrencesKey, operation);
    }
    return operation();
});

export function observeLocalChanges() {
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
