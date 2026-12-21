import { useState } from 'react';
import { router } from 'expo-router';

import { AppHeader, Button, TextField } from '@/components';
import { campusStore, useCampus } from '@/data/useCampus';
import { Feedback, Panel, Screen } from '@/screens/Screen';

export default function ProfileScreen() {
    const { user } = useCampus();
    const [name, setName] = useState(user?.name ?? '');
    const [email, setEmail] = useState(user?.email ?? '');
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<{ message: string; error?: boolean }>();

    async function save() {
        if (saving) return;
        setSaving(true);
        setFeedback(undefined);
        try {
            await campusStore.updateProfile({ name, email });
            setName(name.trim());
            setEmail(email.trim().toLowerCase());
            setFeedback({ message: 'Dados guardados.' });
        } catch (reason) {
            setFeedback({ error: true, message: reason instanceof Error ? reason.message : 'Não foi possível guardar os dados.' });
        } finally {
            setSaving(false);
        }
    }

    return (
        <Screen header={<AppHeader variant="back-title" title="Alterar Dados" onBack={() => router.dismissTo('/inicio')} />}>
            <Panel>
                <TextField label="Nome" value={name} onChangeText={(text) => { setName(text); setFeedback(undefined); }}
                    autoComplete="name" autoCapitalize="words" maxLength={100} disabled={saving} />
                <TextField label="Email institucional" value={email} onChangeText={(text) => { setEmail(text); setFeedback(undefined); }}
                    autoComplete="email" autoCapitalize="none" autoCorrect={false} keyboardType="email-address"
                    maxLength={254} disabled={saving} />
                {feedback ? <Feedback error={feedback.error}>{feedback.message}</Feedback> : null}
                <Button title={saving ? 'A guardar…' : 'Guardar dados'} onPress={save}
                    disabled={saving || !name.trim() || !email.trim()} />
            </Panel>
        </Screen>
    );
}
