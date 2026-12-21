import { useState } from 'react';
import { router } from 'expo-router';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionCard, ActionTile, AppHeader, IconButton, SelectOption, StatCard } from '@/components';
import { campusStore, useCampus } from '@/data/useCampus';
import { Feedback, Panel, Screen } from '@/screens/Screen';
import { colors, radius, spacing, typography } from '@/theme';

export default function HomeScreen() {
    const { myOccurrenceCounts: { total, completed } } = useCampus();
    const insets = useSafeAreaInsets();
    const [headerHeight, setHeaderHeight] = useState(0);
    const [menuOpen, setMenuOpen] = useState(false);
    const [signingOut, setSigningOut] = useState(false);
    const [logoutError, setLogoutError] = useState(false);
    const pending = total - completed;

    function closeMenu() {
        setMenuOpen(false);
    }

    async function signOut() {
        closeMenu();
        setSigningOut(true);
        setLogoutError(false);
        try {
            await campusStore.signOut();
        } catch {
            setLogoutError(true);
        } finally {
            setSigningOut(false);
        }
    }

    return (
        <>
            <Screen contentStyle={localStyles.content} header={(
                <View onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}>
                    <AppHeader variant="logo-profile" profileAction={
                        <IconButton icon="user-round" accessibilityLabel={signingOut ? 'A terminar sessão' : 'Menu de perfil'}
                            size={48} variant="subtle" style={localStyles.profile} expanded={menuOpen}
                            disabled={signingOut} onPress={() => setMenuOpen(true)} />
                    } />
                </View>
            )}>
                {logoutError ? <Feedback error>Não foi possível terminar sessão. Tente novamente.</Feedback> : null}
                <Panel style={localStyles.dashboard}>
                    <Text accessibilityRole="header" style={localStyles.dashboardTitle}>As minhas ocorrências</Text>
                    <View accessible accessibilityRole="image" accessibilityLabel={total
                        ? `Proporção das ocorrências. Concluídas: ${completed}. Não concluídas: ${pending}.`
                        : 'Proporção das ocorrências. Sem ocorrências.'} style={localStyles.chart}>
                        {completed > 0 ? <View style={[localStyles.completed, { flex: completed }]} /> : null}
                        {pending > 0 ? <View style={[localStyles.pending, { flex: pending }]} /> : null}
                    </View>
                    <View style={localStyles.stats} accessibilityLiveRegion="polite">
                        <StatCard label="Total" value={total} variant="highlight" compact style={localStyles.stat} />
                        <StatCard label="Concluídas" value={completed} variant="done" compact style={localStyles.stat} />
                        <StatCard label="Não concluídas" value={pending} variant="pending" compact style={localStyles.stat} />
                    </View>
                </Panel>
                <View style={localStyles.actions}>
                    <View style={localStyles.reportActions}>
                        <ActionTile variant="report" onPress={() => router.push('/reportar')} style={localStyles.tile} />
                        <ActionTile variant="qr-code" onPress={() => router.push({ pathname: '/reportar', params: { modo: 'qr' } })}
                            style={localStyles.tile} />
                    </View>
                    <ActionCard title="Ocorrências" iconSize={28} style={localStyles.browse} onPress={() => router.push('/ocorrencias')} />
                </View>
            </Screen>
            <Modal visible={menuOpen} transparent animationType="none" statusBarTranslucent navigationBarTranslucent
                onRequestClose={closeMenu}>
                <View style={[localStyles.overlay, {
                    paddingTop: headerHeight - spacing.s,
                    paddingLeft: insets.left + spacing.l,
                    paddingRight: insets.right + spacing.l,
                    paddingBottom: insets.bottom + spacing.s,
                }]}>
                    <Pressable accessible={false} importantForAccessibility="no" focusable={false}
                        style={StyleSheet.absoluteFill} onPress={closeMenu} />
                    <View accessibilityRole="menu" accessibilityLabel="Perfil" accessibilityViewIsModal
                        onAccessibilityEscape={closeMenu} style={localStyles.menu}>
                        <Panel style={localStyles.menuPanel}>
                            <SelectOption icon="my-reports" label="Minhas ocorrências" style={localStyles.menuItem} onPress={() => {
                                closeMenu();
                                router.push('/minhas-ocorrencias');
                            }} />
                            <SelectOption icon="profile" label="Alterar Dados" style={localStyles.menuItem} onPress={() => {
                                closeMenu();
                                router.push('/perfil');
                            }} />
                            <View style={localStyles.menuDivider} />
                            <SelectOption icon="logout" label="Sair" style={localStyles.menuItem} onPress={signOut} />
                        </Panel>
                    </View>
                </View>
            </Modal>
        </>
    );
}

const localStyles = StyleSheet.create({
    content: { paddingHorizontal: spacing.l, gap: spacing.l },
    profile: { borderRadius: radius.full },
    overlay: { flex: 1, alignItems: 'flex-end' },
    menu: { width: '100%', maxWidth: 244 },
    menuPanel: { padding: spacing.xs, gap: 0, boxShadow: `0px 8px 20px ${colors.shadow}` },
    menuItem: { minHeight: 48 },
    menuDivider: { height: 1, marginHorizontal: spacing.s, backgroundColor: colors.border.default },
    dashboard: { padding: spacing.m },
    dashboardTitle: { ...typography.bodyStrong, color: colors.text.primary },
    chart: {
        height: 10, flexDirection: 'row', borderRadius: radius.full, overflow: 'hidden',
        backgroundColor: colors.surface.fieldPressed,
    },
    completed: { backgroundColor: colors.status.success },
    pending: { backgroundColor: colors.status.pending },
    stats: { flexDirection: 'row', gap: spacing.xs },
    stat: { flex: 1, minWidth: 0 },
    actions: { gap: spacing.l },
    browse: {
        height: 'auto', minHeight: 64, flexDirection: 'row', justifyContent: 'flex-start',
        borderWidth: 2, paddingHorizontal: spacing.l, paddingVertical: spacing.s,
    },
    reportActions: { flexDirection: 'row', gap: spacing.m },
    tile: { flex: 1, width: 'auto', height: 'auto', aspectRatio: 1, maxHeight: 165 },
});
