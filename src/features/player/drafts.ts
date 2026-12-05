/** Rascunho de uma série (peso/reps/nível editados no player) — módulo puro, sem store. */
import { RoutineItem } from '../../core/domain/types';

export interface Draft {
  kg?: number;
  reps?: number;
  mode?: 'reps' | 'hold';
  level?: number;
  loadKg?: number;
  intensity?: number;
}
export const draftKey = (block: number, entry: number) => `${block}:${entry}`;

/** Resolve os valores efetivos de uma série a partir do rascunho + prescrição. */
export function effectiveDraft(items: RoutineItem[], drafts: Record<string, Draft>, block: number, entry: number): Required<Draft> {
  const rx = items[block]?.prescription;
  const d = drafts[draftKey(block, entry)] ?? {};
  const base: Required<Draft> = { kg: 0, reps: 0, mode: 'reps', level: 1, loadKg: 0, intensity: 0.8 };
  if (rx?.kind === 'strength') {
    const s = rx.sets[Math.min(entry, rx.sets.length - 1)];
    return { ...base, kg: s.kg, reps: s.reps, ...d } as Required<Draft>;
  }
  if (rx?.kind === 'calisthenics') {
    const s = rx.sets[Math.min(entry, rx.sets.length - 1)];
    return { ...base, mode: s.mode, reps: s.reps ?? 0, level: s.level, loadKg: s.loadKg, ...d } as Required<Draft>;
  }
  return { ...base, ...d } as Required<Draft>;
}
