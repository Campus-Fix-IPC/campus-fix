import {
    demoAccounts, occurrenceId, resolveAccountProfile, seedOccurrences,
    type Account, type ProfileDetails, type SavedProfiles,
} from './demo';
import { otherRoom, roomDescriptionLimit } from './locations';
import {
    hasOccurrenceContent, isCompleted, occurrenceContentRequiredMessage, responsibleServices, technicalStatuses,
    type NewOccurrence, type Occurrence, type OccurrenceEvent, type OccurrenceUpdate, type StatusChangeEvent,
} from './occurrences';

type Storage = {
    getItem: (key: string) => Promise<string | null>;
    setItem: (key: string, value: string) => Promise<void>;
    removeItem: (key: string) => Promise<void>;
    commitUpdate?: (key: string, value: string, event: OccurrenceEvent) => Promise<void>;
};

type SavedOccurrences = { nextId: number; occurrences: readonly Occurrence[] };
export const emptyOccurrenceCounts = { total: 0, completed: 0 };

export type Snapshot = {
    ready: boolean;
    user: Account | null;
    occurrences: readonly Occurrence[];
    myOccurrenceCounts: typeof emptyOccurrenceCounts;
    pushEnabled?: boolean;
};

export function commonOccurrenceView(occurrences: readonly Occurrence[], userId: string) {
    const myOccurrenceCounts = { ...emptyOccurrenceCounts };
    const visible: Occurrence[] = [];
    for (const entry of occurrences) {
        const own = entry.reporterId === userId;
        const completed = isCompleted(entry.status);
        if (own) {
            myOccurrenceCounts.total++;
            if (completed) myOccurrenceCounts.completed++;
        }
        if (!completed) visible.push(own ? entry : { ...entry, history: [], resolution: undefined });
    }
    return { occurrences: visible, myOccurrenceCounts };
}

export const sessionKey = '@campus-fix/session-v1';
export const profilesKey = '@campus-fix/profiles-v1';
export const occurrencesKey = '@campus-fix/occurrences-v1';
type OccurrenceListener = (event: OccurrenceEvent) => void | Promise<void>;

export function createOccurrenceEvents() {
    const listeners = new Set<OccurrenceListener>();

    function subscribeToOccurrenceUpdates(listener: OccurrenceListener) {
        listeners.add(listener);
        return () => { listeners.delete(listener); };
    }

    return {
        publish(event: OccurrenceEvent) {
            listeners.forEach((listener) => {
                Promise.resolve().then(() => listener(event)).catch((error: unknown) => {
                    console.error('Falha ao processar a atualização da ocorrência.', error);
                });
            });
        },
        subscribeToOccurrenceUpdates,
        subscribeToStatusChanges(listener: (event: StatusChangeEvent) => void | Promise<void>) {
            return subscribeToOccurrenceUpdates((event) => {
                if (event.type === 'occurrence.status-changed') return listener(event);
            });
        },
    };
}

