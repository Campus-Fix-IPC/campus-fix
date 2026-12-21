const { chromium, expect, test } = require('@playwright/test');
const { readFile, writeFile } = require('node:fs/promises');
const path = require('node:path');

async function writeCameraFixture(output) {
    // QR de campusfix://localizacao/estig/1/106, com a margem branca incluída.
    const matrix = (await readFile(path.join(__dirname, 'location-qr.txt'), 'utf8')).trim().split(/\r?\n/);
    const width = 320;
    const height = 240;
    const scale = 5;
    const left = Math.floor((width - matrix.length * scale) / 2);
    const top = Math.floor((height - matrix.length * scale) / 2);
    const luminance = Buffer.alloc(width * height, 235);
    matrix.forEach((row, y) => Array.from(row).forEach((value, x) => {
        if (value !== '1') return;
        for (let offset = 0; offset < scale; offset += 1) {
            const start = (top + y * scale + offset) * width + left + x * scale;
            luminance.fill(16, start, start + scale);
        }
    }));
    await writeFile(output, Buffer.concat([
        Buffer.from('YUV4MPEG2 W320 H240 F30:1 Ip A1:1 C420\nFRAME\n'),
        luminance,
        Buffer.alloc(width * height / 2, 128),
    ]));
}

test('preenche escola, piso e sala ao ler o QR pela câmara', async ({ baseURL }, testInfo) => {
    const fixture = testInfo.outputPath('location.y4m');
    await writeCameraFixture(fixture);
    const browser = await chromium.launch({
        channel: process.env.CAMPUS_FIX_TEST_BROWSER ?? 'chromium',
        args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
            `--use-file-for-fake-video-capture=${fixture}`],
    });
    try {
        const context = await browser.newContext({ permissions: ['camera'] });
        await context.addInitScript(() => Object.defineProperty(globalThis, 'BarcodeDetector', {
            configurable: true, value: undefined, writable: true,
        }));
        const page = await context.newPage();
        await page.route(/https?:\/\/[^/]+\/.*\.wasm(?:\?|$)/, (route) => {
            const origin = new URL(route.request().url()).origin;
            return origin === new URL(baseURL).origin ? route.continue() : route.abort();
        });
        await page.goto(`${baseURL}/`);
        await page.getByRole('textbox', { name: 'Email institucional' }).fill('joao@campusfix.test');
        await page.getByLabel('Palavra-passe').fill('CampusFix2026');
        await page.getByRole('button', { name: 'Iniciar sessão' }).click();
        await page.getByRole('button', { name: 'Reportar ocorrência sem QR code' }).click();
        await page.getByRole('button', { name: 'Ler código QR', exact: true }).click();
        await page.getByRole('button', { name: 'Abrir câmara', exact: true }).click();
        await expect(page.getByRole('radio', { name: 'Bragança' })).toBeChecked({ timeout: 15_000 });
        await expect(page.getByRole('combobox', { name: /^Escola/ })).toHaveText('ESTiG', { timeout: 15_000 });
        await expect(page.getByRole('combobox', { name: /^Piso/ })).toHaveText('Piso 1');
        await expect(page.getByRole('combobox', { name: /^Sala ou zona/ })).toHaveText('Sala 106');
        await page.getByRole('button', { name: 'Continuar', exact: true }).click();
        await expect(page.getByRole('heading', { name: 'Detalhes' })).toBeVisible();
        await expect(page.getByRole('combobox', { name: /^Categoria/ })).toBeVisible();
    } finally {
        await browser.close();
    }
});
