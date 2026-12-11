import { doneCount, exerciseProgress } from '../progress';
import type { PhaseSpec } from '../timerMachine';

const work = (blockIndex: number, entryIndex: number): PhaseSpec =>
  ({ kind: 'ACTIVE_WORK', label: '', autoAdvance: false, ref: { blockIndex, entryIndex } }) as PhaseSpec;
const rest = { kind: 'REST', label: '', autoAdvance: true } as PhaseSpec;

describe('exercícios feitos / pendentes', () => {
  const plan = [work(0, 0), rest, work(0, 1), rest, work(0, 2), work(1, 0), work(1, 1), work(2, 0)];

  it('feito quando todas as séries foram registradas, em andamento com parte, pendente sem nenhuma', () => {
    const p = exerciseProgress(plan, 3, [
      { blockIndex: 0, entryIndex: 0 }, { blockIndex: 0, entryIndex: 1 }, { blockIndex: 0, entryIndex: 2 },
      { blockIndex: 1, entryIndex: 0 },
    ]);
    expect(p.map((b) => [b.planned, b.done, b.status])).toEqual([[3, 3, 'done'], [2, 1, 'partial'], [1, 0, 'pending']]);
    expect(doneCount(p)).toBe(1);
  });

  it('sem sessão: tudo pendente; série repetida não conta duas vezes', () => {
    expect(exerciseProgress(plan, 3).every((b) => b.status === 'pending')).toBe(true);
    const p = exerciseProgress(plan, 3, [{ blockIndex: 2, entryIndex: 0 }, { blockIndex: 2, entryIndex: 0 }]);
    expect(p[2]).toMatchObject({ planned: 1, done: 1, status: 'done' });
  });
});
