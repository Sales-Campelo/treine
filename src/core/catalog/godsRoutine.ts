/**
 * "Treino dos Deuses" — rotina padrão do app (vem pronta em Meus treinos e também em Explorar).
 *
 * Hipertrofia com massa muscular distribuída, 6×/semana em dias fixos:
 *   Seg A Peito/Ombro/Tríceps + Boxe · Ter Calistenia PULL · Qua B Costas/Bíceps + Boxe
 *   Qui Calistenia PUSH · Sex C Peito/Costas/Ombro + Boxe · Sáb D Pernas/Abdômen + ciclo LEG · Dom descanso
 *
 * Fontes (exerciciosGifs/): musculação = divisão 01–04 dos prints (séries/reps/cargas de referência);
 * boxe = combos dos rounds Slips / Counterattacks / Body hooks (no lugar dos 30 min de esteira);
 * calistenia = treinos PULL / PUSH / LEG da etapa 06, com os exercícios equivalentes do catálogo.
 */
import { estimateMinutes } from '../domain/routinePlan';
import { CaliSetRx, MartialRound, Routine, RoutineDay, RoutineItem, StrengthSetRx, Weekday } from '../domain/types';
import { titleOf } from './martial/strikes';

export const GODS_ROUTINE_ID = 'r_deuses';

let n = 0;
const iid = () => `deuses_i${++n}`;

/** Musculação: `n` séries de `reps` (até `repsMax`) com `kg` de referência. */
const st = (exerciseId: string, sets: number, reps: number, kg: number, restS: number, repsMax?: number): RoutineItem => ({
  id: iid(),
  exerciseId,
  prescription: {
    kind: 'strength',
    sets: Array.from({ length: sets }, (): StrengthSetRx => ({ reps, kg, restS, ...(repsMax ? { repsMax } : {}) })),
  },
});

/** Calistenia por repetições (ou meta de isometria com `hold`). */
const ca = (exerciseId: string, sets: number, reps: number, restS: number, opts: { hold?: number; level?: number } = {}): RoutineItem => ({
  id: iid(),
  exerciseId,
  prescription: {
    kind: 'calisthenics',
    sets: Array.from({ length: sets }, (): CaliSetRx =>
      opts.hold ? { mode: 'hold', targetS: opts.hold, restS, level: opts.level ?? 1, loadKg: 0 } : { mode: 'reps', reps, restS, level: opts.level ?? 1, loadKg: 0 },
    ),
  },
});

/** Boxe no saco (3 rounds de 3 min / 60 s), um combo por round — substitui a esteira dos prints. */
const boxing = (combos: string[][]): RoutineItem => {
  const roundPlan: MartialRound[] = combos.map((codes) => ({
    codes,
    title: titleOf(codes),
    workS: 180,
    restS: 60,
    calloutEveryS: codes.length <= 3 ? 6 : 7,
  }));
  return {
    id: iid(),
    exerciseId: 'boxing_rounds',
    prescription: { kind: 'martial', rounds: roundPlan.length, workS: 180, restS: 60, prepareS: 10, comboIds: [], calloutEveryS: roundPlan[0].calloutEveryS, randomize: false, roundPlan },
  };
};

const COMBOS = {
  slips: [['1', 'S1', '1'], ['1', 'S1', '1', 'S1', '2'], ['1', 'S1', 'S1', '2']],
  bodyHooks: [['1', '4', '3'], ['3B', '2'], ['1', '2', '3B']],
  counter: [['1', 'S1', '5'], ['1', 'S1', '5', '2'], ['1', 'S1', '5', '2', '3']],
};

const day = (id: string, name: string, weekday: Weekday, items: RoutineItem[]): RoutineDay => ({
  id,
  name,
  weekdays: [weekday],
  items,
  estMinutes: estimateMinutes(items),
});

const LEG_CIRCUIT = { id: 'deuses_ciclo_leg', rounds: 3, restS: 90 };
const legCircuit = (exerciseId: string, reps: number): RoutineItem => ({ ...ca(exerciseId, 1, reps, 0), circuit: LEG_CIRCUIT });

