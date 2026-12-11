/**
 * Progresso por exercício (bloco) no treino em andamento: quantas séries/rounds foram planejados
 * (fases de trabalho do plano) e quantas já foram registradas na sessão. Vale para força,
 * calistenia (inclusive circuitos) e luta.
 */
import type { PhaseSpec } from './timerMachine';

export type ExerciseStatus = 'done' | 'partial' | 'pending';

export interface BlockProgress {
  blockIndex: number;
  planned: number;
  done: number;
  status: ExerciseStatus;
}

export function exerciseProgress(plan: PhaseSpec[], blocks: number, entries: { blockIndex: number; entryIndex: number }[] = []): BlockProgress[] {
  const planned = Array.from({ length: blocks }, () => new Set<number>());
  for (const p of plan) if (p.kind === 'ACTIVE_WORK' && p.ref && p.ref.blockIndex < blocks) planned[p.ref.blockIndex].add(p.ref.entryIndex);
  const done = Array.from({ length: blocks }, () => new Set<number>());
  for (const e of entries) if (e.blockIndex < blocks) done[e.blockIndex].add(e.entryIndex);
  return planned.map((set, blockIndex) => {
    const n = set.size;
    const d = done[blockIndex].size;
    const status: ExerciseStatus = d === 0 ? 'pending' : n > 0 && d >= n ? 'done' : 'partial';
    return { blockIndex, planned: n, done: d, status };
  });
}

/** Quantos exercícios já foram concluídos por inteiro. */
export const doneCount = (p: BlockProgress[]) => p.filter((b) => b.status === 'done').length;
