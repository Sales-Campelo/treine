import catalog from '../../../core/catalog/martial/artes_marciais_catalogo.json';
import { GODS_ROUTINE } from '../../../core/catalog/godsRoutine';
import { SEED_ROUTINES } from '../../../core/catalog/seedRoutines';
import { STRIKES } from '../../../core/catalog/martial/strikes';
import { roundCombos } from '../../../core/domain/martialRx';
import { MartialRx, Prescription, Stance } from '../../../core/domain/types';
import { buildPlan, INSTRUCTION_MS, quickItemsFor, roundTimeline } from '../../player/engine/plans';
import { comboSpeechMs, martialRoundClock } from '../callout';
import { comboViolations, generateSession } from '../generator';
import { addCombo, copyRound, newCustomItem, normalizeMartial, removeCombo, removeRound, setCombo, setRoundCount, setStance, setStyle, setTiming, toEditable } from '../martialEdit';
import { GUARDS, MOTIONS, poseAt, STANCE_MIRRORED } from '../strikePoses';

const rxOf = (it: { prescription: unknown }) => it.prescription as MartialRx;

describe('dicionário completo do boxe', () => {
  it('37 movimentos: golpes 1–6, variações, defesas e movimentação de pernas', () => {
    expect(Object.keys(STRIKES)).toHaveLength(Object.keys(catalog.golpes_base).length);
    expect(Object.keys(STRIKES)).toHaveLength(39);
    for (const c of ['4B', '5B', 'OH', 'BO', 'GZ', 'SM', 'CH']) expect(STRIKES[c].category).toBe('punch');
    for (const c of ['PR', 'DK', 'SR', 'CL']) expect(STRIKES[c].category).toBe('defense');
    for (const c of ['STF', 'STB', 'PV', 'SS', 'SW', 'PD', 'CR']) expect(STRIKES[c].category).toBe('footwork');
    expect(STRIKES.OH).toMatchObject({ name: 'Overhand', side: 'rear', tts: 'Overhand' });
  });

  it('todo movimento tem animação própria e fica no quadro em qualquer guarda', () => {
    for (const code of Object.keys(STRIKES)) {
      expect(MOTIONS[code]).toBeDefined();
      for (const stance of Object.keys(GUARDS) as Stance[]) {
        for (const p of [0.2, 0.45, 0.8]) {
          for (const [x, y] of Object.values(poseAt(code, p, stance).pose)) {
            expect(x).toBeGreaterThan(5);
            expect(x).toBeLessThan(195);
            expect(y).toBeGreaterThan(5);
            expect(y).toBeLessThan(197);
          }
        }
      }
    }
  });

  it('guardas: canhota espelhada, peek-a-boo com luvas altas, philly com a mão da frente baixa', () => {
    expect(STANCE_MIRRORED.southpaw).toBe(true);
    expect(STANCE_MIRRORED.orthodox).toBe(false);
    expect(GUARDS.peekaboo.leadHand[1]).toBeLessThan(GUARDS.orthodox.leadHand[1]);
    expect(GUARDS.philly.leadHand[1]).toBeGreaterThan(GUARDS.orthodox.leadHand[1] + 30);
    expect(poseAt(undefined, 0.5, 'philly').pose).toEqual(GUARDS.philly);
  });

  it('footwork desloca o corpo inteiro (entra e sai) e volta para a guarda', () => {
    const mid = poseAt('STF', 0.45).pose;
    expect(mid.head[0]).toBeGreaterThan(GUARDS.orthodox.head[0] + 10);
    expect(poseAt('STB', 0.45).pose.head[0]).toBeLessThan(GUARDS.orthodox.head[0] - 10);
    expect(poseAt('STF', 1).pose).toEqual(GUARDS.orthodox);
  });

  it('gerador: footwork só a partir do intermediário, no máximo 1 por combo, nunca seguido', () => {
    for (let seed = 1; seed <= 60; seed++) {
      for (const level of ['beginner', 'intermediate', 'advanced'] as const) {
        const g = generateSession({ style: 'boxing', level, rounds: 6, workS: 120, restS: 30, seed });
        for (const r of g.rounds) {
          const fw = r.codes.filter((c) => STRIKES[c].category === 'footwork');
          if (level === 'beginner') expect(fw).toHaveLength(0);
          expect(fw.length).toBeLessThanOrEqual(1);
          expect(comboViolations(r.codes, 'boxing', level)).toEqual([]);
        }
      }
    }
    expect(comboViolations(['1', 'PV', 'SS', '2'], 'boxing', 'advanced')).toEqual(expect.arrayContaining(['movimentação demais', 'movimentações seguidas']));
    expect(comboViolations(['GZ', '2'], 'boxing', 'intermediate')).toContain('GZ fora do estilo/nível');
  });
});

