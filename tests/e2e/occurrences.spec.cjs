const { test, expect } = require('@playwright/test');
const path = require('node:path');

const password = 'CampusFix2026';
const description = 'A luminária do corredor deixou de funcionar.';
const note = 'Material conferido no armazém.';
const summary = 'Luminária substituída e funcionamento verificado.';

const home = (page) => page.getByRole('button', { name: 'Menu de perfil' });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const combobox = (page, field) => page.getByRole('combobox', { name: new RegExp(`^${field}(:|$)`) });
const filters = (page) => page.getByRole('button', { name: /^Filtros(?: \(|$)/ });
const searchBox = (page) => page.getByRole('textbox', { name: 'Pesquisar ocorrências' });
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

async function attachPhoto(page) {
    const selected = page.waitForEvent('filechooser');
    await button(page, 'Anexar foto').click();
    await (await selected).setFiles(path.resolve('assets/favicon.png'));
    await expect(page.getByRole('img', { name: 'Anexo 1' })).toBeVisible({ timeout: 15_000 });
}

test('reporta, pesquisa, acompanha e resolve a mesma ocorrência', async ({ context, page, baseURL }) => {
    await page.goto(`${baseURL}/reportar`);
    await expect(button(page, 'Iniciar sessão')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Catálogo de componentes' })).toHaveCount(0);
    await login(page, 'joao@campusfix.test');
    await expect(home(page)).toBeVisible();
    test.setTimeout(90_000);
    const reportStartedAt = performance.now();
    await button(page, 'Reportar ocorrência sem QR code').click();
    await expect(button(page, 'Continuar')).toBeDisabled();
    await page.getByRole('radio', { name: 'Bragança' }).click();
    await choose(page, 'Escola', 'ESTiG');
    await choose(page, 'Piso', 'Piso 1');
    await choose(page, 'Sala ou zona', 'Sala 108');
    await button(page, 'Continuar').click();
    await choose(page, 'Categoria', 'Iluminação');
    await page.getByRole('textbox', { name: 'Descrição' }).fill(description);

    await attachPhoto(page);
    await button(page, 'Confirmar Ocorrência').click();
    await expect(page.getByRole('heading', { name: 'Rever e confirmar' })).toBeVisible();
    await expect(page.getByText('Sala 108', { exact: false })).toBeVisible();
    await button(page, 'Submeter').click();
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
    await expect(search.getByRole('heading', { name: 'Ocorrências', exact: true })).toBeVisible();
    await filters(search).click();
    await choose(search, 'Categoria', 'Limpeza');
    await expect(search.getByText('0 ocorrências encontradas')).toBeVisible();
    await expect(filters(search)).toHaveAccessibleName('Filtros (1 ativo)');
    await button(search, 'Limpar filtros').click();
    await expect(searchBox(search)).toHaveValue('luminaria corredor');
    await expect(search.getByText('1 ocorrência encontrada')).toBeVisible();
    await choose(search, 'Ordenar por', 'Mais antigas');

    const tech = await context.newPage();
    await tech.goto(`${baseURL}/`);
    await home(tech).click();
    await tech.getByRole('menuitem', { name: 'Sair' }).click();
    await login(tech, 'manutencao@campusfix.test');
    await searchBox(tech).fill(id);
    await expect(tech.getByText('1 ocorrência encontrada')).toBeVisible();
    await filters(tech).click();
    await choose(tech, 'Estado', 'Resolvida');
    await expect(tech.getByText('0 ocorrências encontradas')).toBeVisible();
    await button(tech, 'Limpar filtros').click();
    await expect(searchBox(tech)).toHaveValue(id);
    await occurrence(tech, id, 'Submetida').click();
    await tech.getByRole('textbox', { name: 'Nota do serviço (opcional)' }).fill(note);
    await button(tech, 'Guardar atualização').click();
    await expect(page.getByText(note, { exact: true })).toBeVisible();
    await choose(tech, 'Novo estado', 'Resolvida');
    await button(tech, 'Guardar atualização').click();
    await expect(tech.getByText('Preencha o resumo técnico da intervenção.')).toBeVisible();
    await tech.getByRole('textbox', { name: 'Resumo técnico' }).fill(summary);
    await button(tech, 'Guardar atualização').click();

    await expect(tech.getByText(summary, { exact: true })).toBeVisible();
    await expect(tech.getByText('Submetida → Resolvida', { exact: true })).toBeVisible();
    await expect(tech.getByRole('img', { name: 'Fotografia 1 da ocorrência' })).toBeVisible();
    await expect(page.getByText('Ocorrência indisponível.')).toBeVisible();
    await expect(search.getByText('0 ocorrências encontradas')).toBeVisible();
    await expect(occurrence(search, id)).toHaveCount(0);

    await tech.goto(`${baseURL}/reportar`);
    await expect(tech.getByRole('heading', { name: 'Fila de trabalho' })).toBeVisible();
    await expect(tech.getByRole('link', { name: 'Catálogo de componentes' })).toHaveCount(0);
    await button(tech, 'Sair').click();
    await login(tech, 'joao@campusfix.test');
    await expect(home(tech)).toBeVisible();
    await expect(tech.getByLabel('Total, 4', { exact: true })).toBeVisible();
    await expect(tech.getByLabel('Concluídas, 1', { exact: true })).toBeVisible();
    await expect(tech.getByLabel('Não concluídas, 3', { exact: true })).toBeVisible();
    await expect(tech.getByRole('img', { name: /Proporção das ocorrências.*Concluídas: 1.*Não concluídas: 3/ })).toBeVisible();
    await home(tech).click();
    await tech.getByRole('menuitem', { name: 'Minhas ocorrências' }).click();
    await expect(occurrence(tech, id)).toHaveCount(0);
    for (const route of ['minhas-ocorrencias', 'ocorrencias']) {
        await tech.goto(`${baseURL}/${route}/${id}`);
        await expect(tech.getByText('Ocorrência indisponível.')).toBeVisible();
    }
});

test('confirma saídas do reporte e preserva o rascunho ao voltar ao formulário', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`${baseURL}/`);
    await login(page, 'ines@campusfix.test');
    const nav = page.getByRole('tablist', { name: 'Navegação principal' });
    const report = nav.getByRole('tab', { name: 'Reportar' });
    const occurrences = nav.getByRole('tab', { name: 'Ocorrências' });
    const dialog = page.getByRole('alert').filter({ hasText: 'Cancelar ocorrência' });
    const dismiss = dialog.getByRole('button', { name: 'Voltar' });
    const confirm = dialog.getByRole('button', { name: 'Confirmar' });
    const back = page.locator('#root').getByRole('button', { name: 'Voltar', exact: true });
    await button(page, 'Reportar ocorrência com QR code').click();
    await button(page, 'Continuar sem QR code').click();
    await expect(page.getByRole('heading', { name: 'Localização', exact: true })).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Cancelar ocorrência' })).toHaveCount(0);
    await back.click();
    await expect(dialog).toBeVisible();
    await dismiss.click();
    await expect(dialog).toBeHidden();

    await page.getByRole('radio', { name: 'Bragança' }).click();
    await choose(page, 'Escola', 'ESE');
    await back.click();
    await dismiss.click();
    await expect(dialog).toBeHidden();
    await expect(combobox(page, 'Escola')).toHaveText('ESE');
    await choose(page, 'Piso', 'Piso 1');
    await choose(page, 'Sala ou zona', 'Corredor central');
    await button(page, 'Continuar').click();
    await expect(page.getByRole('heading', { name: 'Detalhes da ocorrência' })).toHaveCount(0);
    await choose(page, 'Categoria', 'Iluminação');
    const details = page.getByRole('textbox', { name: 'Descrição' });
    await details.fill('Rascunho a descartar');

    await occurrences.click();
    await expect(dialog).toBeVisible();
    await dismiss.click();
    await expect(dialog).toBeHidden();
    await expect(details).toHaveValue('Rascunho a descartar');
    await occurrences.click();
    await confirm.click();
    await expect(searchBox(page)).toBeVisible();
    await report.click();
    await expect(combobox(page, 'Escola')).toBeDisabled();
    await expect(combobox(page, 'Escola')).toHaveText('Selecionar escola');

    await page.getByRole('radio', { name: 'Mirandela' }).click();
    await back.click();
    await confirm.click();
    await expect(searchBox(page)).toBeVisible();
    await report.click();
    await expect(combobox(page, 'Escola')).toBeDisabled();
    await nav.getByRole('tab', { name: 'Início' }).click();
    await confirm.click();
    await expect(home(page)).toBeVisible();
    await expect(button(page, 'Minhas ocorrências')).toHaveCount(0);
    await home(page).click();
    await expect(page.getByRole('menuitem')).toHaveText(['Minhas ocorrências', 'Alterar Dados', 'Sair']);
    await page.getByRole('menuitem', { name: 'Minhas ocorrências' }).click();
    await expect(page.getByRole('button', { name: /^Abrir CF-/ })).toHaveCount(3);
});

