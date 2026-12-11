import catalog from '../../../core/catalog/martial/artes_marciais_catalogo.json';
import { COMBOS, MARTIAL } from '../../../core/catalog/martial';
import { MARTIAL_PROGRAMS, PROGRAM_BY_ID, programMinutes, programRx } from '../../../core/catalog/martial/programs';
import { directSlips, LEGACY_STRIKES, STRIKES, calloutOf } from '../../../core/catalog/martial/strikes';
import { GODS_ROUTINE } from '../../../core/catalog/godsRoutine';
import { getExercise } from '../../../core/catalog/exercises';
import { editMartialRx, martialMinutes, martialRounds, roundInstructionS } from '../../../core/domain/martialRx';
import { Level, MartialRx, MartialStyle, Prescription } from '../../../core/domain/types';
import { sessionMuscleLoad } from '../../fatigue/fatigue';
import { buildPlan, quickItemsFor } from '../../player/engine/plans';
import { createTimer, transition } from '../../player/engine/timerMachine';
import { comboSpeechMs, strikeHighlight, strikeTimeline } from '../callout';
import { comboViolations, generateSession, LEVEL_RULES, strikePool } from '../generator';

const STYLES: MartialStyle[] = ['boxing', 'muay_thai', 'kickboxing'];
const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced'];

describe('dicionário de golpes (golpes_base do JSON)', () => {
  it('carrega os 19 golpes com categoria, TTS, animação, lado e nível', () => {
    expect(Object.keys(STRIKES)).toHaveLength(Object.keys(catalog.golpes_base).length);
    for (const s of Object.values(STRIKES)) {
      expect(s.tts.length).toBeGreaterThan(1);
      expect(s.animation).toMatch(/\.json$/);
      expect(s.styles.length).toBeGreaterThan(0);
    }
    expect(STRIKES['1']).toMatchObject({ name: 'Jab', category: 'punch', side: 'lead', styles: ['boxing', 'muay_thai', 'kickboxing'] });
    expect(STRIKES.EL1.styles).toEqual(['muay_thai']);
    expect(STRIKES.K1.styles).not.toContain('boxing');
  });

  it('lê a sequência por voz', () => {
    expect(calloutOf(['1', '2', 'S1'])).toBe('Jab, Direto, Esquiva');
    expect(calloutOf(['1', 'S1E', '2', 'S1D'])).toBe('Jab, Esquiva para a esquerda, Direto, Esquiva para a direita');
  });

  it('combos nomeados usam só códigos existentes e do próprio estilo', () => {
    for (const c of COMBOS) {
      for (const code of c.codes) {
        expect(STRIKES[code]).toBeDefined();
        expect(STRIKES[code].styles).toContain(c.style);
      }
      expect(c.callout).toBe(calloutOf(c.codes));
    }
  });
});

