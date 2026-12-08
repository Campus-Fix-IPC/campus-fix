import { deleteItemAsync, getItemAsync, setItemAsync } from 'expo-secure-store';

const key = 'campus-fix.api-session.v1';

export const remoteSession = {
    read: () => getItemAsync(key),
    save: (value: string) => setItemAsync(key, value),
    clear: () => deleteItemAsync(key),
};
