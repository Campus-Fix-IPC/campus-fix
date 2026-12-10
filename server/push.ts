import { statusLabels, type OccurrenceEvent } from '../src/data/occurrences';
import { removeDevices, type PushJob, type StateStore } from './state';

const pushService = 'https://exp.host/--/api/v2/push';
const maxAttempts = 8;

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

export function createPushDispatcher(state: StateStore, accessToken?: string, fetchPush = fetch, receiptDelay = 15 * 60_000) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    let running = false;

    async function request<T>(endpoint: string, value: unknown): Promise<T> {
        const response = await fetchPush(`${pushService}/${endpoint}`, {
            method: 'POST',
            headers,
            body: JSON.stringify(value),
            signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok) throw new Error(`Expo Push HTTP ${response.status}`);
        return await response.json() as T;
    }

    function finish(job: PushJob, result?: PushResult) {
        if (!state.read().jobs.some(({ id }) => id === job.id)) return;
        state.update((draft) => {
            if (result?.details?.error === 'DeviceNotRegistered') {
                removeDevices(draft, ({ token, sessionId }) => token === job.device.token && sessionId === job.device.sessionId);
                return;
            }
            const deliverable = draft.jobs.find(({ id }) => id === job.id)!;
            if (result?.status === 'ok' && !job.receipt && result.id) {
                deliverable.receipt = result.id;
                deliverable.dueAt = Date.now() + receiptDelay;
                return;
            }
            const delivered = result?.status === 'ok' && job.receipt;
            const retryable = !result?.details?.error || result.details.error === 'MessageRateExceeded';
            if (delivered || !retryable || ++deliverable.attempts >= maxAttempts) {
                draft.jobs = draft.jobs.filter(({ id }) => id !== job.id);
                if (!delivered) console.error('O serviço de notificações recusou ou não confirmou um envio.');
                return;
            }
            if (result?.details?.error === 'MessageRateExceeded') delete deliverable.receipt;
            const delay = deliverable.receipt ? receiptDelay : Math.min(60_000 * 2 ** (deliverable.attempts - 1), receiptDelay);
            deliverable.dueAt = Date.now() + delay;
        });
    }

    async function dispatch(job: PushJob) {
        let result: PushResult | undefined;
        try {
            if (job.receipt) {
                const response = await request<{ data: Record<string, PushResult> }>('getReceipts', { ids: [job.receipt] });
                result = response.data[job.receipt];
            } else {
                const response = await request<{ data: PushResult | PushResult[] }>('send', { ...job.payload, to: job.device.token });
                result = Array.isArray(response.data) ? response.data[0] : response.data;
            }
        } catch {
            // Uma resposta em falta usa a mesma política de nova tentativa.
        }
        finish(job, result);
    }

    return async function flush() {
        if (running) return;
        running = true;
        try {
            const now = Date.now();
            const due = state.read().jobs.filter(({ dueAt }) => dueAt <= now).slice(0, 25);
            for (const job of due) {
                const { jobs, sessions } = state.read();
                if (jobs.some(({ id }) => id === job.id)
                    && sessions.some(({ id, expiresAt }) => id === job.device.sessionId && expiresAt > Date.now())) {
                    await dispatch(job);
                }
            }
        } finally {
            running = false;
        }
    };
}
