const assert = require('node:assert/strict');
const { mkdtemp, rm } = require('node:fs/promises');
const { once } = require('node:events');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');

const { createCampusServer } = require('../../.expo/campus-server/server/index.js');

const reporterDevice = 'ExpoPushToken[reporter-test]';
const secondDevice = 'ExpoPushToken[reporter-second-test]';
const otherDevice = 'ExpoPushToken[other-test]';
const demoPassword = 'CampusFix2026';

async function open(t, fetchPush, receiptDelay = 0) {
    const directory = await mkdtemp(join(tmpdir(), 'campus-fix-'));
    const statePath = join(directory, 'state.json');
    let active;
    t.after(async () => {
        await active?.close();
        await rm(directory, { recursive: true, force: true });
    });

    return async () => {
        const { server, flush } = createCampusServer({ statePath, fetchPush, receiptDelay });
        server.listen(0, '127.0.0.1');
        await once(server, 'listening');
        const baseUrl = `http://127.0.0.1:${server.address().port}`;
        active = {
            close: () => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())),
            flush,
            async request(path, { method = 'GET', token, data, status = 200 } = {}) {
                const response = await fetch(baseUrl + path, {
                    method,
                    headers: {
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                        ...(data ? { 'Content-Type': 'application/json' } : {}),
                    },
                    body: data ? JSON.stringify(data) : undefined,
                });
                const result = response.status === 204 ? undefined : await response.json();
                assert.equal(response.status, status, `${method} ${path}: ${JSON.stringify(result)}`);
                return result;
            },
        };
        return active;
    };
}

async function signIn(api, account) {
    const { token } = await api.request('/session', { method: 'POST',
        data: { email: `${account}@campusfix.test`, password: demoPassword } });
    return token;
}

function register(api, token, deviceToken, status = 200) {
    return api.request('/notifications/device', { method: 'POST', token, data: { token: deviceToken }, status });
}

async function report(api, token) {
    const { occurrence } = await api.request('/occurrences', { method: 'POST', token, data: {
        category: 'iluminacao',
        description: 'Luminária do corredor apagada.',
        location: { building: 'ESTiG', floor: '1', room: '108' },
        photoUris: ['data:image/jpeg;base64,/9j/2Q=='],
    } });
    return occurrence.id;
}

test('grava a resolução e a fila no mesmo ficheiro e envia apenas aos dispositivos do autor', async (t) => {
    const deliveries = [];
    const receipts = [];
    const restart = await open(t, async (url, { body }) => {
        if (url.endsWith('/getReceipts')) {
            const [id] = JSON.parse(body).ids;
            receipts.push(id);
            return Response.json({ data: { [id]: { status: 'ok' } } });
        }
        deliveries.push(JSON.parse(body));
        return Response.json({ data: [{ status: 'ok', id: `receipt-${deliveries.length}` }] });
    });
    let api = await restart();
    const reporter = await signIn(api, 'joao');
    const secondSession = await signIn(api, 'joao');
    const other = await signIn(api, 'ines');
    const maintenance = await signIn(api, 'manutencao');
    const technology = await signIn(api, 'tecnologia');
    assert.equal((await register(api, reporter, reporterDevice)).pushEnabled, true);
    await register(api, secondSession, secondDevice);
    await register(api, other, otherDevice);
    await register(api, reporter, 'invalid-token', 400);
    await register(api, maintenance, otherDevice, 403);
    await api.request('/snapshot', { status: 401 });

    const id = await report(api, reporter);
    const update = (token, data, status = 200) => api.request('/occurrences/update',
        { method: 'POST', token, data: { id, ...data }, status });
    await update(technology, { previousStatus: 'submetida', status: 'em-curso' }, 403);
    await update(maintenance, { previousStatus: 'submetida', status: 'resolvida' }, 409);
    await api.flush();
    assert.equal(deliveries.length, 0);

    const note = 'Material conferido no armazém.';
    const summary = 'Luminária substituída.';
    await update(maintenance, { previousStatus: 'submetida', note });
    const ownActive = (await api.request('/snapshot', { token: reporter })).occurrences.find((entry) => entry.id === id);
    assert.equal(ownActive.history[0].note, note);
    const otherActive = (await api.request('/snapshot', { token: other })).occurrences.find((entry) => entry.id === id);
    assert.deepEqual(otherActive.history, []);
    await update(maintenance, { previousStatus: 'submetida', status: 'resolvida', summary });
    await api.close();
    api = await restart();

    const response = await api.request('/snapshot', { token: reporter });
    assert.deepEqual(response.myOccurrenceCounts, { total: 4, completed: 1 });
    assert.ok(!response.occurrences.some((entry) => entry.id === id));
    const otherSnapshot = await api.request('/snapshot', { token: other });
    assert.deepEqual(otherSnapshot.myOccurrenceCounts, { total: 3, completed: 0 });
    assert.ok(!otherSnapshot.occurrences.some((entry) => entry.id === id));
    assert.ok(!(await api.request('/snapshot', { token: technology })).occurrences.some((entry) => entry.id === id));
    const saved = (await api.request('/snapshot', { token: maintenance })).occurrences.find((entry) => entry.id === id);
    assert.equal(response.pushEnabled, true);
    assert.equal(saved.status, 'resolvida');
    assert.equal(saved.history[0].note, note);
    assert.equal(saved.resolution.summary, summary);
    assert.ok(saved.resolution.completedAt);
    assert.ok(saved.resolution.completedBy.id);
    assert.equal(saved.photoUris.length, 1);

    await api.flush();
    await api.flush();
    await api.flush();
    assert.deepEqual(deliveries.map(({ to }) => to), [reporterDevice, secondDevice, reporterDevice, secondDevice]);
    assert.deepEqual(receipts, ['receipt-1', 'receipt-2', 'receipt-3', 'receipt-4']);
    assert.ok(deliveries.every(({ data }) => data.occurrenceId === id && data.reporterId === response.user.id));
    assert.match(deliveries[0].body, /nova nota/);
    assert.match(deliveries[2].body, /Resolvida/);
    assert.ok(deliveries.every(({ body }) => !body.includes(note) && !body.includes(summary)));
});

