import { useState } from 'react';
import { Redirect, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ArrowButton, Logo, TextField, TextLink } from '@/components';
import { campusStore, useCampus } from '@/data/useCampus';
import { Feedback, Screen, styles } from '@/screens/Screen';
import { spacing } from '@/theme';

export default function EntryScreen() {
    const { user } = useCampus();
    if (user?.role === 'technician') return <Redirect href="/servicos" />;
    if (user?.role === 'common') return <Redirect href="/inicio" />;
    return <SignInForm />;
}

function SignInForm() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    async function signIn() {
        if (busy) return;
        setError('');
        setBusy(true);
        try {
            await campusStore.signIn(email, password);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'Não foi possível iniciar sessão.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <Screen contentStyle={localStyles.content}>
            <Logo variant="full" width={190} style={localStyles.logo} />
            <View style={localStyles.form}>
                <Text accessibilityRole="header" style={styles.heading}>Iniciar sessão</Text>
                <TextField
                    label="Email institucional" placeholder="Introduza o email" keyboardType="email-address"
                    autoCapitalize="none" autoCorrect={false} autoComplete="email" disabled={busy}
                    value={email} onChangeText={setEmail}
                />
                <TextField
                    label="Palavra-passe" placeholder="Introduza a palavra-passe" variant="password"
                    autoComplete="current-password" returnKeyType="go" disabled={busy}
                    value={password} onChangeText={setPassword} onSubmitEditing={signIn}
                />
                {error ? <Feedback error>{error}</Feedback> : null}
                <ArrowButton title={busy ? 'A iniciar sessão…' : 'Iniciar sessão'} disabled={busy} onPress={signIn} />
                <TextLink title="Catálogo de componentes" disabled={busy} onPress={() => router.push('/design-system')} />
            </View>
        </Screen>
    );
}

const localStyles = StyleSheet.create({
    content: { maxWidth: 462, justifyContent: 'center', gap: spacing['2xl'] },
    logo: { alignSelf: 'center' },
    form: { gap: spacing.l },
});
