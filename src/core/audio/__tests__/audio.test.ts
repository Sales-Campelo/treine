import { SEED_ROUTINES } from '../../catalog/seedRoutines';
import { spokenShort, STRIKES } from '../../catalog/martial/strikes';
import { RoutineItem } from '../../domain/types';
import { buildPlan, quickItems, quickItemsFor } from '../../../features/player/engine/plans';
import { createTimer, Effect, phaseCues, PhaseSpec, planHasVoice, transition, TimerState, TimerEvent } from '../../../features/player/engine/timerMachine';
import { strikeTimeline } from '../../../features/martial/callout';
import { COACH_PITCH, COACH_RATE, effectiveRate, pickVoice, speechSegments, STRIKE_SEPARATOR, VoiceInfo } from '../voiceSelect';

const allEffects = (plan: PhaseSpec[]): Effect[] =>
  plan.flatMap((p) => [...(p.onEnter ?? []), ...phaseCues(p, p.targetMs ?? null).flatMap((c) => c.effects)]);
const run = (s: TimerState, ...events: TimerEvent[]) => {
  const effects: Effect[] = [];
  for (const e of events) {
    const t = transition(s, e);
    s = t.state;
    effects.push(...t.effects);
  }
  return { s, effects };
};
const dayItems = (dayId: string) => SEED_ROUTINES.flatMap((r) => r.days).find((d) => d.id === dayId)!.items;

describe('áudio por modalidade', () => {
  const silent: [string, RoutineItem[]][] = [
    ['musculação (ficha)', SEED_ROUTINES[0].days[0].items],
    ['musculação (treino livre)', quickItems('strength')],
    ['calistenia (séries + isometria)', dayItems('d_cali_pull')],
    ['calistenia (ciclo)', dayItems('d_cali_ciclo')],
    ['calistenia (EMOM)', dayItems('d_cali_emom')],
    ['calistenia (AMRAP)', [{ id: 'a', exerciseId: 'pushups', prescription: { kind: 'calisthenics', sets: [{ mode: 'reps', reps: 10, restS: 0, level: 1, loadKg: 0 }], timed: { kind: 'amrap', minutes: 5 } } }]],
  ];

  it.each(silent)('%s: nenhuma fala, só sons', (_n, items) => {
    const plan = buildPlan(items, 1);
    const fx = allEffects(plan);
    expect(fx.some((e) => e.type === 'speak')).toBe(false);
    expect(fx.some((e) => e.type === 'sound')).toBe(true);
    expect(planHasVoice(plan)).toBe(false);
  });

  it('musculação: conclusão com gongo e sem voz', () => {
    const plan = buildPlan(quickItems('strength'), 1);
    let { s } = run(createTimer(plan), { type: 'START', now: 0 });
    let effects: Effect[] = [];
    for (let i = 0; i < 20 && s.status !== 'COMPLETED'; i++) ({ s, effects } = run(s, { type: 'SKIP', now: 1000 * (i + 1) }));
    expect(s.status).toBe('COMPLETED');
    expect(effects).toContainEqual({ type: 'sound', sound: 'gong' });
    expect(effects.some((e) => e.type === 'speak')).toBe(false);
  });

  it('artes marciais: narração (golpes estruturados) + gongo + bipes', () => {
    const plan = buildPlan(quickItemsFor('am_boxe_01'), 1);
    const fx = allEffects(plan);
    expect(planHasVoice(plan)).toBe(true);
    expect(fx).toContainEqual({ type: 'speak', text: 'Round 1! Combo:', combo: ['1', '2', 'S1D'] }); // instrução completa
    expect(fx).toContainEqual({ type: 'speak', text: '', combo: ['1', '2', 'S1D'], short: true }); // repetição abreviada
    expect(fx).toContainEqual({ type: 'sound', sound: 'gong' });
    expect(fx).toContainEqual({ type: 'sound', sound: 'beep' });
    const total = plan.reduce((a, p) => a + (p.durationMs ?? 0), 0);
    const end = run(createTimer(plan), { type: 'START', now: 0 }, { type: 'TICK', now: total });
    expect(end.effects).toContainEqual({ type: 'speak', text: 'Treino concluído. Excelente trabalho!' });
  });

  it('treino híbrido começando por musculação: preparação sem voz; o bloco de luta fala', () => {
    const items = [...quickItems('strength'), ...quickItemsFor('am_hiit_01')];
    const plan = buildPlan(items, 1);
    expect(plan[0].kind).toBe('PREPARE');
    expect((plan[0].onEnter ?? []).some((e) => e.type === 'speak')).toBe(false);
    expect(plan.filter((p) => p.ref?.blockIndex === 0).flatMap((p) => p.onEnter ?? []).some((e) => e.type === 'speak')).toBe(false);
    expect(planHasVoice(plan)).toBe(true);
  });

  it('isometria: bipes nos 3 s antes da meta e sino ao atingir, sem voz', () => {
    const hold: PhaseSpec = { kind: 'ACTIVE_WORK', durationMs: null, targetMs: 30_000, autoAdvance: false, label: 'Prancha' };
    let { s, effects } = run(createTimer([hold]), { type: 'START', now: 0 });
    const heard: string[] = [];
    for (let t = 26_000; t <= 30_000; t += 1000) {
      ({ s, effects } = run(s, { type: 'TICK', now: t }));
      for (const e of effects) heard.push(e.type === 'sound' ? e.sound : e.type);
    }
    expect(heard.filter((x) => x !== 'haptic')).toEqual(['beep', 'beep', 'beep', 'bell']);
    expect(heard).not.toContain('speak');
  });
});