export const GODS_ROUTINE: Routine = {
  id: GODS_ROUTINE_ID,
  name: 'Treino dos Deuses',
  modality: 'strength',
  goal: 'hypertrophy',
  tag: 'Padrão do app',
  description: 'Hipertrofia distribuída: musculação + boxe + calistenia, 6×/semana em dias fixos.',
  isHybrid: true,
  days: [
    day('deuses_seg', 'A — Peito, Ombro e Tríceps + Boxe', 1, [
      st('supino_reto_barra', 4, 6, 60, 120),
      st('supino_inclinado_halteres', 3, 6, 26, 90, 8),
      st('peck_deck', 3, 8, 70, 60),
      ca('pushups', 3, 12, 60, { level: 1 }),
      st('desenvolvimento_em_pe_barra', 4, 8, 26, 90),
      st('elevacao_lateral_halteres', 3, 8, 12, 60),
      st('elevacao_frontal_halteres', 3, 10, 12, 60),
      st('triceps_pulley_corda', 3, 8, 26, 60, 10),
      st('mergulho_maquina', 3, 8, 80, 75, 10),
      boxing(COMBOS.slips),
    ]),
    day('deuses_ter', 'Calistenia — PULL (Puxar)', 2, [
      ca('pullups', 4, 6, 120),
      ca('chin_up', 3, 6, 90),
      ca('inverted_row', 4, 8, 75),
      ca('inverted_row_with_straps', 3, 8, 75),
      ca('hanging_leg_raise', 3, 8, 60),
      ca('plank', 3, 0, 60, { hold: 45 }),
    ]),
    day('deuses_qua', 'B — Costas e Bíceps + Boxe', 3, [
      ca('pullups', 4, 8, 120),
      st('puxada_frontal_aberta', 3, 6, 60, 90),
      st('remada_unilateral_halteres', 3, 8, 24, 75),
      st('remada_articulada_neutra', 3, 8, 60, 75, 10),
      st('rosca_direta_barra_w', 4, 8, 26, 75, 10),
      st('rosca_alternada_inclinada', 3, 6, 12, 60),
      st('rosca_martelo_halteres', 3, 6, 14, 60, 8),
      boxing(COMBOS.bodyHooks),
    ]),
    day('deuses_qui', 'Calistenia — PUSH (Empurrar)', 4, [
      ca('dips_chest_version', 4, 8, 90),
      ca('handstand_push_ups', 3, 3, 120, { level: 3 }),
      ca('decline_push_up', 3, 12, 60),
      ca('dips_triceps_version', 3, 8, 75),
      ca('clock_push_up', 3, 8, 60),
      ca('mountain_climbers', 3, 30, 45),
    ]),
    day('deuses_sex', 'C — Peito, Costas e Ombro + Boxe', 5, [
      st('supino_inclinado_halteres', 4, 6, 26, 90, 10),
      st('crucifixo_inclinado_halteres', 3, 6, 16, 60, 8),
      ca('decline_push_up', 3, 12, 60),
      st('desenvolvimento_sentado_halteres', 3, 6, 18, 75, 8),
      st('crucifixo_inverso_halteres', 3, 6, 12, 60, 8),
      st('remada_alta_polia', 3, 8, 26, 60, 10),
      st('pulldown_bracos_estendidos', 3, 8, 28, 60, 10),
      st('face_pull_polia', 3, 8, 28, 60, 10),
      boxing(COMBOS.counter),
    ]),
    day('deuses_sab', 'D — Pernas e Abdômen + Calistenia LEG', 6, [
      st('agachamento_livre_barra', 4, 6, 80, 150),
      st('cadeira_extensora', 4, 8, 72, 75),
      st('cadeira_flexora', 3, 8, 60, 75, 10),
      st('leg_press_45', 3, 8, 220, 120),
      st('panturrilha_sentado', 4, 8, 30, 60, 12),
      legCircuit('freehand_jump_squat', 15),
      legCircuit('bodyweight_walking_lunge', 12),
      legCircuit('jackknife_sit_up', 12),
    ]),
  ],
};