test('mostra indicadores vazios e guarda as alterações de perfil', async ({ page, baseURL }) => {
    await page.addInitScript(() => {
        if (!localStorage.getItem('@campus-fix/occurrences-v1')) {
            localStorage.setItem('@campus-fix/occurrences-v1', JSON.stringify({ nextId: 1, occurrences: [] }));
        }
    });
    await page.goto(`${baseURL}/`);
    const nav = page.getByRole('tablist', { name: 'Navegação principal' });
    await expect(nav.getByRole('tab', { name: 'Reportar' })).toBeDisabled();
    await expect(nav.getByRole('tab', { name: 'Ocorrências' })).toBeDisabled();
    await login(page, 'ines@campusfix.test');
    await expect(home(page)).toBeVisible();
    await expect(page.getByRole('img', { name: 'Proporção das ocorrências. Sem ocorrências.' })).toBeVisible();
    await expect(page.getByLabel('Total, 0', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Concluídas, 0', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Não concluídas, 0', { exact: true })).toBeVisible();
    await expect(nav.getByRole('tab').nth(0)).toHaveAccessibleName('Início');
    await expect(nav.getByRole('tab').nth(1)).toHaveAccessibleName('Reportar');
    await expect(nav.getByRole('tab').nth(2)).toHaveAccessibleName('Ocorrências');

    await home(page).click();
    await page.getByRole('menuitem', { name: 'Alterar Dados' }).click();
    await expect(nav).toBeVisible();
    await page.getByRole('textbox', { name: 'Nome' }).fill('Inês Ferreira');
    await page.getByRole('textbox', { name: 'Email institucional' }).fill('ines.ferreira@campusfix.test');
    await button(page, 'Guardar dados').click();
    await expect(page.getByText('Dados guardados.')).toBeVisible();
    await button(page, 'Voltar').click();
    await home(page).click();
    await page.getByRole('menuitem', { name: 'Sair' }).click();
    await login(page, 'ines.ferreira@campusfix.test');
    await home(page).click();
    await page.getByRole('menuitem', { name: 'Alterar Dados' }).click();
    await expect(page.getByRole('textbox', { name: 'Nome' })).toHaveValue('Inês Ferreira');
});

