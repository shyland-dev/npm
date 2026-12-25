# Changelog

Formato: [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Versionamento: [SemVer](https://semver.org/lang/pt-BR/).
Pacotes: `@shyland-dev/ui` (este changelog) e `@shyland-dev/utils` (ver a seção `utils` abaixo). O passo a passo de migração, com busca e substituição, está em [docs/design-system/migration-0.0-to-1.0.md](docs/design-system/migration-0.0-to-1.0.md).

## [1.10.0] - 2026-12-25

Só adições retrocompatíveis (minor). Nenhum texto da lib fica mais preso ao inglês. Os padrões não mudam.

### Adicionado

- **`<shy-file-dropzone>`**: `addedText`, `removedText`, `rejectedText` e `formatSize`, funções com os avisos para leitor de tela e o tamanho dos arquivos. `removeLabel` também aceita uma função, para idiomas em que o nome do arquivo não vem no fim.
- **`<shy-table>`**: `previousPageLabel`, `nextPageLabel` e `pageLabel`, com os textos da paginação interna. `selectRowLabel` também aceita uma função, para cada caixa dizer qual é a linha.
- **`<shy-pagination>`**: `pageLabel` também aceita uma função.
- **`provideShySnackbar`**: `dismissLabel` e `undoLabel` também aceitam uma função, que acompanha a troca de idioma sem recarregar a página.

## [1.9.0] - 2026-12-24

Só adições retrocompatíveis (minor).

### Adicionado

- **`<shy-chip-input>`**: campo com vários itens em chips, como os destinatários de um e-mail. Aceita digitar, colar uma lista e escolher sugestões. `parse` valida cada item, e o inválido fica à vista para corrigir. Teclado completo nos chips e avisos para leitor de tela. Tipos `ShyChip` e `ShyChipSuggestion`.
- **`<shy-date-time-picker>`**: calendário de um mês com campo de hora nativo (APG "date grid"), com `min`, `max`, `locale`, `firstDay` e `dateOnly`.

## [1.8.0] - 2026-12-24

Só adições retrocompatíveis (minor).

### Adicionado

- **`<shy-virtual-list>`** e `ng-template[shyVirtualItem]`: lista longa que só mantém no DOM as linhas visíveis, todas com a mesma altura. É um `grid` com teclado completo. A linha ativa, o foco e a rolagem seguem os mesmos itens quando a lista muda. `endReached` serve para carregar mais.
- **`<shy-splitter>`**: dois painéis com uma divisória ajustável por mouse, toque e teclado (APG "window splitter"), na horizontal ou na vertical. `only` mostra um painel só, sem recriar o outro.
- **`CommandPaletteService`**: paleta de comandos em diálogo modal, com busca sem acento, grupos, ícones e atalhos. `listen()` abre com Ctrl+K ou ⌘K.

## [1.7.0] - 2026-12-24

Só adição retrocompatível (minor).

### Adicionado

- **`<shy-app-shell>`**: input `closeLabel`, com o nome acessível do botão que fecha o Drawer da sidebar. Antes era sempre "Close", sem como traduzir. O padrão não muda.

## utils 0.1.2 - 2026-12-22

### Adicionado

- **Licença MIT**: arquivo `LICENSE` e campo `license` no `package.json`. Sem mudança de código.

## [1.6.1] - 2026-12-22

### Adicionado

- **Licença MIT**: arquivo `LICENSE` e campo `license` no `package.json`. O pacote também leva o `THIRD-PARTY-NOTICES.md`, com o aviso dos ícones (Bootstrap Icons, MIT) e da fonte (JetBrains Mono, SIL OFL 1.1).

### Alterado

- **CSS só com longhands.** Todo o SCSS e o CSS da lib e do showcase escrevem cada propriedade por extenso, com propriedades lógicas: 675 shorthands expandidos, incluindo os estilos inline do showcase. A conferência foi regra a regra no CSSOM do Chromium, antes e depois: nenhuma propriedade mudou de valor. A expansão mantém os resets que o shorthand fazia: `background` escreve `background-color` e `background-image`, e `animation`/`transition` escrevem todas as subpropriedades.
- **Tokens de fundo de componente (`--shy-*-bg`) aceitam só cor**, como diz a camada de componente. Antes iam para `background` e um gradiente passava por acaso; agora vão para `background-color`.
- **Mixin `transition()`** gera `transition-property`, `transition-duration` e `transition-timing-function` em listas, no lugar do shorthand. O `shy-menu-item` usa o mixin no lugar de `--shy-transition-colors`, com o mesmo valor.
- **`check:ds`** aceita `0s` (reset das longhands) e `font-family: inherit` (longhand de `font: inherit`).

### Mantido

- `--shy-alert-pad`, `--shy-empty-state-pad`, `--shy-tooltip-padding` e `--shy-accordion-content-pad-y` seguem aceitando dois valores: são API pública, e uma custom property com dois valores não se divide em longhands sem quebrar quem já a usa.

## [1.6.0] - 2026-12-16

Só adições retrocompatíveis (minor).

### Adicionado

- **`<shy-scrollbar>`**: barra de rolagem da página por cima do conteúdo, sem a faixa vazia que a barra nativa reserva ao lado do cabeçalho e do rodapé. Use uma vez, na raiz do app. A rolagem continua nativa; a barra mostra a posição, aceita arrastar e clicar no trilho. Só entra com mouse ou touchpad; no toque e com cores forçadas fica a nativa. Tokens `--shy-scrollbar-*`. Quem não usar o componente não muda nada.

## [1.5.0] - 2026-12-16

Só adições retrocompatíveis (minor).

### Adicionado

- **`<shy-segmented>` e `<shy-segmented-item>`**: seletor segmentado para poucas opções lado a lado, com uma marcada (modo de exibição, filtro, tema). É um `radiogroup` de radios nativos, com a mesma base do `shy-radio-group`: `[(value)]`, `ngModel`/`formControl` e `shy-form-field`. Inputs `size` (`sm`, `md`) e `block`; opção só com ícone usa `label`. Novo tipo `ShySegmentedSize` e tokens `--shy-segmented-*`.

### Alterado

- **`shyTooltip`** também abre quando o foco por teclado entra num controle dentro do host (ex.: o radio do `shy-segmented-item`). Em botões e links nada muda.

## [1.4.0] - 2026-12-12

Compatibilidade com Angular 22 (minor), sem mudança de API.

### Alterado

- **`peerDependencies` aceitam Angular 22**: `@angular/common`, `@angular/core` e `@angular/forms` passam de `^21.2.0` para `^21.2.0 || ^22.0.0`. A lib continua compilada com Angular 21 em modo parcial (declarações com `minVersion` até 17.2), que o linker do Angular 22 aceita. Apps em Angular 21 não mudam nada.
- **Migração**: nada a fazer. Apps em Angular 22 podem remover overrides de peer (`peerDependencyRules`, `overrides` ou `--legacy-peer-deps`) que usavam para instalar a lib.

### Verificação

- Pacote empacotado (`npm pack`) instalado num app novo Angular 22.3 (zoneless, AOT): build de produção sem erros; testes com `TestBed` (Card, Button, Checkbox); no Chromium (imagem do Playwright 1.66), toast, Dialog e Checkbox com `ngModel` funcionando, tokens CSS e tema escuro aplicados, sem erros no console.

## utils 0.1.1 - 2026-12-12

- **`peerDependencies` aceitam Angular 22** (`^21.2.0 || ^22.0.0`), sem mudança de API. Verificado num app Angular 22.3: `injectShyPlatform`, `injectShyMediaQuery`, `provideShyLogger`/`injectShyLogger` e guards.

## [1.3.1] - 2026-11-17

Correção (patch), sem mudança de API.

### Corrigido

- **Dialog modal fora do centro com reset global do app**: um reset `* { margin: 0 }` (ou `dialog { margin: 0 }`) carregado depois do CSS da lib anulava o `margin: auto` que centraliza o `<dialog>` modal, e o diálogo ia para o canto superior esquerdo. Causa: em `styles/overlay.css` a regra `:where(.shy-overlay-pane[data-modal]:not([data-anchored]))` tinha especificidade 0, igual à do reset, e quem vem depois vence. Agora a regra é `.shy-overlay-pane:where([data-modal]:not([data-anchored]))` (especificidade 0,1,0, sem `!important`) e declara `position: fixed; inset: 0; margin: auto; inline-size/block-size: fit-content` com `max-inline-size`/`max-block-size` limitados à viewport (`--shy-dynamic-width/height`). Os modos sheet, `auto` em portrait, Drawer e painéis ancorados seguem como antes (suas regras têm especificidade maior ou não casam).
- **Migração**: nada a fazer. Se o app tinha um contorno local (`dialog { margin: auto }` no `styles.scss`), pode remover.

### Verificação

- Novo `npm run test:dialog-layout` (`scripts/test-dialog-centering.mjs`, Chromium): injeta `* { margin: 0; padding: 0 }` depois do CSS da lib e confere o centro em x e y em 360×640 e 1366×768 (Dialog sm/md/lg/center/auto), além de sheet e Drawer não centralizados. Sem a correção, os casos com reset falham (diálogo em 0,0).

## [1.3.0] - 2026-10-26

Só adições retrocompatíveis (minor), todas opt-in exceto o swipe: nenhuma API existente mudou de assinatura nem de comportamento padrão, exceto o swipe do toast, que passa a existir por padrão em toque e caneta (desligue com `swipeToDismiss: false`).

### Adicionado

- **Swipe para fechar toast** (`swipeToDismiss`, padrão `true`; opção por toast e em `provideShySnackbar`): em toque e caneta, arrastar o toast para o lado além de 40% da largura (ou num flick) fecha com `'dismiss'`. O mouse não arrasta. O timer pausa durante o arrasto, o X continua como alternativa sem gesto (WCAG 2.5.1 e 2.5.7) e o scroll vertical segue nativo (`touch-action: pan-y`). Com reduced motion não há animação de volta.
- **Safe areas**: tokens `--shy-safe-area-top|end|bottom|start` (`env(safe-area-inset-*)`, fallback 0), aplicados em toasts, Drawer, folha do Dialog e header/footer do `<shy-app-shell>`. Exigem `viewport-fit=cover` no meta viewport; sem ele o visual é idêntico ao da 1.2.
- **`SnackbarService.undo(message, { label, duration })`**: resolve `'undo' | 'commit'`. Novo tipo `ShySnackbarUndoResult` e `undoLabel` (padrão "Undo") em `provideShySnackbar`.
- **`ShySnackbarRef.update({ message, intent, action, loading, duration })`**, opção `id` (um `show()` com o mesmo `id` atualiza o toast aberto) e `loading` (spinner no lugar do ícone).
- **`SnackbarService.promise(p, { loading, success, error })`**: um toast que vira sucesso ou erro e devolve a própria `Promise`.
- **`focusHotkey`** em `provideShySnackbar` (ex.: `'Alt+T'`, desligado por padrão): foca a ação (ou o X) do toast mais recente; `Esc` fecha o toast e devolve o foco.
- **Drawer**: `DrawerService.open(c, { dragToClose, showHandle })`. Arrastar o cabeçalho (ou o handle, um `<button>` com o nome de `closeLabel`) em direção à borda fecha o painel em toque e caneta; o X, o Esc e o clique no fundo seguem como alternativa. Ambos `false` por padrão.
- **Dialog como folha**: `DialogService.open(c, { presentation: 'center' | 'sheet' | 'auto' })`. `auto` vira folha na base em `@media (orientation: portrait)`. Novo tipo `ShyDialogPresentation` e tipo `ShyDialogBaseConfig` (o `ShyDialogConfig` agora é essa base mais `presentation`).
- Showcase: demos de swipe, undo, `promise()`, drag do Drawer e folha do Dialog.

- **Haptics (opt-in)**: `provideShySnackbar({ haptics: true })` vibra 10 ms quando a pessoa fecha um toast (swipe, X ou ação; não no fechamento por tempo) e `DrawerService.open(c, { haptics: true })` vibra quando o arrasto fecha o painel. Usa a Vibration API: sem efeito no Safari/iOS e no desktop, e não vibra com reduced motion nem antes da primeira interação. Desligado por padrão.
- **Área de toque de 44 px** em ponteiro grosso (`pointer: coarse`) para o `IconButton`, o X e a ação do toast e o handle do Drawer: token `--shy-size-touch-target` e mixin SCSS `touch-target` (um `::after` invisível; o layout não muda).
- **`delayedFlag(source, { delay, minDuration })`** (exportado de `@shyland-dev/ui`): signal de loading sem flicker (liga após 200 ms e fica ligado ao menos 400 ms); use no `shy-skeleton` e no `aria-busy`.
- Showcase: cookbook de **feedback otimista** com `undo()` e demo do `delayedFlag` na página do skeleton.

### Verificação

- Verificado no Chromium com toque emulado (390×844): swipe curto volta, longo fecha o toast; arrasto do cabeçalho do Drawer `bottom` fecha; `presentation: 'auto'` em portrait cola o Dialog na base. **Não verificado:** aparelho real (iOS Safari, Android Chrome), safe area com notch, leitor de tela.

## utils 0.1.0 - 2026-10-26

Minor (0.x): API nova, sem remoção; `DebugService` fica `@deprecated` e continua funcionando.

### Adicionado

- **Logger**: `createShyLogger(namespace, config?)`, `injectShyLogger`, `provideShyLogger`, `SHY_LOGGER_CONFIG`. Níveis `debug/info/warn/error`, `group`, `time`, `table`, `assert`, `trace`, cor por namespace, filtro por namespace (config ou `localStorage.shyLog`, com `*` e `-`) e sink trocável. Só escreve em dev mode.
- **Dev**: `shyInvariant`, `shyDevOnly`, `shyDeprecated` (uma vez por nome), `shyMeasure`, `resetShyDeprecations`.
- **Injeção/plataforma**: `assertShyInjectionContext`, `onShyDestroy`, `injectShyPlatform`.
- **Signals/storage**: `shyStorage` (JSON, local/session, validate, sync entre abas, SSR-safe), `injectShyMediaQuery`, `shyDebounced`.
- **Guards**: `shyIsDefined`, `shyIsString`, `shyIsRecord`, `shyAssertNever`.
- **Entry point `@shyland-dev/utils/testing`**: `createShyMemorySink`, `provideShyPlatform`.
- `npm run check:pkg`: valida `ui` e `utils` buildados com publint (`--strict`) e are-the-types-wrong (perfil esm-only) via `npx` com versões fixas, sem virar dependência. Roda no workflow de publish antes de publicar; os dois pacotes passam.
- Testes com vitest (34) e `npm test` agora roda `ui` e `utils`.

### Depreciado

- `DebugService`: use `createShyLogger('MeuComponente')`. Busca/substituição: `this.debug.log(this, x)` por `this.log.debug(x)` com `private readonly log = createShyLogger('MeuComponente')`. Formato novo: `[shy:MeuComponente] ...` (antes `[debug] @Componente#metodo`).

### Corrigido

- README da utils: requisitos (Angular 21.2+, não 17+) e exemplo de uso (o service é `root`, não precisa de `providers`).

### Alterado: código de dev fora do bundle de produção

Autorizado pelo dono em 2026-10-26. As funções de `logger/` e `dev/` usam guard literal de `ngDevMode` (`typeof ngDevMode === 'undefined' || ngDevMode`) em vez de `isDevMode()`. Medido com `ng build showcase -c production`: o logger (strings `[shy:`, `%c[`, filtro `shyLog`) não aparece mais no bundle; em produção `createShyLogger` devolve um logger vazio. Comportamento em dev inalterado. Continua sem nenhum recurso para logar em produção. O `DebugService` (depreciado) mantém `isDevMode()`. Como `ngDevMode` não é API pública documentada, o novo `check-utils-bundle` (parte do `npm run check:ds`) builda um app mínimo em produção e em desenvolvimento e falha se algum marcador de dev sobrar no bundle de produção ou faltar no de desenvolvimento.

## utils 0.0.7 - 2026-10-25

### Corrigido

- `@shyland-dev/utils` foi republicado como 0.0.7, sem mudanças de código. A 0.0.6 saiu do registry do npm em 2026-10-21 e a versão não pode ser reutilizada.

## [1.2.0] - 2026-10-25

### Alterado

- **`<shy-app-shell>`**: a sidebar agora vira Drawer por `@media (orientation: portrait)` (antes, por `max-width` abaixo do breakpoint `md`, 840 px). Em landscape fica inline em qualquer largura. A lib não usa mais media query de largura. Trade-off aceito: em zoom 400% (WCAG 1.4.10 Reflow) e em celular landscape a sidebar fica inline.
- `up()` / `down()` continuam exportados em `@shyland-dev/ui/styles`, mas a lib não os usa; prefira `landscape` / `portrait` e layouts intrínsecos.

## [1.1.1] - 2026-10-25

### Corrigido

- **Bundle**: `provideShyIcons(iconX)` com `import { iconX } from '@shyland-dev/ui/icons'` (o uso recomendado) ainda trazia o catálogo inteiro (~2.079 ícones, chunk de 2,5 MB) para o bundle inicial. Duas causas, medidas num app Angular 21 com `@angular/build:application` e o pacote buildado: (1) o `import()` do `IconRegistry` apontava para o mesmo módulo que o app importa estaticamente, e o bundler não separa um módulo em dois chunks; (2) `ICONS` era um objeto com `iconX.svg` (acesso a propriedade), que o esbuild não considera livre de efeito colateral e por isso não removia. Agora o `import()` usa o entry interno `@shyland-dev/ui/icons/catalog` (cópia independente de `ICONS`) e `ICONS` em `/icons` é `/* @__PURE__ */`. Num app com `provideShyIcons(iconCameraVideo)`: bundle inicial de 2,6 MB (256 kB transferidos) para ~143 kB (~43 kB transferidos); o catálogo segue como chunk lazy.
- API pública inalterada: `provideShyIcons`, `iconX`, `ICONS` (em `@shyland-dev/ui/icons`), `<shy-icon>`, fallback `question-circle` e variantes `-fill`.

### Alterado

- `check-icon-bundle` agora builda o cenário recomendado (`provideShyIcons` + import estático de `/icons`), que era o caso não coberto.
- O pacote ganha o entry point `@shyland-dev/ui/icons/catalog` (uso interno, não faça import dele no app); o tarball cresce ~2,4 MB descompactado por causa da cópia do catálogo.

## [1.1.0] - 2026-10-25

### Corrigido

- **Bundle**: o catálogo de ~2000 ícones (≈2,5 MB bruto) entrava no bundle inicial de qualquer app que usasse `<shy-icon>` (inclusive via app-shell, alert, empty-state...). Num app mínimo o bundle inicial passou de 2,54 MB (248 kB transferidos) para ~142 kB (~43 kB transferidos).
- `<shy-app-shell>` sem conteúdo em `slot="sidebar"` não reserva mais a coluna da sidebar (o `main` ficava espremido) e não mostra mais o botão de menu que abria um Drawer vazio, em `auto`, `drawer` e `inline`. Dispensa o contorno `--shy-app-shell-sidebar-width: 0` e o `sidebarMode="inline"` só para esconder o menu.

### Adicionado

- Subpath `@shyland-dev/ui/icons`: um export tree-shakeable por ícone (`iconHouse`, `iconCameraVideo`, `icon0Circle`...), o tipo `ShyIcon` e o catálogo completo `ICONS`.
- `provideShyIcons(...icons)` e `IconRegistry`: registro explícito de ícones. Os 19 ícones usados pelos componentes da lib (e o fallback `question-circle`) já vêm registrados.
- Nome não registrado (inclusive dinâmico) continua funcionando: carrega o catálogo sob demanda num chunk lazy (com `PendingTasks` para SSR) e avisa no console em dev. A API de `<shy-icon>` não mudou.
- `npm run check:ds` ganhou `check-icon-bundle`: builda um app mínimo e falha se o bundle inicial passar de 200 kB ou se o catálogo voltar para ele.

### Alterado

- **`ICONS` saiu da raiz**: use `import { ICONS } from '@shyland-dev/ui/icons'` (erro de compilação, não silencioso). Ele continua sendo o catálogo inteiro: importá-lo estaticamente traz tudo para o bundle. Estritamente é uma remoção de export (semver major); se preferir não tratar assim, é a única quebra desta versão.

## [1.0.0] - 2026-10-21

Reformulação completa do Design System. **Breaking**: sem alias e sem API `@deprecated`.

### Removido (breaking)

- Nomes sem prefixo: `--responsive-unit`, `$responsive-unit`, `--dynamic-*`, `$dynamic-*` e todas as `$color-*` (`_variables.scss` foi apagado). Tudo agora é `--shy-*` / `ru()`.
- Tokens de componente em camelCase (`--shySelectBackground`, `--shySnackbarWidth`...): viraram `--shy-<componente>-*` em kebab-case.
- Fonte Inter: só JetBrains Mono (woff2, subset latin, licença OFL incluída).
- Select antigo: `selectOptions`, `selectedOption`, `onSelectionChange`, `SelectOption`, `SelectionChangeEvent`.
- Snackbar antigo: `<shy-snackbar>` (`SnackbarComponent`), `SnackbarService.show({ element, ... })`, `SnackbarShowOptions`.

### Alterado (breaking)

- Os tokens vêm do CSS: adicione `@shyland-dev/ui/styles/index.css` em `angular.json > styles`. `@use '@shyland-dev/ui/styles'` passa a dar só funções e mixins (`ru()`, `z()`, `up()`...).
- Toda unidade de comprimento é `calc(var(--shy-responsive-unit) * N)` (SCSS: `ru(N)`; TypeScript: `ru(n)`): sem `px`, `rem`, `em`, `vw`, `vh`.
- Tema escuro é o padrão; claro e sistema por `ThemeService`/`<shy-theme-toggle>` (`data-theme`).
- `shy-select` ganhou `options`, `[(value)]`, `multiple`, `compareWith`, CVA, painel no `OverlayService` e ARIA de combobox/listbox; o painel e os toasts leem tokens de `:root`.
- `SnackbarService.show(texto, opções)` devolve `ShySnackbarRef` e ganhou fila, `intent`, `action`, pausa por foco/hover e `provideShySnackbar()`.
- `shy-icon` é decorativo por padrão (`name`, `label`); ícone inexistente vira `question-circle`.

### Adicionado

- **Fundações**: tokens em 3 camadas (primitivo, semântico, componente), temas claro/escuro, motion com `prefers-reduced-motion`, camadas de z-index, `forced-colors`, fontes self-hosted, `ru()`.
- **Onda 1**: Button, IconButton, Spinner, Skeleton, Progress, Input/Textarea, FormField, Checkbox, Switch, Radio, Badge, Divider, Card, Alert.
- **Onda 2**: `OverlayService`, Dialog/Drawer (+ serviços), Popover, Menu, Tooltip, Select, Snackbar.
- **Onda 3**: Tabs, Accordion, Breadcrumb, Pagination, Avatar, EmptyState, List, Table (ordenação e seleção opcionais), Combobox, Slider, FileDropzone, Stepper, AppShell.
- Acessibilidade WCAG 2.2 AA: contraste verificado (`check-contrast`), teclado conforme APG, `aria-*`, foco visível, `prefers-reduced-motion`, `forced-colors`, RTL.
- Qualidade: `npm run check:ds` (unidades, calibração, tokens, contraste, literais, fontes, tamanho), 288 testes (vitest), `scripts/audit-showcase.mjs` (auditoria no Chromium).
- Showcase com uma página por componente e por fundação.

### Segurança

- Zero dependências de runtime (só peers do Angular). `npm audit` aponta apenas ferramentas de desenvolvimento (Angular CLI/Vite); nada vem da lib.

## [0.0.17] e anteriores

Versões pré-reformulação (`Select`, `Snackbar`, `Icon` e utilitários SCSS). Sem changelog.
