import { useState } from 'react';
import { router } from 'expo-router';

import { AppHeader, Button, Select } from '@/components';
import { categoryLabels, matchesOccurrenceSearch, occurrenceSearchTerms, statusLabels } from '@/data/occurrences';
import { useCampus } from '@/data/useCampus';
import { OccurrenceList } from '@/screens/OccurrenceList';
import { OccurrenceResultCount, OccurrenceSearch } from '@/screens/OccurrenceSearch';
import { Panel, Screen } from '@/screens/Screen';

const categoryOptions = [
    { label: 'Todas as categorias', value: '' },
    ...Object.entries(categoryLabels).map(([value, label]) => ({ label, value })),
];

const sortOptions = [
    { label: 'Mais recentes', value: 'recent' },
    { label: 'Mais antigas', value: 'oldest' },
    { label: 'Por estado', value: 'status' },
];

const statusOrder = Object.keys(statusLabels);
type Field = 'category' | 'building' | 'floor' | 'room' | 'sort';

function locationOptions(values: string[], label: string) {
    return [
        { label, value: '' },
        ...Array.from(new Set(values.filter(Boolean)))
            .sort((a, b) => a.localeCompare(b, 'pt', { numeric: true }))
            .map((value) => ({ label: value, value })),
    ];
}

export default function OccurrencesScreen() {
    const { occurrences } = useCampus();
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('');
    const [building, setBuilding] = useState('');
    const [floor, setFloor] = useState('');
    const [room, setRoom] = useState('');
    const [sort, setSort] = useState('recent');
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [openSelect, setOpenSelect] = useState<Field | null>(null);

    const schoolOccurrences = occurrences.filter((item) => item.location.building === building);
    const buildingOptions = locationOptions(occurrences.map((item) => item.location.building), 'Todas as escolas');
    const floorOptions = locationOptions(schoolOccurrences.map((item) => item.location.floor), 'Todos os pisos');
    const roomOptions = locationOptions(
        schoolOccurrences.filter((item) => item.location.floor === floor).map((item) => item.location.room), 'Todas as salas',
    );
    const terms = occurrenceSearchTerms(search);
    const matches = occurrences.filter((item) =>
        (!category || item.category === category) && (!building || item.location.building === building)
        && (!floor || item.location.floor === floor) && (!room || item.location.room === room)
        && matchesOccurrenceSearch(item, terms),
    ).sort((a, b) => {
        const dateDifference = Date.parse(b.createdAt) - Date.parse(a.createdAt);
        if (sort === 'oldest') return -dateDifference;
        if (sort === 'status') return statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status) || dateDifference;
        return dateDifference;
    });
    const filterCount = [category, building, floor, room, sort !== 'recent'].filter(Boolean).length;

    function clearFilters() {
        setCategory('');
        setBuilding('');
        setFloor('');
        setRoom('');
        setSort('recent');
        setOpenSelect(null);
    }

    function goBack() {
        if (router.canGoBack()) router.back();
        else router.replace('/inicio');
    }

    return (
        <Screen header={<AppHeader variant="back-title" title="Ocorrências" onBack={goBack} />}>
            <OccurrenceSearch search={search} onSearch={setSearch} filtersOpen={filtersOpen} filterCount={filterCount}
                onToggleFilters={() => { setFiltersOpen(!filtersOpen); setOpenSelect(null); }} />
            {filtersOpen ? (
                <Panel>
                    <Select label="Categoria" options={categoryOptions} value={category} onChange={setCategory}
                        inlineMenu open={openSelect === 'category'} onOpenChange={(open) => setOpenSelect(open ? 'category' : null)} />
                    <Select label="Escola" options={buildingOptions} value={building}
                        onChange={(value) => { setBuilding(value); setFloor(''); setRoom(''); }}
                        inlineMenu open={openSelect === 'building'} onOpenChange={(open) => setOpenSelect(open ? 'building' : null)} />
                    <Select label="Piso" options={floorOptions} value={floor} disabled={!building}
                        onChange={(value) => { setFloor(value); setRoom(''); }}
                        inlineMenu open={openSelect === 'floor'} onOpenChange={(open) => setOpenSelect(open ? 'floor' : null)} />
                    <Select label="Sala" options={roomOptions} value={room} disabled={!building || !floor} onChange={setRoom}
                        inlineMenu open={openSelect === 'room'} onOpenChange={(open) => setOpenSelect(open ? 'room' : null)} />
                    <Select label="Ordenar por" options={sortOptions} value={sort} onChange={setSort}
                        inlineMenu open={openSelect === 'sort'} onOpenChange={(open) => setOpenSelect(open ? 'sort' : null)} />
                    {filterCount > 0 ? <Button title="Limpar filtros" size="sm" variant="secondary" onPress={clearFilters} /> : null}
                </Panel>
            ) : null}
            <OccurrenceResultCount count={matches.length} />
            <OccurrenceList occurrences={matches} empty="Não foram encontradas ocorrências."
                onOpen={(id) => router.push({ pathname: '/ocorrencias/[id]', params: { id } })} />
        </Screen>
    );
}
