import { Image, StyleSheet, Text, View, type ImageStyle } from 'react-native';

import { Icon, SummaryCard } from '@/components';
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
                { label: 'Descrição', value: description || 'Sem descrição' },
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
            <Text accessibilityRole="header" style={styles.sectionTitle}>Histórico de atualizações</Text>
            {[...occurrence.history].reverse().map((event) => (
                <View key={event.id} style={detailStyles.historyEntry}>
                    <Icon name={event.type === 'occurrence.note-added' ? 'my-reports' : 'in-progress'}
                        size={20} color={colors.brand.primary} />
                    <View style={detailStyles.historyContent}>
                        <Text style={styles.strong}>{event.type === 'occurrence.note-added'
                            ? 'Nota do serviço'
                            : `${statusLabels[event.previousStatus]} → ${statusLabels[event.status]}`}</Text>
                        <Text style={styles.muted}>{formatDateTime(event.changedAt)} · {event.changedBy.name}</Text>
                        {event.note ? <Text style={styles.body}>{event.note}</Text> : null}
                        {event.type === 'occurrence.status-changed' && event.resolution
                            ? <Text style={styles.body}>{event.resolution.summary}</Text> : null}
                    </View>
                </View>
            ))}
            <View style={detailStyles.historyEntry}>
                <Icon name="done" size={20} color={colors.brand.primary} />
                <View style={detailStyles.historyContent}>
                    <Text style={styles.strong}>{statusLabels.submetida}</Text>
                    <Text style={styles.muted}>{formatDateTime(occurrence.createdAt)}</Text>
                </View>
            </View>
        </Panel>
    );
}

const detailStyles = StyleSheet.create({
    historyEntry: {
        flexDirection: 'row', gap: spacing.m, paddingVertical: spacing.s,
        borderTopWidth: 1, borderTopColor: colors.border.default,
    },
    historyContent: { flex: 1, gap: spacing.xs },
    photo: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.md } satisfies ImageStyle,
});
