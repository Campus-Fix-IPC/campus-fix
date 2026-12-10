# Campus Fix

Aplicação móvel para reportar e acompanhar ocorrências de manutenção no campus: problemas em salas, edifícios e equipamentos. A pessoa cria uma ocorrência (com ou sem leitura de QR code), anexa uma foto e acompanha o estado até a resolução.

Projeto desenvolvido na unidade curricular de IPC.

## Stack

- [Expo](https://docs.expo.dev/) SDK 58 + React Native 0.88
- TypeScript (modo `strict`)
- [Expo Router](https://docs.expo.dev/router/introduction/): navegação baseada em arquivos
- `react-native-svg` + `react-native-svg-transformer`: ícones e logótipos em SVG
- Fontes Roboto e Roboto Condensed (`@expo-google-fonts`)

## Como rodar

Pré-requisitos: Node.js 22 ou superior e npm.

```bash
npm install
npx expo start
```

No terminal do Expo:

- `w`: abre no navegador
- `i`: abre no iOS Simulator (macOS com Xcode)
- `a`: abre no emulador Android
- ou leia o QR code com o app **Expo Go** no celular

Se algo estranho acontecer depois de mudar configurações, limpe o cache:

```bash
npx expo start --clear
```

### Outros comandos

```bash
npx tsc --noEmit        # verificação de tipos
npx expo lint           # lint
npx expo install <pkg>  # instalar dependências compatíveis com o SDK
npx expo-doctor         # diagnosticar problemas de configuração
```

> Use sempre `npx expo install` em vez de `npm install` para bibliotecas do app: ele escolhe a versão compatível com o SDK do Expo.

## Estrutura

```
src/
├── app/                # telas (Expo Router): cada arquivo é uma rota
│   ├── _layout.tsx     # layout raiz: carrega as fontes e define o Stack
│   ├── index.tsx       # login e entrada por perfil
│   ├── (utilizador)/   # rotas protegidas dos Módulos 1–3
│   ├── servicos/      # fila e detalhe técnico do Módulo 4
│   └── design-system.tsx # catálogo de componentes
├── components/         # componentes do design system, um por pasta
├── data/               # contas de demonstração e dados locais partilhados
├── screens/            # elementos partilhados entre rotas
├── theme/              # tokens: cores, tipografia, espaçamentos e raios
└── assets/
    ├── icons/          # ícones SVG 24×24 (usam currentColor)
    └── images/         # logótipos e ilustrações
```

Só arquivos de tela vão em `src/app/`. Componentes, hooks e utilitários ficam fora dessa pasta.

O alias `@/` aponta para `src/`:

```ts
import { colors, spacing } from '@/theme';
import { Icon } from '@/components/Icon';
```

## Rotas da aplicação

| Rota | Ficheiro | Acesso | Ecrã |
|---|---|---|---|
| `/` | `src/app/index.tsx` | Público | Login. Uma sessão válida abre o ecrã inicial do perfil. |
| `/design-system` | `src/app/design-system.tsx` | Público | Catálogo de componentes reutilizáveis. |
| `/inicio` | `src/app/(utilizador)/inicio.tsx` | Utilizador comum | Página inicial dos Módulos 1, 2 e 3. |
| `/reportar` | `src/app/(utilizador)/reportar.tsx` | Utilizador comum | Localização manual, detalhes, fotografias, revisão e confirmação. Use `?modo=qr` para começar pelo leitor de QR. |
| `/ocorrencias` | `src/app/(utilizador)/ocorrencias/index.tsx` | Utilizador comum | Pesquisa, filtros e ordenação da lista geral de ocorrências. |
| `/ocorrencias/[id]` | `src/app/(utilizador)/ocorrencias/[id].tsx` | Utilizador comum | Detalhe de uma ocorrência da lista geral. |
| `/minhas-ocorrencias` | `src/app/(utilizador)/minhas-ocorrencias/index.tsx` | Utilizador comum | Lista de ocorrências submetidas pela conta atual. |
| `/minhas-ocorrencias/[id]` | `src/app/(utilizador)/minhas-ocorrencias/[id].tsx` | Autor da ocorrência | Detalhes e histórico de uma ocorrência própria. |
| `/servicos` | `src/app/servicos/index.tsx` | Técnico | Fila de trabalho do serviço autenticado. |
| `/servicos/[id]` | `src/app/servicos/[id].tsx` | Técnico do serviço responsável | Detalhe, atualização de estado e registo de resolução. |

`[id]` recebe um identificador como `CF-001`. O grupo `(utilizador)` organiza os ecrãs protegidos e fica fora do caminho da URL. Os ficheiros `_layout.tsx` definem os navegadores e as regras de acesso. O Expo Router também gera a rota auxiliar `/_sitemap` e o ecrã para URLs desconhecidas.

**Atualização obrigatória:** ao adicionar, renomear ou remover um ecrã, atualize esta tabela no mesmo commit. Registe a rota, o ficheiro, o perfil autorizado e a finalidade. Confira também os links de navegação e a proteção de acesso. O comando `npx expo start` regenera os tipos de rotas.

## Demonstração dos quatro módulos

As quatro contas de demonstração usam inicialmente a palavra-passe `CampusFix2026`. Para atribuir uma palavra-passe diferente, altere o campo `password` da conta pretendida em [`src/data/demo.ts`](src/data/demo.ts). A alteração aplica-se ao próximo login dessa conta. Termine a sessão para testar a nova palavra-passe.

| Email | Perfil | Acesso |
|---|---|---|
| `joao@campusfix.test` | Utilizador comum | Consultas gerais e ocorrências do João |
| `ines@campusfix.test` | Utilizador comum | Consultas gerais e ocorrências da Inês |
| `manutencao@campusfix.test` | Técnico | Limpeza, Infraestruturas, Iluminação e Climatização |
| `tecnologia@campusfix.test` | Técnico | Informática e Multimédia |

1. Entre como João e use **Reportar ocorrência sem QR code** na página inicial. Selecione escola, piso e sala, escolha **Iluminação**, descreva o problema e anexe fotografias se quiser. Reveja os dados, confirme e anote o identificador gerado.
2. Entre como técnico de Manutenção e procure o identificador na fila. Pode combinar os filtros de estado, categoria e antiguidade. Use **Manter estado atual** para deixar uma nota, ou selecione **Resolvida** e guarde um resumo técnico. O fecho regista a hora e o responsável.
3. Volte à conta do João. Em **Acompanhar ocorrência**, procure pelo identificador para verificar o estado e os anexos. Em **Minhas ocorrências**, abra o histórico para ver as mudanças, as notas e o resumo técnico.

A localização por QR usa o mesmo catálogo de demonstração da seleção manual. Para testar, gere um QR com o conteúdo `campusfix://localizacao/estig/1/106` e leia-o no próprio app. O código preenche ESTiG, Piso 1 e Sala 106, que podem ser revistos antes de continuar. Na web, a câmara requer HTTPS ou localhost. A seleção manual continua disponível se a câmara estiver indisponível.

O AsyncStorage guarda a sessão e as ocorrências na instalação local ou no perfil do navegador. Terminar sessão só remove a sessão. A sincronização acontece entre ecrãs, contas e separadores abertos na mesma origem web. Ao recarregar um separador, a app restaura a última sessão guardada nesse navegador. Cada dispositivo ou perfil de navegador tem os seus próprios dados de demonstração.

### Integração com os outros módulos

- **Módulo 1**: o formulário chama `campusStore.createOccurrence({ category, description, location, photoUris })` de `@/data/useCampus`. O armazenamento atribui o ID, o autor, a data e o estado inicial `submetida`. A categoria determina a fila que recebe a ocorrência. As fotografias são comprimidas em JPEG. No app nativo ficam no diretório de documentos da instalação. Na web fazem parte dos dados locais do navegador.
- **Módulos 2 e 3**: `useCampus()` fornece a sessão e as ocorrências disponíveis. A lista geral usa `occurrences` e a lista pessoal filtra por `reporterId === user.id`. `occurrence.history` contém as mudanças de estado, as notas dos serviços e os resumos técnicos.
- **RF10**: `campusStore.subscribeToOccurrenceUpdates(listener)` anuncia a atualização após a gravação. Para ouvir apenas mudanças de estado, use `campusStore.subscribeToStatusChanges(listener)`. No modo partilhado, o servidor guarda cada mudança de estado ou nota na fila de push para os dispositivos registados pelo autor.

### Notificações push (RF10)

A demonstração com cache local é o modo predefinido do GitHub Pages e do APK de CI. Para partilhar ocorrências entre dispositivos e enviar notificações nativas, a equipa pode executar a API opcional com `npm run server`. Uma única instância Node guarda as ocorrências, as sessões e a fila de envio num ficheiro JSON. O caminho predefinido é `.expo/campus-state.json` e pode ser alterado em `CAMPUS_FIX_STATE_FILE`. Numa instalação partilhada, use um volume persistente para o ficheiro.

| Configuração | Onde definir | Finalidade |
|---|---|---|
| `EXPO_PUBLIC_CAMPUS_API_URL` | Ambiente do build ou Metro | Endereço da API. Para dispositivos físicos, use um endereço HTTPS acessível pelos dispositivos. |
| `CAMPUS_FIX_EAS_PROJECT_ID` | Ambiente do build nativo | ID do projeto Expo. |
| `CAMPUS_FIX_GOOGLE_SERVICES_FILE` | Ambiente do build Android | Caminho para o `google-services.json` da app Android `pt.campusfix.demo`. Configure também as credenciais FCM v1 no projeto Expo. |
| `CAMPUS_FIX_ACCOUNT_PASSWORDS` | Servidor | Objeto JSON com uma palavra-passe própria por ID de conta de `src/data/demo.ts`. Antes de permitir acesso pela rede, defina as quatro palavras-passe e proteja a API com HTTPS. |
| `EXPO_PUSH_ACCESS_TOKEN` | Servidor | Necessário se a segurança adicional estiver ativa no Expo Push Service. |

A API escuta por predefinição em `127.0.0.1:3000`. Use `CAMPUS_FIX_HOST` e `CAMPUS_FIX_PORT` para alterar o endereço de escuta. As credenciais FCM/APNs e o token de envio pertencem ao ambiente que os utiliza e devem ficar fora do Git. O projeto Expo e as credenciais Android/iOS seguem os passos da [documentação de push do Expo](https://docs.expo.dev/push-notifications/push-notifications-setup/).

Na build nativa configurada, entre como utilizador comum, abra **Minhas ocorrências**, toque em **Ativar notificações** e autorize no dispositivo. Uma mudança guardada pelo técnico cria uma notificação para o autor. Ao tocar nela, o app abre a ocorrência. A API entrega as mudanças no ecrã da própria conta em uso, e outras sessões ligadas consultam as atualizações a cada cinco segundos enquanto o app estiver aberto.

`npm run test:server` valida a fila e os recibos com respostas simuladas do Expo. A confirmação de entrega num dispositivo físico depende de uma build com as credenciais da equipa.

### Tempo de reporte (RNF04)

O teste web **reporta, pesquisa, acompanha e resolve a mesma ocorrência** cronometra desde o início do reporte manual até à confirmação. Ele percorre a seleção da localização, a categoria, a descrição, o anexo de uma fotografia e a revisão. O teste falha se o tempo for igual ou superior a 60 segundos. A medição usa interações automatizadas no Chromium.

## CI/CD

Em PRs para `main`, o workflow **Campus Fix CI/CD** executa lint, TypeScript, testes do servidor e testes web no Chromium. Depois das verificações, o APK para teste fica em **Actions → Artifacts** com o nome `campus-fix-android-pr-<PR>-vX.Y.Z.apk`.

Quando o código entra na `main` do repositório oficial, o workflow publica a web no GitHub Pages e compila o APK do commit final. Quando o APK passa na verificação de assinatura, versão e conteúdo, ele é anexado à release **Campus Fix vX.Y.Z** como `campus-fix-android-vX.Y.Z.apk`. [Última release Android](https://github.com/Campus-Fix-IPC/campus-fix/releases/latest)

A numeração parte de `expo.version` em `app.json`. O CI acrescenta ao patch o número da execução menos um e usa o número da execução como `versionCode` no Android. Por exemplo, com a base `1.0.0`, a execução 3 gera a versão `1.0.2`. PRs também geram números de execução, por isso podem existir saltos entre releases públicas.

Para a primeira publicação, selecione **GitHub Actions** em **Settings → Pages → Build and deployment → Source** no repositório que vai hospedar a app. O build web usa `/<nome-do-repositório>` como caminho base. O `404.html` permite ao Expo Router carregar rotas internas abertas diretamente. Para testar a publicação antecipadamente numa fork, defina a variável de Actions `CAMPUS_FIX_PREVIEW_BRANCH` com o nome da branch de integração.

O APK é criado com Expo Prebuild e Gradle e inclui o JavaScript para executar sem Metro. Usa a assinatura de demonstração do template Expo. Uma distribuição oficial exigirá a assinatura do projeto.

Para repetir as verificações web localmente:

```bash
npm ci
npm run test:server
npx playwright install chromium
npm run build:web
npm run test:e2e
```

## Design system

Os componentes seguem o arquivo do Figma [Campus Fix](https://www.figma.com/design/2YfjPZzyriNGH3EsJvKHIq/Campus-Fix), na página **Design System**.

### Tokens (`src/theme`)

| Arquivo | Conteúdo |
|---|---|
| `colors.ts` | marca (`#8b1a2e`), texto, superfícies, bordas e cores de estado (pendente, em resolução, concluído, erro) |
| `typography.ts` | estilos de texto: `pageTitle`, `sectionTitle`, `body`, `button`, `label`, `overline`… |
| `spacing.ts` | espaçamentos `xs` (4) a `4xl` (64) e raios `sm`, `md`, `lg`, `full` |

Use sempre os tokens em vez de valores fixos:

```tsx
<View style={{ padding: spacing.l, backgroundColor: colors.surface.subtle, borderRadius: radius.md }}>
    <Text style={[typography.body, { color: colors.text.primary }]}>Olá</Text>
</View>
```

### Ícones

Ícones exportados do Figma, disponíveis pelo componente `Icon` (a lista completa está em `iconNames`):

```tsx
<Icon name="search" />
<Icon name="pending" size={20} color={colors.status.pending} />
```

Para adicionar um ícone novo: exporte-o do Figma como SVG para `src/assets/icons/`, troque a cor do traço por `currentColor` e registre-o em `src/components/Icon/Icon.tsx`.

### Componentes

Cada componente fica em `src/components/<Nome>/` e pode ser importado de `@/components`:

```tsx
import { Button, StatusBadge, TextField } from '@/components';
```

Abra **Catálogo de componentes** no ecrã de login, na página inicial do utilizador ou na fila de trabalho. Na web, também é possível abrir diretamente `/design-system`.

**Botões e ações**

| Componente | Para quê | Props principais |
|---|---|---|
| `Button` | botão primário ou secundário | `title`, `variant` (`primary` \| `secondary`), `size` (`sm` \| `md` \| `lg` \| `xl`), `icon`, `disabled` |
| `ArrowButton` | botão mobile com rótulo à esquerda e seta à direita | `title`, `variant`, `icon` |
| `ActionTile` | blocos grandes da página inicial (reportar / ler QR code) | `variant` (`report` \| `qr-code`), `size` |
| `ActionCard` | cartão "Acompanhar ocorrência" | `title`, `icon` |
| `TextLink` | link de texto ("Esqueci a palavra-passe") | `title`, `onPress` |
| `BackButton` | seta de voltar (mobile) | `onPress` |
| `IconButton` | fechar modal, lanterna, alternar câmara | `icon`, `variant` (`outline` \| `subtle`), `selected` |
| `IconToggle` | botão de ícone que liga/desliga (ex.: filtro) | `icon`, `active` |
| `UploadButton` | anexar foto | `variant` (`full` \| `compact`), `label` |

**Estado e dados**

| Componente | Para quê | Props principais |
|---|---|---|
| `StatusBadge` | etiqueta de estado da ocorrência | `status` (`pending` \| `in-progress` \| `done` \| `error`) |
| `StatCard` | cartão de estatística | `label`, `value`, `caption`, `variant` |
| `SummaryCard` | resumo dos dados da ocorrência | `items`, `title` |
| `ResultSymbol` | símbolo de sucesso/cancelamento | `variant` (`confirmation` \| `cancellation`) |
| `StarRating` | avaliação de 1 a 5 estrelas | `value`, `onChange`, `size` |

**Formulários**

| Componente | Para quê | Props principais |
|---|---|---|
| `TextField` | campo de texto, palavra-passe ou área de texto | `value`, `onChangeText`, `label`, `variant` (`text` \| `password` \| `textarea`), `error`, `helperText` |
| `FieldLabel` | rótulo de campo | `children` |
| `Select` | lista suspensa (escola, categoria, piso, sala) | `options`, `value`, `onChange`, `label` |
| `SelectOption` | item de lista selecionável | `label`, `selected`, `onPress` |
| `LanguageSwitch` | seletor PT \| EN | `value`, `onChange` |

**Navegação e estrutura**

| Componente | Para quê | Props principais |
|---|---|---|
| `AppHeader` | cabeçalho mobile | `variant` (`logo` \| `logo-logout` \| `back-logo` \| `back-title`), `title`, `onBack`, `onLogout` |
| `BottomTabBar` | barra de abas inferior (Pesquisa, Início, Reportar) | `active`, `onChange` |
| `LanguageFooter` | rodapé com botão de idioma | `open`, `onOpenChange`, `language`, `onChangeLanguage` |
| `TopNav` | menu do topo (web) | `active`, `onChange`, `items`, `language`, `onChangeLanguage` |
| `ConfirmModal` | modal de confirmação (`ConfirmDialog` é só o cartão) | `visible`, `title`, `message`, `onConfirm`, `onCancel` |
| `QrFrame` | moldura do leitor de QR code | `size`, `children` (pré-visualização da câmara) |
| `Logo` | logótipo | `variant` (`full` \| `campus-fix` \| `campus-fix-shadow`), `width` ou `height` |

Os componentes são controlados: o estado (valor selecionado, aba ativa, modal aberto) fica na tela que os usa, e eles só avisam mudanças pelos callbacks (`onChange`, `onPress`…).

## Registo de implementação

O registo de 7 de dezembro de 2026 reúne o escopo do Módulo 4, os ficheiros alterados, os comandos de verificação e o roteiro de demonstração. [Módulo 4 — Gestão pelos Serviços Responsáveis](docs/2026-12-07-modulo-4.md)

## Convenções

- **Commits**: [Conventional Commits](https://www.conventionalcommits.org/pt-br/), por exemplo `feat: adiciona componente Button`, `fix: corrige cor do badge`, `chore: atualiza dependências`, `docs: atualiza README`.
- **Código**: 4 espaços, aspas simples, `StyleSheet.create`, exports nomeados.
- **Textos da interface**: em português, como no Figma.
