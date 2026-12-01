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

/** Duração em minutos (trabalho + descansos entre rounds; sem descanso após o último). */
export function martialMinutes(rx: MartialRx): number {
  const rs = martialRounds(rx);
  return rs.reduce((a, r, i) => a + r.workS + (i < rs.length - 1 ? r.restS : 0), 0) / 60;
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
