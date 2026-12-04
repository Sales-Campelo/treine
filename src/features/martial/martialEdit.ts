/**
 * Edição de treinos de luta (editor de rounds): funções puras sobre um item `martial`.
 *
 * Todo item editado passa a ter `roundPlan` explícito com `combos` por round. Os campos-resumo
 * (`rounds`, `workS`, `restS`, `calloutEveryS`) e o `codes` de cada round (= 1º combo, compatibilidade)
 * são sempre recalculados por `normalizeMartial`, então o motor, a prévia e o relatório continuam coerentes.
 */
import { COMBOS, STYLE_EXERCISE } from '../../core/catalog/martial';
import { COMBO_BY_ID, getExercise } from '../../core/catalog/exercises';

import { titleOf } from '../../core/catalog/martial/strikes';
import { roundCombos } from '../../core/domain/martialRx';
import { MartialRound, MartialRx, MartialStyle, RoutineItem, Stance } from '../../core/domain/types';
import { rng } from '../player/engine/plans';
import { generateCombo } from './generator';

export const MAX_ROUNDS = 30;
export const MAX_COMBOS = 8;
export const MAX_STRIKES = 12;

const clone = (r: MartialRound): MartialRound => ({ ...r, codes: [...r.codes], combos: roundCombos(r).map((c) => [...c]) });

export const styleOf = (item: RoutineItem): MartialStyle => getExercise(item.exerciseId)?.attributes.style ?? 'boxing';

/** Recalcula resumo e compatibilidade a partir do `roundPlan`. */
export function normalizeMartial(rx: MartialRx): MartialRx {
  const plan = (rx.roundPlan ?? []).map((r) => {
    const combos = roundCombos(r).filter((c) => c.length > 0);
    const safe = combos.length ? combos : [['1', '2']];
    return { ...r, codes: safe[0], combos: safe, title: safe.length > 1 ? `${safe.length} combos` : titleOf(safe[0]) };
  });
  if (!plan.length) return rx;
  const r0 = plan[0];
  return { ...rx, roundPlan: plan, rounds: plan.length, workS: r0.workS, restS: r0.restS, calloutEveryS: r0.calloutEveryS, randomize: false, freestyle: false };
}

/**
 * Converte qualquer prescrição de luta em editável (roundPlan + combos):
 *  - já tem plano → copia;
 *  - combos listados por id → um round por combo, em ciclo;
 *  - aleatória/livre → combos nomeados do estilo (determinístico).
 */
export function toEditable(item: RoutineItem): RoutineItem {
  const rx = item.prescription as MartialRx;
  if (rx.roundPlan?.length) return { ...item, prescription: normalizeMartial({ ...rx, roundPlan: rx.roundPlan.map(clone) }) };
  const style = styleOf(item);
  const listed = rx.comboIds.map((id) => COMBO_BY_ID[id]).filter(Boolean);
  const pool = listed.length ? listed : COMBOS.filter((c) => c.style === style);
  const perRound = rx.randomize || !listed.length ? Math.min(3, pool.length) : 1;
  const roundPlan: MartialRound[] = Array.from({ length: rx.rounds }, (_, i) => {
    const combos = Array.from({ length: perRound }, (_, k) => [...pool[(i * perRound + k) % pool.length].codes]);
    return { codes: combos[0], combos, workS: rx.workS, restS: rx.restS, calloutEveryS: rx.calloutEveryS };
  });
  return { ...item, prescription: normalizeMartial({ ...rx, roundPlan }) };
}

/** Treino novo montado pelo usuário: 3 rounds × 3 min / 60 s, 2 combos por round. */
export function newCustomItem(style: MartialStyle = 'boxing', id = 'custom_martial'): RoutineItem {
  const starters: Record<MartialStyle, string[][]> = {
    boxing: [['1', '2'], ['1', '2', '3'], ['1', '1', '2'], ['1', '2', '3', '2'], ['1', 'S1D', '2'], ['1B', '2', '3']],
    muay_thai: [['1', '2', 'K1'], ['T1', '2'], ['1', '2', 'KN1'], ['1', '3', 'K2'], ['K1', '2', '3'], ['1', '2', 'EL1']],
    kickboxing: [['1', '2', 'K1'], ['1', '2', '3'], ['T1', '1', '2'], ['1', '2B', '3'], ['1', '2', 'K2'], ['3', '2', 'K1']],
  };
  const s = starters[style];
  const roundPlan: MartialRound[] = Array.from({ length: 3 }, (_, i) => {
    const combos = [s[(i * 2) % s.length], s[(i * 2 + 1) % s.length]].map((c) => [...c]);
    return { codes: combos[0], combos, workS: 180, restS: 60, calloutEveryS: 6 };
  });
  return {
    id,
    exerciseId: STYLE_EXERCISE[style],
    prescription: normalizeMartial({ kind: 'martial', rounds: 3, workS: 180, restS: 60, prepareS: 10, comboIds: [], calloutEveryS: 6, randomize: false, roundPlan, stance: 'orthodox' }),
  };
}

