/**
 * "Treino dos Deuses" — rotina padrão do app (vem pronta em Meus treinos e também em Explorar).
 *
 * Divisão do PDF "Treino dos Deuses", 6×/semana em dias fixos:
 *   Seg A Peito/Ombro/Tríceps · Ter Calistenia PULL + Boxe Slips (8R) · Qua C Pernas
 *   Qui Calistenia PUSH + Boxe Contra-ataque (9R) · Sex B Costas/Bíceps/Posterior · Sáb Calistenia LEG + Boxe Potência (7R)
 *   Dom descanso. O boxe substitui os 30 min de esteira; nas opções "[ou]" do PDF fica a 1ª.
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

/**
 * Boxe no saco: `rounds` rounds de 2 min / 60 s de descanso, repetindo os combos em ciclo
 * (8R ≈ 23 min, 9R ≈ 26 min, 7R ≈ 20 min). `finisher` substitui os últimos rounds (ex.: cardio).
 */
const boxing = (combos: string[][], rounds: number, finisher: string[][] = []): RoutineItem => {
  const roundPlan: MartialRound[] = Array.from({ length: rounds }, (_, i) => {
    const fi = i - (rounds - finisher.length);
    const codes = fi >= 0 ? finisher[fi] : combos[i % combos.length];
    return {
      codes: [...codes],
      title: fi >= 0 ? `Cardio — ${titleOf(codes)}` : titleOf(codes),
      workS: 120,
      restS: 60,
      calloutEveryS: fi >= 0 ? 3 : codes.length <= 3 ? 6 : 7,
    };
  });
  return {
    id: iid(),
    exerciseId: 'boxing_rounds',
    prescription: { kind: 'martial', rounds: roundPlan.length, workS: 120, restS: 60, prepareS: 10, comboIds: [], calloutEveryS: roundPlan[0].calloutEveryS, randomize: false, roundPlan },
  };
};

const COMBOS = {
  slips: [['1', 'S1E', '1'], ['1', 'S1E', '1', 'S1D', '2'], ['1', 'S1E', 'S1D', '2']],
  counter: [['1', 'S1E', '5'], ['1', 'S1E', '5', '2'], ['1', 'S1E', '5', '2', '3']],
  counterCardio: [['1', '2'], ['1', '2']],
  power: [['2', '3'], ['D1', '2', '3'], ['1', '2', '3'], ['D1', '3', '2']],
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
  description:
    'Musculação A/B/C (Seg, Qua, Sex) + calistenia e boxe (Ter, Qui, Sáb). Aqueça 8 min antes e faça 5 min de volta à calma no fim.',
  isHybrid: true,
  days: [
    day('deuses_seg', 'A — Peito, Ombro e Tríceps', 1, [
      st('supino_reto_barra', 4, 6, 60, 150),
      st('supino_inclinado_halteres', 3, 6, 26, 120, 8),
      st('peck_deck', 3, 8, 70, 90),
      st('desenvolvimento_em_pe_barra', 4, 8, 26, 120),
      st('elevacao_lateral_halteres', 3, 8, 12, 75, 10),
      st('triceps_pulley_corda', 3, 8, 26, 75, 10),
    ]),
    day('deuses_ter', 'Calistenia + Boxe — PULL e Defesa', 2, [
      boxing(COMBOS.slips, 8),
      ca('l_sit_grupado', 3, 0, 60, { hold: 15 }),
      ca('barra_pronada_negativa', 4, 5, 120),
      ca('barra_australiana_joelho_flexionado', 3, 10, 75),
      ca('prancha_com_balanco', 3, 0, 45, { hold: 30 }),
      ca('abdominal_toe_touch', 3, 15, 45),
    ]),
    day('deuses_qua', 'C — Pernas', 3, [
      st('agachamento_livre_barra', 4, 6, 80, 150),
      st('leg_press_45', 3, 8, 220, 120),
      st('cadeira_extensora', 4, 8, 72, 90),
      st('cadeira_flexora', 3, 8, 60, 90, 10),
      st('panturrilha_sentado', 4, 10, 30, 60, 12),
    ]),
    day('deuses_qui', 'Calistenia + Boxe — PUSH e Contra-ataque', 4, [
      ca('frogstand', 3, 0, 60, { hold: 20 }),
      ca('flexao_explosiva_palma', 3, 8, 90),
      ca('parallel_bar_dip', 3, 8, 90),
      ca('abdominal_canoinha', 3, 0, 45, { hold: 30 }),
      boxing(COMBOS.counter, 9, COMBOS.counterCardio),
    ]),
    day('deuses_sex', 'B — Costas, Bíceps e Posterior de Ombro', 5, [
      st('puxada_frontal_aberta', 3, 6, 60, 120, 8),
      st('remada_unilateral_halteres', 3, 8, 24, 90),
      st('remada_articulada_neutra', 3, 8, 60, 90, 10),
      st('crucifixo_inverso_halteres', 3, 8, 12, 75, 10),
      st('rosca_direta_barra_w', 4, 8, 26, 75, 10),
      st('rosca_martelo_halteres', 3, 6, 14, 75, 8),
    ]),
    day('deuses_sab', 'Calistenia + Boxe — LEG e Potência', 6, [
      ca('ponte_completa', 3, 0, 60, { hold: 15 }),
      ca('pistol_squat_banco', 3, 6, 90),
      legCircuit('freehand_jump_squat', 8),
      legCircuit('single_leg_glute_bridge', 10),
      legCircuit('side_jackknife', 10),
      legCircuit('abdominal_unilateral', 10),
      boxing(COMBOS.power, 7),
    ]),
  ],
};
