/**
 * Rotinas padrão opcionais (vêm em Meus treinos ao lado do "Treino dos Deuses" e também em Explorar).
 * Sem dias fixos: seguem em fila para não disputar a semana com o Treino dos Deuses (a rotina ativa).
 *
 *  - "Boxe — 10 Protocolos de Elite": PDF "Planilha de Treino de Boxe — 10 Protocolos de Elite".
 *    Um dia por protocolo; cada bloco de rounds leva a instrução do PDF no título e os golpes narrados.
 *  - "Calistenia Progressiva (Etapas 01–06)": PDF "Planilha de Calistenia Progressiva". 4 fases ×
 *    4 dias (A Fullbody · B Pull · C Push · D Leg) em fila; nas opções "[ou]" fica a 1ª.
 */
import { estimateMinutes } from '../domain/routinePlan';
import { CaliSetRx, MartialRound, Routine, RoutineDay, RoutineItem } from '../domain/types';
import { titleOf } from './martial/strikes';

export const BOXING_ELITE_ID = 'r_boxe_elite';
export const CALI_PROGRESSIVE_ID = 'r_cali_progressiva';

const day = (id: string, name: string, items: RoutineItem[]): RoutineDay => ({ id, name, items, estMinutes: estimateMinutes(items) });

// ------------------------------------------------------------------------------------------- boxe
const ROUND_S = 180;

/** Bloco de `n` rounds iguais: instrução do PDF + uma ou mais sequências (a narração alterna entre elas). */
const block = (n: number, note: string, combos: string[][], calloutEveryS?: number) => ({ n, note, combos, calloutEveryS });
type Block = ReturnType<typeof block>;

let bn = 0;
const protocol = (restS: number, blocks: Block[]): RoutineItem => {
  const roundPlan: MartialRound[] = blocks.flatMap((b) =>
    Array.from({ length: b.n }, (): MartialRound => {
      const longest = Math.max(...b.combos.map((c) => c.length));
      return {
        codes: [...b.combos[0]],
        ...(b.combos.length > 1 ? { combos: b.combos.map((c) => [...c]) } : {}),
        title: `${b.note} — ${b.combos.map(titleOf).join(' / ')}`,
        workS: ROUND_S,
        restS,
        calloutEveryS: b.calloutEveryS ?? (longest <= 2 ? 4 : longest <= 4 ? 5 : 6),
      };
    }),
  );
  return {
    id: `boxe_elite_i${++bn}`,
    exerciseId: 'boxing_rounds',
    prescription: { kind: 'martial', rounds: roundPlan.length, workS: ROUND_S, restS, prepareS: 10, comboIds: [], calloutEveryS: roundPlan[0].calloutEveryS, randomize: false, roundPlan },
  };
};

const s = (codes: string) => codes.split('-');

