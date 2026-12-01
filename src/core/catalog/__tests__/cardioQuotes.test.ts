import { buildPlan, quickItemsFor } from '../../../features/player/engine/plans';
import { entryStimulus, sessionMuscleLoad } from '../../../features/fatigue/fatigue';
import { describeRx } from '../../../features/workouts/describe';
import { describeEntries, summarize } from '../../../features/report/summary';
import { filterExercises } from '../../../features/catalog/catalogFilter';
import { Prescription } from '../../domain/types';
import { BASE_QUOTES, QUOTES, quoteOfDay } from '../quotes';
import { HERO_QUOTES } from '../quotesHeroes';

describe('cardio no catálogo de musculação', () => {
  it('7 aparelhos/modos no grupo Cardio (esteira, corda, escada…)', () => {
    const cardio = filterExercises({ modality: 'strength', group: 'cardio' });
    expect(cardio.map((e) => e.id)).toEqual(['esteira_caminhada', 'esteira_corrida', 'pular_corda_cardio', 'escada_simulador', 'bicicleta_ergometrica', 'eliptico', 'remo_ergometro']);
    expect(filterExercises({ q: 'esteira' }).length).toBeGreaterThanOrEqual(2);
  });

  it('vira uma série cronometrada (contagem regressiva com bipes, avança sozinha)', () => {
    const items = quickItemsFor('esteira_caminhada');
    expect(items[0].prescription).toEqual({ kind: 'strength', sets: [{ reps: 0, kg: 0, restS: 60, durationS: 1800 }] });
    expect(Prescription.safeParse(items[0].prescription).success).toBe(true);
    expect(describeRx(items[0])).toBe('30 min de cardio');
    const work = buildPlan(items, 1).find((p) => p.kind === 'ACTIVE_WORK')!;
    expect(work).toMatchObject({ durationMs: 1_800_000, autoAdvance: true, countdownBeeps: true });
  });

  it('conta como estímulo leve na fadiga e como tempo de trabalho no relatório', () => {
    const r = { kind: 'strength' as const, reps: 0, kg: 0, durationS: 1800 };
    expect(entryStimulus(r, 80)).toBeCloseTo(6);
    const e = { id: 'c', exerciseId: 'esteira_corrida', blockIndex: 0, entryIndex: 0, completedAt: 0, result: r };
    expect(sessionMuscleLoad([e], 80).calves).toBeGreaterThan(0);
    expect(summarize([e], 'strength', 1800, 80)).toMatchObject({ workS: 1800, sets: 0, tonnageKg: 0 });
    expect(describeEntries([e])).toBe('30 min de cardio');
  });
});

describe('frases motivacionais', () => {
  it('360 frases inspiradas em animes/Marvel + as 40 do Treine, sem repetição', () => {
    expect(HERO_QUOTES).toHaveLength(360);
    expect(HERO_QUOTES[0]).toEqual({ text: 'Seu limite existe para ser ultrapassado.', ref: 'Goku — Dragon Ball Z', category: 'Determinação e superação', universe: 'anime' });
    expect(HERO_QUOTES[359].universe).toBe('marvel');
    expect(QUOTES).toHaveLength(new Set([...BASE_QUOTES, ...HERO_QUOTES.map((q) => q.text)]).size);
    for (const q of BASE_QUOTES) expect(QUOTES).toContain(q);
  });

  it('frase do dia percorre a lista inteira antes de repetir', () => {
    const start = new Date(2026, 0, 1, 12).getTime();
    const seen = new Set(Array.from({ length: QUOTES.length }, (_, d) => quoteOfDay(start + d * 86_400_000)));
    expect(seen.size).toBe(QUOTES.length);
    expect(quoteOfDay(start)).toBe(quoteOfDay(start + 5 * 3_600_000));
  });
});
