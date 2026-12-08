import { useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import UserRound from '@/assets/icons/user-round.svg';
import { ActionCard, ActionTile, BottomTabBar, ConfirmModal, type TabDestination } from '@/components';
import { styles } from '@/screens/Screen';
import { SessionScreen } from '@/screens/SessionScreen';
import { spacing } from '@/theme';

export default function HomeScreen() {
    const [showQrNotice, setShowQrNotice] = useState(false);

    function changeTab(destination: TabDestination) {
        if (destination === 'home') return;
        router.push(destination === 'search' ? '/ocorrencias' : '/reportar');
    }

    function openReport() {
        setShowQrNotice(false);
        router.push('/reportar');
    }

    return (
        <SessionScreen
            footer={<BottomTabBar active="home" onChange={changeTab} />}
            showComponentCatalog={false}
        >
            <Text accessibilityRole="header" style={styles.heading}>Página Inicial</Text>
            <View style={localStyles.actions}>
                <View style={localStyles.reportActions}>
                    <ActionTile variant="report" onPress={openReport} style={localStyles.tile} />
                    <ActionTile variant="qr-code" onPress={() => setShowQrNotice(true)} style={localStyles.tile} />
                </View>
                <ActionCard title="Acompanhar ocorrência" onPress={() => router.push('/ocorrencias')} />
                <ActionCard title="Minhas Ocorrências" icon={UserRound} onPress={() => router.push('/minhas-ocorrencias')} />
            </View>

            <ConfirmModal
                visible={showQrNotice}
                title="Leitura de QR code"
                message="A leitura de QR codes ainda não está disponível."
                confirmLabel="Reportar"
                onCancel={() => setShowQrNotice(false)}
                onConfirm={openReport}
            />
        </SessionScreen>
    );
}

const localStyles = StyleSheet.create({
    actions: { gap: spacing.l },
    reportActions: { flexDirection: 'row', gap: spacing.l },
    tile: { flex: 1, width: 'auto' },
});
