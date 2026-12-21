import { StyleSheet, Text, View } from 'react-native';

import { IconButton, TextField } from '@/components';
import { spacing } from '@/theme';

import { styles } from './Screen';

export function OccurrenceSearch({ search, onSearch, filtersOpen, filterCount, onToggleFilters }: {
    search: string;
    onSearch: (value: string) => void;
    filtersOpen: boolean;
    filterCount: number;
    onToggleFilters: () => void;
}) {
    const activeLabel = filterCount === 1 ? '1 ativo' : `${filterCount} ativos`;
    return (
        <View style={localStyles.row}>
            <TextField value={search} onChangeText={onSearch} style={localStyles.field}
                leadingIcon="search" placeholder="Pesquisar ocorrências" accessibilityLabel="Pesquisar ocorrências"
                autoCorrect={false} returnKeyType="search" />
            <IconButton icon="filter" accessibilityLabel={filterCount ? `Filtros (${activeLabel})` : 'Filtros'}
                size={48} expanded={filtersOpen} selected={filterCount > 0} badge={filterCount} onPress={onToggleFilters} />
        </View>
    );
}

export function OccurrenceResultCount({ count }: { count: number }) {
    return (
        <Text style={styles.muted} accessibilityLiveRegion="polite">
            {count} {count === 1 ? 'ocorrência encontrada' : 'ocorrências encontradas'}
        </Text>
    );
}

const localStyles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
    field: { flex: 1, minWidth: 0 },
});