describe('vários combos por round', () => {
  const item = newCustomItem('boxing', 'x');

  it('treino novo: 3 rounds × 3 min / 60 s com 2 combos cada, prescrição válida', () => {
    const rx = rxOf(item);
    expect(Prescription.safeParse(rx).success).toBe(true);
    expect(rx.rounds).toBe(3);
    expect(rx.roundPlan!.every((r) => roundCombos(r).length === 2)).toBe(true);
    expect(rx.roundPlan![0].codes).toEqual(roundCombos(rx.roundPlan![0])[0]);
    expect(rx.stance).toBe('orthodox');
  });

  it('motor: 10 s de instrução antes de cada combo, fora do tempo do round, e trabalho dividido igualmente', () => {
    const three = addCombo(item, 0, ['1', 'OH', 'PV']);
    const round1 = buildPlan([three], 1).find((p) => p.kind === 'ACTIVE_WORK')!;
    const rd = rxOf(three).roundPlan![0];
    const combos = roundCombos(rd);
    const ref = round1.ref!;
    expect(round1.durationMs).toBe(rd.workS * 1000 + 3 * INSTRUCTION_MS);
    expect(ref.workMs).toBe(rd.workS * 1000);
    const slice = (rd.workS * 1000) / 3;
    ref.segments!.forEach((g, k) => {
      expect(g.workStart - g.instrStart).toBe(INSTRUCTION_MS);
      expect(Math.abs(g.workEnd - g.workStart - slice)).toBeLessThanOrEqual(1);
      if (k > 0) expect(g.instrStart).toBe(ref.segments![k - 1].workEnd);
    });
    // Cada narração fala o combo do seu trecho; a 1ª de cada trecho é a instrução completa.
    ref.callouts!.forEach((t, k) => {
      const seg = ref.segments!.findLastIndex((g) => g.instrStart <= t);
      expect(ref.calloutCodes![k]).toEqual(combos[seg]);
      expect(ref.calloutShort![k]).toBe(t >= ref.segments![seg].workStart);
    });
    ref.segments!.forEach((g) => expect(ref.callouts).toContain(g.instrStart));
    expect(ref.calloutText![0]).toBe('Round 1! Combo 1:');
    const spoken = round1.cues!.map((c) => c.effects.find((e) => e.type === 'speak')).filter(Boolean);
    expect(spoken.map((e) => (e && e.type === 'speak' ? e.combo : undefined))).toEqual(ref.calloutCodes);
    expect(spoken.map((e) => (e && e.type === 'speak' ? !!e.short : undefined))).toEqual(ref.calloutShort);
    // "Round N!" vai junto com a 1ª instrução (não há outra fala no gongo).
    expect(round1.onEnter!.some((e) => e.type === 'speak')).toBe(false);
  });

  it('motor: 2 min com 4 combos → 30 s de trabalho por combo + 10 s de instrução cada', () => {
    const combos = [['1', '2'], ['1', '2', '3'], ['3', '2'], ['1', '1', '2']];
    const s = roundTimeline(120, 6, combos);
    expect(s.phaseMs).toBe(120_000 + 4 * INSTRUCTION_MS);
    expect(s.segments.map((g) => g.instrStart)).toEqual([0, 40_000, 80_000, 120_000]);
    expect(s.segments.map((g) => g.workEnd - g.workStart)).toEqual([30_000, 30_000, 30_000, 30_000]);
    expect([...new Set(s.comboIdx)]).toEqual([0, 1, 2, 3]);
  });

  it('repetições abreviadas: a próxima começa 2 s depois do fim da fala (nunca se sobrepõem)', () => {
    const long = ['1', '2', 'S1D', '4', '3B', 'S1E', '6'];
    const s = roundTimeline(180, 2, [long]);
    const reps = s.callouts.filter((_, k) => s.calloutShort[k]);
    expect(reps.length).toBeGreaterThan(1);
    const need = comboSpeechMs(long, 1, true);
    for (let i = 1; i < reps.length; i++) expect(Math.abs(reps[i] - reps[i - 1] - (need + 2000))).toBeLessThanOrEqual(1);
    // O intervalo configurado ("a cada X s") não dita mais o ritmo.
    const slow = roundTimeline(180, 30, [long]).callouts.filter((_, k) => k > 0);
    expect(slow[1] - slow[0]).toBeLessThan(30_000);
    // A 1ª repetição espera a instrução (fala completa) terminar.
    expect(reps[0]).toBeGreaterThanOrEqual(comboSpeechMs(long, 1, false, s.calloutText[0]));
    // Nada é narrado nos 10 s finais (contagem), exceto o mínimo de uma repetição por combo.
    expect(reps.every((t) => t <= s.phaseMs - 11_500)).toBe(true);
  });

  it('relógio do round congela durante a instrução e soma só o trabalho', () => {
    const tl = roundTimeline(60, 10, [['1', '2'], ['3', '2']]);
    const ref = { blockIndex: 0, entryIndex: 0, segments: tl.segments, workMs: 60_000 };
    const at = (ms: number) => martialRoundClock(ref, ms, tl.phaseMs);
    expect(at(0)).toMatchObject({ segIdx: 0, inInstruction: true, workLeftMs: 60_000, instrLeftMs: 10_000 });
    expect(at(9_999).workLeftMs).toBe(60_000);
    expect(at(20_000)).toMatchObject({ segIdx: 0, inInstruction: false, workElapsedMs: 10_000, comboLeftMs: 20_000 });
    // Instrução do 2º combo: relógio do round parado em 30 s.
    expect(at(42_000)).toMatchObject({ segIdx: 1, inInstruction: true, workLeftMs: 30_000, comboLeftMs: 30_000 });
    expect(at(47_000).workLeftMs).toBe(30_000);
    expect(at(tl.phaseMs)).toMatchObject({ workLeftMs: 0, workElapsedMs: 60_000 });
    // Plano antigo (sem trechos): a fase inteira é trabalho.
    expect(martialRoundClock({ blockIndex: 0, entryIndex: 0 }, 5000, 60_000)).toMatchObject({ inInstruction: false, workLeftMs: 55_000 });
  });

  it('treinos prontos e Treino dos Deuses continuam com 1 combo por round', () => {
    const plan = buildPlan(quickItemsFor('am_boxe_01'), 1).find((p) => p.kind === 'ACTIVE_WORK')!;
    expect(plan.ref?.calloutCodes?.every((c) => c.join() === '1,2,S1D')).toBe(true);
    const boxe = GODS_ROUTINE.days[1].items.find((i) => i.prescription.kind === 'martial')!;
    const work = buildPlan([boxe], 1).filter((p) => p.kind === 'ACTIVE_WORK');
    expect(work).toHaveLength(8);
    expect(work.every((p) => p.ref?.calloutCodes?.every((c) => c.join() === p.ref?.codes?.join()))).toBe(true);
  });
});