describe('treinos prontos (treinos_prontos do JSON)', () => {
  it('carrega os 5 treinos com rounds, tempos e sequências válidas', () => {
    expect(MARTIAL_PROGRAMS).toHaveLength(5);
    for (const p of MARTIAL_PROGRAMS) {
      for (const r of p.rounds) {
        expect(r.codes.every((c) => STRIKES[c]?.styles.includes(p.style))).toBe(true);
        expect(r.workS).toBeGreaterThan(r.calloutEveryS);
      }
    }
    const a = PROGRAM_BY_ID.am_boxe_01;
    expect(a.rounds).toHaveLength(7);
    expect(a.rounds[0]).toEqual({ codes: ['1', '2', 'S1D'], title: 'Jab, Direto, Esquiva para a direita', workS: 180, restS: 60, calloutEveryS: 6 });
  });

  it('a duração calculada dos rounds fica perto da declarada no JSON (o JSON arredonda para cima, até 3 min)', () => {
    for (const p of MARTIAL_PROGRAMS) {
      // O JSON não conta os 10 s de instrução de cada combo (fora do tempo do round).
      const instrMin = p.rounds.reduce((a, r) => a + roundInstructionS(r), 0) / 60;
      const diff = p.totalMin - (programMinutes(p.rounds) - instrMin);
      expect(diff).toBeGreaterThanOrEqual(0);
      expect(diff).toBeLessThanOrEqual(3);
    }
  });

  it('cada treino é um exercício do catálogo com músculos do impacto_muscular (mapa de fadiga)', () => {
    const ex = getExercise('am_muaythai_01')!;
    expect(MARTIAL.some((e) => e.id === 'am_muaythai_01')).toBe(true);
    expect(ex.modality).toBe('martial');
    expect(ex.muscles.find((m) => m.muscle === 'calves')).toMatchObject({ role: 'primary', activation: 0.9 });
    expect(ex.muscles.find((m) => m.muscle === 'glutes')).toMatchObject({ role: 'primary', activation: 0.75 });
    expect(getExercise('am_boxe_01')!.muscles.find((m) => m.muscle === 'chest')).toMatchObject({ role: 'secondary', activation: 0.5 });
    expect(ex.muscles.filter((m) => m.muscle === 'front_delts' || m.muscle === 'side_delts')).toHaveLength(2);
  });

  it('round executado de treino pronto gera carga nos músculos do impacto', () => {
    const load = sessionMuscleLoad(
      [{ id: 'e', exerciseId: 'am_boxe_01', blockIndex: 0, entryIndex: 0, completedAt: 0, result: { kind: 'martial', workS: 180, comboIds: [], codes: ['1', '2', 'S1'], freestyle: false, intensity: 0.8 } }],
      80,
    );
    expect(load.obliques).toBeGreaterThan(0);
    expect(load.chest).toBeGreaterThan(0);
    expect(load.hamstrings).toBeUndefined();
  });

  it('mesma carga que apply_martial_stimuli() no Postgres (7 rounds de 3 min a 0.8)', () => {
    const entries = Array.from({ length: 7 }, (_, i) => ({
      id: String(i), exerciseId: 'am_boxe_01', blockIndex: 0, entryIndex: i, completedAt: 0,
      result: { kind: 'martial' as const, workS: 180, comboIds: [], codes: ['1', '2', 'S1'], freestyle: false, intensity: 0.8 },
    }));
    const load = sessionMuscleLoad(entries, 80);
    // valores devolvidos pela função SQL no teste da migração 0004
    const sql = { abs: 67.2, calves: 72, chest: 15.27, front_delts: 71.4, obliques: 81.6, quads: 14.56, side_delts: 81.6 };
    expect(Object.keys(load).sort()).toEqual(Object.keys(sql).sort());
    for (const [m, v] of Object.entries(sql)) expect(load[m as keyof typeof load]).toBeCloseTo(v, 1);
  });

  it('prescrição do treino pronto é válida (Zod) e respeita o plano round a round', () => {
    const rx = programRx(PROGRAM_BY_ID.am_boxe_02);
    expect(Prescription.safeParse(rx).success).toBe(true);
    expect(martialRounds(rx)[9]).toMatchObject({ restS: 60, calloutEveryS: 5 });
    expect(quickItemsFor('am_boxe_02')[0].prescription).toEqual(rx);
  });
});

describe('motor de rounds com treino pronto', () => {
  const item = quickItemsFor('am_boxe_01')[0];
  const plan = buildPlan([item], 1);

  it('PREPARE (10 s do JSON) → 7 rounds com tempos e intervalos de narração por round', () => {
    expect(plan[0]).toMatchObject({ kind: 'PREPARE', durationMs: 10_000 });
    expect(plan[0].onEnter).toContainEqual({ type: 'speak', text: 'Prepare-se!' }); // o combo vem na instrução do round
    const rounds = plan.filter((p) => p.kind === 'ACTIVE_WORK');
    expect(rounds).toHaveLength(7);
    expect(rounds[0].ref).toMatchObject({ round: 1, rounds: 7, codes: ['1', '2', 'S1D'], comboTitle: 'Jab, Direto, Esquiva para a direita' });
    // Instrução completa no gongo (0 s), repetições abreviadas a partir dos 10 s, cada uma 2 s após o fim da anterior.
    const gap = comboSpeechMs(['1', '2', 'S1D'], 1, true) + 2000;
    const [c0, c1, c2] = rounds[0].ref!.callouts!;
    expect([c0, c1]).toEqual([0, 10_000]);
    expect(Math.abs(c2 - c1 - gap)).toBeLessThanOrEqual(1);
    expect(rounds[0].ref?.calloutShort?.slice(0, 3)).toEqual([false, true, true]);
    expect(rounds[6].ref?.callouts?.slice(0, 2)).toEqual([0, 10_000]);
    expect(rounds[6].ref?.calloutText?.[0]).toBe('Último round! Combo:');
    expect(plan.filter((p) => p.kind === 'REST')).toHaveLength(6);
  });

  it('roda até COMPLETED com gongo final', () => {
    const total = plan.reduce((a, p) => a + (p.durationMs ?? 0), 0);
    const t = transition(transition(createTimer(plan), { type: 'START', now: 0 }).state, { type: 'TICK', now: total });
    expect(t.state.status).toBe('COMPLETED');
    expect(t.effects).toContainEqual({ type: 'sound', sound: 'gong' });
  });
});

