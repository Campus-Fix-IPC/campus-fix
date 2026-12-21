import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { router, Stack, usePathname } from 'expo-router';
import { useFonts, Roboto_400Regular, Roboto_500Medium, Roboto_600SemiBold, Roboto_700Bold } from '@expo-google-fonts/roboto';
import { RobotoCondensed_700Bold } from '@expo-google-fonts/roboto-condensed';

import { BottomTabBar, Button, type TabDestination } from '@/components';
import { campusStore, observeCampusChanges, useCampus } from '@/data/useCampus';
import { ReportExitContext, type ReportExitRequest } from '@/screens/report/ReportExitContext';
import { colors, spacing, typography } from '@/theme';

export default function RootLayout() {
    const [loaded, fontError] = useFonts({
        Roboto_400Regular, Roboto_500Medium, Roboto_600SemiBold, Roboto_700Bold, RobotoCondensed_700Bold,
    });
    const { ready, user } = useCampus();
    const pathname = usePathname();
    const reportExit = useRef<ReportExitRequest | null>(null);
    const [storageError, setStorageError] = useState(false);

    const registerReportExit = useCallback((request: ReportExitRequest) => {
        reportExit.current = request;
        return () => {
            if (reportExit.current === request) reportExit.current = null;
        };
    }, []);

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

    const canReport = user?.role === 'common';
    const home = canReport ? '/inicio' : user ? '/servicos' : '/';
    const search = canReport ? '/ocorrencias' : '/servicos';
    const active = pathname === home ? 'home' : pathname === '/reportar' ? 'report'
        : user && (pathname === search || pathname.startsWith(search + '/')) ? 'search' : undefined;

    function changeTab(destination: TabDestination) {
        if ((destination === 'report' && !canReport) || (destination === 'search' && !user)) return;
        const target = destination === 'home' ? home : destination === 'report' ? '/reportar' : search;
        if (target === pathname) return;
        if (pathname === '/reportar' && reportExit.current) {
            reportExit.current(() => router.dismissTo(target));
            return;
        }
        router.navigate(target);
    }

    return (
        <View style={styles.shell}>
            <ReportExitContext.Provider value={registerReportExit}>
                <Stack screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="index" />
                    <Stack.Protected guard={canReport}>
                        <Stack.Screen name="(utilizador)" />
                    </Stack.Protected>
                    <Stack.Protected guard={user?.role === 'technician'}>
                        <Stack.Screen name="servicos" />
                    </Stack.Protected>
                </Stack>
            </ReportExitContext.Provider>
            <BottomTabBar active={active} onChange={changeTab} reportDisabled={!canReport} searchDisabled={!user} />
        </View>
    );
}

const styles = StyleSheet.create({
    shell: { flex: 1, backgroundColor: colors.surface.subtle },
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
