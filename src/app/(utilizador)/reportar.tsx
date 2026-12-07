import { router } from 'expo-router';
import { Text } from 'react-native';

import { AppHeader } from '@/components';
import { Panel, Screen, styles } from '@/screens/Screen';

export default function ReportEntryScreen() {
    return (
        <Screen header={<AppHeader variant="back-title" title="Reportar ocorrência" onBack={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/inicio');
        }} />}>
            <Panel>
                <Text accessibilityRole="header" style={styles.sectionTitle}>Reportar ocorrência</Text>
                <Text style={styles.muted}>O formulário de reporte será disponibilizado no Módulo 1.</Text>
            </Panel>
        </Screen>
    );
}