export const BOXING_ELITE_ROUTINE: Routine = {
  id: BOXING_ELITE_ID,
  name: 'Boxe — 10 Protocolos de Elite',
  modality: 'martial',
  goal: 'conditioning',
  tag: 'Boxe',
  description:
    'Saco e sombra com 10 protocolos de atletas profissionais. Aqueça 5–8 min (articular + sombra leve) e desaqueça 5 min. Sugestão: técnica na terça (01, 03, 07, 10), contra-ataque na quinta (04, 05, 08) e potência no sábado (02, 06, 09). Com fadiga acumulada, tire 2 rounds.',
  days: [
    day('boxe_elite_01', '01 — The Matrix (estilo Lomachenko)', [
      protocol(60, [
        block(2, 'Sombra angular, pés ativos', [s('1-2-SS-PV-3-2')]),
        block(3, 'Saco técnico', [s('1-1-2-S1E-3B-3-SS-2')]),
        block(3, 'Pressão angular', [s('1-2-3-2-PV-4-3')]),
      ]),
    ]),
    day('boxe_elite_02', '02 — Peek-a-Boo Explosivo (estilo Tyson)', [
      protocol(60, [
        block(2, 'Aproximação com pêndulo', [s('D1-3B-6-3')]),
        block(2, 'Curta distância, explosivo', [s('2B-D1-5-4-3')]),
        block(2, '20 s potência máxima + 10 s pêndulo sem bater', [s('6-3-2-3'), s('D1-D1')]),
      ]),
    ]),
    day('boxe_elite_03', '03 — Philly Shell & Counter (estilo Mayweather)', [
      protocol(45, [
        block(2, 'Sombra: jab duplo em deslocamento, recuo + direto seco', [s('1-1-PB-2')]),
        block(3, 'Saco: cabeça, corpo, recuo e saída lateral', [s('1-1B-PB-2-3-2-SS')]),
        block(3, 'Ritmo de luta: controle a distância com jabs; acelere no último minuto', [s('1'), s('1-1'), s('1-2')], 4),
      ]),
    ]),
    day('boxe_elite_04', '04 — Volume e Velocidade (estilo Pacquiao)', [
      protocol(45, [
        block(3, 'Entra e sai do alcance', [s('STF-1-2-STB'), s('1-1-2-3')]),
        block(3, '6 golpes velozes + 2 s de pernas', [s('1-2-1-2-3-2')]),
        block(3, 'Sprint de retos 15 s no início e no fim de cada minuto', [s('1-2'), s('SS-1-2-3')]),
      ]),
    ]),
    day('boxe_elite_05', '05 — Corpo e Cabeça (estilo Canelo / GGG)', [
      protocol(60, [
        block(2, 'Finta de jab, direto pesado no plexo; 2 s para rearmar', [s('1-2B-3')]),
        block(3, 'Sobe a guarda e ataca o fígado', [s('1-2-3B-4')]),
        block(3, 'Rotação total de quadril', [s('1-2-3-S1E-3B-4B-5')]),
      ]),
    ]),
    day('boxe_elite_06', '06 — Burnout & Burpee (protocolo olímpico)', [
      protocol(60, [
        block(2, '30 s de 1-2 no máximo + 30 s de burpees (3× por round)', [s('1-2')], 3),
        block(2, '30 s de potência em base baixa + 30 s leves com esquivas', [s('2-3-2'), s('S1D-S1E')]),
        block(2, '30 s de rajadas + 30 s de defesa ativa e respiração', [s('1-2-3-2'), s('BLK-PR-S1E-S1D')]),
      ]),
    ]),
    day('boxe_elite_07', '07 — Pirâmide de Volume', [
      protocol(60, [
        block(6, 'A 3 passos do saco: entre, dispare e recue; suba a escada até 10 golpes e desça até 1', [
          s('1'),
          s('1-2'),
          s('1-2-3'),
          s('1-2-3-4'),
          s('1-2-3-4-5'),
          s('1-2-3-4-5-6'),
          s('1-2-3-4-5-6-1-2'),
          s('1-2-3-4-5-6-1-2-3-2'),
        ], 8),
      ]),
    ]),
    day('boxe_elite_08', '08 — 300 Golpes (condicionamento clássico)', [
      protocol(30, [
        block(2, 'Sombra técnica: mão volta rápido ao queixo', [s('1-2'), s('1-2-3')]),
        block(2, 'Desafio 300: 100 retos + 100 uppercuts + 100 cruzados', [s('1-2'), s('5-6'), s('3-4')], 3),
        block(2, 'Jab solto + uppercuts rápidos + cruzados firmes', [s('1-5-6-5-3-4-3')]),
        block(2, '15 s controlado / 15 s all-out', [s('1-2-3-2')]),
      ]),
    ]),
    day('boxe_elite_09', '09 — 20/10 Potência (HIIT de saco)', [
      protocol(60, [
        block(2, '20 s a 100% + 10 s de jabs leves (6× por round)', [s('1-1-2')]),
        block(2, '20 s a 100% + 10 s de jabs leves (6× por round)', [s('1-2-3-2')]),
        block(2, '20 s a 100% + 10 s de jabs leves (6× por round)', [s('1-2-1B-2B-3')]),
      ]),
    ]),
    day('boxe_elite_10', '10 — Rounds de Campeonato (12 rounds)', [
      protocol(60, [
        block(3, 'Leitura: só retos e saída lateral', [s('1-SS'), s('1-1-SS'), s('1-2-SS')], 4),
        block(3, 'Defesa pós-ataque', [s('1-2-3-S1D'), s('1-2-3-D1'), s('1-2-3-STB')]),
        block(3, 'Infighting: curta distância', [s('5-6-3-4')]),
        block(3, 'Campeonato: ritmo contínuo + sprint nos últimos 30 s', [s('1-2-3B-3-PV'), s('1B-2-3-2-PV')]),
      ]),
    ]),
  ],
};

// -------------------------------------------------------------------------------------- calistenia
let cn = 0;
const cid = () => `cali_prog_i${++cn}`;

