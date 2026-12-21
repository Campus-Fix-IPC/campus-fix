import type { NewOccurrence } from './occurrences';

export const cities = [
    { value: 'braganca', label: 'Bragança' },
    { value: 'mirandela', label: 'Mirandela' },
    { value: 'chaves', label: 'Chaves' },
];

export const schools = [
    { value: 'esa', label: 'ESA', city: 'braganca', floors: [
        { value: '0', label: 'Piso 0', rooms: [] },
        { value: '1', label: 'Piso 1', rooms: [] },
    ] },
    { value: 'ese', label: 'ESE', city: 'braganca', floors: [
        { value: '0', label: 'Piso 0', rooms: [] },
        { value: '1', label: 'Piso 1', rooms: [{ value: 'corredor', label: 'Corredor central' }] },
        { value: '2', label: 'Piso 2', rooms: [] },
    ] },
    { value: 'estig', label: 'ESTiG', city: 'braganca', floors: [
        { value: '0', label: 'Piso 0', rooms: [
            { value: 'lab-03', label: 'Laboratório 03' }, { value: 'entrada', label: 'Entrada lateral' },
        ] },
        { value: '1', label: 'Piso 1', rooms: [
            { value: '106', label: 'Sala 106' }, { value: '108', label: 'Sala 108' },
        ] },
        { value: '2', label: 'Piso 2', rooms: [] },
    ] },
    { value: 'essa', label: 'ESSa', city: 'braganca', floors: [
        { value: '1', label: 'Piso 1', rooms: [{ value: 'auditorio', label: 'Auditório' }] },
    ] },
    { value: 'esact', label: 'EsACT', city: 'mirandela', floors: [
        { value: '0', label: 'Piso 0', rooms: [{ value: 'entrada', label: 'Entrada principal' }] },
    ] },
    { value: 'ehb', label: 'EHB', city: 'chaves', floors: [
        { value: '0', label: 'Piso 0', rooms: [{ value: 'entrada', label: 'Entrada principal' }] },
    ] },
];

export const otherRoom = { value: 'outro', label: 'Outro' };
export const roomDescriptionLimit = 200;

export type LocationSelection = {
    city: string;
    school: string;
    floor: string;
    room: string;
    roomDescription: string;
};

export const emptyLocation: LocationSelection = { city: '', school: '', floor: '', room: '', roomDescription: '' };

export function resolveLocation(selection: LocationSelection): NewOccurrence['location'] | null {
    const city = cities.find(({ value }) => value === selection.city);
    const school = schools.find(({ value, city }) => value === selection.school && city === selection.city);
    const floor = school?.floors.find(({ value }) => value === selection.floor);
    const other = selection.room === otherRoom.value;
    const room = other ? otherRoom : floor?.rooms.find(({ value }) => value === selection.room);
    const roomDescription = other ? selection.roomDescription.trim() : undefined;
    if (!city || !school || !floor || !room || (other && !roomDescription)) return null;
    return { city: city.label, building: school.label, floor: floor.label, room: room.label, roomDescription };
}

export function parseLocationQr(code: string): LocationSelection | null {
    const match = /^campusfix:\/\/localizacao\/([a-z]+)\/(\d+)\/([\da-z-]+)$/i.exec(code.trim());
    if (!match) return null;
    const [, school, floor, room] = match;
    const selection = { ...emptyLocation, school: school.toLowerCase(), floor, room: room.toLowerCase() };
    selection.city = schools.find(({ value }) => value === selection.school)?.city ?? '';
    return resolveLocation(selection) ? selection : null;
}