test('repete falhas temporárias, remove dispositivos inválidos e cancela a fila ao sair ou desativar', async (t) => {
    const deliveries = [];
    const restart = await open(t, async (_url, { body }) => {
        deliveries.push(JSON.parse(body));
        if (deliveries.length === 1) return new Response(null, { status: 503 });
        return Response.json({ data: { status: 'error', details: { error: 'DeviceNotRegistered' } } });
    });
    const api = await restart();
    const reporter = await signIn(api, 'joao');
    const maintenance = await signIn(api, 'manutencao');
    await register(api, reporter, reporterDevice);
    const id = await report(api, reporter);
    const addNote = (note) => api.request('/occurrences/update', { method: 'POST', token: maintenance,
        data: { id, previousStatus: 'submetida', note } });

    await addNote('Primeira nota.');
    await api.flush();
    await api.flush();
    assert.equal(deliveries.length, 2);
    assert.equal((await api.request('/snapshot', { token: reporter })).pushEnabled, false);

    await register(api, reporter, reporterDevice);
    await addNote('Segunda nota.');
    await api.request('/notifications/device', { method: 'DELETE', token: reporter });
    await api.flush();
    assert.equal(deliveries.length, 2);

    await register(api, reporter, reporterDevice);
    await addNote('Terceira nota.');
    await api.request('/session', { method: 'DELETE', token: reporter, status: 204 });
    await api.flush();
    assert.equal(deliveries.length, 2);
    await api.request('/snapshot', { token: reporter, status: 401 });
});

test('exige descrição ou fotografia para criar ocorrências pela API', async (t) => {
    const start = await open(t);
    const api = await start();
    const token = await signIn(api, 'joao');
    const create = (details, status = 200) => api.request('/occurrences', {
        method: 'POST', token, status,
        data: { category: 'iluminacao', location: { building: 'ESTiG', floor: '1', room: '108' }, ...details },
    });
    const message = 'Adicione uma descrição ou anexe uma fotografia para continuar.';
    assert.equal((await create({ description: '' }, 409)).message, message);
    assert.equal((await create({ description: '   ', photoUris: [] }, 409)).message, message);
    const text = await create({ description: '  Luz apagada.  ' });
    assert.equal(text.occurrence.description, 'Luz apagada.');
    const photos = ['data:image/jpeg;base64,/9j/2Q=='];
    const photo = await create({ description: '   ', photoUris: photos });
    const saved = (await api.request('/snapshot', { token })).occurrences.find(({ id }) => id === photo.occurrence.id);
    assert.equal(saved.description, '');
    assert.deepEqual(saved.photoUris, photos);
});
