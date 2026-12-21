import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import type { SavedProfiles } from '../src/data/demo';
import type { pushPayload } from './push';

export type Session = { id: string; userId: string; expiresAt: number };
type Device = { token: string; sessionId: string };
export type PushJob = {
    id: string;
    device: Device;
    payload: ReturnType<typeof pushPayload>;
    dueAt: number;
    attempts: number;
    receipt?: string;
};

type State = {
    version: 1;
    occurrences: string | null;
    profiles?: SavedProfiles;
    sessions: Session[];
    devices: Device[];
    jobs: PushJob[];
};

export function removeDevices(state: State, matches: (device: Device) => boolean) {
    state.devices = state.devices.filter((device) => !matches(device));
    state.jobs = state.jobs.filter(({ device }) => !matches(device));
}

export function openState(path: string) {
    mkdirSync(dirname(path), { recursive: true });
    let data: State = { version: 1, occurrences: null, sessions: [], devices: [], jobs: [] };
    try {
        const saved = JSON.parse(readFileSync(path, 'utf8')) as State;
        if (saved?.version !== 1 || (saved.occurrences !== null && typeof saved.occurrences !== 'string')
            || !Array.isArray(saved.sessions) || !Array.isArray(saved.devices) || !Array.isArray(saved.jobs)) {
            throw new Error('O ficheiro de estado do Campus Fix está inválido.');
        }
        data = saved;
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }

    return {
        read: () => data,
        update(work: (draft: State) => void) {
            const draft = structuredClone(data);
            work(draft);
            const tempPath = `${path}.tmp`;
            writeFileSync(tempPath, JSON.stringify(draft), { mode: 0o600 });
            renameSync(tempPath, path);
            data = draft;
        },
    };
}

export type StateStore = ReturnType<typeof openState>;
