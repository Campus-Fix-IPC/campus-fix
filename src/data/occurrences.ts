export const categoryLabels = {
    limpeza: 'Limpeza',
    informatica: 'Informática',
    infraestruturas: 'Infraestruturas',
    iluminacao: 'Iluminação',
    climatizacao: 'Climatização',
    multimedia: 'Multimédia',
} as const;

export type Category = keyof typeof categoryLabels;

export const responsibleServices = {
    limpeza: 'Serviços de Manutenção',
    informatica: 'Serviços de Tecnologia',
    infraestruturas: 'Serviços de Manutenção',
    iluminacao: 'Serviços de Manutenção',
    climatizacao: 'Serviços de Manutenção',
    multimedia: 'Serviços de Tecnologia',
} as const satisfies Record<Category, string>;

export type Service = (typeof responsibleServices)[Category];

export const statusLabels = {
    submetida: 'Submetida',
    'em-analise': 'Em Análise',
    'em-curso': 'Em Curso',
    'aguardar-material': 'Aguardar Material',
    resolvida: 'Resolvida',
    rejeitada: 'Rejeitada/Inválida',
} as const;

export type OccurrenceStatus = keyof typeof statusLabels;
export type TechnicalStatus = Exclude<OccurrenceStatus, 'submetida'>;

export const technicalStatuses = (Object.keys(statusLabels) as OccurrenceStatus[])
    .filter((status): status is TechnicalStatus => status !== 'submetida');

export type NewOccurrence = {
    category: Category;
    description: string;
    location: { building: string; floor: string; room: string };
    photoUris?: readonly string[];
};

type Actor = { id: string; name: string };

export type Resolution = {
    summary: string;
    completedAt: string;
    completedBy: Actor;
};

type OccurrenceEventDetails = {
    id: string;
    occurrenceId: string;
    reporterId: string;
    previousStatus: OccurrenceStatus;
    changedAt: string;
    changedBy: Actor;
};

export type StatusChangeEvent = OccurrenceEventDetails & {
    type: 'occurrence.status-changed';
    status: TechnicalStatus;
    note?: string;
    resolution?: Resolution;
};

export type OccurrenceEvent = StatusChangeEvent | (OccurrenceEventDetails & {
    type: 'occurrence.note-added';
    status: OccurrenceStatus;
    note: string;
});

export type OccurrenceUpdate = {
    id: string;
    previousStatus: OccurrenceStatus;
    status?: TechnicalStatus;
    note?: string;
    summary?: string;
};

export type Occurrence = NewOccurrence & {
    id: string;
    reporterId: string;
    createdAt: string;
    status: OccurrenceStatus;
    resolution?: Resolution;
    history: readonly OccurrenceEvent[];
};

export const dayInMs = 24 * 60 * 60 * 1000;

export function formatLocation({ building, floor, room }: NewOccurrence['location']) {
    return [building, floor, room].filter(Boolean).join(' · ');
}