describe('gerador infinito (freestyle)', () => {
  it('gera combos coerentes em todas as combinações de estilo × nível (300 sessões)', () => {
    for (const style of STYLES) {
      for (const level of LEVELS) {
        for (let seed = 1; seed <= 34; seed++) {
          const g = generateSession({ style, level, rounds: 8, workS: 120, restS: 45, seed });
          expect(g.rounds).toHaveLength(8);
          for (const r of g.rounds) {
            expect(comboViolations(r.codes, style, level)).toEqual([]);
            expect(r.calloutEveryS).toBeGreaterThanOrEqual(4);
            expect(r.calloutEveryS).toBeLessThanOrEqual(8);
          }
        }
      }
    }
  });

  it('é determinístico pela seed e varia entre seeds', () => {
    const a = generateSession({ style: 'muay_thai', level: 'advanced', rounds: 6, workS: 180, restS: 60, seed: 7 });
    const b = generateSession({ style: 'muay_thai', level: 'advanced', rounds: 6, workS: 180, restS: 60, seed: 7 });
    const c = generateSession({ style: 'muay_thai', level: 'advanced', rounds: 6, workS: 180, restS: 60, seed: 8 });
    expect(a).toEqual(b);
    expect(a.rounds.map((r) => r.codes)).not.toEqual(c.rounds.map((r) => r.codes));
  });

  it('respeita o estilo: boxe sem chutes, cotovelada só no Muay Thai', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const box = generateSession({ style: 'boxing', level: 'advanced', rounds: 6, workS: 180, restS: 60, seed });
      expect(box.rounds.flatMap((r) => r.codes).some((c) => ['punch', 'defense', 'footwork'].includes(STRIKES[c].category) === false)).toBe(false);
      const kick = generateSession({ style: 'kickboxing', level: 'advanced', rounds: 6, workS: 180, restS: 60, seed });
      expect(kick.rounds.flatMap((r) => r.codes)).not.toContain('EL1');
    }
    expect(strikePool('boxing', 'beginner')).toEqual(expect.arrayContaining(['1', '2', '3']));
    expect(strikePool('boxing', 'beginner')).not.toContain('S1');
  });

  it('combos crescem ao longo dos rounds e não se repetem', () => {
    const g = generateSession({ style: 'boxing', level: 'advanced', rounds: 10, workS: 180, restS: 60, seed: 3 });
    const lens = g.rounds.map((r) => r.codes.length);
    expect(lens[0]).toBeLessThanOrEqual(lens.at(-1)!);
    expect(Math.max(...lens)).toBeLessThanOrEqual(LEVEL_RULES.advanced.len[1]);
    expect(new Set(g.rounds.map((r) => r.codes.join('-'))).size).toBe(10);
  });

  it('o validador detecta combos incoerentes', () => {
    expect(comboViolations(['2', '2', '3'], 'boxing', 'intermediate')).toContain('2 repetido');
    expect(comboViolations(['2', '4', '1'], 'boxing', 'intermediate')).toContain('2-4 mão de trás seguida');
    expect(comboViolations(['S1', 'D1', '2'], 'boxing', 'intermediate')).toContain('defesas seguidas');
    expect(comboViolations(['1', '2', 'K1'], 'boxing', 'intermediate')).toContain('K1 fora do estilo/nível');
    expect(comboViolations(['EL1', '1', '2', 'K2'], 'muay_thai', 'advanced')).toContain('cotovelada fora da curta distância');
    expect(comboViolations(['1', '1', '2'], 'boxing', 'beginner')).toEqual([]);
  });

  it('gera um item pronto para o player (exercício do estilo + plano round a round)', () => {
    const g = generateSession({ style: 'kickboxing', level: 'beginner', rounds: 3, workS: 90, restS: 30, seed: 11 });
    expect(g.item.exerciseId).toBe('kickboxing_rounds');
    expect(Prescription.safeParse(g.item.prescription).success).toBe(true);
    const plan = buildPlan([g.item], 0);
    expect(plan.filter((p) => p.kind === 'ACTIVE_WORK').map((p) => p.ref?.codes)).toEqual(g.rounds.map((r) => r.codes));
  });
});

