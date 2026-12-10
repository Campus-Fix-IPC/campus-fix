import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import UserRound from '@/assets/icons/user-round.svg';
import { ActionCard, ActionTile, BottomTabBar, type TabDestination } from '@/components';
import { styles } from '@/screens/Screen';
import { SessionScreen } from '@/screens/SessionScreen';
import { spacing } from '@/theme';

export default function HomeScreen() {
    function changeTab(destination: TabDestination) {
        if (destination === 'home') return;
        router.push(destination === 'search' ? '/ocorrencias' : '/reportar');
    }

    return (
        <SessionScreen
            footer={<BottomTabBar active="home" onChange={changeTab} />}
        >
            <Text accessibilityRole="header" style={styles.heading}>Página inicial</Text>
            <View style={localStyles.actions}>
                <View style={localStyles.reportActions}>
                    <ActionTile variant="report" onPress={() => router.push('/reportar')} style={localStyles.tile} />
                    <ActionTile variant="qr-code" onPress={() => router.push({ pathname: '/reportar', params: { modo: 'qr' } })}
                        style={localStyles.tile} />
                </View>
                <ActionCard title="Acompanhar ocorrência" onPress={() => router.push('/ocorrencias')} />
                <ActionCard title="Minhas ocorrências" icon={UserRound} onPress={() => router.push('/minhas-ocorrencias')} />
            </View>
        </SessionScreen>
    );
}

const localStyles = StyleSheet.create({
    actions: { gap: spacing.l },
    reportActions: { flexDirection: 'row', gap: spacing.l },
    tile: { flex: 1, width: 'auto' },
});
