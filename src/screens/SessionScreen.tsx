import { useState, type ReactNode } from 'react';
import { router } from 'expo-router';

import { AppHeader, TextLink } from '@/components';
import { campusStore } from '@/data/useCampus';

import { Feedback, Screen } from './Screen';

export function SessionScreen({ children, footer }: {
    children: ReactNode;
    footer?: ReactNode;
}) {
    const [logoutError, setLogoutError] = useState(false);

    function signOut() {
        setLogoutError(false);
        void campusStore.signOut().catch(() => setLogoutError(true));
    }

    return (
        <Screen header={<AppHeader variant="logo-logout" onLogout={signOut} />} footer={footer}>
            {logoutError ? <Feedback error>Não foi possível terminar sessão. Tente novamente.</Feedback> : null}
            {children}
            <TextLink title="Catálogo de componentes" onPress={() => router.push('/design-system')} />
        </Screen>
    );
}
