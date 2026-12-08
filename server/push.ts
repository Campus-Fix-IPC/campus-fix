import type { DatabaseSync } from 'node:sqlite';

import { statusLabels, type OccurrenceEvent } from '../src/data/occurrences';

const pushService = 'https://exp.host/--/api/v2/push';
const receiptDelay = 15 * 60_000;
const maxAttempts = 8;

type PushJob = {
    id: number;
    token: string;
    payload: string;
    receipt: string | null;
    attempts: number;
};

type PushResult = {
    status: 'ok' | 'error';
    id?: string;
    details?: { error?: string };
};

export function pushPayload(event: OccurrenceEvent) {
    return {
        title: `Ocorrência ${event.occurrenceId}`,
        body: event.type === 'occurrence.note-added'
            ? 'Os serviços deixaram uma nova nota.'
            : `Novo estado: ${statusLabels[event.status]}.`,
        sound: 'default',
        channelId: 'ocorrencias',
        data: { occurrenceId: event.occurrenceId, reporterId: event.reporterId },
    };
}

export function createPushDispatcher(db: DatabaseSync, accessToken?: string, fetchPush = fetch) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    let running = false;

    async function request(endpoint: string, value: unknown) {
        const response = await fetchPush(`${pushService}/${endpoint}`, {
            method: 'POST',
            headers,
            body: JSON.stringify(value),
            signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok) throw new Error(`Expo Push HTTP ${response.status}`);
        return response.json();
    }

    function retry(job: PushJob, resetReceipt = false) {
        const attempts = job.attempts + 1;
        if (attempts >= maxAttempts) {
            db.prepare('DELETE FROM push_jobs WHERE id = ?').run(job.id);
            console.error(`Envio push ${job.id} sem confirmação após ${maxAttempts} tentativas.`);
            return;
        }
        const receipt = resetReceipt ? null : job.receipt;
        const delay = receipt ? receiptDelay : Math.min(60_000 * 2 ** (attempts - 1), receiptDelay);
        db.prepare('UPDATE push_jobs SET receipt = ?, attempts = ?, due_at = ? WHERE id = ?')
            .run(receipt, attempts, Date.now() + delay, job.id);
    }

    async function dispatch(job: PushJob) {
        let result: PushResult | undefined;
        if (job.receipt) {
            const response = await request('getReceipts', { ids: [job.receipt] }) as { data: Record<string, PushResult> };
            result = response.data[job.receipt];
        } else {
            const response = await request('send', { ...JSON.parse(job.payload), to: job.token }) as {
                data: PushResult | PushResult[];
            };
            result = Array.isArray(response.data) ? response.data[0] : response.data;
        }

        if (result?.details?.error === 'DeviceNotRegistered') {
            db.prepare('DELETE FROM push_devices WHERE token = ?').run(job.token);
        } else if (result?.status === 'ok' && job.receipt) {
            db.prepare('DELETE FROM push_jobs WHERE id = ?').run(job.id);
        } else if (result?.status === 'ok' && result.id) {
            db.prepare('UPDATE push_jobs SET receipt = ?, due_at = ? WHERE id = ?')
                .run(result.id, Date.now() + receiptDelay, job.id);
        } else {
            retry(job, result?.details?.error === 'MessageRateExceeded');
        }
    }

    return async function flush() {
        if (running) return;
        running = true;
        try {
            const due = db.prepare(`
                SELECT jobs.id, jobs.token, jobs.payload, jobs.receipt, jobs.attempts
                FROM push_jobs jobs
                JOIN push_devices devices ON devices.token = jobs.token
                JOIN sessions ON sessions.id = devices.session_id
                WHERE jobs.due_at <= ? AND sessions.expires_at > ?
                ORDER BY jobs.due_at LIMIT 25
            `).all(Date.now(), Date.now()) as PushJob[];
            for (const job of due) {
                if (!db.prepare('SELECT 1 FROM push_jobs WHERE id = ?').get(job.id)) continue;
                try {
                    await dispatch(job);
                } catch {
                    retry(job);
                }
            }
        } finally {
            running = false;
        }
    };
}
