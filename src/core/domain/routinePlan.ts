/**
 * Regras de agendamento das rotinas (funções puras, sem React).
 *
 *  Rotina → Treinos/Divisões (A, B, C…) → Exercícios
 *
 *  Cenário A — divisão COM dias da semana: aparece na agenda em todos esses dias.
 *  Cenário B — divisão SEM dias: entra na FILA de rotação da rotina (FIFO).
 *     Ao concluir uma divisão da fila, ela vai para o fim: A,B,C,D → B,C,D,A.
 */
import { martialMinutes } from './martialRx';
import { MODALITY_LABEL, Modality, Routine, RoutineDay, RoutineItem, ScheduledWorkout, Session, Weekday } from './types';
import { sameDay, startOfDay } from '../utils/format';

const DAY_MS = 86_400_000;

export const isFixed = (d: RoutineDay) => (d.weekdays?.length ?? 0) > 0;

/** Divisões da fila de rotação, na ordem de execução (topo = próximo). */
export function queueOf(r: Routine): RoutineDay[] {
  return r.days
    .map((d, i) => ({ d, i }))
    .filter(({ d }) => !isFixed(d))
    .sort((a, b) => (a.d.queueOrder ?? a.i) - (b.d.queueOrder ?? b.i) || a.i - b.i)
    .map(({ d }) => d);
}

/** Divisões com dias fixos (Cenário A), na ordem em que foram criadas. */
export const fixedDaysOf = (r: Routine) => r.days.filter(isFixed);

/** Reescreve `queueOrder` 0..n-1 seguindo a ordem dada (dias fixos ficam sem posição). */
function withQueue(r: Routine, ordered: RoutineDay[]): Routine {
  const pos = new Map(ordered.map((d, i) => [d.id, i]));
  return {
    ...r,
    days: r.days.map((d) => (isFixed(d) ? { ...d, queueOrder: undefined } : { ...d, queueOrder: pos.get(d.id) ?? ordered.length })),
  };
}

/**
 * Rotação da fila ao concluir uma divisão: ela desce para a última posição.
 * Idempotente por sessão (a mesma sessão não gira a fila duas vezes).
 * Divisões com dias fixos não participam da fila → rotina inalterada.
 */
export function rotateQueue(r: Routine, dayId: string, sessionId?: string): Routine {
  const day = r.days.find((d) => d.id === dayId);
  if (!day || isFixed(day)) return r;
  if (sessionId && day.lastCompletedSessionId === sessionId) return r;
  const q = queueOf(r).filter((d) => d.id !== dayId);
  const rotated = withQueue(r, [...q, day]);
  return sessionId ? { ...rotated, days: rotated.days.map((d) => (d.id === dayId ? { ...d, lastCompletedSessionId: sessionId } : d)) } : rotated;
}

/** Desfaz a rotação (sessão descartada): a divisão volta ao topo da fila. */
export function undoRotation(r: Routine, sessionId: string): Routine {
  const day = r.days.find((d) => d.lastCompletedSessionId === sessionId);
  if (!day || isFixed(day)) return r;
  const q = queueOf(r).filter((d) => d.id !== day.id);
  const back = withQueue(r, [day, ...q]);
  return { ...back, days: back.days.map((d) => (d.id === day.id ? { ...d, lastCompletedSessionId: undefined } : d)) };
}

/** Move uma divisão da fila uma posição para cima (-1) ou para baixo (+1). */
export function moveInQueue(r: Routine, dayId: string, delta: -1 | 1): Routine {
  const q = queueOf(r);
  const i = q.findIndex((d) => d.id === dayId);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= q.length) return r;
  [q[i], q[j]] = [q[j], q[i]];
  return withQueue(r, q);
}

/** Insere/atualiza uma divisão respeitando a fila (nova sem dias → fim da fila; ganhou dias → sai da fila). */
export function upsertDay(r: Routine, day: RoutineDay): Routine {
  const exists = r.days.some((d) => d.id === day.id);
  const days = exists ? r.days.map((d) => (d.id === day.id ? day : d)) : [...r.days, day];
  const next = { ...r, days };
  const wasQueued = exists && !isFixed(r.days.find((d) => d.id === day.id)!);
  const q = queueOf({ ...next, days: days.map((d) => (d.id === day.id && !wasQueued ? { ...d, queueOrder: Number.MAX_SAFE_INTEGER } : d)) });
  return deriveRoutineMeta(withQueue(next, q));
}

export function removeDay(r: Routine, dayId: string): Routine {
  const next = { ...r, days: r.days.filter((d) => d.id !== dayId) };
  return deriveRoutineMeta(withQueue(next, queueOf(next)));
}

/** Estimativa de duração (min) a partir dos itens. */
export function estimateMinutes(items: RoutineItem[]): number {
  const m = items.reduce((a, it) => {
    const rx = it.prescription;
    if (rx.kind === 'martial') return a + martialMinutes(rx) + rx.restS / 60;
    if (it.circuit) return a + 1.5 * it.circuit.rounds + it.circuit.restS / 60;
    return a + rx.sets.reduce((x, s) => x + 1 + s.restS / 60, 0);
  }, 0);
  return Math.max(items.length ? 10 : 0, Math.round(m / 5) * 5);
}

