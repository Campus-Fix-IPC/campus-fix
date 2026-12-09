
import { router, useLocalSearchParams } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';

import { AppHeader, Icon } from '@/components';
import { useCampus } from '@/data/useCampus';

import {
    categoryLabels,
    responsibleServices,
} from '@/data/occurrences';

import {
    formatDateTime,
    OccurrenceStatusBadge,
} from '@/screens/OccurrenceList';

import { Panel, Screen, styles } from '@/screens/Screen';
import { colors, radius, spacing } from '@/theme';

export default function OccurrenceScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { occurrences } = useCampus();

    const occurrence = occurrences.find(
        (item) => item.id === id
    );

    function goBack() {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/ocorrencias');
        }
    }

    return (
        <Screen
            header={
                <AppHeader
                    variant="back-title"
                    title="Detalhes"
                    onBack={goBack}
                />
            }
        >
            {!occurrence ? (
                <Panel>
                    <Text style={styles.muted}>
                        Ocorrência indisponível.
                    </Text>
                </Panel>
            ) : (
                <>
                    <Panel>
                        <View style={localStyles.topRow}>
                            <Text style={styles.muted}>
                                Ocorrência {occurrence.id}
                            </Text>

                            <OccurrenceStatusBadge
                                status={occurrence.status}
                            />
                        </View>

                        <Text
                            accessibilityRole="header"
                            style={styles.heading}
                        >
                            {categoryLabels[occurrence.category]}
                        </Text>

                        <View style={localStyles.date}>
                            <Icon
                                name="pending"
                                size={18}
                                color={colors.text.secondary}
                            />

                            <Text style={styles.muted}>
                                {formatDateTime(
                                    occurrence.createdAt
                                )}
                            </Text>
                        </View>
                    </Panel>

                    <View style={localStyles.section}>
                        <Text style={styles.sectionTitle}>
                            Localização
                        </Text>

                        <Panel>
                            <View style={localStyles.location}>
                                <View style={localStyles.iconBox}>
                                    <Icon
                                        name="location"
                                        size={28}
                                        color={colors.brand.primary}
                                    />
                                </View>

                                <View style={localStyles.locationText}>
                                    <Text style={styles.strong}>
                                        {occurrence.location.building}
                                    </Text>

                                    <Text style={styles.muted}>
                                        {[
                                            occurrence.location.floor,
                                            occurrence.location.room,
                                        ]
                                            .filter(Boolean)
                                            .join(' · ')}
                                    </Text>
                                </View>
                            </View>
                        </Panel>
                    </View>

                    <View style={localStyles.section}>
                        <Text style={styles.sectionTitle}>
                            Descrição da ocorrência
                        </Text>

                        <Panel>
                            <Text style={styles.body}>
                                {occurrence.description}
                            </Text>
                        </Panel>
                    </View>

                    <View style={localStyles.section}>
                        <Text style={styles.sectionTitle}>
                            Fotografias
                        </Text>

                        {occurrence.photoUris?.length ? (
                            <Panel>
                                {occurrence.photoUris.map(
                                    (uri, index) => (
                                        <Image
                                            key={`${uri}:${index}`}
                                            source={{ uri }}
                                            resizeMode="contain"
                                            style={localStyles.photo}
                                            accessibilityLabel={
                                                `Fotografia ${index + 1} da ocorrência`
                                            }
                                        />
                                    )
                                )}
                            </Panel>
                        ) : (
                            <Panel style={localStyles.emptyPhotos}>
                                <Icon
                                    name="photo"
                                    size={32}
                                    color={colors.text.secondary}
                                />

                                <Text style={styles.muted}>
                                    Sem fotografias anexadas.
                                </Text>
                            </Panel>
                        )}
                    </View>

                    <View style={localStyles.section}>
                        <Text style={styles.sectionTitle}>
                            Serviço responsável
                        </Text>

                        <Panel>
                            <Text style={styles.body}>
                                {
                                    responsibleServices[
                                        occurrence.category
                                    ]
                                }
                            </Text>
                        </Panel>
                    </View>
                </>
            )}
        </Screen>
    );
}

const localStyles = StyleSheet.create({
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: spacing.s,
    },

    date: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.s,
    },

    section: {
        gap: spacing.m,
    },

    location: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.l,
    },

    iconBox: {
        padding: spacing.m,
        borderRadius: radius.md,
        backgroundColor: colors.brand.softBg,
    },

    locationText: {
        flex: 1,
        gap: spacing.xs,
    },

    photo: {
        width: '100%',
        aspectRatio: 16 / 9,
        borderRadius: radius.md,
    },

    emptyPhotos: {
        alignItems: 'center',
        paddingVertical: spacing.xl,
    },
});