describe('prescrição de luta', () => {
  const rx = programRx(PROGRAM_BY_ID.am_hiit_01) as MartialRx;
  it('minutos e edição mantêm o plano explícito coerente', () => {
    // 7 rounds × (90 s + 10 s de instrução do combo) + 6 descansos de 30 s.
    expect(martialMinutes(rx)).toBeCloseTo((7 * (90 + 10) + 6 * 30) / 60);
    const more = editMartialRx(rx, { rounds: 9, workS: 120 });
    expect(more.rounds).toBe(9);
    expect(more.roundPlan).toHaveLength(9);
    expect(more.roundPlan![7].codes).toEqual(rx.roundPlan![0].codes); // ciclo
    expect(more.roundPlan!.every((r) => r.workS === 120)).toBe(true);
    expect(rx.roundPlan).toHaveLength(7); // imutável
  });
});

describe('sincronia visor ↔ narração', () => {
  const codes = ['1', '2', 'S1'];
  it('acende os golpes em ordem durante a fala e apaga depois', () => {
    const tl = strikeTimeline(codes, 1);
    expect(tl[0].start).toBeLessThan(tl[1].start);
    const at = (ms: number) => strikeHighlight([2_000, 8_000], codes, ms, 1).index;
    expect(at(1_000)).toBe(-1);
    expect(at(2_000 + tl[0].start + 10)).toBe(0);
    expect(at(2_000 + tl[1].start + 10)).toBe(1);
    expect(at(2_000 + tl[2].start + 10)).toBe(2);
    expect(at(6_000)).toBe(-1);
    expect(at(8_000 + tl[1].start + 10)).toBe(1);
    expect(strikeHighlight([2_000, 8_000], codes, 9_000, 1).calls).toBe(2);
  });

  it('TTS mais rápido encurta a linha do tempo', () => {
    expect(strikeTimeline(codes, 2).at(-1)!.start).toBeLessThan(strikeTimeline(codes, 1).at(-1)!.start);
  });
});