test('respeita o retorno do QR e guarda um local personalizado', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`${baseURL}/`);
    await login(page, 'joao@campusfix.test');
    const nav = page.getByRole('tablist', { name: 'Navegação principal' });
    const qr = button(page, 'Reportar ocorrência com QR code');
    await qr.click();
    await expect(nav).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ler código QR' })).toBeVisible();
    await button(page, 'Voltar').click();
    await expect(home(page)).toBeVisible();
    await qr.click();
    await expect(page.getByRole('heading', { name: 'Ler código QR' })).toBeVisible();
    await page.goBack();
    await expect(home(page)).toBeVisible();

    await nav.getByRole('tab', { name: 'Reportar' }).click();
    const school = combobox(page, 'Escola');
    const floor = combobox(page, 'Piso');
    const room = combobox(page, 'Sala ou zona');
    const city = (name) => page.getByRole('radio', { name });
    const options = page.getByRole('menuitem');
    await expect(school).toBeDisabled();
    await city('Mirandela').click();
    await expect(school).toHaveText('EsACT');
    await expect(school).toBeDisabled();
    await choose(page, 'Piso', 'Piso 0');
    await choose(page, 'Sala ou zona', 'Entrada principal');
    await city('Chaves').click();
    await expect(school).toHaveText('EHB');
    await expect(school).toBeDisabled();
    await expect(floor).toHaveText('Selecionar piso');
    await expect(room).toBeDisabled();
    await city('Bragança').click();
    await school.click();
    await expect(options).toHaveText(['ESA', 'ESE', 'ESTiG', 'ESSa']);
    await options.getByText('ESA', { exact: true }).click();
    await floor.click();
    await expect(options).toHaveText(['Piso 0', 'Piso 1']);
    await options.getByText('Piso 1', { exact: true }).click();
    await choose(page, 'Sala ou zona', 'Outro');
    const descriptionField = page.getByRole('textbox', { name: 'Descrição do local' });
    await expect(button(page, 'Continuar')).toBeDisabled();
    await descriptionField.fill('Pátio junto à rampa');
    await choose(page, 'Escola', 'ESE');
    await expect(descriptionField).toHaveCount(0);
    await floor.click();
    await expect(options).toHaveText(['Piso 0', 'Piso 1', 'Piso 2']);
    await options.getByText('Piso 1', { exact: true }).click();
    await choose(page, 'Sala ou zona', 'Corredor central');
    await button(page, 'Ler código QR').click();
    await expect(page.getByRole('heading', { name: 'Ler código QR' })).toBeVisible();
    await button(page, 'Voltar').click();
    await expect(home(page)).toBeVisible();
    await expect(page.getByText('Os dados introduzidos serão descartados.')).toHaveCount(0);
    await nav.getByRole('tab', { name: 'Reportar' }).click();
    await expect(school).toBeDisabled();
    await city('Bragança').click();

    await choose(page, 'Escola', 'ESSa');
    await floor.click();
    await expect(options).toHaveText(['Piso 1']);
    await options.getByText('Piso 1', { exact: true }).click();
    await choose(page, 'Escola', 'ESTiG');
    await floor.click();
    await expect(options).toHaveText(['Piso 0', 'Piso 1', 'Piso 2']);
    await options.getByText('Piso 2', { exact: true }).click();
    await choose(page, 'Sala ou zona', 'Outro');
    await expect(descriptionField).toHaveValue('');
    await descriptionField.fill('Pátio junto à rampa');
    await button(page, 'Continuar').click();
    await choose(page, 'Categoria', 'Limpeza');
    await page.getByRole('textbox', { name: 'Descrição', exact: true }).fill('O piso está molhado.');
    await button(page, 'Confirmar Ocorrência').click();
    await expect(page.getByText('Bragança · ESTiG · Piso 2 · Outro · Pátio junto à rampa')).toBeVisible();
    await button(page, 'Submeter').click();
    await expect(page.getByRole('heading', { name: 'Ocorrência submetida' })).toBeVisible();
    await nav.getByRole('tab', { name: 'Ocorrências' }).click();
    await page.getByRole('textbox', { name: 'Pesquisar ocorrências' }).fill('pátio junto à rampa');
    await page.getByRole('button', { name: /^Abrir CF-.*Pátio junto à rampa/ }).click();
    await page.reload();
    await expect(page.getByText('Bragança · ESTiG · Piso 2 · Outro · Pátio junto à rampa')).toBeVisible();
});

