import { getExercise } from '../../../core/catalog/exercises';
import { SEED_ROUTINES } from '../../../core/catalog/seedRoutines';
import { content } from '../background/workoutService';
import { buildPlan } from '../engine/plans';
import { createTimer, TimerEvent, TimerState, transition } from '../engine/timerMachine';
import { liveSummary } from '../liveSummary';

// O store (áudio/AsyncStorage) não interessa aqui: só o texto gerado.
jest.mock('../playerStore', () => ({ usePlayer: { getState: jest.fn(), subscribe: jest.fn() } }));

const T0 = 1_000_000;
const run = (s: TimerState, ...events: TimerEvent[]) => events.reduce((acc, e) => transition(acc, e).state, s);
const items = SEED_ROUTINES[0].days[0].items.filter((i) => i.prescription.kind === 'strength').slice(0, 2);
const plan = buildPlan(items, 1);

describe('liveSummary (texto do card flutuante e da notificação)', () => {
  it('na preparação mostra a 1ª série do 1º exercício e o próximo exercício', () => {
    const s = run(createTimer(plan), { type: 'START', now: T0 });
    const sum = liveSummary(s, items, {});
    expect(sum.status).toBe('PREPARE');
    expect(sum.title).toBe(getExercise(items[0].exerciseId)?.name);
    expect(sum.detail).toMatch(/^Série 1 de \d+ • \d+ reps/);
    expect(sum.next).toBe(getExercise(items[1].exerciseId)?.name);
  });

  it('em trabalho usa o peso/reps editados no rascunho', () => {
    let s = run(createTimer(plan), { type: 'START', now: T0 });
    s = run(s, { type: 'SKIP', now: T0 + 1000 });
    expect(s.status).toBe('ACTIVE_WORK');
    const sum = liveSummary(s, items, { '0:0': { kg: 62.5, reps: 7 } });
    expect(sum.status).toBe('WORK');
    expect(sum.detail).toContain('7 reps • 62,5 kg');
  });

  it('pausado e concluído', () => {
    let s = run(createTimer(plan), { type: 'START', now: T0 }, { type: 'PAUSE', now: T0 + 500 });
    expect(liveSummary(s, items, {}).status).toBe('PAUSED');
    s = { ...s, status: 'COMPLETED', index: s.plan.length };
    expect(liveSummary(s, items, {})).toMatchObject({ status: 'COMPLETED', progress: 1 });
  });

  it('a notificação escapa HTML e troca as ações conforme a fase', () => {
    let s = run(createTimer(plan), { type: 'START', now: T0 });
    const prep = content(s, items, {});
    expect(prep.actions.map((a) => a.id)).toEqual(['plus15', 'pause', 'skip']);
    expect(prep.title.startsWith('<b>')).toBe(true);
    s = run(s, { type: 'SKIP', now: T0 + 1000 });
    expect(content(s, items, {}).actions.map((a) => a.id)).toEqual(['done', 'pause', 'skip']);
    const html = content(s, [{ ...items[0], exerciseId: 'nao-existe' }, items[1]], {});
    expect(html.title).not.toMatch(/<(?!\/?b>)/);
  });
});