describe('animação vetorial dos golpes (poses SVG)', () => {
  const { GUARD, MOTIONS, poseAt, strikeAmount, impactPoint } = jest.requireActual('../strikePoses') as typeof import('../strikePoses');
  const peak = (code: string) => poseAt(code, 0.45).pose;

  it('todo golpe do dicionário tem um movimento próprio', () => {
    for (const code of Object.keys(STRIKES)) expect(MOTIONS[code]).toBeDefined();
  });

  it('guarda no início/fim e impacto no meio do golpe', () => {
    expect(strikeAmount(0)).toBe(0);
    expect(strikeAmount(0.45)).toBe(1);
    expect(strikeAmount(1)).toBe(0);
    expect(poseAt('1', 0).pose).toEqual(GUARD);
    expect(poseAt(undefined, 0.5).pose).toEqual(GUARD);
  });

  it('todas as poses ficam dentro do quadro 200×200', () => {
    for (const code of Object.keys(MOTIONS)) {
      for (const p of [0.1, 0.3, 0.45, 0.7, 0.9]) {
        for (const [x, y] of Object.values(poseAt(code, p).pose)) {
          expect(x).toBeGreaterThan(5);
          expect(x).toBeLessThan(195);
          expect(y).toBeGreaterThan(5);
          expect(y).toBeLessThan(195);
        }
      }
    }
  });

  it('cada golpe se move na direção certa', () => {
    expect(peak('1').leadHand[0]).toBeGreaterThan(GUARD.leadHand[0] + 30); // jab estende a base
    expect(peak('2').rearHand[0]).toBeGreaterThan(GUARD.rearHand[0] + 40); // direto estende a de trás
    expect(peak('5').leadElbow[1]).toBeGreaterThan(peak('5').leadHand[1] + 30); // upper: antebraço vertical
    expect(peak('1B').leadHand[1]).toBeGreaterThan(GUARD.leadHand[1] + 20); // no corpo: mais baixo
    expect(peak('D1').head[1]).toBeGreaterThan(GUARD.head[1] + 25); // pêndulo abaixa
    expect(peak('PB').head[0]).toBeLessThan(GUARD.head[0] - 10); // passo atrás
    expect(peak('K3').rearFoot[1]).toBeLessThan(peak('K2').rearFoot[1]); // chute alto > médio
    expect(peak('K2').rearFoot[1]).toBeLessThan(peak('K1').rearFoot[1]); // médio > baixo
    expect(peak('T1').leadFoot[0]).toBeGreaterThan(GUARD.leadFoot[0] + 30); // teep empurra à frente
    expect(peak('KN1').rearKnee[1]).toBeLessThan(GUARD.rearKnee[1] - 30); // joelhada sobe o joelho
    expect(impactPoint(MOTIONS.KN1, peak('KN1'))).toEqual(peak('KN1').rearKnee);
    expect(impactPoint(MOTIONS.EL1, peak('EL1'))).toEqual(peak('EL1').rearElbow);
    expect(impactPoint(MOTIONS.S1, peak('S1'))).toBeUndefined();
  });
});

