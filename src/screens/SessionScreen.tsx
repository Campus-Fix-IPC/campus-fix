import { useState, type ReactNode } from 'react';

import { AppHeader } from '@/components';
import { campusStore } from '@/data/useCampus';

import { Feedback, Screen } from './Screen';

export function SessionScreen({ children }: {
    children: ReactNode;
}) {
    const [logoutError, setLogoutError] = useState(false);

    function signOut() {
        setLogoutError(false);
        void campusStore.signOut().catch(() => setLogoutError(true));
    }

    return (
        <Screen header={<AppHeader variant="logo-logout" onLogout={signOut} />}>
            {logoutError ? <Feedback error>Não foi possível terminar sessão. Tente novamente.</Feedback> : null}
            {children}
        </Screen>
    );
}
