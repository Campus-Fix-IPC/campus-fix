import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

import { createCampusStore, occurrencesKey, profilesKey, sessionKey, type Snapshot } from '../src/data/campusStore';
import { demoAccounts, resolveAccountProfile, type SavedProfiles } from '../src/data/demo';
import { statusLabels, type NewOccurrence, type OccurrenceUpdate } from '../src/data/occurrences';
import { createPushDispatcher, pushPayload } from './push';
import { openState, removeDevices, type Session } from './state';

const sessionAge = 30 * 24 * 60 * 60_000;
const expoTokenPattern = /^(ExpoPushToken|ExponentPushToken)\[[A-Za-z0-9_-]+\]$/;

class HttpError extends Error {
    constructor(readonly status: number, message: string) {
        super(message);
    }
}

function digest(value: string) {
    return createHash('sha256').update(value).digest('hex');
}

function respond(response: ServerResponse, status: number, data?: unknown) {
    response.writeHead(status, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
    });
    response.end(data === undefined ? undefined : JSON.stringify(data));
}

async function readBody(request: IncomingMessage): Promise<Record<string, unknown>> {
    const chunks: Buffer[] = [];
    let length = 0;
    for await (const chunk of request) {
        const buffer = Buffer.from(chunk);
        length += buffer.length;
        if (length > 8 * 1024 * 1024) throw new HttpError(413, 'O pedido excede o tamanho permitido.');
        chunks.push(buffer);
    }
    try {
        const value: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>;
    } catch {
        // A resposta abaixo também cobre valores que não são um objeto.
    }
    throw new HttpError(400, 'Pedido inválido.');
}

function asOccurrence(body: Record<string, unknown>): NewOccurrence {
    const location = body.location as Partial<NewOccurrence['location']> | undefined;
    const { photoUris } = body;
    if (typeof body.category !== 'string' || typeof body.description !== 'string'
        || typeof location?.building !== 'string' || typeof location.floor !== 'string' || typeof location.room !== 'string'
        || (location.city !== undefined && typeof location.city !== 'string')
        || (location.roomDescription !== undefined && typeof location.roomDescription !== 'string')
        || (photoUris !== undefined && (!Array.isArray(photoUris) || photoUris.length > 3
            || photoUris.some((uri) => typeof uri !== 'string' || uri.length > 2_500_000
                || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(uri))))) {
        throw new HttpError(400, 'Os dados da ocorrência estão inválidos.');
    }
    return {
        category: body.category as NewOccurrence['category'],
        description: body.description,
        location: { city: location.city, building: location.building, floor: location.floor,
            room: location.room, roomDescription: location.roomDescription },
        photoUris: body.photoUris as NewOccurrence['photoUris'],
    };
}

function asUpdate(body: Record<string, unknown>): OccurrenceUpdate {
    if (typeof body.id !== 'string' || typeof body.previousStatus !== 'string'
        || !Object.hasOwn(statusLabels, body.previousStatus)
        || (body.status !== undefined && typeof body.status !== 'string')
        || [body.note, body.summary].some((value) => value !== undefined && (typeof value !== 'string' || value.length > 2000))) {
        throw new HttpError(400, 'Os dados da atualização estão inválidos.');
    }
    return body as OccurrenceUpdate;
}