const withPlan = (item: RoutineItem, fn: (plan: MartialRound[], rx: MartialRx) => MartialRound[] | void, extra: Partial<MartialRx> = {}): RoutineItem => {
  const rx = toEditable(item).prescription as MartialRx;
  const plan = rx.roundPlan!.map(clone);
  const out = fn(plan, rx) ?? plan;
  return { ...item, prescription: normalizeMartial({ ...rx, ...extra, roundPlan: out }) };
};

export const setRoundCount = (item: RoutineItem, n: number) =>
  withPlan(item, (plan) => {
    const k = Math.max(1, Math.min(MAX_ROUNDS, Math.round(n)));
    return Array.from({ length: k }, (_, i) => clone(plan[i] ?? plan[i % plan.length]));
  });

/** Tempo, descanso e intervalo de narração valem para todos os rounds. */
export const setTiming = (item: RoutineItem, t: { workS?: number; restS?: number; calloutEveryS?: number }) =>
  withPlan(item, (plan) =>
    plan.map((r) => {
      const workS = t.workS ?? r.workS;
      const every = Math.min(t.calloutEveryS ?? r.calloutEveryS, Math.max(3, workS - 1));
      return { ...r, workS, restS: t.restS ?? r.restS, calloutEveryS: every };
    }),
  );

export const setStance = (item: RoutineItem, stance: Stance) => withPlan(item, () => undefined, { stance });

/** Troca a modalidade: muda o exercício-base (fadiga/estilo) e remove golpes que o estilo não tem. */
export function setStyle(item: RoutineItem, style: MartialStyle, allowed: (code: string) => boolean): RoutineItem {
  const next = withPlan(item, (plan) =>
    plan.map((r) => {
      const combos = roundCombos(r).map((c) => c.filter(allowed)).filter((c) => c.length > 0);
      return { ...r, combos: combos.length ? combos : [['1', '2']] };
    }),
  );
  return { ...next, exerciseId: STYLE_EXERCISE[style] };
}

export const setCombo = (item: RoutineItem, round: number, idx: number, codes: string[]) =>
  withPlan(item, (plan) => {
    const combos = roundCombos(plan[round]);
    combos[idx] = codes.slice(0, MAX_STRIKES);
    plan[round] = { ...plan[round], combos };
  });

export const addCombo = (item: RoutineItem, round: number, codes: string[]) =>
  withPlan(item, (plan) => {
    const combos = roundCombos(plan[round]);
    if (combos.length < MAX_COMBOS) combos.push(codes.slice(0, MAX_STRIKES));
    plan[round] = { ...plan[round], combos };
  });

export const removeCombo = (item: RoutineItem, round: number, idx: number) =>
  withPlan(item, (plan) => {
    const combos = roundCombos(plan[round]);
    if (combos.length > 1) combos.splice(idx, 1);
    plan[round] = { ...plan[round], combos };
  });

export const copyRound = (item: RoutineItem, round: number) =>
  withPlan(item, (plan) => {
    if (plan.length < MAX_ROUNDS) plan.splice(round + 1, 0, clone(plan[round]));
  });

export const removeRound = (item: RoutineItem, round: number) =>
  withPlan(item, (plan) => {
    if (plan.length > 1) plan.splice(round, 1);
  });

/** Combo sorteado e coerente (regras do gerador) para o estilo. */
export function randomCombo(style: MartialStyle, seed: number): string[] {
  const r = rng(seed);
  return generateCombo(style, 'intermediate', 3 + Math.floor(r() * 2), r);
}