/** Séries isoladas (skill/core): reps, ou isometria com `hold` segundos. */
const ex = (exerciseId: string, sets: number, reps: number, restS: number, hold?: number): RoutineItem => ({
  id: cid(),
  exerciseId,
  prescription: {
    kind: 'calisthenics',
    sets: Array.from({ length: sets }, (): CaliSetRx => (hold ? { mode: 'hold', targetS: hold, restS, level: 1, loadKg: 0 } : { mode: 'reps', reps, restS, level: 1, loadKg: 0 })),
  },
});

/** Bloco principal em circuito: 3 voltas com 90 s entre voltas (1 série de cada por volta). */
const circuit = (id: string, list: [exerciseId: string, reps: number, hold?: number][], rounds = 3): RoutineItem[] =>
  list.map(([exerciseId, reps, hold]) => ({ ...ex(exerciseId, 1, reps, 0, hold), circuit: { id: `cali_prog_${id}`, rounds, restS: 90 } }));

const skill = (exerciseId: string, reps: number, hold?: number) => ex(exerciseId, 3, reps, 120, hold);

export const CALI_PROGRESSIVE_ROUTINE: Routine = {
  id: CALI_PROGRESSIVE_ID,
  name: 'Calistenia Progressiva (Etapas 01–06)',
  modality: 'calisthenics',
  goal: 'skill',
  tag: 'Peso corporal',
  description:
    '4 treinos por semana (Seg A · Ter B · Qui C · Sex D, RPE 6–8) em 4 fases. Faça cada fase por 2 semanas antes de avançar. Ordem: aquecimento 5–8 min → ativação articular → skill (nunca até a falha) → bloco principal → core → 5 min de volta à calma.',
  days: [
    // FASE 1 — Etapa 01: base fullbody, estabilidade escapular e controle
    day('cali_prog_f1a', 'F1 · A — Fullbody + Core (Etapa 01A)', [
      ...circuit('f1a', [['flexao_joelhos', 10], ['elevacao_pernas_solo', 8], ['inverted_row', 10], ['bodyweight_squat', 15], ['superman', 8]]),
    ]),
    day('cali_prog_f1b', 'F1 · B — Isometria & Negativa (Etapa 01B)', [
      ...circuit('f1b', [['flexao_hindu', 8], ['elevacao_joelhos_isometria', 8], ['barra_supinada_negativa', 4], ['afundo_estatico', 10], ['plank', 0, 30]]),
    ]),
    day('cali_prog_f1c', 'F1 · C — Estabilidade Anti-Rotação (Etapa 01C)', [
      ...circuit('f1c', [['incline_push_up', 10], ['abdominal_unilateral', 8], ['barra_australiana_supinada', 10], ['butt_lift_bridge', 12], ['bird_dog', 8]]),
    ]),
    day('cali_prog_f1d', 'F1 · D — Refinamento Técnico + Core', [
      ...circuit('f1d', [['flexao_joelhos', 10], ['inverted_row', 10], ['bodyweight_squat', 15]]),
      ex('plank', 2, 0, 45, 40),
      ex('bird_dog', 2, 8, 45),
      ex('abdominal_unilateral', 2, 8, 45),
      ex('rotacao_tronco', 2, 10, 30),
    ]),
    // FASE 2 — Etapa 02: introdução às skills, divisão upper/lower
    day('cali_prog_f2a', 'F2 · A — Controle Isométrico (Etapa 01B/C)', [
      ...circuit('f2a', [['flexao_hindu', 10], ['barra_australiana_supinada', 10], ['butt_lift_bridge', 12], ['plank', 0, 40], ['bird_dog', 8]]),
    ]),
    day('cali_prog_f2b', 'F2 · B — Upper + L-Sit (Etapa 02A)', [
      skill('l_sit_grupado', 0, 15),
      ...circuit('f2b', [['bench_dips', 10], ['barra_australiana_neutra', 10], ['pushups', 10], ['barra_australiana_supinada', 10]]),
      ex('abdominal_toe_touch', 3, 15, 45),
    ]),
    day('cali_prog_f2c', 'F2 · C — Upper + Flexão Explosiva (Etapa 02B)', [
      skill('flexao_explosiva_inclinada', 6),
      ...circuit('f2c', [['flexao_diamante_joelhos', 8], ['chin_up', 5], ['barra_supinada_negativa', 4], ['flexao_hindu', 8], ['barra_pronada_negativa', 4]]),
      ex('abdominal_unilateral', 3, 10, 45),
    ]),
    day('cali_prog_f2d', 'F2 · D — Lower + Pistol Squat / Dragon Flag (Etapa 02C/D)', [
      skill('pistol_squat_banco', 6),
      ...circuit('f2d', [['bodyweight_squat', 15], ['bodyweight_walking_lunge', 10], ['butt_lift_bridge', 12], ['subida_no_banco', 10], ['agachamento_sumo', 15], ['stiff_unilateral', 10]]),
      ex('air_bike', 3, 20, 45),
      ex('l_sit_kick', 3, 8, 60),
    ]),
    // FASE 3 — Etapa 03: equilíbrio de braços, mobilidade escapular e potência
    day('cali_prog_f3a', 'F3 · A — Upper Pull + Frogstand (Etapa 03A)', [
      skill('frogstand', 0, 15),
      ...circuit('f3a', [['barra_australiana_explosiva', 8], ['rosca_biceps_corporal', 10], ['elevacao_pernas_solo', 10]]),
      ex('plank', 2, 0, 45, 40),
      ex('prancha_tocando_ombros', 2, 16, 45),
    ]),
    day('cali_prog_f3b', 'F3 · B — Upper Pull + Skin the Cat (Etapa 03B)', [
      skill('skin_the_cat', 3),
      ...circuit('f3b', [['barra_commando', 6], ['suspensao_ativa', 0, 20], ['l_sit_kick', 8]]),
    ]),
    day('cali_prog_f3c', 'F3 · C — Push + Frogstand (Etapa 03A/B)', [
      skill('frogstand', 0, 20),
      ...circuit('f3c', [['triceps_banco_pe_elevado', 10], ['flexao_explosiva_palma', 6], ['parallel_bar_dip', 8], ['mergulho_negativo', 4], ['flexao_pike', 8]]),
    ]),
    day('cali_prog_f3d', 'F3 · D — Lower + Ponte / Pistol (Etapa 03C/D)', [
      skill('ponte_completa', 0, 15),
      skill('pistol_squat_banco', 6),
      ...circuit('f3d', [['agachamento_abre_fecha', 12], ['squat_walk_lateral', 10], ['rolling_squat', 8], ['freehand_jump_squat', 8], ['single_leg_glute_bridge', 10]]),
      ex('side_jackknife', 3, 10, 45),
      ex('boat_pose', 3, 0, 45, 30),
    ]),
    // FASE 4 — Etapas 04 e 06: alavancas avançadas e força explosiva
    day('cali_prog_f4a', 'F4 · A — Pull + Dragon Flag (Etapa 04A)', [
      skill('dragon_flag', 3),
      ...circuit('f4a', [['inverted_row', 10], ['l_sit_kick', 8], ['elbow_press', 6], ['posterior_ombros_argola', 10]]),
      ex('prancha_com_balanco', 3, 0, 45, 30),
    ]),
    day('cali_prog_f4b', 'F4 · B — Pull + Skin the Cat (Etapa 04B)', [
      skill('skin_the_cat', 3),
      ...circuit('f4b', [['pullups', 6], ['barra_pronada_negativa', 4], ['elevacao_joelhos_isometria', 8], ['rosca_biceps_corporal', 10], ['inverted_row', 10]]),
      ex('scissor_kick', 3, 20, 45),
    ]),
    day('cali_prog_f4c', 'F4 · C — Push + Handstand / L-Sit (Etapa 06C)', [
      skill('handstand_parede', 0, 20),
      skill('l_sit_paralelas', 0, 10),
      ...circuit('f4c', [['flexao_arqueiro', 6], ['escalada_parede', 4], ['parallel_bar_dip', 8], ['flexao_pike', 8]]),
      ex('abdominal_canoinha', 3, 0, 45, 30),
    ]),
    day('cali_prog_f4d', 'F4 · D — Leg + Ponte (Etapa 06E)', [
      skill('ponte_completa', 0, 20),
      skill('pistol_squat_banco', 6),
      ...circuit('f4d', [['freehand_jump_squat', 8], ['duck_walk', 10], ['side_jackknife', 10]]),
      ex('abdominal_canoinha', 3, 0, 45, 30),
      ex('abdominal_unilateral', 3, 10, 45),
    ]),
  ],
};

/** Rotinas padrão que acompanham o Treino dos Deuses (opções em Meus treinos). */
export const OPTIONAL_DEFAULT_ROUTINES: Routine[] = [BOXING_ELITE_ROUTINE, CALI_PROGRESSIVE_ROUTINE];