describe('editor de rounds (funções puras)', () => {
  const base = newCustomItem('boxing', 'x');

  it('rounds, tempos e guarda mantêm o resumo coerente', () => {
    let it = setRoundCount(base, 5);
    expect(rxOf(it).rounds).toBe(5);
    expect(rxOf(it).roundPlan).toHaveLength(5);
    it = setTiming(it, { workS: 120, restS: 45, calloutEveryS: 5 });
    expect(rxOf(it)).toMatchObject({ workS: 120, restS: 45, calloutEveryS: 5 });
    expect(rxOf(it).roundPlan!.every((r) => r.workS === 120 && r.restS === 45)).toBe(true);
    it = setStance(it, 'southpaw');
    expect(rxOf(it).stance).toBe('southpaw');
    expect(Prescription.safeParse(it.prescription).success).toBe(true);
  });

  it('editar, adicionar, remover combos e copiar/remover rounds', () => {
    let it = setCombo(base, 0, 1, ['1', 'BO', 'CH']);
    expect(roundCombos(rxOf(it).roundPlan![0])[1]).toEqual(['1', 'BO', 'CH']);
    it = addCombo(it, 0, ['DK', '2']);
    expect(roundCombos(rxOf(it).roundPlan![0])).toHaveLength(3);
    it = removeCombo(it, 0, 0);
    expect(rxOf(it).roundPlan![0].codes).toEqual(['1', 'BO', 'CH']); // codes acompanha o 1º combo
    it = copyRound(it, 0);
    expect(rxOf(it).rounds).toBe(4);
    expect(rxOf(it).roundPlan![1]).toEqual(rxOf(it).roundPlan![0]);
    it = removeRound(it, 1);
    expect(rxOf(it).rounds).toBe(3);
    // não remove o último combo nem o último round
    const one = setRoundCount(removeCombo(removeCombo(base, 0, 0), 0, 0), 1);
    expect(roundCombos(rxOf(removeRound(one, 0)).roundPlan![0]).length).toBeGreaterThanOrEqual(1);
    expect(rxOf(removeRound(one, 0)).rounds).toBe(1);
  });

  it('não altera o item original (imutável)', () => {
    const before = JSON.stringify(base);
    setCombo(base, 0, 0, ['SM']);
    copyRound(base, 0);
    expect(JSON.stringify(base)).toBe(before);
  });

  it('trocar a modalidade troca o exercício-base e remove golpes que o estilo não tem', () => {
    const muay = setCombo(setStyle(base, 'muay_thai', (c) => STRIKES[c].styles.includes('muay_thai')), 0, 0, ['1', 'EL1', 'KN1']);
    expect(muay.exerciseId).toBe('muay_thai_rounds');
    const boxing = setStyle(muay, 'boxing', (c) => STRIKES[c].styles.includes('boxing'));
    expect(roundCombos(rxOf(boxing).roundPlan![0])[0]).toEqual(['1']);
    expect(boxing.exerciseId).toBe('boxing_rounds');
  });

  it('itens antigos (combos por id / aleatórios) viram editáveis sem perder o conteúdo', () => {
    const seedBoxe = SEED_ROUTINES.find((r) => r.id === 'r_boxe')!.days[0].items[0];
    const ed = toEditable(seedBoxe);
    expect(rxOf(ed).roundPlan).toHaveLength(rxOf(seedBoxe).rounds);
    expect(rxOf(ed).roundPlan![0].codes).toEqual(['1', '1', '2']); // 1º combo listado (c_11_2)
    expect(Prescription.safeParse(ed.prescription).success).toBe(true);
    const random = SEED_ROUTINES.find((r) => r.id === 'r_boxe')!.days[1].items[0];
    expect(roundCombos(rxOf(toEditable(random)).roundPlan![0]).length).toBeGreaterThan(1);
  });

  it('normalizeMartial descarta combos vazios', () => {
    const rx = rxOf(base);
    const broken = normalizeMartial({ ...rx, roundPlan: [{ ...rx.roundPlan![0], combos: [[], ['2']] }] });
    expect(roundCombos(broken.roundPlan![0])).toEqual([['2']]);
    expect(broken.roundPlan![0].codes).toEqual(['2']);
  });
});
