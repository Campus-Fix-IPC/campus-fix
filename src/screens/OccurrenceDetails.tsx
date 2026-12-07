import { Image, StyleSheet, Text, View, type ImageStyle } from 'react-native';

import { SummaryCard } from '@/components';
import { categoryLabels, formatLocation, responsibleServices, statusLabels, type Occurrence } from '@/data/occurrences';
import { colors, radius, spacing } from '@/theme';

import { formatDateTime, OccurrenceStatusBadge } from './OccurrenceList';
import { Panel, styles } from './Screen';

export function OccurrenceDetails({ occurrence }: { occurrence: Occurrence }) {
    const { id, category, location, createdAt, description, photoUris, status } = occurrence;

    return (
        <>
            <View style={styles.group}>
                <Text accessibilityRole="header" style={styles.heading}>Ocorrência {id}</Text>
                <OccurrenceStatusBadge status={status} />
            </View>
            <SummaryCard title="Dados da ocorrência" items={[
                { label: 'Categoria', value: categoryLabels[category] },
                { label: 'Localização', value: formatLocation(location) },
                { label: 'Submetida em', value: formatDateTime(createdAt) },
                { label: 'Serviço responsável', value: responsibleServices[category] },
                { label: 'Descrição', value: description },
            ]} />
            {photoUris?.map((uri, index) => (
                <Image key={`${uri}:${index}`} source={{ uri }} resizeMode="contain" style={detailStyles.photo}
                    accessibilityLabel={`Fotografia ${index + 1} da ocorrência`} />
            ))}
        </>
    );
}

export function OccurrenceHistory({ occurrence }: { occurrence: Occurrence }) {
    return (
        <Panel>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Histórico de estados</Text>
            {[...occurrence.history].reverse().map((event) => (
                <View key={event.id} style={detailStyles.historyEntry}>
                    <Text style={styles.strong}>{statusLabels[event.status]}</Text>
                    <Text style={styles.muted}>{formatDateTime(event.changedAt)} · {event.changedBy.name}</Text>
                    {event.resolution ? <Text style={styles.body}>{event.resolution.summary}</Text> : null}
                </View>
            ))}
            <View style={detailStyles.historyEntry}>
                <Text style={styles.strong}>{statusLabels.submetida}</Text>
                <Text style={styles.muted}>{formatDateTime(occurrence.createdAt)}</Text>
            </View>
        </Panel>
    );
}

const detailStyles = StyleSheet.create({
    historyEntry: { gap: spacing.xs, paddingVertical: spacing.s, borderTopWidth: 1, borderTopColor: colors.border.default },
    photo: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.md } satisfies ImageStyle,
});
