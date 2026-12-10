import { useState } from 'react';
import { Linking, Text } from 'react-native';

import { Button, TextLink } from '@/components';
import { remoteCampusStore, useCampus } from '@/data/useCampus';
import { pushAvailable, requestPushToken } from '@/notifications/device';

import { Feedback, Panel, styles } from './Screen';

export function OccurrenceNotifications() {
    const { user, pushEnabled } = useCampus();
    const [busy, setBusy] = useState(false);
    const [permissionNeeded, setPermissionNeeded] = useState(false);
    const [error, setError] = useState('');
    const store = remoteCampusStore;
    if (!store || !pushAvailable || user?.role !== 'common') return null;
    const userId = user.id;

    async function changeSetting() {
        if (!store || busy) return;
        setBusy(true);
        setError('');
        setPermissionNeeded(false);
        try {
            if (pushEnabled) {
                await store.disablePush(userId);
            } else {
                const token = await requestPushToken();
                if (token) await store.enablePush(token, userId);
                else setPermissionNeeded(true);
            }
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'Não foi possível atualizar as notificações.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <Panel>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Notificações de ocorrências</Text>
            <Text style={styles.muted} accessibilityLiveRegion="polite">
                {pushEnabled
                    ? 'As notificações estão ativas neste dispositivo.'
                    : 'Receba um aviso quando o estado mudar ou os serviços deixarem uma nota.'}
            </Text>
            <Button title={pushEnabled ? 'Desativar notificações' : 'Ativar notificações'}
                variant="secondary" size="sm" onPress={changeSetting} disabled={busy} />
            {permissionNeeded ? (
                <>
                    <Feedback error>Autorize as notificações nas definições do dispositivo.</Feedback>
                    <TextLink title="Abrir definições" onPress={() => {
                        void Linking.openSettings().catch(() => setError('Abra as definições do dispositivo para alterar a permissão.'));
                    }} />
                </>
            ) : null}
            {error ? <Feedback error>{error}</Feedback> : null}
        </Panel>
    );
}
