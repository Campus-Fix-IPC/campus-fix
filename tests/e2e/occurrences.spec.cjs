const { test, expect } = require('@playwright/test');
const path = require('node:path');

const password = 'CampusFix2026';
const description = 'A luminária do corredor deixou de funcionar.';
const note = 'Material conferido no armazém.';
const summary = 'Luminária substituída e funcionamento verificado.';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const combobox = (page, field) => page.getByRole('combobox', { name: new RegExp(`^${field}(:|$)`) });
const occurrence = (page, id, status = '') => page.getByRole('button', { name: new RegExp(`^Abrir ${id}.*${status}`) });

async function login(page, email) {
    await page.getByRole('textbox', { name: 'Email institucional' }).fill(email);
    await page.getByLabel('Palavra-passe').fill(password);
    await button(page, 'Iniciar sessão').click();
}

async function choose(page, field, option) {
    await combobox(page, field).click();
    await page.getByRole('menuitem', { name: option, exact: true }).click();
}

test('reporta, pesquisa, acompanha e resolve a mesma ocorrência', async ({ context, page, baseURL }) => {
    await page.goto(`${baseURL}/reportar`);
    await expect(button(page, 'Iniciar sessão')).toBeVisible();
    await login(page, 'joao@campusfix.test');
    await expect(page.getByRole('heading', { name: 'Página inicial' })).toBeVisible();
    const reportStartedAt = performance.now();
    await button(page, 'Reportar ocorrência sem QR code').click();
    await expect(button(page, 'Continuar')).toBeDisabled();
    await choose(page, 'Escola', 'ESTiG');
    await choose(page, 'Piso', 'Piso 1');
    await choose(page, 'Sala ou zona', 'Sala 108');
    await button(page, 'Continuar').click();
    await choose(page, 'Categoria', 'Iluminação');
    await expect(button(page, 'Rever ocorrência')).toBeDisabled();
    await page.getByRole('textbox', { name: 'Descrição' }).fill(description);

    const selected = page.waitForEvent('filechooser');
    await button(page, 'Anexar foto').click();
    await (await selected).setFiles(path.resolve('assets/favicon.png'));
    await expect(page.getByRole('img', { name: 'Anexo 1' })).toBeVisible();
    await button(page, 'Rever ocorrência').click();
    await expect(page.getByRole('heading', { name: 'Rever e confirmar' })).toBeVisible();
    await expect(page.getByText('Sala 108', { exact: false })).toBeVisible();
    await button(page, 'Confirmar ocorrência').click();
    await expect(page.getByRole('heading', { name: 'Ocorrência submetida' })).toBeVisible();
    const reportTime = performance.now() - reportStartedAt;
    console.log(`RNF04 · Reporte manual com fotografia: ${(reportTime / 1000).toFixed(2)} s`);
    expect(reportTime).toBeLessThan(60_000);
    const confirmation = await page.getByText(/^CF-\d+ · /).textContent();
    const id = confirmation.split(' · ')[0];
    await button(page, 'Acompanhar a minha ocorrência').click();
    await expect(page.getByRole('heading', { name: `Ocorrência ${id}` })).toBeVisible();

    const search = await context.newPage();
    await search.goto(`${baseURL}/ocorrencias`);
    await search.getByRole('textbox', { name: 'Pesquisar ocorrências' }).fill('luminaria corredor');
    await expect(search.getByText('1 ocorrência encontrada')).toBeVisible();
    await expect(occurrence(search, id, 'Submetida')).toBeVisible();
    await choose(search, 'Ordenar por', 'Mais antigas');

    const tech = await context.newPage();
    await tech.goto(`${baseURL}/`);
    await button(tech, 'Sair').click();
    await login(tech, 'manutencao@campusfix.test');
    await occurrence(tech, id, 'Submetida').click();
    await tech.getByRole('textbox', { name: 'Nota do serviço (opcional)' }).fill(note);
    await button(tech, 'Guardar atualização').click();
    await expect(page.getByText(note, { exact: true })).toBeVisible();
    await choose(tech, 'Novo estado', 'Resolvida');
    await button(tech, 'Guardar atualização').click();
    await expect(tech.getByText('Preencha o resumo técnico da intervenção.')).toBeVisible();
    await tech.getByRole('textbox', { name: 'Resumo técnico' }).fill(summary);
    await button(tech, 'Guardar atualização').click();

    await expect(page.getByText(summary, { exact: true })).toBeVisible();
    await expect(page.getByText('Submetida → Resolvida', { exact: true })).toBeVisible();
    await occurrence(search, id, 'Resolvida').click();
    await expect(search.getByText('Resolvida', { exact: true }).filter({ visible: true })).toBeVisible();
    await expect(search.getByRole('img', { name: 'Fotografia 1 da ocorrência' })).toBeVisible();

    await tech.goto(`${baseURL}/reportar`);
    await expect(tech.getByRole('heading', { name: 'Fila de trabalho' })).toBeVisible();
    await button(tech, 'Sair').click();
    await login(tech, 'joao@campusfix.test');
    await expect(tech.getByRole('heading', { name: 'Página inicial' })).toBeVisible();
    await tech.goto(`${baseURL}/minhas-ocorrencias/${id}`);
    await expect(tech.getByText(summary, { exact: true })).toBeVisible();
    await expect(tech.getByRole('img', { name: 'Fotografia 1 da ocorrência' })).toBeVisible();
});

test('permite continuar sem QR e cancelar um rascunho', async ({ page, baseURL }) => {
    await page.goto(`${baseURL}/`);
    await login(page, 'ines@campusfix.test');
    await button(page, 'Reportar ocorrência com QR code').click();
    await expect(page.getByRole('heading', { name: 'Ler código QR' })).toBeVisible();
    await button(page, 'Continuar sem QR code').click();
    await choose(page, 'Escola', 'ESE');
    await page.getByRole('link', { name: 'Cancelar ocorrência' }).click();
    await page.getByRole('alert').getByRole('button', { name: 'Cancelar ocorrência' }).click();
    await expect(page.getByRole('heading', { name: 'Página inicial' })).toBeVisible();
    await button(page, 'Minhas ocorrências').click();
    await expect(page.getByRole('button', { name: /^Abrir CF-/ })).toHaveCount(3);
});
