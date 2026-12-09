
import { useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import {
    AppHeader,
    Button,
    Icon,
    Select,
    TextField,
} from '@/components';

import { useCampus } from '@/data/useCampus';

import {
    categoryLabels,
    statusLabels,
    formatLocation,
} from '@/data/occurrences';

import { OccurrenceList } from '@/screens/OccurrenceList';
import { Panel, Screen, styles } from '@/screens/Screen';
import { colors, spacing } from '@/theme';

const categoryOptions = [
    { label: 'Todas as categorias', value: '' },
    ...Object.entries(categoryLabels).map(([value, label]) => ({
        label,
        value,
    })),
];

const sortOptions = [
    { label: 'Mais recentes', value: 'recent' },
    { label: 'Mais antigas', value: 'oldest' },
    { label: 'Por estado', value: 'status' },
];

const statusOrder = Object.keys(statusLabels);

function normalize(value: string) {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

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

    const [showFilters, setShowFilters] = useState(false);
    const [openSelect, setOpenSelect] = useState('');

    const buildingOptions = locationOptions(
        occurrences.map((item) => item.location.building),
        'Todas as escolas'
    );

    const floorOptions = locationOptions(
        occurrences
            .filter((item) => item.location.building === building)
            .map((item) => item.location.floor),
        'Todos os pisos'
    );

    const roomOptions = locationOptions(
        occurrences
            .filter((item) =>
                item.location.building === building &&
                item.location.floor === floor
            )
            .map((item) => item.location.room),
        'Todas as salas'
    );

    const searchTerms = normalize(search)
        .split(/\s+/)
        .filter(Boolean);

    const filteredOccurrences = occurrences
        .filter((item) => {
            const searchableText = normalize([
                item.id,
                item.description,
                categoryLabels[item.category],
                formatLocation(item.location),
                statusLabels[item.status],
            ].join(' '));

            return (
                searchTerms.every((term) =>
                    searchableText.includes(term)
                ) &&
                (!category || item.category === category) &&
                (!building || item.location.building === building) &&
                (!floor || item.location.floor === floor) &&
                (!room || item.location.room === room)
            );
        })
        .sort((a, b) => {
            const dateDifference =
                Date.parse(b.createdAt) - Date.parse(a.createdAt);

            if (sort === 'oldest') {
                return -dateDifference;
            }

            if (sort === 'status') {
                return (
                    statusOrder.indexOf(a.status) -
                    statusOrder.indexOf(b.status)
                ) || dateDifference;
            }

            return dateDifference;
        });

    const activeFilters = [
        category,
        building,
        floor,
        room,
    ].filter(Boolean).length;

    function clearFilters() {
        setSearch('');
        setCategory('');
        setBuilding('');
        setFloor('');
        setRoom('');
        setSort('recent');
        setOpenSelect('');
    }

    function goBack() {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/inicio');
        }
    }

    return (
        <Screen
            header={
                <AppHeader
                    variant="back-title"
                    title="Consultar ocorrências"
                    onBack={goBack}
                />
            }
        >
            <View style={localStyles.intro}>
                <Text accessibilityRole="header" style={styles.heading}>
                    Ocorrências no campus
                </Text>

                <Text style={styles.muted}>
                    Pesquise e consulte o estado das ocorrências registadas.
                </Text>
            </View>

            <Panel style={localStyles.searchPanel}>
                <View style={localStyles.sectionHeader}>
                    <Icon
                        name="search"
                        color={colors.brand.primary}
                    />
                    <Text style={styles.sectionTitle}>
                        Pesquisar
                    </Text>
                </View>

                <TextField
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Pesquisar ocorrências..."
                    accessibilityLabel="Pesquisar ocorrências"
                    autoCorrect={false}
                />

                <Button
                    title={
                        activeFilters
                            ? `Filtros (${activeFilters})`
                            : 'Filtros'
                    }
                    variant="secondary"
                    icon="filter"
                    onPress={() => {
                        setShowFilters(!showFilters);
                        setOpenSelect('');
                    }}
                />

                {showFilters && (
                    <View style={localStyles.filters}>
                        <Select
                            label="Categoria"
                            options={categoryOptions}
                            value={category}
                            onChange={setCategory}
                            open={openSelect === 'category'}
                            onOpenChange={(open) =>
                                setOpenSelect(open ? 'category' : '')
                            }
                        />

                        <Select
                            label="Escola"
                            options={buildingOptions}
                            value={building}
                            onChange={(value) => {
                                setBuilding(value);
                                setFloor('');
                                setRoom('');
                            }}
                            open={openSelect === 'building'}
                            onOpenChange={(open) =>
                                setOpenSelect(open ? 'building' : '')
                            }
                        />

                        <Select
                            label="Piso"
                            options={floorOptions}
                            value={floor}
                            disabled={!building}
                            onChange={(value) => {
                                setFloor(value);
                                setRoom('');
                            }}
                            open={openSelect === 'floor'}
                            onOpenChange={(open) =>
                                setOpenSelect(open ? 'floor' : '')
                            }
                        />

                        <Select
                            label="Sala"
                            options={roomOptions}
                            value={room}
                            disabled={!building || !floor}
                            onChange={setRoom}
                            open={openSelect === 'room'}
                            onOpenChange={(open) =>
                                setOpenSelect(open ? 'room' : '')
                            }
                        />
                    </View>
                )}

                <Select
                    label="Ordenar por"
                    options={sortOptions}
                    value={sort}
                    onChange={setSort}
                    open={openSelect === 'sort'}
                    onOpenChange={(open) =>
                        setOpenSelect(open ? 'sort' : '')
                    }
                />

                {(search || activeFilters > 0 || sort !== 'recent') ? (
                    <Button
                        title="Limpar filtros"
                        variant="secondary"
                        onPress={clearFilters}
                    />
                ) : null}
            </Panel>

            <View style={localStyles.results}>
                <Text style={styles.sectionTitle}>
                    Resultados
                </Text>

                <Text
                    style={styles.muted}
                    accessibilityLiveRegion="polite"
                >
                    {filteredOccurrences.length}
                    {' '}
                    {filteredOccurrences.length === 1
                        ? 'ocorrência encontrada'
                        : 'ocorrências encontradas'}
                </Text>
            </View>

            <OccurrenceList
                occurrences={filteredOccurrences}
                empty="Não foram encontradas ocorrências."
                onOpen={(id) =>
                    router.push({
                        pathname: '/ocorrencias/[id]',
                        params: { id },
                    })
                }
            />
        </Screen>
    );
}

const localStyles = StyleSheet.create({
    intro: {
        gap: spacing.s,
    },
    searchPanel: {
        zIndex: 2,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.s,
    },
    filters: {
        gap: spacing.m,
        zIndex: 3,
    },
    results: {
        gap: spacing.xs,    
    },
});
