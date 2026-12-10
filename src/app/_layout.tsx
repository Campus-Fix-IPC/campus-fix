import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { useFonts, Roboto_400Regular, Roboto_500Medium, Roboto_600SemiBold, Roboto_700Bold } from '@expo-google-fonts/roboto';
import { RobotoCondensed_700Bold } from '@expo-google-fonts/roboto-condensed';

import { Button } from '@/components';
import { campusStore, observeCampusChanges, useCampus } from '@/data/useCampus';
import { colors, spacing, typography } from '@/theme';

export default function RootLayout() {
    const [loaded, fontError] = useFonts({
        Roboto_400Regular, Roboto_500Medium, Roboto_600SemiBold, Roboto_700Bold, RobotoCondensed_700Bold,
    });
    const { ready, user } = useCampus();
    const [storageError, setStorageError] = useState(false);

    function loadSession() {
        void campusStore.initialize().catch(() => setStorageError(true));
    }

    useEffect(() => {
        loadSession();
        return observeCampusChanges();
    }, []);

    if (!ready || (!loaded && !fontError)) {
        return (
            <View style={styles.loading}>
                {storageError ? (
                    <>
                        <Text style={styles.message}>Não foi possível carregar os dados da aplicação.</Text>
                        <Button title="Tentar novamente" onPress={() => {
                            setStorageError(false);
                            loadSession();
                        }} />
                    </>
                ) : <ActivityIndicator accessibilityLabel="A carregar" color={colors.brand.primary} />}
            </View>
        );
    }

    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Protected guard={user?.role === 'common'}>
                <Stack.Screen name="(utilizador)" />
            </Stack.Protected>
            <Stack.Protected guard={user?.role === 'technician'}>
                <Stack.Screen name="servicos" />
            </Stack.Protected>
            <Stack.Screen name="design-system" />
        </Stack>
    );
}

const styles = StyleSheet.create({
    loading: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: spacing.l,
        padding: spacing.xl,
        backgroundColor: colors.surface.subtle,
    },
    message: { ...typography.body, color: colors.text.primary, textAlign: 'center' },
});
