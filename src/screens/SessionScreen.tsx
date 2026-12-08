import { useState, type ReactNode } from 'react';
import { router } from 'expo-router';

import { AppHeader, TextLink } from '@/components';
import { campusStore } from '@/data/useCampus';

import { Feedback, Screen } from './Screen';

export function SessionScreen({ children, footer, showComponentCatalog = true }: {
    children: ReactNode;
    footer?: ReactNode;
    showComponentCatalog?: boolean;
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
            {showComponentCatalog ? (
                <TextLink title="Catálogo de componentes" onPress={() => router.push('/design-system')} />
            ) : null}
        </Screen>
    );
}
