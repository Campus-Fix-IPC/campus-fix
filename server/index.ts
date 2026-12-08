import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { createCampusStore, sessionKey, type Snapshot } from '../src/data/campusStore';
import { demoAccounts } from '../src/data/demo';
import { statusLabels, type NewOccurrence, type OccurrenceEvent, type OccurrenceUpdate } from '../src/data/occurrences';
import { createPushDispatcher, pushPayload } from './push';

const sessionAge = 30 * 24 * 60 * 60_000;
const expoTokenPattern = /^(ExpoPushToken|ExponentPushToken)\[[A-Za-z0-9_-]+\]$/;

type Session = { id: string; user_id: string };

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
    if (typeof body.category !== 'string' || typeof body.description !== 'string'
        || typeof location?.building !== 'string' || typeof location.floor !== 'string' || typeof location.room !== 'string'
        || (body.photoUris !== undefined && (!Array.isArray(body.photoUris) || body.photoUris.some((uri) => typeof uri !== 'string')))) {
        throw new HttpError(400, 'Os dados da ocorrência estão inválidos.');
    }
    return {
        category: body.category as NewOccurrence['category'],
        description: body.description,
        location: { building: location.building, floor: location.floor, room: location.room },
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
    databasePath,
    passwords,
    expoAccessToken,
    fetchPush,
}: {
    databasePath: string;
    passwords?: Record<string, string>;
    expoAccessToken?: string;
    fetchPush?: typeof fetch;
}) {
    if (databasePath !== ':memory:') mkdirSync(dirname(databasePath), { recursive: true });
    const db = new DatabaseSync(databasePath);
    db.exec(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS state (key TEXT PRIMARY KEY, value TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS push_devices (
            token TEXT PRIMARY KEY, session_id TEXT NOT NULL UNIQUE REFERENCES sessions(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS push_jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT, event_id TEXT NOT NULL,
            token TEXT NOT NULL REFERENCES push_devices(token) ON DELETE CASCADE,
            payload TEXT NOT NULL, receipt TEXT, attempts INTEGER NOT NULL DEFAULT 0, due_at INTEGER NOT NULL,
            UNIQUE (event_id, token)
        );
        CREATE INDEX IF NOT EXISTS push_jobs_due ON push_jobs (due_at);
    `);
    const flush = createPushDispatcher(db, expoAccessToken, fetchPush);
    let queued = Promise.resolve();
    let closed = false;
    let flushing: Promise<void> | undefined;

    function transaction(work: () => void) {
        db.exec('BEGIN IMMEDIATE');
        try {
            work();
            db.exec('COMMIT');
        } catch (error) {
            db.exec('ROLLBACK');
            throw error;
        }
    }

    function storeFor(userId: string) {
        const write = (key: string, value: string) => {
            db.prepare('INSERT OR REPLACE INTO state (key, value) VALUES (?, ?)').run(key, value);
        };
        return createCampusStore({
            getItem: async (key) => key === sessionKey ? userId
                : (db.prepare('SELECT value FROM state WHERE key = ?').get(key)?.value as string | undefined) ?? null,
            setItem: async (key, value) => { write(key, value); },
            removeItem: async (key) => { db.prepare('DELETE FROM state WHERE key = ?').run(key); },
            commitUpdate: async (key, value, event: OccurrenceEvent) => transaction(() => {
                write(key, value);
                db.prepare(`
                    INSERT INTO push_jobs (event_id, token, payload, due_at)
                    SELECT ?, devices.token, ?, ? FROM push_devices devices
                    JOIN sessions ON sessions.id = devices.session_id
                    WHERE sessions.user_id = ? AND sessions.expires_at > ?
                `).run(event.id, JSON.stringify(pushPayload(event)), Date.now(), event.reporterId, Date.now());
            }),
        });
    }

    function publicSnapshot(snapshot: Snapshot, session: Session): Snapshot {
        const pushEnabled = Boolean(db.prepare('SELECT 1 FROM push_devices WHERE session_id = ?').get(session.id));
        const occurrences = snapshot.user?.role === 'common'
            ? snapshot.occurrences.map((entry) => entry.reporterId === snapshot.user?.id
                ? entry
                : { ...entry, history: [], resolution: undefined })
            : snapshot.occurrences;
        return { ...snapshot, occurrences, pushEnabled };
    }

    function authenticated(request: IncomingMessage): Session {
        const token = request.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
        const session = token && db.prepare('SELECT id, user_id FROM sessions WHERE id = ? AND expires_at > ?')
            .get(digest(token), Date.now());
        if (!session) throw new HttpError(401, 'A sessão terminou. Inicie sessão novamente.');
        return session as Session;
    }

    async function handle(request: IncomingMessage, response: ServerResponse) {
        const path = new URL(request.url ?? '/', 'http://localhost').pathname;
        const { method } = request;
        if (method === 'OPTIONS') return respond(response, 204);
        if (path === '/health' && method === 'GET') return respond(response, 200, { ok: true });

        if (path === '/session' && method === 'POST') {
            const { email, password } = await readBody(request);
            const account = typeof email === 'string' && demoAccounts.find(({ profile }) => profile.email === email.trim().toLowerCase());
            const expected = account && (passwords?.[account.profile.id] ?? account.password);
            if (!account || !expected || typeof password !== 'string'
                || !timingSafeEqual(Buffer.from(digest(expected)), Buffer.from(digest(password)))) {
                throw new HttpError(401, 'Email ou palavra-passe incorretos.');
            }
            const store = storeFor(account.profile.id);
            await store.initialize();
            const token = randomBytes(32).toString('hex');
            const session = { id: digest(token), user_id: account.profile.id };
            db.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)')
                .run(session.id, session.user_id, Date.now() + sessionAge);
            return respond(response, 200, { token, snapshot: publicSnapshot(store.getSnapshot(), session) });
        }

        const session = authenticated(request);
        if (path === '/session' && method === 'DELETE') {
            db.prepare('DELETE FROM sessions WHERE id = ?').run(session.id);
            return respond(response, 204);
        }

        const store = storeFor(session.user_id);
        await store.initialize();
        if (path === '/snapshot' && method === 'GET') return respond(response, 200, publicSnapshot(store.getSnapshot(), session));

        if (path === '/notifications/device') {
            if (store.getSnapshot().user?.role !== 'common') throw new HttpError(403, 'A conta não recebe notificações de ocorrências.');
            if (method === 'POST') {
                const { token } = await readBody(request);
                if (typeof token !== 'string' || token.length > 200 || !expoTokenPattern.test(token)) {
                    throw new HttpError(400, 'O dispositivo não apresentou um token válido.');
                }
                transaction(() => {
                    db.prepare('DELETE FROM push_devices WHERE session_id = ? AND token <> ?').run(session.id, token);
                    db.prepare('DELETE FROM push_devices WHERE token = ? AND session_id <> ?').run(token, session.id);
                    db.prepare('INSERT OR IGNORE INTO push_devices (token, session_id) VALUES (?, ?)').run(token, session.id);
                });
                return respond(response, 200, publicSnapshot(store.getSnapshot(), session));
            }
            if (method === 'DELETE') {
                db.prepare('DELETE FROM push_devices WHERE session_id = ?').run(session.id);
                return respond(response, 200, publicSnapshot(store.getSnapshot(), session));
            }
        }

        if (method === 'POST' && (path === '/occurrences' || path === '/occurrences/update')) {
            const body = await readBody(request);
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
        if (request.method === 'OPTIONS' || request.url === '/health') {
            void handle(request, response);
            return;
        }
        const operation = queued.then(() => handle(request, response));
        queued = operation.catch((error: unknown) => {
            if (error instanceof HttpError) respond(response, error.status, { message: error.message });
            else {
                console.error('Falha ao processar o pedido.', error);
                respond(response, 500, { message: 'Não foi possível concluir o pedido.' });
            }
        });
    });

    const timer = setInterval(() => {
        if (closed || flushing) return;
        db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
        flushing = flush().catch(() => console.error('Falha temporária ao processar notificações.'))
            .finally(() => { flushing = undefined; });
    }, 5000);
    timer.unref();
    server.once('close', () => {
        closed = true;
        clearInterval(timer);
        void Promise.allSettled([queued, flushing]).then(() => db.close());
    });
    return server;
}

if (require.main === module) {
    const passwords = process.env.CAMPUS_FIX_ACCOUNT_PASSWORDS
        ? JSON.parse(process.env.CAMPUS_FIX_ACCOUNT_PASSWORDS) as Record<string, string>
        : undefined;
    if (passwords && demoAccounts.some(({ profile }) => typeof passwords[profile.id] !== 'string' || !passwords[profile.id])) {
        throw new Error('Defina uma palavra-passe para cada conta do Campus Fix.');
    }
    const server = createCampusServer({
        databasePath: process.env.CAMPUS_FIX_DATABASE ?? '.expo/campus.sqlite',
        passwords,
        expoAccessToken: process.env.EXPO_PUSH_ACCESS_TOKEN,
    });
    const port = Number(process.env.CAMPUS_FIX_PORT ?? 3000);
    server.listen(port, process.env.CAMPUS_FIX_HOST ?? '127.0.0.1', () => console.log(`Campus Fix API · porta ${port}`));
}