/** Recalcula modalidade, híbrido e tag a partir dos exercícios de todas as divisões. */
export function deriveRoutineMeta(r: Routine): Routine {
  const kinds = [...new Set(r.days.flatMap((d) => d.items.map((i) => i.prescription.kind)))] as Modality[];
  const summary = kinds.length
    ? `${r.days.length} treino(s) • ${kinds.map((k) => MODALITY_LABEL[k]).join(' + ')}`
    : `${r.days.length} treino(s) • sem exercícios ainda`;
  // Rotinas criadas pelo usuário têm `comment` (mesmo vazio); as de exemplo mantêm a descrição original.
  const description = r.comment !== undefined ? r.comment.trim() || summary : r.description || summary;
  if (kinds.length === 0) return { ...r, isHybrid: false, description };
  const isHybrid = kinds.length > 1;
  const modality = kinds[0];
  return {
    ...r,
    modality,
    isHybrid,
    goal: r.goal ?? (modality === 'strength' ? 'hypertrophy' : modality === 'calisthenics' ? 'skill' : 'conditioning'),
    tag: r.tag === 'Personalizado' || r.tag === 'Híbrido' ? (isHybrid ? 'Híbrido' : 'Personalizado') : r.tag,
    description,
  };
}

// ------------------------------------------------------------------ agenda

export interface PlannedWorkout {
  routine: Routine;
  day: RoutineDay;
  date: number;
  /** 'date' = agendado manualmente para a data; 'weekday' = dia fixo da semana da divisão. */
  source: 'date' | 'weekday';
  /** Só para source='date'. */
  scheduleId?: string;
}

/**
 * Treinos previstos para uma data: agendamentos avulsos + divisões com dia fixo naquele dia da semana.
 * Dias fixos só são projetados de `fromDate` em diante (não marcam o passado como "perdido").
 */
export function plannedOn(date: number, routines: Routine[], schedule: ScheduledWorkout[], fromDate = -Infinity): PlannedWorkout[] {
  const t = startOfDay(date);
  const out: PlannedWorkout[] = [];
  for (const s of schedule) {
    if (s.date !== t) continue;
    const routine = routines.find((r) => r.id === s.routineId);
    const day = routine?.days.find((d) => d.id === s.dayId);
    if (routine && day) out.push({ routine, day, date: t, source: 'date', scheduleId: s.id });
  }
  if (t >= fromDate) {
    const wd = new Date(t).getDay() as Weekday;
    for (const routine of routines) {
      for (const day of routine.days) {
        if (day.weekdays?.includes(wd) && !out.some((p) => p.day.id === day.id)) out.push({ routine, day, date: t, source: 'weekday' });
      }
    }
  }
  return out;
}

const doneOn = (sessions: Session[], dayId: string, date: number) =>
  sessions.some((x) => x.status === 'completed' && x.routineDayId === dayId && sameDay(x.startedAt, date));

/** Rotina ativa: a escolhida pelo usuário; senão a do último treino concluído; senão a primeira. */
export function activeRoutineOf(routines: Routine[], sessions: Session[], activeRoutineId?: string): Routine | undefined {
  return (
    routines.find((r) => r.id === activeRoutineId && r.days.length) ??
    routines.find((r) => r.id === sessions.find((s) => s.status === 'completed' && s.routineId)?.routineId && r.days.length) ??
    routines.find((r) => r.days.length)
  );
}

export interface NextWorkout {
  routine: Routine;
  day: RoutineDay;
  /** Data em que está previsto (agenda) — ausente quando vem da fila. */
  scheduledFor?: number;
  source: 'date' | 'weekday' | 'queue';
}

/**
 * Próximo treino da Home:
 *  1. previsto para HOJE (agendamento avulso ou dia fixo) e ainda não feito hoje;
 *  2. topo da fila de rotação da rotina ativa;
 *  3. próximo previsto nos próximos 7 dias.
 */
export function nextWorkout(
  routines: Routine[],
  sessions: Session[],
  schedule: ScheduledWorkout[] = [],
  now = Date.now(),
  activeRoutineId?: string,
): NextWorkout | undefined {
  const today = startOfDay(now);
  const todays = plannedOn(today, routines, schedule, today).filter((p) => !doneOn(sessions, p.day.id, today) && p.day.items.length);
  if (todays.length) return { routine: todays[0].routine, day: todays[0].day, scheduledFor: today, source: todays[0].source };

  const active = activeRoutineOf(routines, sessions, activeRoutineId);
  const head = active && queueOf(active).find((d) => d.items.length);
  if (active && head) return { routine: active, day: head, source: 'queue' };

  for (let i = 1; i <= 7; i++) {
    const t = today + i * DAY_MS;
    const p = plannedOn(t, routines, schedule, today).find((x) => x.day.items.length);
    if (p) return { routine: p.routine, day: p.day, scheduledFor: t, source: p.source };
  }
  const any = routines.find((r) => r.days.some((d) => d.items.length));
  const day = any?.days.find((d) => d.items.length);
  return any && day ? { routine: any, day, source: 'queue' } : undefined;
}

export const weekdaysLabel = (wds?: Weekday[]) => {
  if (!wds?.length) return '';
  const order: Weekday[] = [1, 2, 3, 4, 5, 6, 0];
  const names = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  return order.filter((d) => wds.includes(d)).map((d) => names[d]).join(' • ');
};