export function createCampusServer({
    statePath,
    passwords,
    expoAccessToken,
    fetchPush,
    receiptDelay,
}: {
    statePath: string;
    passwords?: Record<string, string>;
    expoAccessToken?: string;
    fetchPush?: typeof fetch;
    receiptDelay?: number;
}) {
    const state = openState(statePath);
    const flush = createPushDispatcher(state, expoAccessToken, fetchPush, receiptDelay);
    let queued = Promise.resolve();

    function storeFor(userId: string) {
        return createCampusStore({
            getItem: async (key) => {
                if (key === sessionKey) return userId;
                if (key === profilesKey) return JSON.stringify(state.read().profiles ?? {});
                return state.read().occurrences;
            },
            setItem: async (key, value) => {
                if (key === profilesKey) {
                    state.update((draft) => { draft.profiles = JSON.parse(value) as SavedProfiles; });
                    return;
                }
                if (key !== occurrencesKey) throw new Error('Campo de armazenamento inválido.');
                state.update((draft) => { draft.occurrences = value; });
            },
            removeItem: async () => { throw new Error('A sessão é gerida pelo servidor.'); },
            commitUpdate: async (_key, value, event) => state.update((draft) => {
                draft.occurrences = value;
                const now = Date.now();
                const recipients = new Set(draft.sessions.filter(({ userId, expiresAt }) =>
                    userId === event.reporterId && expiresAt > now).map(({ id }) => id));
                for (const device of draft.devices.filter(({ sessionId }) => recipients.has(sessionId))) {
                    draft.jobs.push({
                        id: `${event.id}:${device.sessionId}`,
                        device,
                        payload: pushPayload(event),
                        attempts: 0,
                        dueAt: now,
                    });
                }
            }),
        });
    }

    function publicSnapshot(snapshot: Snapshot, session: Session): Snapshot {
        const pushEnabled = state.read().devices.some(({ sessionId }) => sessionId === session.id);
        return { ...snapshot, pushEnabled };
    }

    function authenticated(request: IncomingMessage): Session {
        const token = request.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
        const session = token && state.read().sessions.find(({ id, expiresAt }) => id === digest(token) && expiresAt > Date.now());
        if (!session) throw new HttpError(401, 'A sessão terminou. Inicie sessão novamente.');
        return session;
    }

    async function handle(request: IncomingMessage, response: ServerResponse, body: Record<string, unknown>) {
        const path = new URL(request.url ?? '/', 'http://localhost').pathname;
        const { method } = request;
        if (method === 'OPTIONS') return respond(response, 204);
        if (path === '/health' && method === 'GET') return respond(response, 200, { ok: true });

        if (path === '/session' && method === 'POST') {
            const { email, password } = body;
            const profiles = state.read().profiles ?? {};
            const account = typeof email === 'string' && demoAccounts.find(({ profile }) =>
                resolveAccountProfile(profile, profiles).email === email.trim().toLowerCase());
            const expected = account && (passwords?.[account.profile.id] ?? account.password);
            if (!account || !expected || typeof password !== 'string'
                || !timingSafeEqual(Buffer.from(digest(expected)), Buffer.from(digest(password)))) {
                throw new HttpError(401, 'Email ou palavra-passe incorretos.');
            }
            const store = storeFor(account.profile.id);
            await store.initialize();
            const token = randomBytes(32).toString('hex');
            const session = { id: digest(token), userId: account.profile.id, expiresAt: Date.now() + sessionAge };
            state.update((draft) => {
                draft.sessions = draft.sessions.filter(({ expiresAt }) => expiresAt > Date.now());
                const active = new Set(draft.sessions.map(({ id }) => id));
                removeDevices(draft, ({ sessionId }) => !active.has(sessionId));
                draft.sessions.push(session);
            });
            return respond(response, 200, { token, snapshot: publicSnapshot(store.getSnapshot(), session) });
        }

        const session = authenticated(request);
        if (path === '/session' && method === 'DELETE') {
            state.update((draft) => {
                draft.sessions = draft.sessions.filter(({ id }) => id !== session.id);
                removeDevices(draft, ({ sessionId }) => sessionId === session.id);
            });
            return respond(response, 204);
        }

        const store = storeFor(session.userId);
        await store.initialize();
        if (path === '/snapshot' && method === 'GET') return respond(response, 200, publicSnapshot(store.getSnapshot(), session));

        if (path === '/profile' && method === 'POST') {
            if (store.getSnapshot().user?.role !== 'common') throw new HttpError(403, 'Não tem permissão para alterar este perfil.');
            const { name, email } = body;
            if (typeof name !== 'string' || typeof email !== 'string') throw new HttpError(400, 'Os dados do perfil estão inválidos.');
            try {
                await store.updateProfile({ name, email });
            } catch (error) {
                if (error instanceof Error && !('code' in error)) throw new HttpError(409, error.message);
                throw error;
            }
            return respond(response, 200, publicSnapshot(store.getSnapshot(), session));
        }

        if (path === '/notifications/device') {
            if (store.getSnapshot().user?.role !== 'common') throw new HttpError(403, 'A conta não recebe notificações de ocorrências.');
            if (method === 'POST') {
                const { token } = body;
                if (typeof token !== 'string' || token.length > 200 || !expoTokenPattern.test(token)) {
                    throw new HttpError(400, 'O dispositivo não apresentou um token válido.');
                }
                if (!state.read().devices.some((device) => device.sessionId === session.id && device.token === token)) {
                    state.update((draft) => {
                        removeDevices(draft, (device) => device.sessionId === session.id || device.token === token);
                        draft.devices.push({ sessionId: session.id, token });
                    });
                }
                return respond(response, 200, publicSnapshot(store.getSnapshot(), session));
            }
            if (method === 'DELETE') {
                state.update((draft) => { removeDevices(draft, ({ sessionId }) => sessionId === session.id); });
                return respond(response, 200, publicSnapshot(store.getSnapshot(), session));
            }
        }

        if (method === 'POST' && (path === '/occurrences' || path === '/occurrences/update')) {
            const input = path === '/occurrences' ? asOccurrence(body) : asUpdate(body);
            const user = store.getSnapshot().user;
            if ('id' in input
                ? user?.role !== 'technician' || !store.getSnapshot().occurrences.some(({ id }) => id === input.id)
                : user?.role !== 'common') {
                throw new HttpError(403, 'Não tem permissão para guardar esta ocorrência.');
            }
            let occurrence;
            try {
                occurrence = 'id' in input ? await store.updateOccurrenceStatus(input) : await store.createOccurrence(input);
            } catch (error) {
                if (error instanceof Error && !('code' in error)) throw new HttpError(409, error.message);
                throw error;
            }
            return respond(response, 200, { occurrence, snapshot: publicSnapshot(store.getSnapshot(), session) });
        }

        return respond(response, 404, { message: 'A página solicitada não existe.' });
    }

    const server = createServer((request, response) => {
        void (async () => {
            const body = request.method === 'POST' ? await readBody(request) : {};
            const operation = queued.then(() => handle(request, response, body));
            queued = operation.then(() => undefined, () => undefined);
            await operation;
        })().catch((error: unknown) => {
            if (error instanceof HttpError) respond(response, error.status, { message: error.message });
            else {
                console.error('Falha ao processar o pedido.', error);
                respond(response, 500, { message: 'Não foi possível concluir o pedido.' });
            }
        });
    });
    return { server, flush };
}

