import { useState } from 'react';
import { Text } from 'react-native';

import { ArrowButton, Select, TextLink } from '@/components';
import { schools, type LocationSelection } from '@/data/locations';
import { Panel, styles } from '@/screens/Screen';

type Field = 'school' | 'floor' | 'room';

export function ReportLocation({ value, onChange, onScan, onContinue }: {
    value: LocationSelection;
    onChange: (value: LocationSelection) => void;
    onScan: () => void;
    onContinue: () => void;
}) {
    const [openField, setOpenField] = useState<Field | null>(null);
    const floors = schools.find((school) => school.value === value.school)?.floors ?? [];
    const rooms = floors.find((floor) => floor.value === value.floor)?.rooms ?? [];

    return (
        <>
            <Text accessibilityRole="header" style={styles.heading}>Localização</Text>
            <Panel style={openField ? { zIndex: 1 } : undefined}>
                <Select label="Escola" options={schools} value={value.school} placeholder="Selecionar escola"
                    onChange={(school) => onChange({ school, floor: '', room: '' })}
                    open={openField === 'school'} onOpenChange={(open) => setOpenField(open ? 'school' : null)} />
                <Select label="Piso" options={floors} value={value.floor} placeholder="Selecionar piso" disabled={!floors.length}
                    onChange={(floor) => onChange({ ...value, floor, room: '' })}
                    open={openField === 'floor'} onOpenChange={(open) => setOpenField(open ? 'floor' : null)} />
                <Select label="Sala ou zona" options={rooms} value={value.room} placeholder="Selecionar sala ou zona"
                    disabled={!rooms.length} onChange={(room) => onChange({ ...value, room })}
                    open={openField === 'room'} onOpenChange={(open) => setOpenField(open ? 'room' : null)} />
            </Panel>
            <ArrowButton title="Continuar" disabled={!value.room} onPress={onContinue} />
            <TextLink title="Ler código QR" onPress={onScan} />
        </>
    );
}
