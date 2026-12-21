import { commonOccurrenceView, createOccurrenceEvents, emptyOccurrenceCounts, type Snapshot } from './campusStore';
import type { ProfileDetails } from './demo';
import type { NewOccurrence, Occurrence, OccurrenceUpdate } from './occurrences';
import { remoteSession } from './remoteSession';

const signedOut: Snapshot = { ready: true, user: null, occurrences: [], myOccurrenceCounts: emptyOccurrenceCounts };

class ApiError extends Error {
    constructor(readonly status: number, message: string) {
        super(message);
    }
}

export function createRemoteCampusStore(url: string) {
    let snapshot: Snapshot = { ...signedOut, ready: false };
    let token: string | null = null;
    let pending = Promise.resolve();
    const listeners = new Set<() => void>();
    const events = createOccurrenceEvents();

    function publish(next: Snapshot) {
        if (next.user?.role === 'common') {
            const view = commonOccurrenceView(next.occurrences, next.user.id);
            snapshot = { ...next, ...view, myOccurrenceCounts: next.myOccurrenceCounts ?? view.myOccurrenceCounts };
        } else {
            snapshot = { ...next, myOccurrenceCounts: next.myOccurrenceCounts ?? emptyOccurrenceCounts };
        }
        listeners.forEach((listener) => listener());
    }

    function enqueue<T>(operation: () => Promise<T>) {
        const result = pending.then(operation);
        pending = result.then(() => undefined, () => undefined);
        return result;
    }

    async function clearSession() {
        token = null;
        publish(signedOut);
        await remoteSession.clear();
    }

    async function request<T>(path: string, method = 'GET', body?: unknown, authenticated = true): Promise<T> {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12_000);
        try {
            const response = await fetch(url + path, {
                method,
                signal: controller.signal,
                headers: {
                    ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
                    ...(authenticated && token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: body === undefined ? undefined : JSON.stringify(body),
            });
            if (!response.ok) {
                if (authenticated && response.status === 401) await clearSession();
                const reason = await response.json().catch(() => null) as { message?: string } | null;
                throw new ApiError(response.status, reason?.message ?? 'Não foi possível concluir o pedido.');
            }
            return response.status === 204 ? undefined as T : await response.json() as T;
        } catch (error) {
            if (error instanceof ApiError) throw error;
            throw new Error('Não foi possível ligar ao servidor. Verifique a ligação e tente novamente.');
        } finally {
            clearTimeout(timer);
        }
    }

    async function refresh() {
        if (!token) return;
        try {
            publish(await request<Snapshot>('/snapshot'));
        } catch (error) {
            if (!(error instanceof ApiError && error.status === 401)) throw error;
        }
    }

    async function mutate(path: string, data: NewOccurrence | OccurrenceUpdate) {
        const result = await request<{ snapshot: Snapshot; occurrence: Occurrence }>(path, 'POST', data);
        publish(result.snapshot);
        return result.occurrence;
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
            const saved = await remoteSession.read();
            try {
                const session = saved ? JSON.parse(saved) as { url: string; token: string } : null;
                token = session?.url === url && typeof session.token === 'string' ? session.token : null;
            } catch {
                await remoteSession.clear();
            }
            if (token) await refresh();
            else publish(signedOut);
        }),
        refreshOccurrences: () => enqueue(refresh),
        signIn: (email: string, password: string) => enqueue(async () => {
            const session = await request<{ token: string; snapshot: Snapshot }>('/session', 'POST', { email, password }, false);
            await remoteSession.save(JSON.stringify({ url, token: session.token }));
            token = session.token;
            publish(session.snapshot);
        }),
        signOut: () => enqueue(async () => {
            if (token) {
                try {
                    await request('/session', 'DELETE');
                } catch (error) {
                    if (!(error instanceof ApiError && error.status === 401)) throw error;
                }
            }
            await clearSession();
        }),
        updateProfile: (input: ProfileDetails) => enqueue(async () => {
            publish(await request<Snapshot>('/profile', 'POST', input));
        }),
        createOccurrence: (input: NewOccurrence) => enqueue(() => mutate('/occurrences', input)),
        updateOccurrenceStatus: (input: OccurrenceUpdate) => enqueue(async () => {
            const occurrence = await mutate('/occurrences/update', input);
            const event = occurrence.history.at(-1);
            if (event) events.publish(event);
            return occurrence;
        }),
        enablePush: (deviceToken: string, userId: string, renew = false) => enqueue(async () => {
            if (snapshot.user?.id !== userId || (renew && !snapshot.pushEnabled)) return;
            publish(await request<Snapshot>('/notifications/device', 'POST', { token: deviceToken }));
        }),
        disablePush: (userId: string) => enqueue(async () => {
            if (snapshot.user?.id !== userId) return;
            publish(await request<Snapshot>('/notifications/device', 'DELETE'));
        }),
    };
}
