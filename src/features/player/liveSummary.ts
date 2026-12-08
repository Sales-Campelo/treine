/**
 * Resumo "ao vivo" do treino em texto: usado pelo card flutuante (MiniPlayer) e pela notificação fixa,
 * para os dois mostrarem exatamente a mesma coisa.
 */
import { getExercise } from '../../core/catalog/exercises';
import { RoutineItem } from '../../core/domain/types';
import { PhaseSpec, TimerState } from './engine/timerMachine';
import { Draft, effectiveDraft } from './drafts';

export type LiveStatus = 'WORK' | 'REST' | 'PREPARE' | 'PAUSED' | 'COMPLETED';

export const LIVE_STATUS_LABEL: Record<LiveStatus, string> = {
  WORK: 'EM ANDAMENTO',
  REST: 'DESCANSO',
  PREPARE: 'PREPARE-SE',
  PAUSED: 'PAUSADO',
  COMPLETED: 'CONCLUÍDO',
};

export interface LiveSummary {
  status: LiveStatus;
  /** Fase de trabalho em foco: a atual ou, em descanso/preparação, a próxima. */
  phaseKind: PhaseSpec['kind'] | null;
  /** Nome do exercício em foco. */
  title: string;
  /** "Série 2 de 4 • 6 reps • 60 kg" (força), reps/hold + nível (calistenia), round (luta). */
  detail: string;
  /** Posição em destaque no card: "Série 2/4", "Próx. série 2/4" (descanso), "Round 3/8". */
  setLabel?: string;
  /** Métricas da série em pílulas separadas (não truncam): ["8 reps", "26 kg"]. */
  metrics?: string[];
  /** Próximo exercício (bloco diferente do atual); undefined na última série. */
  next?: string;
  /** Progresso do treino 0..1 (fases concluídas / total). */
  progress: number;
}

const fmtKg = (v: number) => `${Number.isInteger(v) ? v : v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg`;

function focusIndex(t: TimerState): number {
  const cur = t.plan[t.index];
  if (cur?.kind === 'ACTIVE_WORK') return t.index;
  for (let i = t.index + 1; i < t.plan.length; i++) if (t.plan[i].kind === 'ACTIVE_WORK') return i;
  return -1;
}

/** Série/round e métricas separados, para o card montar pílulas que não quebram. */
function partsFor(p: PhaseSpec, items: RoutineItem[], drafts: Record<string, Draft>, upcoming: boolean): { setLabel?: string; metrics: string[] } {
  const ref = p.ref;
  const rx = ref ? items[ref.blockIndex]?.prescription : undefined;
  if (!ref || !rx) return { metrics: [] };
  const pre = upcoming ? 'Próx. ' : '';
  if (rx.kind === 'martial') return { setLabel: ref.round != null && ref.rounds != null ? `${pre}Round ${ref.round}/${ref.rounds}` : undefined, metrics: [] };
  const j = ref.entryIndex;
  const setLabel = `${pre}${upcoming ? 'série' : 'Série'} ${j + 1}/${rx.sets.length}`;
  const d = effectiveDraft(items, drafts, ref.blockIndex, j);
  if (rx.kind === 'strength') {
    const set = rx.sets[Math.min(j, rx.sets.length - 1)];
    if (set.durationS != null) return { setLabel, metrics: [`${Math.round(set.durationS / 60)} min`] };
    return { setLabel, metrics: [`${d.reps} reps`, ...(d.kg > 0 ? [fmtKg(d.kg)] : [])] };
  }
  const cali = rx.sets[Math.min(j, rx.sets.length - 1)];
  const amount = d.mode === 'hold' ? `${cali.targetS ?? 0}s` : `${d.reps} reps`;
  return { setLabel, metrics: [amount, `Nível ${d.level}`, ...(d.loadKg ? [`${d.loadKg > 0 ? '+' : ''}${fmtKg(d.loadKg)}`] : [])] };
}

function detailFor(p: PhaseSpec, items: RoutineItem[], drafts: Record<string, Draft>): string {
  const ref = p.ref;
  const rx = ref ? items[ref.blockIndex]?.prescription : undefined;
  if (!ref || !rx) return p.label;
  const j = ref.entryIndex;
  if (rx.kind === 'martial') return ref.round != null && ref.rounds != null ? `Round ${ref.round} de ${ref.rounds}` : p.label;
  const of = `Série ${j + 1} de ${rx.sets.length}`;
  const d = effectiveDraft(items, drafts, ref.blockIndex, j);
  if (rx.kind === 'strength') {
    const set = rx.sets[Math.min(j, rx.sets.length - 1)];
    if (set.durationS != null) return `Cardio • ${Math.round(set.durationS / 60)} min`;
    return [of, `${d.reps} reps`, d.kg > 0 ? fmtKg(d.kg) : null].filter(Boolean).join(' • ');
  }
  const cali = rx.sets[Math.min(j, rx.sets.length - 1)];
  const amount = d.mode === 'hold' ? `${cali.targetS ?? 0}s` : `${d.reps} reps`;
  const load = d.loadKg ? ` • ${d.loadKg > 0 ? '+' : ''}${fmtKg(d.loadKg)}` : '';
  return `${of} • ${amount} • Nível ${d.level}${load}`;
}

export function liveSummary(t: TimerState, items: RoutineItem[], drafts: Record<string, Draft>): LiveSummary {
  const progress = t.plan.length ? Math.min(1, t.index / t.plan.length) : 0;
  if (t.status === 'COMPLETED') return { status: 'COMPLETED', phaseKind: null, title: 'Treino concluído', detail: 'Toque para ver o relatório', progress: 1 };

  const kind = t.status === 'PAUSED' ? t.pausedFrom : t.status;
  const status: LiveStatus = t.status === 'PAUSED' ? 'PAUSED' : kind === 'REST' ? 'REST' : kind === 'PREPARE' ? 'PREPARE' : 'WORK';
  const fi = focusIndex(t);
  const focus = fi >= 0 ? t.plan[fi] : undefined;
  const block = focus?.ref?.blockIndex;
  const exercise = block != null ? getExercise(items[block]?.exerciseId) : undefined;
  const title = exercise?.name ?? focus?.label ?? t.plan[t.index]?.label ?? 'Treino em andamento';
  const detail = focus ? detailFor(focus, items, drafts) : 'Última fase';

  let next: string | undefined;
  for (let i = Math.max(fi, t.index) + 1; i < t.plan.length; i++) {
    const p = t.plan[i];
    if (p.kind !== 'ACTIVE_WORK' || p.ref?.blockIndex === block) continue;
    next = getExercise(items[p.ref?.blockIndex ?? -1]?.exerciseId)?.name ?? p.label;
    break;
  }
  const parts = focus ? partsFor(focus, items, drafts, fi !== t.index) : { metrics: [] };
  return { status, phaseKind: (kind as PhaseSpec['kind']) ?? null, title, detail, ...parts, next, progress };
}
