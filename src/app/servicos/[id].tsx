import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { AppHeader, Button, Select, TextField } from '@/components';
import { statusLabels, technicalStatuses, type Occurrence, type OccurrenceStatus, type TechnicalStatus } from '@/data/occurrences';
import { campusStore, useCampus } from '@/data/useCampus';
import { OccurrenceDetails, OccurrenceHistory } from '@/screens/OccurrenceDetails';
import { Feedback, Panel, Screen, styles } from '@/screens/Screen';

const statusOptions = technicalStatuses.map((value) => ({ value, label: statusLabels[value] }));

export default function ServiceOccurrenceScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { occurrences } = useCampus();
    const occurrence = occurrences.find((entry) => entry.id === id);

    function goBack() {
        if (router.canGoBack()) router.back();
        else router.replace('/servicos');
    }

    return (
        <Screen header={<AppHeader variant="back-title" title="Detalhes" onBack={goBack} />}>
            {occurrence ? (
                <>
                    <OccurrenceDetails occurrence={occurrence} />
                    <StatusForm key={occurrence.id} occurrence={occurrence} />
                    <OccurrenceHistory occurrence={occurrence} />
                </>
            ) : <Panel><Text style={styles.muted}>Ocorrência indisponível para este serviço.</Text></Panel>}
        </Screen>
    );
}

function StatusForm({ occurrence }: { occurrence: Occurrence }) {
    const [change, setChange] = useState<{ status: TechnicalStatus; previousStatus: OccurrenceStatus } | null>(null);
    const [summary, setSummary] = useState('');
    const [summaryError, setSummaryError] = useState(false);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);
    const [busy, setBusy] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const status = change?.status ?? null;

    async function save() {
        if (!change || busy) return;
        if (change.status === 'resolvida' && !summary.trim()) {
            setSummaryError(true);
            return;
        }
        setBusy(true);
        setError('');
        try {
            await campusStore.updateOccurrenceStatus({ id: occurrence.id, ...change, summary });
            setChange(null);
            setSummary('');
            setSaved(true);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'Não foi possível guardar a atualização.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <Panel style={menuOpen ? { zIndex: 1 } : undefined}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Atualizar estado</Text>
            <Select label="Novo estado" placeholder="Selecionar estado" value={status} disabled={busy}
                open={menuOpen} onOpenChange={setMenuOpen}
                options={statusOptions.filter(({ value }) => value !== occurrence.status)} onChange={(value) => {
                    setChange({ status: value, previousStatus: occurrence.status });
                    setSaved(false);
                    setError('');
                    setSummaryError(false);
                }} />
            {status === 'resolvida' ? (
                <TextField label="Resumo técnico" variant="textarea" placeholder="Descreva a intervenção realizada"
                    value={summary} disabled={busy} onChangeText={(text) => { setSummary(text); setSummaryError(false); }}
                    error={summaryError ? 'Preencha o resumo técnico da intervenção.' : undefined} />
            ) : null}
            <Button title={busy ? 'A guardar…' : 'Guardar atualização'} onPress={save} disabled={!status || busy} />
            {error ? <Feedback error>{error}</Feedback> : null}
            {saved ? <Feedback>Estado atualizado.</Feedback> : null}
        </Panel>
    );
}
