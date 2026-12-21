import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ArrowButton, FieldLabel, Select, TextField } from '@/components';
import { cities, emptyLocation, otherRoom, resolveLocation, roomDescriptionLimit, schools,
    type LocationSelection } from '@/data/locations';
import { Panel, styles } from '@/screens/Screen';
import { colors, radius, spacing } from '@/theme';

type Field = 'school' | 'floor' | 'room';

export function ReportLocation({ value, onChange, onScan, onContinue }: {
    value: LocationSelection;
    onChange: (value: LocationSelection) => void;
    onScan: () => void;
    onContinue: () => void;
}) {
    const [openField, setOpenField] = useState<Field | null>(null);
    const citySchools = schools.filter(({ city }) => city === value.city);
    const floors = citySchools.find((school) => school.value === value.school)?.floors ?? [];
    const floor = floors.find((floor) => floor.value === value.floor);
    const rooms = floor ? [...floor.rooms, otherRoom] : [];

    function selectCity(city: string) {
        setOpenField(null);
        if (city === value.city) return;
        const options = schools.filter((school) => school.city === city);
        onChange({ ...emptyLocation, city, school: options.length === 1 ? options[0].value : '' });
    }

    return (
        <>
            <Panel>
                <View style={styles.group}>
                    <FieldLabel>Cidade</FieldLabel>
                    <ScrollView horizontal keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup"
                        accessibilityLabel="Cidade" contentContainerStyle={localStyles.cities}>
                        {cities.map(({ value: city, label }) => {
                            const checked = city === value.city;
                            return (
                                <Pressable key={city} accessibilityRole="radio" aria-checked={checked}
                                    onPress={() => selectCity(city)} style={({ pressed }) => [
                                        localStyles.city, checked && localStyles.checked, pressed && localStyles.pressed,
                                    ]}>
                                    <Text style={[styles.strong, checked && localStyles.checkedLabel]}>{label}</Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                </View>
                <Select label="Escola" options={citySchools} value={value.school} placeholder="Selecionar escola"
                    disabled={citySchools.length < 2} inlineMenu
                    onChange={(school) => {
                        if (school !== value.school) onChange({ ...emptyLocation, city: value.city, school });
                    }}
                    open={openField === 'school'} onOpenChange={(open) => setOpenField(open ? 'school' : null)} />
                <Select label="Piso" options={floors} value={value.floor} placeholder="Selecionar piso" disabled={!floors.length}
                    inlineMenu onChange={(floor) => {
                        if (floor !== value.floor) onChange({ ...value, floor, room: '', roomDescription: '' });
                    }}
                    open={openField === 'floor'} onOpenChange={(open) => setOpenField(open ? 'floor' : null)} />
                <Select label="Sala ou zona" options={rooms} value={value.room} placeholder="Selecionar sala ou zona"
                    disabled={!floor} inlineMenu onChange={(room) => {
                        if (room !== value.room) onChange({ ...value, room, roomDescription: '' });
                    }}
                    open={openField === 'room'} onOpenChange={(open) => setOpenField(open ? 'room' : null)} />
                {value.room === otherRoom.value ? (
                    <TextField label="Descrição do local" helperText="Obrigatório" aria-required maxLength={roomDescriptionLimit}
                        variant="textarea" value={value.roomDescription}
                        onChangeText={(roomDescription) => onChange({ ...value, roomDescription })} />
                ) : null}
            </Panel>
            <ArrowButton title="Continuar" disabled={!resolveLocation(value)} onPress={onContinue} />
            <ArrowButton title="Ler código QR" variant="secondary" onPress={onScan} />
        </>
    );
}

const localStyles = StyleSheet.create({
    cities: { gap: spacing.s, paddingBottom: spacing.s },
    city: {
        minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.m,
        borderWidth: 1, borderColor: colors.border.field, borderRadius: radius.full,
    },
    checked: { borderColor: colors.brand.primary, backgroundColor: colors.brand.softBg },
    checkedLabel: { color: colors.brand.primary },
    pressed: { backgroundColor: colors.brand.pressedBg },
});
