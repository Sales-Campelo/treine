# Treine

App de treinos que une **Musculação**, **Artes Marciais** e **Calistenia**: uma plataforma comum (calendário, catálogo anatômico, mapa de fadiga, biometria) e um **Workout Player** que muda de motor conforme a modalidade.

- Arquitetura, schema SQL, máquina de estados do timer, algoritmo de fadiga e backlog: [docs/ARQUITETURA.md](docs/ARQUITETURA.md)
- Schema Supabase: [supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql)
- Identidade visual: design system **Apex Stealth** (preto + Ice Blue), tokens em [src/core/theme/tokens.ts](src/core/theme/tokens.ts). Telas de referência em [desing/](desing/).

## Rodar

```bash
npm install
npx expo start        # i = iOS, a = Android, w = web
npm test              # FSM do timer, planos do player, catálogos e fadiga
npm run typecheck
npm run lint
```

O app abre e funciona no **Expo Go**, mas sem a notificação com contador: nesse caso, ao sair do app durante o treino, ele só agenda alertas com som nas trocas de fase. A notificação fixa com cronômetro e os sons com a tela bloqueada (Android) exigem um development build gerado **depois** da instalação do `react-native-notify-kit`:

```bash
npx eas-cli@latest build --profile development --platform android
# ou localmente: npx expo run:android | npx expo run:ios
```

Os dados ficam salvos offline no dispositivo. O app abre como uma instalação nova: um onboarding rápido (nome, peso, altura e objetivo) e depois Home, histórico, medidas e mapa de fadiga vazios. Os treinos prontos ficam na aba **Explorar** (dá para treinar direto ou copiar para as suas rotinas). Para testes, **Perfil → Resetar dados do aplicativo** volta ao estado de instalação nova; catálogos e treinos prontos não são apagados.

## Workout Player

- **Preparação antes de cada exercício:** contagem "Prepare-se!" de 5 s com bipes antes de cada exercício (ou circuito). O exercício começa com **gongo**. Nas lutas, a preparação acontece só antes do 1º round, porque cada round já abre com gongo.
- **Descanso:** contagem regressiva com bipes nos 3 s finais. A animação do exercício continua rodando durante o descanso e a pausa.
- **Segundo plano:**
  - **Android:** ao iniciar um treino aparece uma notificação fixa com cronômetro regressivo da fase atual e os botões **Pausar/Retomar** e **Pular**. Ela roda como *foreground service* ([react-native-notify-kit](https://github.com/marcocrupi/react-native-notify-kit), fork mantido do Notifee), o que mantém o player ativo: bipes e gongo tocam com a tela bloqueada ou em outro app.
  - **iOS:** não há serviço em primeiro plano; o app agenda alertas com som (gongo/sino) para as próximas trocas de fase.
- TTS, sons, vibração e notificações precisam de um aparelho real. No navegador funcionam apenas em parte.
- Código: motor em [src/features/player/engine/](src/features/player/engine/), serviço de segundo plano em [src/features/player/background/workoutService.ts](src/features/player/background/workoutService.ts).

Para regenerar os sons do timer: `node scripts/gen-sounds.js`.

## Relatório e compartilhamento

- **Foto do treino:** no relatório pós-treino dá para **tirar uma foto** com a câmera ou **escolher da galeria**. A foto é copiada para a pasta do app, para não se perder quando o sistema limpa o cache.
- **Compartilhar Treino:** gera um card 9:16 (formato Stories) com a foto em P&B ao fundo (P&B só no Android), nome e nível do usuário, data, título, nº de exercícios/séries, RPE, duração, volume/repetições, calorias, recorde de volume e manequim com os músculos trabalhados. As camadas **Foto**, **Manequim** e **Tempo** podem ser ligadas/desligadas.
  - **Compartilhar nos Stories** e **WhatsApp:** abrem o compartilhamento do sistema com a imagem PNG.
  - **Salvar Imagem:** grava o card na galeria.
  - **Copiar Texto:** copia um resumo do treino.

## Rotinas padrão

Uma instalação nova já vem com três rotinas em **Meus treinos** (também ficam em **Explorar**):

- **Treino dos Deuses** (ativa): musculação A/B/C + calistenia e boxe, em dias fixos de segunda a sábado.
- **Boxe — 10 Protocolos de Elite**: um dia por protocolo (The Matrix, Peek-a-Boo, Philly Shell, Pirâmide, 300 Golpes, 20/10, Rounds de Campeonato…). Cada bloco de rounds mostra a instrução e narra os combos.
- **Calistenia Progressiva (Etapas 01–06)**: 4 fases × 4 treinos (A Fullbody, B Pull, C Push, D Leg). A ideia é repetir cada fase por 2 semanas.

As duas últimas não têm dias fixos: seguem em fila e passam a valer quando você as ativa. Código: [godsRoutine.ts](src/core/catalog/godsRoutine.ts) e [defaultRoutines.ts](src/core/catalog/defaultRoutines.ts).

## Catálogo de exercícios

- **Musculação:** 203 exercícios com imagens de execução. São 150 em máquinas, Smith e polias ([strength.ts](src/core/catalog/strength.ts)) e 53 com pesos livres e cardio ([strengthFree.ts](src/core/catalog/strengthFree.ts)). Para regerar as imagens: `npm run catalog:strength-media`.
- **Calistenia:** 332 exercícios com nome, dica e passo a passo em português.
  - **253 da free-exercise-db**, com animação: peso corporal, barra, paralelas, argolas, pliometria, mobilidade, alongamentos e drills de corrida. A lista fica em [scripts/cali/selection.json](scripts/cali/selection.json); para regerar as imagens: `npm run catalog:media`.
  - **79 dos treinos do curso** em `exerciciosGifs/_Treino_Calistenia-001` que não existem na base (burpee, L-sit, frogstand, back lever, dragon flag, flexões hindu/arqueiro/Hannibal etc.), em [calisthenics/custom.ts](src/core/catalog/calisthenics/custom.ts). Não têm imagem: o player mostra só o nome.
- **Seed do Supabase:** `npm run catalog:sql` gera `supabase/seed/catalog.sql` e `supabase/seed/martial.sql`.

Os scripts de imagem leem `exerciciosGifs/calisteniaGifs/free-exercise-db/dist/exercises.json`, que não é versionado. Para gerá-lo, junte os arquivos de `exercises/*.json` num único array, como faz o `Makefile` da base.

### Créditos

As imagens e instruções originais dos exercícios vêm do [free-exercise-db](https://github.com/yuhonas/free-exercise-db), liberado em domínio público (Unlicense, ver `assets/exercises/cali/LICENSE.txt`). Os textos foram traduzidos e adaptados para o português.
