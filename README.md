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
| `/reportar` | `src/app/(utilizador)/reportar.tsx` | Utilizador comum | Ponto de entrada para o formulário do Módulo 1. |
| `/ocorrencias` | `src/app/(utilizador)/ocorrencias/index.tsx` | Utilizador comum | Lista geral de ocorrências. |
| `/ocorrencias/[id]` | `src/app/(utilizador)/ocorrencias/[id].tsx` | Utilizador comum | Detalhe de uma ocorrência da lista geral. |
| `/minhas-ocorrencias` | `src/app/(utilizador)/minhas-ocorrencias/index.tsx` | Utilizador comum | Lista de ocorrências submetidas pela conta atual. |
| `/minhas-ocorrencias/[id]` | `src/app/(utilizador)/minhas-ocorrencias/[id].tsx` | Autor da ocorrência | Detalhes e histórico de uma ocorrência própria. |
| `/servicos` | `src/app/servicos/index.tsx` | Técnico | Fila de trabalho do serviço autenticado. |
| `/servicos/[id]` | `src/app/servicos/[id].tsx` | Técnico do serviço responsável | Detalhe, atualização de estado e registo de resolução. |

`[id]` recebe um identificador como `CF-001`. O grupo `(utilizador)` organiza os ecrãs protegidos e fica fora do caminho da URL. Os ficheiros `_layout.tsx` definem os navegadores e as regras de acesso. O Expo Router também gera a rota auxiliar `/_sitemap` e o ecrã para URLs desconhecidas.

**Atualização obrigatória:** ao adicionar, renomear ou remover um ecrã, atualize esta tabela no mesmo commit. Registe a rota, o ficheiro, o perfil autorizado e a finalidade. Confira também os links de navegação e a proteção de acesso. O comando `npx expo start` regenera os tipos de rotas.

## Demonstração do Módulo 4

As quatro contas de demonstração usam inicialmente a palavra-passe `CampusFix2026`. Para atribuir uma palavra-passe diferente, altere o campo `password` da conta pretendida em [`src/data/demo.ts`](src/data/demo.ts). A alteração aplica-se ao próximo login dessa conta. Termine a sessão para testar a nova palavra-passe.

| Email | Perfil | Acesso |
|---|---|---|
| `joao@campusfix.test` | Utilizador comum | Consultas gerais e ocorrências do João |
| `ines@campusfix.test` | Utilizador comum | Consultas gerais e ocorrências da Inês |
| `manutencao@campusfix.test` | Técnico | Limpeza, Infraestruturas, Iluminação e Climatização |
| `tecnologia@campusfix.test` | Técnico | Informática e Multimédia |

1. Entre como técnico de Manutenção e abra a ocorrência `CF-001` na fila. Pode combinar os filtros de estado, categoria e antiguidade.
2. Selecione **Resolvida**, preencha o resumo técnico e guarde. O histórico apresenta a hora de conclusão e o nome do técnico.
3. Termine sessão, entre como João e abra `CF-001` em **Consultar ocorrências** ou **Minhas ocorrências**. O estado atualizado aparece nas duas listas e nos detalhes. Em **Minhas ocorrências**, o histórico também apresenta o resumo técnico.
4. Feche e volte a abrir a app para confirmar que a sessão e a alteração continuam disponíveis.

O AsyncStorage guarda a sessão e as ocorrências na instalação local ou no perfil do navegador. Terminar sessão só remove a sessão. A sincronização acontece entre ecrãs, contas e separadores abertos na mesma origem web. Ao recarregar um separador, a app restaura a última sessão guardada nesse navegador. Cada dispositivo ou perfil de navegador tem os seus próprios dados de demonstração.

### Integração com os outros módulos

- **Módulo 1**: a rota `/reportar` é o ponto de entrada para o formulário. O formulário chama `campusStore.createOccurrence({ category, description, location, photoUris })` de `@/data/useCampus`. O armazenamento atribui o ID, o autor, a data e o estado inicial `submetida`. A categoria determina a fila que recebe a ocorrência.
- **Módulos 2 e 3**: `useCampus()` fornece a sessão e as ocorrências disponíveis. A lista geral usa `occurrences` e a lista pessoal filtra por `reporterId === user.id`. `occurrence.history` contém as alterações e os resumos técnicos. Os ecrãs atuais demonstram a leitura destes dados.
- **RF09**: a equipa responsável pode deixar uma nota no estado atual ou ao mudar o estado. A resolução continua a exigir um resumo técnico. O histórico pessoal apresenta as alterações e notas, da mais recente à mais antiga.
- **RF10**: o servidor partilhado guarda a atualização e os envios na mesma transação. As notificações são enviadas aos dispositivos que o autor registou, com tentativas de reenvio e verificação dos recibos do Expo.

### Usar o servidor partilhado e as notificações push

O modo local de demonstração funciona sem servidor. Para partilhar ocorrências entre dispositivos, execute `npm run server` num ambiente com Node.js 22.13 ou superior e defina `EXPO_PUBLIC_CAMPUS_API_URL` no app com o endereço dessa API. Na web local, pode usar `http://localhost:3000`. Use o mesmo endereço acessível por HTTPS em todos os dispositivos numa instalação partilhada.

O servidor usa uma base SQLite, por omissão em `.expo/campus.sqlite`. Pode configurar `CAMPUS_FIX_DATABASE` para apontar para um volume persistente, `CAMPUS_FIX_HOST` e `CAMPUS_FIX_PORT` para o endereço de escuta, e `CAMPUS_FIX_ACCOUNT_PASSWORDS` para substituir as palavras-passe de demonstração no servidor. Esse último valor é um objeto JSON com uma palavra-passe por ID de conta. Defina-o antes de disponibilizar a API em rede. A sessão e as ocorrências do modo local permanecem na respetiva instalação.

Para validar o RF10 num dispositivo físico:

1. Associe o app a um projeto Expo com `npx eas-cli@latest init`. Configure identificadores e credenciais push APNs para iOS ou FCM V1 para Android. No Android, configure também `android.googleServicesFile` no app com o ficheiro Firebase do projeto. Se ativar a segurança adicional do Expo Push Service, defina `EXPO_PUSH_ACCESS_TOKEN` apenas no servidor.
2. Gere e instale uma build nativa com as credenciais e o endereço do servidor. Consulte o [guia de configuração de push do Expo](https://docs.expo.dev/push-notifications/push-notifications-setup/).
3. Na build instalada, inicie sessão como João e, em **Minhas Ocorrências**, escolha **Ativar notificações** e autorize o dispositivo.
4. Num segundo dispositivo ou navegador ligado à mesma API, entre como técnico de Manutenção. Em `CF-001`, altere o estado ou deixe uma nota. No dispositivo do João, toque no aviso para abrir o pedido e ver a atualização no histórico.

A permissão pode ser desativada em **Minhas Ocorrências**. Terminar sessão revoga o registo push dessa sessão. O envio é nativo para Android e iOS. O acesso web usa a mesma API e o mesmo histórico.

Para verificar os tipos do servidor, execute `npx tsc --noEmit -p server/tsconfig.json`.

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