describe('voz natural pt-BR', () => {
  const v = (name: string, language = 'pt-BR', quality = 'Default', identifier = name): VoiceInfo => ({ name, language, quality, identifier });

  it('Edge/Windows: prefere "Microsoft Francisca Online (Natural)" à voz padrão', () => {
    const voices = [v('Microsoft Maria - Portuguese (Brazil)'), v('Microsoft Francisca Online (Natural) - Portuguese (Brazil)'), v('Microsoft Antonio Online (Natural) - Portuguese (Brazil)'), v('Microsoft Zira', 'en-US')];
    expect(pickVoice(voices)?.name).toMatch(/Natural/);
  });

  it('Chrome: prefere "Google português do Brasil" à voz local do sistema', () => {
    const voices = [v('Microsoft Daniel - Portuguese (Brazil)'), v('Google português do Brasil'), v('Google US English', 'en-US')];
    expect(pickVoice(voices)?.name).toBe('Google português do Brasil');
  });

  it('iOS: prefere a voz Enhanced/Premium (Luciana) à compacta', () => {
    const voices = [
      v('Luciana', 'pt-BR', 'Default', 'com.apple.voice.compact.pt-BR.Luciana'),
      v('Luciana (Enhanced)', 'pt-BR', 'Enhanced', 'com.apple.voice.enhanced.pt-BR.Luciana'),
      v('Joana', 'pt-PT', 'Enhanced', 'com.apple.voice.enhanced.pt-PT.Joana'),
    ];
    expect(pickVoice(voices)?.identifier).toBe('com.apple.voice.enhanced.pt-BR.Luciana');
  });

  it('Android: prefere a voz de rede (network) e aceita pt_BR / pt-br-x-…', () => {
    const voices = [v('pt-br-x-afs-local', 'pt_BR'), v('pt-br-x-afs-network', 'pt_BR'), v('en-us-x-sfg-network', 'en_US')];
    expect(pickVoice(voices)?.identifier).toBe('pt-br-x-afs-network');
  });

  it('sem pt-BR usa pt-PT; sem português nenhum devolve undefined (padrão do idioma)', () => {
    expect(pickVoice([v('Joana', 'pt-PT'), v('Samantha', 'en-US')])?.name).toBe('Joana');
    expect(pickVoice([v('Samantha', 'en-US')])).toBeUndefined();
  });

  it('ritmo de treinador: rate ~1,08 e pitch natural, com o ajuste do perfil limitado', () => {
    expect(COACH_RATE).toBeGreaterThanOrEqual(1.05);
    expect(COACH_RATE).toBeLessThanOrEqual(1.1);
    expect(COACH_PITCH).toBe(1);
    expect(effectiveRate(1)).toBeCloseTo(1.08);
    expect(effectiveRate(5)).toBe(1.6);
    expect(effectiveRate(0.1)).toBe(0.6);
  });

  it('pausas curtas entre golpes no visor acompanham o ritmo', () => {
    const tl = strikeTimeline(['1', '2', '3'], 1);
    expect(tl[1].start - (tl[0].start + tl[0].dur)).toBeGreaterThan(250); // pausa das reticências
  });
});

describe('fala híbrida: MP3 pré-gravado → voz neural', () => {
  const tts = (c: string) => STRIKES[c]?.tts ?? c;

  it('sem nenhum MP3: frase única com reticências entre os golpes', () => {
    expect(speechSegments('Prepare-se! Round 1:', ['1', '2', '3'], tts, () => false)).toEqual([
      { kind: 'tts', text: `Prepare-se! Round 1: Jab${STRIKE_SEPARATOR}Direto${STRIKE_SEPARATOR}Cruzado` },
    ]);
    expect(speechSegments('', ['1', '2', 'S1'], tts, () => false)).toEqual([{ kind: 'tts', text: 'Jab... Direto... Esquiva' }]);
  });

  it('golpe com MP3 toca o arquivo; os vizinhos sem MP3 seguem na voz', () => {
    const hasClip = (c: string) => c === '1';
    expect(speechSegments('', ['1', '2', '3', '1'], tts, hasClip)).toEqual([
      { kind: 'clip', code: '1' },
      { kind: 'tts', text: 'Direto... Cruzado' },
      { kind: 'clip', code: '1' },
    ]);
  });

  it('abreviado: nome curto, vírgulas e sempre na voz (sem clipes)', () => {
    expect(speechSegments('', ['1', '4', 'S1D', 'K1'], spokenShort, () => true, true)).toEqual([
      { kind: 'tts', text: 'Jab, Cruzado, Esquiva, Low kick' },
    ]);
    expect(strikeTimeline(['1', '4', 'S1D'], 1, true).at(-1)!.start).toBeLessThan(strikeTimeline(['1', '4', 'S1D'], 1).at(-1)!.start);
  });

  it('todos com MP3: só clipes (a frase de abertura continua na voz)', () => {
    expect(speechSegments('Round 2:', ['1', '2'], tts, () => true)).toEqual([
      { kind: 'tts', text: 'Round 2:' },
      { kind: 'clip', code: '1' },
      { kind: 'clip', code: '2' },
    ]);
  });
});
