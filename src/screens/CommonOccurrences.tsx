import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { AppHeader } from '@/components';
import { useCampus } from '@/data/useCampus';

import { OccurrenceDetails, OccurrenceHistory } from './OccurrenceDetails';
import { OccurrenceList } from './OccurrenceList';
import { OccurrenceNotifications } from './OccurrenceNotifications';
import { Panel, Screen, styles } from './Screen';

function useVisibleOccurrences(own: boolean) {
    const { user, occurrences } = useCampus();
    return own ? occurrences.filter(({ reporterId }) => reporterId === user?.id) : occurrences;
}

export function CommonOccurrences({ own = false }: { own?: boolean }) {
    const occurrences = useVisibleOccurrences(own);
    const title = own ? 'Minhas ocorrências' : 'Consultar ocorrências';
    const pathname = own ? '/minhas-ocorrencias/[id]' : '/ocorrencias/[id]';

    function goBack() {
        if (router.canGoBack()) router.back();
        else router.replace('/inicio');
    }

    return (
        <Screen header={<AppHeader variant="back-title" title={title} onBack={goBack} />}>
            {own ? <OccurrenceNotifications /> : null}
            <OccurrenceList occurrences={[...occurrences].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
                empty={own ? 'Ainda não submeteu ocorrências.' : 'Ainda não há ocorrências.'}
                onOpen={(id) => router.push({ pathname, params: { id } })} />
        </Screen>
    );
}

export function CommonOccurrence({ own = false }: { own?: boolean }) {
    const { id } = useLocalSearchParams<{ id: string }>();
    const occurrence = useVisibleOccurrences(own).find((entry) => entry.id === id);
    const listRoute = own ? '/minhas-ocorrencias' : '/ocorrencias';

    function goBack() {
        if (router.canGoBack()) router.back();
        else router.replace(listRoute);
    }

    return (
        <Screen header={<AppHeader variant="back-title" title="Detalhes" onBack={goBack} />}>
            {occurrence ? (
                <>
                    <OccurrenceDetails occurrence={occurrence} />
                    {own ? <OccurrenceHistory occurrence={occurrence} /> : null}
                </>
            ) : <Panel><Text style={styles.muted}>Ocorrência indisponível.</Text></Panel>}
        </Screen>
    );
}
