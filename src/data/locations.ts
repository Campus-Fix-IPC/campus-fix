export const schools = [
    { value: 'estig', label: 'ESTiG', floors: [
        { value: '0', label: 'Piso 0', rooms: [
            { value: 'lab-03', label: 'Laboratório 03' }, { value: 'entrada', label: 'Entrada lateral' },
        ] },
        { value: '1', label: 'Piso 1', rooms: [
            { value: '106', label: 'Sala 106' }, { value: '108', label: 'Sala 108' },
        ] },
    ] },
    { value: 'ese', label: 'ESE', floors: [
        { value: '1', label: 'Piso 1', rooms: [{ value: 'corredor', label: 'Corredor central' }] },
    ] },
    { value: 'esa', label: 'ESA', floors: [
        { value: '2', label: 'Piso 2', rooms: [{ value: '205', label: 'Sala 205' }] },
    ] },
    { value: 'essa', label: 'ESSa', floors: [
        { value: '1', label: 'Piso 1', rooms: [{ value: 'auditorio', label: 'Auditório' }] },
    ] },
    { value: 'esact', label: 'EsACT', floors: [
        { value: '0', label: 'Piso 0', rooms: [{ value: 'entrada', label: 'Entrada principal' }] },
    ] },
    { value: 'ehb', label: 'EHB', floors: [
        { value: '0', label: 'Piso 0', rooms: [{ value: 'entrada', label: 'Entrada principal' }] },
    ] },
];

export type LocationSelection = { school: string; floor: string; room: string };

export function resolveLocation(selection: LocationSelection) {
    const school = schools.find(({ value }) => value === selection.school);
    const floor = school?.floors.find(({ value }) => value === selection.floor);
    const room = floor?.rooms.find(({ value }) => value === selection.room);
    if (!school || !floor || !room) return null;
    return { building: school.label, floor: floor.label, room: room.label };
}

export function parseLocationQr(code: string): LocationSelection | null {
    const match = /^campusfix:\/\/localizacao\/([a-z]+)\/(\d+)\/([\da-z-]+)$/i.exec(code.trim());
    if (!match) return null;
    const [, school, floor, room] = match;
    const selection = { school: school.toLowerCase(), floor, room: room.toLowerCase() };
    return resolveLocation(selection) ? selection : null;
}