describe('biomecânica do lutador (carga, arcos, torção, rastro, impacto, guarda viva)', () => {
  const sp = jest.requireActual('../strikePoses') as typeof import('../strikePoses');
  const { GUARD, MOTIONS, poseAt, strikeAmount, motionGhosts, impactAngle, idleOffset, shoulderPoints, hipPoints, IDLE_BOB_PX } = sp;
  const d = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  it('carga antes do ataque, impacto segurado e retorno com passe elástico', () => {
    expect(strikeAmount(0.06)).toBeLessThan(0); // carga: recua
    expect(strikeAmount(0.06)).toBeGreaterThan(-0.15);
    for (const p of [0.35, 0.4, 0.5, 0.549]) expect(strikeAmount(p)).toBe(1);
    expect(Math.min(...[0.88, 0.9, 0.93, 0.96].map(strikeAmount))).toBeLessThan(0); // passa da guarda
    expect(strikeAmount(0.999)).toBeCloseTo(0, 1);
    // jab: a luva recua na carga antes de sair
    expect(poseAt('1', 0.06).pose.leadHand[0]).toBeLessThan(GUARD.leadHand[0]);
  });

  it('cruzado: a luva percorre um arco por fora (não a reta guarda→alvo)', () => {
    const target = MOTIONS['3'].pose.leadHand!;
    const a = GUARD.leadHand;
    // ponto do ataque com amount ≈ 0,5
    let p = 0.12;
    while (strikeAmount(p) < 0.5) p += 0.002;
    const hand = poseAt('3', p).pose.leadHand;
    const t = strikeAmount(p);
    const straight = [a[0] + (target[0] - a[0]) * t, a[1] + (target[1] - a[1]) * t];
    expect(hand[1]).toBeLessThan(straight[1] - 4); // acima da reta, do lado do controle
  });

  it('golpes circulares: braço/perna mantêm o comprimento (IK), sem esticar nem encolher', () => {
    const chains = {
      leadArm: ['leadElbow', 'leadHand'], rearArm: ['rearElbow', 'rearHand'], leadLeg: ['leadKnee', 'leadFoot'], rearLeg: ['rearKnee', 'rearFoot'],
    } as const;
    for (const [code, m] of Object.entries(MOTIONS)) {
      if (!m.arc) continue;
      const [j, e] = chains[m.limb as keyof typeof chains];
      const root = (q: typeof GUARD) => (m.limb.endsWith('Arm') ? shoulderPoints(q)[m.limb.startsWith('lead') ? 'lead' : 'rear'] : hipPoints(q)[m.limb.startsWith('lead') ? 'lead' : 'rear']);
      const tgt = poseAt(code, 0.45).pose;
      const lenG = [d(root(GUARD), GUARD[j]), d(GUARD[j], GUARD[e])];
      const lenT = [d(root(tgt), tgt[j]), d(tgt[j], tgt[e])];
      for (const p of [0.18, 0.25, 0.3, 0.7, 0.8]) {
        const { pose, amount } = poseAt(code, p);
        if (amount <= 0 || amount >= 1) continue;
        const reach = d(root(pose), pose[e]);
        const want = [lenG[0] + (lenT[0] - lenG[0]) * amount, lenG[1] + (lenT[1] - lenG[1]) * amount];
        if (reach >= want[0] + want[1] - 0.01) continue; // fora de alcance: membro esticado
        expect(Math.abs(d(root(pose), pose[j]) - want[0])).toBeLessThan(1);
        expect(Math.abs(d(pose[j], pose[e]) - want[1])).toBeLessThan(1);
      }
    }
  });

  it('torção: zero na guarda, maior nos golpes de trás que no jab', () => {
    expect(poseAt(undefined, 0.5).twist).toBe(0);
    expect(poseAt('2', 0.45).twist).toBe(1);
    expect(poseAt('1', 0.45).twist).toBeGreaterThan(0);
    expect(poseAt('1', 0.45).twist).toBeLessThan(poseAt('2', 0.45).twist);
    expect(poseAt('S1', 0.45).twist).toBe(0);
  });

  it('rastro de velocidade: 2 luvas/pés só no pico de aceleração', () => {
    expect(motionGhosts('2', 0.25)).toHaveLength(2);
    expect(motionGhosts('K2', 0.3)).toHaveLength(2);
    expect(motionGhosts('2', 0.1)).toEqual([]);
    expect(motionGhosts('2', 0.5)).toEqual([]);
    expect(motionGhosts('S1', 0.25)).toEqual([]); // defesa não tem extremidade de impacto
    expect(motionGhosts(undefined, 0.25)).toEqual([]);
    // poses completas para desenhar a luva/pé fantasma orientados
    expect(sp.ghostPoses('2', 0.25)).toHaveLength(2);
    expect(sp.ghostPoses('2', 0.45)).toEqual([]);
    expect(sp.ghostPoses('S1', 0.25)).toEqual([]);
  });

  it('impacto só na sustentação (0,35–0,55), com acendimento e apagamento curtos', () => {
    expect(sp.impactIntensity(0.2)).toBe(0);
    expect(sp.impactIntensity(0.4)).toBe(1);
    expect(sp.impactIntensity(0.5)).toBe(1);
    expect(sp.impactIntensity(0.32)).toBeGreaterThan(0);
    expect(sp.impactIntensity(0.32)).toBeLessThan(1);
    expect(sp.impactIntensity(0.7)).toBe(0);
  });

  it('retorno em inOut(quad): sai suave do alvo, acelera no meio e assenta suave', () => {
    expect(strikeAmount(0.6)).toBeGreaterThan(strikeAmount(0.7));
    const start = strikeAmount(0.55) - strikeAmount(0.6);
    const middle = strikeAmount(0.7) - strikeAmount(0.75);
    expect(start).toBeLessThan(middle);
    expect(Math.abs(strikeAmount(0.95) - strikeAmount(0.999))).toBeLessThan(middle);
  });

  it('extensão explosiva out(back(1.35)): passa um pouco do alvo e assenta em 1 no impacto', () => {
    const attack = Array.from({ length: 23 }, (_, i) => strikeAmount(0.12 + i * 0.01));
    expect(Math.max(...attack)).toBeGreaterThan(1);
    expect(Math.max(...attack)).toBeLessThan(1.08);
    expect(strikeAmount(0.35)).toBe(1);
    expect(sp.easeOutBack(0)).toBeCloseTo(0, 6);
    expect(sp.easeOutBack(1)).toBeCloseTo(1, 6);
  });

  it('foreshortening: a luva que golpeia cresce 1.18–1.28 no pico; a outra fica em 1', () => {
    const at = (code: string, side: 'lead' | 'rear') => sp.gloveScale(MOTIONS[code], side, poseAt(code, 0.45).amount);
    expect(sp.gloveScale(MOTIONS['1'], 'lead', 0)).toBe(1);
    expect(sp.gloveScale(undefined, 'lead', 1)).toBe(1);
    for (const [code, side] of [['1', 'lead'], ['2', 'rear'], ['3', 'lead'], ['5', 'lead']] as const) {
      expect(at(code, side)).toBeGreaterThanOrEqual(1.18);
      expect(at(code, side)).toBeLessThanOrEqual(1.28);
    }
    expect(at('1', 'lead')).toBeGreaterThan(at('5', 'lead')); // reto > uppercut
    expect(at('1', 'rear')).toBe(1); // braço que não golpeia
    expect(at('EL1', 'rear')).toBe(1); // cotovelada: impacto na articulação
  });

  it('swoosh: da guarda até a extremidade que golpeia, só no ataque/impacto', () => {
    const path = sp.swingPath('2', 0.3);
    expect(path.length).toBeGreaterThan(2);
    expect(path[0][0]).toBeCloseTo(GUARD.rearHand[0], 3);
    expect(path[0][1]).toBeCloseTo(GUARD.rearHand[1], 3);
    expect(path[path.length - 1]).toEqual(poseAt('2', 0.3).pose.rearHand);
    expect(sp.swingPath('K2', 0.3).length).toBeGreaterThan(2);
    expect(sp.swingPath('S1', 0.3)).toEqual([]);
    expect(sp.swingPath('EL1', 0.3)).toEqual([]);
    expect(sp.swingPath('2', 0.1)).toEqual([]);
    expect(sp.swingPath('2', 0.6)).toEqual([]);
    expect(sp.swingFade(0.3)).toBe(1);
    expect(sp.swingFade(0.5)).toBeLessThan(0.5);
    expect(sp.swingFade(0.7)).toBe(0);
  });

  it('impacto orientado: jab horizontal, uppercut para cima', () => {
    expect(Math.abs(impactAngle(MOTIONS['1'], poseAt('1', 0.45).pose))).toBeLessThan(0.2);
    expect(impactAngle(MOTIONS['5'], poseAt('5', 0.45).pose)).toBeLessThan(-1); // y para cima no viewBox
  });

  it('guarda viva: respiração de ~2 px de pico a pico', () => {
    const ys = Array.from({ length: 60 }, (_, i) => idleOffset(i * 30).dy);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(2 * IDLE_BOB_PX, 1);
    expect(idleOffset(0).dy).toBe(0);
  });
});

