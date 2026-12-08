import AsyncStorage from '@react-native-async-storage/async-storage';

const key = 'campus-fix.api-session.v1';

export const remoteSession = {
    read: () => AsyncStorage.getItem(key),
    save: (value: string) => AsyncStorage.setItem(key, value),
    clear: () => AsyncStorage.removeItem(key),
};
