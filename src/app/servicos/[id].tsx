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
    const [note, setNote] = useState('');
    const [summaryError, setSummaryError] = useState(false);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);
    const [busy, setBusy] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const status = change?.status;
    const resolving = status === 'resolvida';

    async function save() {
        if (busy || (!change && !note.trim())) return;
        if (resolving && !note.trim()) {
            setSummaryError(true);
            return;
        }
        setBusy(true);
        setError('');
        try {
            await campusStore.updateOccurrenceStatus({
                id: occurrence.id,
                previousStatus: change?.previousStatus ?? occurrence.status,
                status,
                ...(resolving ? { summary: note } : { note }),
            });
            setChange(null);
            setNote('');
            setSaved(true);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'Não foi possível guardar a atualização.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <Panel style={menuOpen ? { zIndex: 1 } : undefined}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Atualizar ocorrência</Text>
            <Select<TechnicalStatus | 'keep'> label="Novo estado" value={status ?? 'keep'} disabled={busy}
                open={menuOpen} onOpenChange={setMenuOpen}
                options={[
                    { value: 'keep', label: 'Manter estado atual' },
                    ...statusOptions.filter(({ value }) => value !== occurrence.status),
                ]}
                onChange={(value) => {
                    setChange(value === 'keep' ? null : { status: value, previousStatus: occurrence.status });
                    setSaved(false);
                    setError('');
                    setSummaryError(false);
                }} />
            <TextField
                label={resolving ? 'Resumo técnico' : 'Nota do serviço (opcional)'}
                variant="textarea"
                placeholder={resolving ? 'Descreva a intervenção realizada' : 'Escreva uma atualização para o autor'}
                value={note}
                disabled={busy}
                onChangeText={(text) => { setNote(text); setSummaryError(false); setSaved(false); }}
                maxLength={2000}
                error={summaryError ? 'Preencha o resumo técnico da intervenção.' : undefined}
            />
            <Button title={busy ? 'A guardar…' : 'Guardar atualização'} onPress={save}
                disabled={busy || (!status && !note.trim())} />
            {error ? <Feedback error>{error}</Feedback> : null}
            {saved ? <Feedback>Atualização guardada.</Feedback> : null}
        </Panel>
    );
}
