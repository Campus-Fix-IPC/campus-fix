import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Button, Select } from '@/components';
import {
    categoryLabels, dayInMs, matchesOccurrenceSearch, occurrenceSearchTerms, responsibleServices, statusLabels,
    type Category, type OccurrenceStatus,
} from '@/data/occurrences';
import { useCampus } from '@/data/useCampus';
import { OccurrenceList } from '@/screens/OccurrenceList';
import { OccurrenceResultCount, OccurrenceSearch } from '@/screens/OccurrenceSearch';
import { Panel, styles } from '@/screens/Screen';
import { SessionScreen } from '@/screens/SessionScreen';

const statusOptions = [
    { value: 'all' as const, label: 'Todos os estados' },
    ...(Object.keys(statusLabels) as OccurrenceStatus[]).map((value) => ({ value, label: statusLabels[value] })),
];

const ageRanges = {
    all: { label: 'Todas as datas', min: -Infinity, max: Infinity },
    recent: { label: 'Até 7 dias', min: -Infinity, max: 7 },
    month: { label: 'Mais de 7 e até 30 dias', min: 7, max: 30 },
    older: { label: 'Mais de 30 dias', min: 30, max: Infinity },
};

type AgeRange = keyof typeof ageRanges;
type Filter = 'status' | 'category' | 'age';
const ageOptions = (Object.keys(ageRanges) as AgeRange[]).map((value) => ({ value, label: ageRanges[value].label }));

export default function ServiceQueueScreen() {
    const { user, occurrences } = useCampus();
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState<OccurrenceStatus | 'all'>('all');
    const [category, setCategory] = useState<Category | 'all'>('all');
    const [age, setAge] = useState<AgeRange>('all');
    const [now, setNow] = useState(Date.now);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [openFilter, setOpenFilter] = useState<Filter | null>(null);
    const categories = (Object.keys(categoryLabels) as Category[])
        .filter((value) => user?.role === 'technician' && responsibleServices[value] === user.service);
    const categoryOptions = [
        { value: 'all' as const, label: 'Todas as categorias' },
        ...categories.map((value) => ({ value, label: categoryLabels[value] })),
    ];
    const range = ageRanges[age];
    const terms = occurrenceSearchTerms(search);
    const matches = occurrences.filter((entry) => {
        const days = (now - Date.parse(entry.createdAt)) / dayInMs;
        return (status === 'all' || status === entry.status)
            && (category === 'all' || category === entry.category)
            && days > range.min && days <= range.max
            && matchesOccurrenceSearch(entry, terms);
    }).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const filterCount = [status, category, age].filter((value) => value !== 'all').length;

    function clearFilters() {
        setStatus('all');
        setCategory('all');
        setAge('all');
        setNow(Date.now());
        setOpenFilter(null);
    }

    return (
        <SessionScreen>
            <View style={styles.group}>
                <Text accessibilityRole="header" style={styles.heading}>Fila de trabalho</Text>
                {user?.role === 'technician' ? <Text style={styles.muted}>{user.service} · {user.name}</Text> : null}
            </View>
            <OccurrenceSearch search={search} onSearch={setSearch} filtersOpen={filtersOpen} filterCount={filterCount}
                onToggleFilters={() => { setFiltersOpen(!filtersOpen); setOpenFilter(null); }} />
            {filtersOpen ? (
                <Panel>
                    <Select label="Estado" value={status} options={statusOptions} onChange={setStatus}
                        inlineMenu open={openFilter === 'status'} onOpenChange={(open) => setOpenFilter(open ? 'status' : null)} />
                    <Select label="Categoria" value={category} options={categoryOptions} onChange={setCategory}
                        inlineMenu open={openFilter === 'category'} onOpenChange={(open) => setOpenFilter(open ? 'category' : null)} />
                    <Select label="Antiguidade" value={age} options={ageOptions}
                        onChange={(value) => { setAge(value); setNow(Date.now()); }}
                        inlineMenu open={openFilter === 'age'} onOpenChange={(open) => setOpenFilter(open ? 'age' : null)} />
                    {filterCount > 0 ? <Button title="Limpar filtros" size="sm" variant="secondary" onPress={clearFilters} /> : null}
                </Panel>
            ) : null}
            <View style={styles.group}>
                <OccurrenceResultCount count={matches.length} />
                <OccurrenceList occurrences={matches} empty="Nenhuma ocorrência corresponde aos filtros."
                    onOpen={(id) => router.push({ pathname: '/servicos/[id]', params: { id } })} />
            </View>
        </SessionScreen>
    );
}