test('abre o menu de perfil acima do conteúdo e mantém a rolagem da página', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 320, height: 420 });
    await page.goto(`${baseURL}/`);
    await login(page, 'joao@campusfix.test');
    const trigger = home(page);
    const menu = page.getByRole('menu', { name: 'Perfil' });
    const dashboard = page.getByRole('heading', { name: 'As minhas ocorrências' });
    const browse = button(page, 'Ocorrências');
    await expect(trigger).toHaveText('');
    await expect(page.getByRole('link', { name: 'Catálogo de componentes' })).toHaveCount(0);

    const anchor = await trigger.boundingBox();
    const logo = await page.getByRole('img', { name: 'Campus Fix', exact: true }).boundingBox();
    expect(anchor.height).toBeGreaterThanOrEqual(44);
    expect(logo.x).toBeLessThan(24);
    const initial = await dashboard.boundingBox();

    async function openMenuAtAnchor() {
        await trigger.click();
        await expect(menu).toBeInViewport({ ratio: 1 });
        await expect(menu.getByRole('menuitem')).toHaveText(['Minhas ocorrências', 'Alterar Dados', 'Sair']);
        const popup = await menu.boundingBox();
        expect(Math.abs(popup.x + popup.width - anchor.x - anchor.width)).toBeLessThan(2);
        expect(popup.y - anchor.y - anchor.height).toBeGreaterThanOrEqual(0);
        expect(popup.y - anchor.y - anchor.height).toBeLessThan(20);
        return popup;
    }

    const topMenu = await openMenuAtAnchor();
    expect((await dashboard.boundingBox()).y).toBeCloseTo(initial.y, 0);
    await page.touchscreen.tap(topMenu.x - 12, topMenu.y + 12);
    await expect(menu).toBeHidden();
    expect((await dashboard.boundingBox()).y).toBeCloseTo(initial.y, 0);

    await browse.scrollIntoViewIfNeeded();
    const scrolled = await dashboard.boundingBox();
    expect(scrolled.y).toBeLessThan(initial.y - 30);
    expect((await trigger.boundingBox()).y).toBeCloseTo(anchor.y, 0);
    const scrolledMenu = await openMenuAtAnchor();
    expect(scrolledMenu.y).toBeCloseTo(topMenu.y, 0);
    expect((await dashboard.boundingBox()).y).toBeCloseTo(scrolled.y, 0);
    await page.touchscreen.tap(scrolledMenu.x - 12, scrolledMenu.y + 12);
    await expect(menu).toBeHidden();
    expect((await dashboard.boundingBox()).y).toBeCloseTo(scrolled.y, 0);

    await openMenuAtAnchor();
    await menu.getByRole('menuitem', { name: 'Minhas ocorrências' }).click();
    await expect(menu).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Minhas ocorrências' })).toBeVisible();
});

