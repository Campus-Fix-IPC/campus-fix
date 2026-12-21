import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, StatusBadge, type ReportStatus } from '@/components';
import { categoryLabels, formatLocation, statusLabels, type Occurrence, type OccurrenceStatus } from '@/data/occurrences';
import { colors, radius, spacing } from '@/theme';

import { Panel, styles } from './Screen';

const badgeVariants: Record<OccurrenceStatus, ReportStatus> = {
    submetida: 'pending',
    'em-analise': 'in-progress',
    'em-curso': 'in-progress',
    'aguardar-material': 'pending',
    resolvida: 'done',
    rejeitada: 'error',
};

const dateTime = new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

export function formatDateTime(date: string) {
    return dateTime.format(new Date(date));
}

export function OccurrenceStatusBadge({ status }: { status: OccurrenceStatus }) {
    return <StatusBadge status={badgeVariants[status]} label={statusLabels[status]} />;
}

export function OccurrenceList({ occurrences, onOpen, empty }: {
    occurrences: readonly Occurrence[];
    onOpen: (id: string) => void;
    empty: string;
}) {
    if (!occurrences.length) return <Panel><Text style={styles.muted}>{empty}</Text></Panel>;

    return (
        <View style={listStyles.list}>
            {occurrences.map((entry) => (
                <Pressable key={entry.id} accessibilityRole="button" onPress={() => onOpen(entry.id)}
                    accessibilityLabel={`Abrir ${entry.id}, ${categoryLabels[entry.category]}, ${formatLocation(entry.location)}, ${statusLabels[entry.status]}`}
                    style={({ pressed }) => [listStyles.row, pressed && listStyles.pressed]}>
                    <View style={listStyles.information}>
                        <Text style={styles.strong}>{entry.id} · {categoryLabels[entry.category]}</Text>
                        {entry.description ? <Text style={styles.body} numberOfLines={2}>{entry.description}</Text> : null}
                        <Text style={styles.muted}>{formatLocation(entry.location)} · {formatDateTime(entry.createdAt)}</Text>
                        <OccurrenceStatusBadge status={entry.status} />
                    </View>
                    <Icon name="arrow-right" size={20} color={colors.text.secondary} />
                </Pressable>
            ))}
        </View>
    );
}

const listStyles = StyleSheet.create({
    list: { gap: spacing.m },
    row: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.m, padding: spacing.l,
        backgroundColor: colors.surface.page, borderWidth: 1,
        borderColor: colors.border.default, borderRadius: radius.lg,
    },
    pressed: { backgroundColor: colors.surface.fieldHover },
    information: { flex: 1, gap: spacing.s },
});
