import { Routine, RoutineDay, Session, Weekday } from '../types';
import {
  activeRoutineOf, deriveRoutineMeta, moveInQueue, nextWorkout, plannedOn, queueOf, removeDay, rotateQueue, undoRotation, upsertDay,
} from '../routinePlan';

const item = (id: string) => ({ id, exerciseId: 'supino_reto_smith', prescription: { kind: 'strength' as const, sets: [{ reps: 10, kg: 40, restS: 60 }] } });
const day = (id: string, weekdays?: Weekday[]): RoutineDay => ({ id, name: `Treino ${id}`, estMinutes: 40, items: [item(`i${id}`)], weekdays });
const routine = (days: RoutineDay[], id = 'r1'): Routine => ({
  id, name: 'Hipertrofia ABCD', comment: '', modality: 'strength', goal: 'hypertrophy', tag: 'Personalizado', description: '', days,
});
const names = (r: Routine) => queueOf(r).map((d) => d.id).join('');

// quinta-feira, 26/11/2026 10:00
const NOW = new Date(2026, 10, 26, 10).getTime();
const done = (dayId: string, at: number, routineId = 'r1', id = `s-${dayId}-${at}`): Session => ({
  id, modality: 'strength', title: dayId, routineId, routineDayId: dayId, status: 'completed', startedAt: at, activeSeconds: 0, entries: [], summary: {},
});

describe('fila de rotação (Cenário B)', () => {
  const abcd = routine([day('A'), day('B'), day('C'), day('D')]);

  it('ordem inicial = ordem de criação', () => {
    expect(names(abcd)).toBe('ABCD');
  });

  it('concluir o topo manda para o fim: A→B→C→D→A', () => {
    let r = abcd;
    const seen: string[] = [];
    for (let i = 0; i < 6; i++) {
      const top = queueOf(r)[0].id;
      seen.push(top);
      r = rotateQueue(r, top, `s${i}`);
    }
    expect(seen.join('')).toBe('ABCDAB');
    expect(names(r)).toBe('CDAB');
  });

  it('concluir uma divisão fora do topo também a manda para o fim', () => {
    expect(names(rotateQueue(abcd, 'C', 's1'))).toBe('ABDC');
  });

  it('é idempotente por sessão (sync reenviando não gira duas vezes)', () => {
    const once = rotateQueue(abcd, 'A', 's1');
    expect(rotateQueue(once, 'A', 's1')).toBe(once);
    expect(names(once)).toBe('BCDA');
  });

  it('descartar o registro desfaz: a divisão volta ao topo', () => {
    const r = rotateQueue(abcd, 'A', 's1');
    expect(names(undoRotation(r, 's1'))).toBe('ABCD');
    expect(undoRotation(r, 'outra')).toBe(r);
  });

  it('reordenar manualmente', () => {
    expect(names(moveInQueue(abcd, 'C', -1))).toBe('ACBD');
    expect(names(moveInQueue(abcd, 'A', -1))).toBe('ABCD');
  });
});

describe('dias fixos (Cenário A) × fila', () => {
  it('divisões com dias não entram na fila e não giram', () => {
    const r = routine([day('A'), day('Boxe', [1, 3]), day('B')]);
    expect(names(r)).toBe('AB');
    expect(rotateQueue(r, 'Boxe', 's1')).toBe(r);
  });

  it('nova divisão sem dias entra no fim; ganhar dias tira da fila; perder dias volta no fim', () => {
    let r = routine([day('A'), day('B')]);
    r = upsertDay(r, day('C'));
    expect(names(r)).toBe('ABC');
    r = upsertDay(r, { ...r.days.find((d) => d.id === 'A')!, weekdays: [5] });
    expect(names(r)).toBe('BC');
    r = upsertDay(r, { ...r.days.find((d) => d.id === 'A')!, weekdays: [] });
    expect(names(r)).toBe('BCA');
  });

  it('remover divisão renormaliza a fila', () => {
    const r = removeDay(routine([day('A'), day('B'), day('C')]), 'B');
    expect(names(r)).toBe('AC');
    expect(queueOf(r).map((d) => d.queueOrder)).toEqual([0, 1]);
  });
});

describe('agenda e próximo treino', () => {
  const thu = new Date(2026, 10, 26).getTime(); // quinta
  const r = routine([day('A'), day('B'), day('Boxe', [4])]); // Boxe toda quinta

  it('plannedOn projeta dias fixos e junta agendamentos avulsos', () => {
    const p = plannedOn(thu, [r], [{ id: 'x', date: thu, routineId: 'r1', dayId: 'B' }]);
    expect(p.map((x) => `${x.day.id}:${x.source}`)).toEqual(['B:date', 'Boxe:weekday']);
    expect(plannedOn(thu, [r], [], thu + 86_400_000)).toEqual([]); // não projeta no passado
  });

  it('hoje com dia fixo → próximo treino é o do dia', () => {
    expect(nextWorkout([r], [], [], NOW, 'r1')).toMatchObject({ source: 'weekday', day: { id: 'Boxe' } });
  });

  it('dia fixo de hoje já feito → topo da fila da rotina ativa', () => {
    const n = nextWorkout([r], [done('Boxe', NOW - 3_600_000)], [], NOW, 'r1');
    expect(n).toMatchObject({ source: 'queue', day: { id: 'A' } });
  });

  it('a fila gira conforme os treinos concluídos', () => {
    const rotated = rotateQueue(routine([day('A'), day('B'), day('C')]), 'A', 's1');
    expect(nextWorkout([rotated], [], [], NOW, 'r1')).toMatchObject({ source: 'queue', day: { id: 'B' } });
  });

  it('rotina ativa: escolhida > última usada > primeira com treinos', () => {
    const r2 = routine([day('X')], 'r2');
    const empty = routine([], 'r0');
    expect(activeRoutineOf([empty, r, r2], [], 'r2')?.id).toBe('r2');
    expect(activeRoutineOf([empty, r, r2], [done('X', NOW, 'r2')])?.id).toBe('r2');
    expect(activeRoutineOf([empty, r, r2], [])?.id).toBe('r1');
  });
});

describe('metadados derivados', () => {
  it('rotina vazia mostra resumo; híbrida é detectada', () => {
    expect(deriveRoutineMeta(routine([])).description).toBe('0 treino(s) • sem exercícios ainda');
    const hy = deriveRoutineMeta(routine([
      day('A'),
      { id: 'K', name: 'Boxe', estMinutes: 30, items: [{ id: 'k', exerciseId: 'boxing_rounds', prescription: { kind: 'martial', rounds: 3, workS: 180, restS: 60, prepareS: 10, comboIds: [], calloutEveryS: 12, randomize: true } }] },
    ]));
    expect(hy.isHybrid).toBe(true);
    expect(hy.tag).toBe('Híbrido');
  });

  it('comentário do usuário vira a descrição', () => {
    expect(deriveRoutineMeta({ ...routine([day('A')]), comment: 'Foco em progressão de carga' }).description).toBe('Foco em progressão de carga');
  });
});