describe('esquiva com direção', () => {
  it('directSlips: direita antes de golpe de trás, esquerda antes da frente, alterna em sequência', () => {
    expect(directSlips(['1', 'S1', '2'])).toEqual(['1', 'S1D', '2']);
    expect(directSlips(['1', 'S1', '5'])).toEqual(['1', 'S1E', '5']);
    expect(directSlips(['1', 'S1', 'S1', '2'])).toEqual(['1', 'S1E', 'S1D', '2']);
    expect(directSlips(['1', '2', 'S1'])).toEqual(['1', '2', 'S1D']);
  });

  it('nenhum combo pronto usa a esquiva sem direção; S1 fica fora do editor e do gerador', () => {
    const all = [
      ...MARTIAL_PROGRAMS.flatMap((p) => p.rounds.map((r) => r.codes)),
      ...COMBOS.map((c) => c.codes),
      ...GODS_ROUTINE.days.flatMap((d) => d.items.flatMap((i) => (i.prescription.kind === 'martial' ? i.prescription.roundPlan!.map((r) => r.codes) : []))),
    ];
    expect(all.some((codes) => codes.includes('S1'))).toBe(false);
    expect(all.some((codes) => codes.includes('S1D'))).toBe(true);
    expect(all.some((codes) => codes.includes('S1E'))).toBe(true);
    expect(LEGACY_STRIKES.has('S1')).toBe(true);
    for (const style of ['boxing', 'muay_thai', 'kickboxing'] as const) {
      const pool = strikePool(style, 'advanced');
      expect(pool).not.toContain('S1');
      expect(pool).toEqual(expect.arrayContaining(['S1D', 'S1E']));
    }
    expect(STRIKES.S1D.tts).toBe('Esquiva para a direita');
    expect(STRIKES.S1E.tts).toBe('Esquiva para a esquerda');
  });
});