if (require.main === module) {
    const passwords = process.env.CAMPUS_FIX_ACCOUNT_PASSWORDS
        ? JSON.parse(process.env.CAMPUS_FIX_ACCOUNT_PASSWORDS) as Record<string, string>
        : undefined;
    if (passwords && demoAccounts.some(({ profile }) => typeof passwords[profile.id] !== 'string' || !passwords[profile.id])) {
        throw new Error('Defina uma palavra-passe para cada conta do Campus Fix.');
    }
    const host = process.env.CAMPUS_FIX_HOST ?? '127.0.0.1';
    if (host !== '127.0.0.1' && host !== '::1'
        && (!passwords || demoAccounts.some(({ profile, password }) => passwords[profile.id] === password))) {
        throw new Error('Defina palavras-passe próprias antes de expor a API na rede.');
    }
    const { server, flush } = createCampusServer({
        statePath: process.env.CAMPUS_FIX_STATE_FILE ?? '.expo/campus-state.json',
        passwords,
        expoAccessToken: process.env.EXPO_PUSH_ACCESS_TOKEN,
    });
    const port = Number(process.env.CAMPUS_FIX_PORT ?? 3000);
    const timer = setInterval(() => {
        void flush().catch(() => console.error('Falha temporária ao processar notificações.'));
    }, 5000);
    timer.unref();
    server.once('close', () => clearInterval(timer));
    server.listen(port, host, () => console.log(`Campus Fix API · porta ${port}`));
}
