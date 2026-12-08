/**
 * Utilitários puros da prescrição de luta. Uma prescrição pode ser:
 *  - uniforme (`rounds` × `workS`/`restS`, combos por id ou aleatórios), ou
 *  - explícita round a round (`roundPlan`: treinos prontos e gerador freestyle).
 */
import { MartialRound, MartialRx } from './types';

/** Combos de um round (o plano antigo tem só `codes`). */
export const roundCombos = (r: Pick<MartialRound, 'codes' | 'combos'>): string[][] => (r.combos?.length ? r.combos : [r.codes]);

export interface RoundTiming {
  workS: number;
  restS: number;
  calloutEveryS: number;
  codes?: string[];
  title?: string;
}

/** Rounds efetivos (o plano explícito manda quando existe). */
export function martialRounds(rx: MartialRx): RoundTiming[] {
  if (rx.roundPlan?.length) return rx.roundPlan;
  return Array.from({ length: rx.rounds }, () => ({ workS: rx.workS, restS: rx.restS, calloutEveryS: rx.calloutEveryS }));
}

/** Instrução antes de cada combo (s): o combo é explicado e o relógio do round fica parado. */
export const COMBO_INSTRUCTION_S = 10;

/** Segundos de instrução de um round (10 s por combo; round livre não tem). */
export const roundInstructionS = (r: Partial<Pick<MartialRound, 'codes' | 'combos'>>): number =>
  r.codes?.length ? COMBO_INSTRUCTION_S * roundCombos(r as Pick<MartialRound, 'codes' | 'combos'>).length : 0;

/** Duração em minutos (trabalho + instruções + descansos entre rounds; sem descanso após o último). */
export function martialMinutes(rx: MartialRx): number {
  if (rx.roundPlan?.length) {
    const rs = rx.roundPlan;
    return rs.reduce((a, r, i) => a + r.workS + roundInstructionS(r) + (i < rs.length - 1 ? r.restS : 0), 0) / 60;
  }
  const instrS = rx.freestyle ? 0 : COMBO_INSTRUCTION_S;
  return (rx.rounds * (rx.workS + instrS) + Math.max(0, rx.rounds - 1) * rx.restS) / 60;
}

/**
 * Edita rounds / tempo do round / descanso mantendo o plano explícito coerente:
 * mais rounds repetem o plano em ciclo; tempo e descanso valem para todos os rounds.
 */
export function editMartialRx(rx: MartialRx, patch: { rounds?: number; workS?: number; restS?: number }): MartialRx {
  const next: MartialRx = { ...rx, ...patch };
  if (rx.roundPlan?.length) {
    const n = patch.rounds ?? rx.roundPlan.length;
    next.roundPlan = Array.from({ length: n }, (_, i) => {
      const r = rx.roundPlan![i] ?? rx.roundPlan![i % rx.roundPlan!.length];
      return { ...r, codes: [...r.codes], workS: patch.workS ?? r.workS, restS: patch.restS ?? r.restS };
    });
    next.rounds = n;
  }
  return next;
}
