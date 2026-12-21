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
export function isCompleted(status: OccurrenceStatus) {
    return status === 'resolvida';
}

export type TechnicalStatus = Exclude<OccurrenceStatus, 'submetida'>;

export const technicalStatuses = (Object.keys(statusLabels) as OccurrenceStatus[])
    .filter((status): status is TechnicalStatus => status !== 'submetida');

export type NewOccurrence = {
    category: Category;
    description: string;
    location: { city?: string; building: string; floor: string; room: string; roomDescription?: string };
    photoUris?: readonly string[];
};

export const occurrenceContentRequiredMessage = 'Adicione uma descrição ou anexe uma fotografia para continuar.';

export function hasOccurrenceContent(description: string, photoUris: readonly string[] = []) {
    return Boolean(description.trim()) || photoUris.some((uri) => Boolean(uri.trim()));
}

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

export function formatLocation({ city, building, floor, room, roomDescription }: NewOccurrence['location']) {
    return [city, building, floor, room, roomDescription].filter(Boolean).join(' · ');
}

function normalizeSearch(value: string) {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function occurrenceSearchTerms(search: string) {
    return normalizeSearch(search).split(/\s+/).filter(Boolean);
}

export function matchesOccurrenceSearch(item: Occurrence, terms: readonly string[]) {
    if (!terms.length) return true;
    const searchable = normalizeSearch([
        item.id, item.description, categoryLabels[item.category], formatLocation(item.location), statusLabels[item.status],
    ].join(' '));
    return terms.every((term) => searchable.includes(term));
}
