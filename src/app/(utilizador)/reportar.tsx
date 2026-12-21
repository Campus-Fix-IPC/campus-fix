import { useCallback, useContext, useRef, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { BackHandler, Image, Platform, StyleSheet, Text, View } from 'react-native';

import { AppHeader, ArrowButton, Button, ConfirmModal, ResultSymbol, SummaryCard, TextLink } from '@/components';
import { emptyLocation, resolveLocation, type LocationSelection } from '@/data/locations';
import { categoryLabels, formatLocation, hasOccurrenceContent, type Category, type Occurrence } from '@/data/occurrences';
import { persistReportPhotos } from '@/data/reportPhotos';
import { campusStore, remoteCampusStore, useCampus } from '@/data/useCampus';
import { formatDateTime } from '@/screens/OccurrenceList';
import { Feedback, Screen, styles } from '@/screens/Screen';
import { ReportExitContext } from '@/screens/report/ReportExitContext';
import { ReportDetails } from '@/screens/report/ReportDetails';
import { ReportLocation } from '@/screens/report/ReportLocation';
import { ReportQr } from '@/screens/report/ReportQr';
import { colors, radius, spacing } from '@/theme';

type Step = 'location' | 'qr' | 'details' | 'review';

const titles: Record<Step, string> = { location: 'Localização', qr: 'Código QR', details: 'Detalhes', review: 'Resumo' };

export default function ReportEntryScreen() {
    const { modo } = useLocalSearchParams<{ modo?: string }>();
    const { user } = useCampus();
    const [step, setStep] = useState<Step>(modo === 'qr' ? 'qr' : 'location');
    const [selection, setSelection] = useState<LocationSelection>(emptyLocation);
    const [category, setCategory] = useState<Category | null>(null);
    const [description, setDescription] = useState('');
    const [photos, setPhotos] = useState<string[]>([]);
    const [attaching, setAttaching] = useState(false);
    const [saving, setSaving] = useState(false);
    const [exitAction, setExitAction] = useState<(() => void) | null>(null);
    const registerReportExit = useContext(ReportExitContext);
    const [error, setError] = useState('');
    const [created, setCreated] = useState<Occurrence | null>(null);
    const submitting = useRef(false);
    const location = resolveLocation(selection);

    const goHome = useCallback(() => router.dismissTo('/inicio'), []);

    const requestExit = useCallback((leave: () => void) => {
        if (!submitting.current && !attaching) setExitAction((current) => current ?? leave);
    }, [attaching]);

    const goBack = useCallback(() => {
        if (submitting.current || attaching) return;
        if (created || step === 'qr') goHome();
        else if (step === 'review') setStep('details');
        else if (step === 'details') setStep('location');
        else requestExit(() => {
            if (router.canGoBack()) router.back();
            else goHome();
        });
    }, [attaching, created, goHome, requestExit, step]);

    useFocusEffect(useCallback(() => {
        if (!created) return registerReportExit?.(requestExit);
    }, [created, registerReportExit, requestExit]));

    useFocusEffect(useCallback(() => {
        if (Platform.OS !== 'android') return;
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            goBack();
            return true;
        });
        return () => subscription.remove();
    }, [goBack]));

    async function submit() {
        if (!category || !location || !hasOccurrenceContent(description, photos) || submitting.current) return;
        submitting.current = true;
        setSaving(true);
        setError('');
        let persistedPhotos: Awaited<ReturnType<typeof persistReportPhotos>> | undefined;
        try {
            persistedPhotos = await persistReportPhotos(photos, Boolean(remoteCampusStore));
            const occurrence = await campusStore.createOccurrence({ category, description, location, photoUris: persistedPhotos.uris });
            setCreated(occurrence);
        } catch (reason) {
            persistedPhotos?.discard();
            setError(remoteCampusStore && reason instanceof Error ? reason.message
                : 'Não foi possível guardar a ocorrência no dispositivo. Verifique o espaço disponível e tente novamente.');
        } finally {
            submitting.current = false;
            setSaving(false);
        }
    }

    return (
        <Screen header={<AppHeader variant="back-title" title={created ? 'Confirmação' : titles[step]} onBack={goBack} />}>
            {created ? (
                <>
                    <View style={reportStyles.result}>
                        <ResultSymbol variant="confirmation" />
                        <Text accessibilityRole="header" style={styles.heading}>Ocorrência submetida</Text>
                        <Text style={styles.muted}>{created.id} · {formatDateTime(created.createdAt)}</Text>
                    </View>
                    <ArrowButton title="Acompanhar a minha ocorrência" onPress={() => router.replace({
                        pathname: '/minhas-ocorrencias/[id]', params: { id: created.id },
                    })} />
                    <Button title="Voltar ao início" variant="secondary" onPress={goHome} />
                </>
            ) : (
                <>
                    {step === 'location' ? <ReportLocation value={selection} onChange={setSelection}
                        onScan={() => setStep('qr')} onContinue={() => { if (location) setStep('details'); }} /> : null}
                    {step === 'qr' ? <ReportQr onManual={() => setStep('location')} onLocation={(value) => {
                        setSelection(value);
                        setStep('location');
                    }} /> : null}
                    {step === 'details' ? <ReportDetails category={category} description={description} photos={photos}
                        attaching={attaching} onCategory={setCategory} onDescription={setDescription}
                        onPhotos={setPhotos} onAttaching={setAttaching} onContinue={() => setStep('review')} /> : null}
                    {step === 'review' && location && category ? (
                        <>
                            <View style={reportStyles.summary}>
                                <Text accessibilityRole="header" style={styles.heading}>Rever e confirmar</Text>
                                <SummaryCard title="Dados da ocorrência" items={[
                                    { label: 'Localização', value: formatLocation(location) },
                                    { label: 'Categoria', value: categoryLabels[category] },
                                    { label: 'Descrição', value: description.trim() || 'Sem descrição' },
                                    { label: 'Reportado por', value: user?.name ?? '' },
                                    { label: 'Fotografias', value: String(photos.length) },
                                ]} />
                                {photos.map((uri, index) => <Image key={uri} source={{ uri }} resizeMode="contain"
                                    style={reportStyles.preview} accessibilityLabel={`Anexo ${index + 1} para confirmar`} />)}
                            </View>
                            {error ? <Feedback error>{error}</Feedback> : null}
                            <ArrowButton title={saving ? 'A submeter…' : 'Submeter'} disabled={saving} onPress={submit} />
                        </>
                    ) : null}
                    {step !== 'location' ? (
                        <TextLink title="Cancelar ocorrência" disabled={saving || attaching} onPress={() => requestExit(goHome)} />
                    ) : null}
                    <ConfirmModal visible={exitAction !== null} title="Cancelar ocorrência"
                        message="Os dados introduzidos serão descartados."
                        cancelLabel="Voltar" confirmLabel="Confirmar"
                        onCancel={() => setExitAction(null)} onConfirm={() => {
                            setExitAction(null);
                            exitAction?.();
                        }} />
                </>
            )}
        </Screen>
    );
}

const reportStyles = StyleSheet.create({
    result: { alignItems: 'center', gap: spacing.m, paddingVertical: spacing.xl },
    summary: { gap: spacing.m },
    preview: { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.surface.page, borderRadius: radius.md },
});