export function createCampusStore(
    storage: Storage,
    runExclusive: <T>(operation: () => Promise<T>) => Promise<T> = (operation) => operation(),
) {
    let data: SavedOccurrences = { nextId: 1, occurrences: [] };
    let savedData: string | null = null;
    let snapshot: Snapshot = { ready: false, user: null, occurrences: [], myOccurrenceCounts: emptyOccurrenceCounts };
    let pending = Promise.resolve();
    const listeners = new Set<() => void>();
    const events = createOccurrenceEvents();

    function publish(user: Account | null) {
        const view = user?.role === 'common' ? commonOccurrenceView(data.occurrences, user.id) : {
            occurrences: user ? data.occurrences.filter(({ category }) => responsibleServices[category] === user.service) : [],
            myOccurrenceCounts: emptyOccurrenceCounts,
        };
        snapshot = { ready: true, user, ...view };
        listeners.forEach((listener) => listener());
    }

    function enqueue<T>(operation: () => Promise<T>) {
        const result = pending.then(() => runExclusive(operation));
        pending = result.then(() => undefined, () => undefined);
        return result;
    }

    async function persist(next: SavedOccurrences, event?: OccurrenceEvent) {
        const serialized = JSON.stringify(next);
        if (event && storage.commitUpdate) await storage.commitUpdate(occurrencesKey, serialized, event);
        else await storage.setItem(occurrencesKey, serialized);
        savedData = serialized;
        data = next;
    }

    async function readOccurrences() {
        const saved = await storage.getItem(occurrencesKey);
        if (saved === null || saved === savedData) return false;
        const parsed = JSON.parse(saved) as SavedOccurrences;
        if (!Array.isArray(parsed?.occurrences) || !Number.isSafeInteger(parsed.nextId) || parsed.nextId < 1) {
            throw new Error('Os dados locais das ocorrências estão inválidos.');
        }
        savedData = saved;
        data = parsed;
        return true;
    }

    async function readProfiles(): Promise<SavedProfiles> {
        const saved = await storage.getItem(profilesKey);
        return saved ? JSON.parse(saved) as SavedProfiles : {};
    }

    return {
        getSnapshot: () => snapshot,
        subscribe(listener: () => void) {
            listeners.add(listener);
            return () => { listeners.delete(listener); };
        },
        subscribeToOccurrenceUpdates: events.subscribeToOccurrenceUpdates,
        subscribeToStatusChanges: events.subscribeToStatusChanges,
        initialize: () => enqueue(async () => {
            if (snapshot.ready) return;
            const userId = await storage.getItem(sessionKey);
            await readOccurrences();
            if (savedData === null) {
                const occurrences = seedOccurrences(Date.now());
                await persist({ nextId: occurrences.length + 1, occurrences });
            }
            const account = demoAccounts.find(({ profile }) => profile.id === userId);
            publish(account ? resolveAccountProfile(account.profile, await readProfiles()) : null);
        }),
        refreshOccurrences: () => enqueue(async () => {
            if (snapshot.ready && await readOccurrences()) publish(snapshot.user);
        }),
        signIn: (email: string, password: string) => enqueue(async () => {
            const normalizedEmail = email.trim().toLowerCase();
            const profiles = await readProfiles();
            const account = demoAccounts.find(({ profile }) => resolveAccountProfile(profile, profiles).email === normalizedEmail);
            if (!account || password !== account.password) {
                throw new Error('Email ou palavra-passe incorretos.');
            }
            await storage.setItem(sessionKey, account.profile.id);
            publish(resolveAccountProfile(account.profile, profiles));
        }),
        signOut: () => enqueue(async () => {
            await storage.removeItem(sessionKey);
            publish(null);
        }),
        updateProfile: (input: ProfileDetails) => enqueue(async () => {
            const { user } = snapshot;
            if (user?.role !== 'common') throw new Error('Não tem permissão para alterar este perfil.');
            const name = input.name.trim();
            const email = input.email.trim().toLowerCase();
            if (!name || name.length > 100) throw new Error('Indique um nome com até 100 caracteres.');
            if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                throw new Error('Indique um email válido.');
            }
            const profiles = await readProfiles();
            if (demoAccounts.some(({ profile }) => profile.id !== user.id && resolveAccountProfile(profile, profiles).email === email)) {
                throw new Error('Este email já está associado a outra conta.');
            }
            profiles[user.id] = { name, email };
            await storage.setItem(profilesKey, JSON.stringify(profiles));
            publish(resolveAccountProfile(user, profiles));
        }),
        createOccurrence: (input: NewOccurrence) => enqueue(async () => {
            const { user } = snapshot;
            if (user?.role !== 'common') throw new Error('Não tem permissão para reportar ocorrências.');
            if (await readOccurrences()) publish(user);

            const description = input.description.trim();
            const location = {
                city: input.location.city?.trim() || undefined,
                building: input.location.building.trim(),
                floor: input.location.floor.trim(),
                room: input.location.room.trim(),
                roomDescription: input.location.roomDescription?.trim() || undefined,
            };
            if (!Object.prototype.hasOwnProperty.call(responsibleServices, input.category)
                || !location.building || !location.room) {
                throw new Error('Indique a categoria e a localização da ocorrência.');
            }
            if (!hasOccurrenceContent(description, input.photoUris)) {
                throw new Error(occurrenceContentRequiredMessage);
            }

            if (location.room === otherRoom.label && (!location.roomDescription || location.roomDescription.length > roomDescriptionLimit)) {
                throw new Error('Descreva o local da ocorrência em até 200 caracteres.');
            }

            const occurrence: Occurrence = {
                category: input.category,
                description,
                location,
                photoUris: input.photoUris ? [...input.photoUris] : undefined,
                id: occurrenceId(data.nextId),
                reporterId: user.id,
                createdAt: new Date().toISOString(),
                status: 'submetida',
                history: [],
            };
            await persist({ nextId: data.nextId + 1, occurrences: [...data.occurrences, occurrence] });
            publish(user);
            return occurrence;
        }),
        updateOccurrenceStatus: (change: OccurrenceUpdate) => enqueue(async () => {
            const { user } = snapshot;
            if (user?.role !== 'technician') throw new Error('Não tem permissão para atualizar esta ocorrência.');
            if (await readOccurrences()) publish(user);
            const current = data.occurrences.find(({ id }) => id === change.id);
            if (!current || responsibleServices[current.category] !== user.service) {
                throw new Error('Não tem permissão para atualizar esta ocorrência.');
            }
            const { status, previousStatus } = change;
            if (current.status !== previousStatus) {
                throw new Error('O estado foi atualizado. Selecione novamente o próximo estado.');
            }
            if (status !== undefined && (!technicalStatuses.includes(status) || status === current.status)) {
                throw new Error('Selecione um novo estado válido.');
            }
            const note = change.note?.trim() ?? '';
            const summary = change.summary?.trim();
            if (status === undefined && !note) {
                throw new Error('Selecione um novo estado ou escreva uma nota.');
            }
            if (status === 'resolvida' && !summary) {
                throw new Error('Preencha o resumo técnico da intervenção.');
            }

            const changedAt = new Date().toISOString();
            const changedBy = { id: user.id, name: user.name };
            const resolution = status === 'resolvida' && summary
                ? { summary, completedAt: changedAt, completedBy: changedBy }
                : undefined;
            const eventDetails = {
                id: `${current.id}:${current.history.length + 1}`,
                occurrenceId: current.id,
                reporterId: current.reporterId,
                previousStatus,
                changedAt,
                changedBy,
            };
            const event: OccurrenceEvent = status === undefined
                ? { ...eventDetails, type: 'occurrence.note-added', status: current.status, note }
                : { ...eventDetails, type: 'occurrence.status-changed', status, note: note || undefined, resolution };
            const updated = {
                ...current,
                status: event.status,
                resolution: status === undefined ? current.resolution : resolution,
                history: [...current.history, event],
            };
            await persist({
                ...data,
                occurrences: data.occurrences.map((entry) => entry.id === current.id ? updated : entry),
            }, event);
            publish(user);
            events.publish(event);
            return updated;
        }),
    };
}