test('a antiga rota do catálogo apresenta o ecrã de URL desconhecido', async ({ page, baseURL }) => {
    const response = await page.goto(`${baseURL}/design-system`);
    expect(response.status()).toBe(404);
    await expect(page.getByText('Unmatched Route', { exact: true })).toBeVisible();
});

test('submete só com fotografia e deteta a remoção do único anexo', async ({ page, baseURL }) => {
    await page.goto(`${baseURL}/`);
    await login(page, 'joao@campusfix.test');
    await button(page, 'Reportar ocorrência sem QR code').click();
    await page.getByRole('radio', { name: 'Bragança' }).click();
    await choose(page, 'Escola', 'ESTiG');
    await choose(page, 'Piso', 'Piso 1');
    await choose(page, 'Sala ou zona', 'Sala 108');
    await button(page, 'Continuar').click();

    const details = page.getByRole('heading', { name: 'Detalhes' });
    const text = page.getByRole('textbox', { name: 'Descrição', exact: true });
    const confirm = button(page, 'Confirmar Ocorrência');
    const missingContent = page.getByText('Adicione uma descrição ou anexe uma fotografia para continuar.', { exact: true });
    await confirm.click();
    await expect(missingContent).toBeVisible();
    await expect(details).toBeVisible();
    await choose(page, 'Categoria', 'Iluminação');
    await text.fill('   ');
    await confirm.click();
    await expect(missingContent).toBeVisible();
    await expect(details).toBeVisible();

    await attachPhoto(page);
    await expect(missingContent).toHaveCount(0);
    await button(page, 'Remover fotografia 1').click();
    await confirm.click();
    await expect(missingContent).toBeVisible();
    await expect(details).toBeVisible();

    await attachPhoto(page);
    await confirm.click();
    await expect(page.getByRole('heading', { name: 'Resumo' })).toBeVisible();
    await expect(page.getByText('Sem descrição')).toBeVisible();
    await expect(page.getByRole('img', { name: 'Anexo 1 para confirmar' })).toBeVisible();
    await expect(page.getByRole('link', { name: /^Editar (localização|detalhes)$/i })).toHaveCount(0);
    await button(page, 'Submeter').click();
    await expect(page.getByRole('heading', { name: 'Ocorrência submetida' })).toBeVisible();
    await button(page, 'Acompanhar a minha ocorrência').click();
    await page.reload();
    await expect(page.getByText('Sem descrição')).toBeVisible();
    await expect(page.getByRole('img', { name: 'Fotografia 1 da ocorrência' })).toBeVisible();
});
