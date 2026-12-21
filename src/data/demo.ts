import { dayInMs, responsibleServices, type Category, type Occurrence, type Service } from './occurrences';

type Account = { id: string; name: string; email: string } & (
    { role: 'common' } | { role: 'technician'; service: Service }
);

export const demoAccounts: readonly { profile: Account; password: string }[] = [
    {
        profile: { id: 'joao', name: 'João Silva', email: 'joao@campusfix.test', role: 'common' },
        password: 'CampusFix2026',
    },
    {
        profile: { id: 'ines', name: 'Inês Costa', email: 'ines@campusfix.test', role: 'common' },
        password: 'CampusFix2026',
    },
    {
        profile: {
            id: 'marta', name: 'Marta Lopes', email: 'manutencao@campusfix.test',
            role: 'technician', service: responsibleServices.iluminacao,
        },
        password: 'CampusFix2026',
    },
    {
        profile: {
            id: 'rui', name: 'Rui Santos', email: 'tecnologia@campusfix.test',
            role: 'technician', service: responsibleServices.informatica,
        },
        password: 'CampusFix2026',
    },
];

export type { Account };
export type ProfileDetails = Pick<Account, 'name' | 'email'>;
export type SavedProfiles = Partial<Record<string, ProfileDetails>>;

export function resolveAccountProfile(profile: Account, saved: SavedProfiles): Account {
    const details = saved[profile.id];
    return details ? { ...profile, name: details.name, email: details.email } : profile;
}

const examples: {
    category: Category;
    description: string;
    reporterId: string;
    daysAgo: number;
    location: Occurrence['location'];
}[] = [
    {
        category: 'iluminacao', description: 'As luzes junto ao quadro não acendem.', reporterId: 'joao',
        daysAgo: 0, location: { building: 'ESTiG', floor: 'Piso 1', room: 'Sala 106' },
    },
    {
        category: 'informatica', description: 'O computador da bancada 4 não arranca.', reporterId: 'joao',
        daysAgo: 1, location: { building: 'ESTiG', floor: 'Piso 0', room: 'Laboratório 03' },
    },
    {
        category: 'limpeza', description: 'Foi derramado líquido no corredor junto às escadas.', reporterId: 'ines',
        daysAgo: 2, location: { building: 'ESE', floor: 'Piso 1', room: 'Corredor central' },
    },
    {
        category: 'climatizacao', description: 'O ar condicionado liga, mas não arrefece a sala.', reporterId: 'joao',
        daysAgo: 9, location: { building: 'ESA', floor: 'Piso 2', room: 'Sala 205' },
    },
    {
        category: 'multimedia', description: 'O projetor perde o sinal HDMI durante as aulas.', reporterId: 'ines',
        daysAgo: 12, location: { building: 'ESSa', floor: 'Piso 1', room: 'Auditório' },
    },
    {
        category: 'infraestruturas', description: 'O puxador da porta está solto.', reporterId: 'ines',
        daysAgo: 36, location: { building: 'ESTiG', floor: 'Piso 0', room: 'Entrada lateral' },
    },
];

export function occurrenceId(number: number) {
    return `CF-${String(number).padStart(3, '0')}`;
}

export function seedOccurrences(now: number): Occurrence[] {
    return examples.map(({ daysAgo, ...example }, index) => ({
        ...example,
        id: occurrenceId(index + 1),
        createdAt: new Date(now - daysAgo * dayInMs).toISOString(),
        status: 'submetida',
        history: [],
    }));
}
