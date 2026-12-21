import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { AppHeader } from '@/components';
import { useCampus } from '@/data/useCampus';

import { OccurrenceDetails, OccurrenceHistory } from './OccurrenceDetails';
import { OccurrenceList } from './OccurrenceList';
import { OccurrenceNotifications } from './OccurrenceNotifications';
import { Panel, Screen, styles } from './Screen';

function useMyOccurrences() {
    const { user, occurrences } = useCampus();
    return occurrences.filter(({ reporterId }) => reporterId === user?.id);
}

export function MyOccurrences() {
    const occurrences = useMyOccurrences();

    function goBack() {
        if (router.canGoBack()) router.back();
        else router.replace('/inicio');
    }

    return (
        <Screen header={<AppHeader variant="back-title" title="Minhas ocorrências" onBack={goBack} />}>
            <OccurrenceNotifications />
            <OccurrenceList occurrences={[...occurrences].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
                empty="Não tem ocorrências por concluir."
                onOpen={(id) => router.push({ pathname: '/minhas-ocorrencias/[id]', params: { id } })} />
        </Screen>
    );
}

export function MyOccurrence() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const occurrence = useMyOccurrences().find((entry) => entry.id === id);

    function goBack() {
        if (router.canGoBack()) router.back();
        else router.replace('/minhas-ocorrencias');
    }

    return (
        <Screen header={<AppHeader variant="back-title" title="Detalhes" onBack={goBack} />}>
            {occurrence ? (
                <>
                    <OccurrenceDetails occurrence={occurrence} />
                    <OccurrenceHistory occurrence={occurrence} />
                </>
            ) : <Panel><Text style={styles.muted}>Ocorrência indisponível.</Text></Panel>}
        </Screen>
    );
}
