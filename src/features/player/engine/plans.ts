/**
 * Motores de execução polimórficos: cada modalidade vira uma lista linear de PhaseSpec
 * consumida pela mesma FSM (timerMachine.ts).
 */
import { COMBO_BY_ID, COMBOS, getExercise } from '../../../core/catalog/exercises';
import { titleOf } from '../../../core/catalog/martial/strikes';
import { COMBO_INSTRUCTION_S, roundCombos } from '../../../core/domain/martialRx';
import { PROGRAM_BY_ID, programRx } from '../../../core/catalog/martial/programs';
import { CircuitGroup, Combo, MartialRx, MartialStyle, Modality, RoutineItem } from '../../../core/domain/types';
import { comboSpeechMs } from '../../martial/callout';
import { Cue, Effect, PhaseSpec, RoundSegment } from './timerMachine';

const sec = (s: number) => s * 1000;

// ------------------------------------------------------------------ Musculação
/** Trabalho aberto (sem contagem) → SET_DONE → descanso regressivo automático. */
export function buildStrengthPlan(items: RoutineItem[], blockOffset = 0): PhaseSpec[] {
  const plan: PhaseSpec[] = [];
  items.forEach((item, b) => {
    if (item.prescription.kind !== 'strength') return;
    const ex = getExercise(item.exerciseId);
    const sets = item.prescription.sets;
    sets.forEach((set, j) => {
      const cardio = set.durationS != null;
      plan.push({
        kind: 'ACTIVE_WORK',
        // Cardio: contagem regressiva com bipes no fim (avança sozinho); musculação: série aberta (SET_DONE).
        durationMs: cardio ? sec(set.durationS!) : null,
        autoAdvance: cardio,
        countdownBeeps: cardio || undefined,
        label: `${ex?.name ?? 'Exercício'} — ${cardio ? `${Math.round(set.durationS! / 60)} min` : `série ${j + 1}/${sets.length}`}`,
        ref: { blockIndex: blockOffset + b, entryIndex: j, itemId: item.id, exerciseId: item.exerciseId },
        onEnter: [], // sem voz: musculação usa só sons (sino na próxima série, bipes no descanso)
      });
      plan.push({
        kind: 'REST',
        durationMs: sec(set.restS),
        autoAdvance: true,
        countdownBeeps: true,
        label: 'Descanso',
        ref: { blockIndex: blockOffset + b, entryIndex: j, itemId: item.id, exerciseId: item.exerciseId },
        onEnter: [{ type: 'haptic', style: 'medium' }],
      });
    });
  });
  if (plan.at(-1)?.kind === 'REST') plan.pop(); // sem descanso após a última série
  // Fim do descanso = "Vamos lá" para a próxima série
  plan.forEach((p, i) => {
    if (p.kind === 'ACTIVE_WORK' && i > 0) p.onEnter = [...(p.onEnter ?? []), { type: 'sound', sound: 'bell' }, { type: 'haptic', style: 'heavy' }];
  });
  return plan;
}

// ------------------------------------------------------------- Artes marciais
/** PRNG determinístico (mulberry32) — plano reprodutível após restaurar o app. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomCombos(style: MartialStyle | 'any', n: number, seed: number, maxDifficulty = 5): Combo[] {
  const pool = COMBOS.filter((c) => (style === 'any' || c.style === style) && c.difficulty <= maxDifficulty);
  const r = rng(seed);
  return Array.from({ length: n }, () => pool[Math.floor(r() * pool.length)]);
}

/** "Round N!" é falado no gongo; o 1º combo vem logo depois. */
export const ROUND_INTRO_MS = 2000;
/** Últimos segundos do round: aviso + bipe a cada segundo (sem narração por cima). */
export const ROUND_COUNTDOWN_S = 10;

export interface ResolvedRound {
  codes?: string[];
  /** Combos do round (narração alterna entre eles). */
  combos?: string[][];
  title?: string;
  comboId?: string;
  workS: number;
  restS: number;
  calloutEveryS: number;
}

/** Rounds concretos de um item de luta: plano explícito, combos listados (em ciclo) ou sorteados. */
export function resolveMartialRounds(item: RoutineItem, seed = Date.now()): ResolvedRound[] {
  const rx = item.prescription as MartialRx;
  if (rx.roundPlan?.length) {
    return rx.roundPlan.map((r) => {
      const combos = roundCombos(r);
      return { ...r, codes: combos[0], combos, title: r.title ?? (combos.length > 1 ? `${combos.length} combos` : titleOf(combos[0])) };
    });
  }
  const style = getExercise(item.exerciseId)?.attributes.style ?? 'boxing';
  const listed = rx.comboIds.map((id) => COMBO_BY_ID[id]).filter(Boolean);
  const r = rng(seed);
  return Array.from({ length: rx.rounds }, (_, i) => {
    let combo: Combo | undefined;
    if (!rx.freestyle) {
      if (rx.randomize || listed.length === 0) {
        const pool = listed.length ? listed : COMBOS.filter((c) => c.style === style);
        combo = pool[Math.floor(r() * pool.length)];
      } else combo = listed[i % listed.length];
    }
    return { codes: combo?.codes, title: combo?.name, comboId: combo?.id, workS: rx.workS, restS: rx.restS, calloutEveryS: rx.calloutEveryS };
  });
}

/** Instantes (ms desde o gongo) em que o combo é narrado: 2 s após o gongo e a cada intervalo, parando antes dos 10 s finais. */
export function calloutTimes(workS: number, everyS: number): number[] {
  const lastAt = workS * 1000 - (ROUND_COUNTDOWN_S * 1000 + 1500);
  const out: number[] = [];
  for (let t = ROUND_INTRO_MS; t <= lastAt; t += everyS * 1000) out.push(t);
  return out.length ? out : [Math.min(ROUND_INTRO_MS, Math.max(0, workS * 1000 - 3000))];
}

/** Instrução antes de cada combo: o combo é falado por inteiro e o relógio do round fica congelado. */
export const INSTRUCTION_MS = COMBO_INSTRUCTION_S * 1000;
/** Pausa entre o fim de uma fala do combo e o início da próxima repetição (nunca corta a fala). */
export const REPEAT_GAP_MS = 2000;

export interface RoundTimeline {
  /** Duração total da fase do round: trabalho + 10 s × combos. */
  phaseMs: number;
  segments: RoundSegment[];
  callouts: number[];
  comboIdx: number[];
  calloutShort: boolean[];
  calloutText: string[];
}

/**
 * Linha do tempo de um round com combos: `[instrução 10 s][combo 1][instrução 10 s][combo 2]…`.
 * O tempo de trabalho é dividido igualmente entre os combos (ex.: 2 min / 4 combos = 30 s cada);
 * as instruções ficam fora dele. A instrução fala o combo completo; na fatia de trabalho o combo é
 * repetido de forma abreviada (todos os golpes), começando 2 s depois do fim da fala anterior,
 * sem invadir a contagem final. `everyS` fica só por compatibilidade (rotinas salvas): não dita o ritmo.
 */
export function roundTimeline(workS: number, _everyS: number, combos: string[][], opts: { ttsRate?: number; intro?: string } = {}): RoundTimeline {
  const rate = opts.ttsRate ?? 1;
  const n = combos.length;
  const work = workS * 1000;
  const phaseMs = work + n * INSTRUCTION_MS;
  const slice = work / n;
  const segments: RoundSegment[] = [];
  for (let k = 0; k < n; k++) {
    const instrStart = Math.round(k * (slice + INSTRUCTION_MS));
    const workStart = instrStart + INSTRUCTION_MS;
    const workEnd = k + 1 < n ? Math.round((k + 1) * (slice + INSTRUCTION_MS)) : phaseMs;
    segments.push({ instrStart, workStart, workEnd });
  }
  const lastAt = phaseMs - (ROUND_COUNTDOWN_S * 1000 + 1500);
  const out: RoundTimeline = { phaseMs, segments, callouts: [], comboIdx: [], calloutShort: [], calloutText: [] };
  const push = (t: number, k: number, short: boolean, text: string) => {
    out.callouts.push(t);
    out.comboIdx.push(k);
    out.calloutShort.push(short);
    out.calloutText.push(text);
  };
  segments.forEach((s, k) => {
    const label = n > 1 ? `Combo ${k + 1}:` : 'Combo:';
    const text = k === 0 && opts.intro ? `${opts.intro} ${label}` : label;
    push(s.instrStart, k, false, text);
    // A 1ª repetição só começa depois que a instrução terminou de ser falada.
    const instrEnd = s.instrStart + comboSpeechMs(combos[k], rate, false, text) + REPEAT_GAP_MS;
    const step = comboSpeechMs(combos[k], rate, true) + REPEAT_GAP_MS;
    let first = true;
    for (let t = Math.max(s.workStart, instrEnd); t < s.workEnd && (t <= lastAt || first); t += step) {
      // Garante ao menos uma repetição por combo, mesmo numa fatia curta perto do fim.
      if (t > phaseMs - 2000) break;
      push(Math.round(t), k, true, '');
      first = false;
    }
  });
  return out;
}

/**
 * Motor de rounds de luta:
 *  ROUND (gongo + "Round N!" → combo repetido 2 s após cada fala → aviso + bipes nos 10 s finais)
 *  → DESCANSO (gongo de fim de round + "Próximo: …"; lembrete do combo aos 15 s; bipes nos 3 s finais) → …
 * O gongo final e "Treino concluído" vêm da FSM ao terminar o plano.
 */
export function buildMartialPlan(item: RoutineItem, seed = Date.now(), blockOffset = 0, ttsRate = 1): PhaseSpec[] {
  const rounds = resolveMartialRounds(item, seed);
  const total = rounds.length;
  const plan: PhaseSpec[] = [];
  rounds.forEach((rd, i) => {
    const n = i + 1;
    const ref = { blockIndex: blockOffset, entryIndex: i, itemId: item.id, exerciseId: item.exerciseId, round: n, rounds: total };
    const label = rd.title ? `R${n} — ${rd.title}` : `R${n} — Round livre`;
    const onEnter: Effect[] = [{ type: 'sound', sound: 'gong' }, { type: 'haptic', style: 'heavy' }];
    if (rd.codes) {
      // Cada combo: 10 s de instrução (fala completa, fora do tempo do round) + fatia igual de trabalho.
      const combos = rd.combos ?? [rd.codes];
      const intro = n === total && total > 1 ? 'Último round!' : `Round ${n}!`;
      const tl = roundTimeline(rd.workS, rd.calloutEveryS, combos, { ttsRate, intro });
      const calloutCodes = tl.comboIdx.map((k) => combos[k]);
      const cues: Cue[] = tl.callouts.map((t, k) => ({
        id: `call${t}`,
        ref: 'elapsed',
        at: t,
        effects: [{ type: 'speak', text: tl.calloutText[k], combo: calloutCodes[k], ...(tl.calloutShort[k] ? { short: true } : {}) }],
      }));
      // Fim da instrução = começa a valer o tempo do combo (bipe + vibração).
      tl.segments.forEach((s, k) => cues.push({ id: `go${k}`, ref: 'elapsed', at: s.workStart, effects: [{ type: 'sound', sound: 'beep' }, { type: 'haptic', style: 'light' }] }));
      plan.push({
        kind: 'ACTIVE_WORK',
        durationMs: tl.phaseMs,
        autoAdvance: true,
        countdownBeeps: true,
        countdownFromS: ROUND_COUNTDOWN_S,
        label,
        ref: {
          ...ref, comboId: rd.comboId, codes: rd.codes, combos: rd.combos, comboTitle: rd.title,
          callouts: tl.callouts, calloutCodes, calloutShort: tl.calloutShort, calloutText: tl.calloutText,
          segments: tl.segments, workMs: sec(rd.workS),
        },
        onEnter, // "Round N!" é dito junto com a 1ª instrução (só a última fala do tick toca)
        cues,
      });
    } else {
      plan.push({
        kind: 'ACTIVE_WORK',
        durationMs: sec(rd.workS),
        autoAdvance: true,
        countdownBeeps: true,
        countdownFromS: ROUND_COUNTDOWN_S,
        label,
        ref: { ...ref, comboId: rd.comboId, comboTitle: rd.title, callouts: [], calloutCodes: [] },
        onEnter: [...onEnter, { type: 'speak', text: `Round ${n}. Livre!` }],
        cues: [],
      });
    }
    const next = rounds[i + 1];
    if (next && rd.restS > 0) {
      const say = (prefix: string): Effect => (next.codes ? { type: 'speak', text: prefix, combo: next.codes } : { type: 'speak', text: `${prefix} round livre.` });
      plan.push({
        kind: 'REST',
        durationMs: sec(rd.restS),
        autoAdvance: true,
        countdownBeeps: true,
        label: 'Descanso',
        ref,
        onEnter: [
          { type: 'sound', sound: 'gong' },
          { type: 'haptic', style: 'medium' },
          say(`Fim do round ${n}. Descanse. Próximo:`),
        ],
        cues: rd.restS >= 25 ? [{ id: 'next', ref: 'remaining', at: 15_000, effects: [say(`Prepare-se. Round ${n + 1}:`)] }] : [],
      });
    }
  });
  return plan;
}

// ----------------------------------------------------------------- Calistenia
export function buildCalisthenicsPlan(items: RoutineItem[], blockOffset = 0): PhaseSpec[] {
  const plan: PhaseSpec[] = [];
  items.forEach((item, b) => {
    if (item.prescription.kind !== 'calisthenics') return;
    const ex = getExercise(item.exerciseId);
    const name = ex?.name ?? 'Exercício';
    const { sets, timed: circuit } = item.prescription;
    const ref = (j: number) => ({ blockIndex: blockOffset + b, entryIndex: j, itemId: item.id, exerciseId: item.exerciseId });

    if (circuit?.kind === 'emom') {
      const s0 = sets[0];
      for (let m = 0; m < circuit.minutes; m++) {
        plan.push({
          kind: 'ACTIVE_WORK', durationMs: sec(60), autoAdvance: true, countdownBeeps: true,
          label: `EMOM ${m + 1}/${circuit.minutes} — ${s0.reps ?? ''} ${name}`,
          ref: ref(m),
          onEnter: [{ type: 'sound', sound: 'gong' }, { type: 'haptic', style: 'heavy' }],
        });
      }
      return;
    }
    if (circuit?.kind === 'amrap') {
      plan.push({
        kind: 'ACTIVE_WORK', durationMs: sec(circuit.minutes * 60), autoAdvance: true, countdownBeeps: true,
        label: `AMRAP ${circuit.minutes} min — ${name}`, ref: ref(0),
        onEnter: [{ type: 'sound', sound: 'gong' }, { type: 'haptic', style: 'heavy' }],
        cues: Array.from({ length: circuit.minutes - 1 }, (_, k) => ({ id: `min${k + 1}`, ref: 'elapsed' as const, at: sec(60 * (k + 1)), effects: [{ type: 'sound' as const, sound: 'bell' as const }] })),
      });
      return;
    }
    sets.forEach((set, j) => {
      const isHold = set.mode === 'hold';
      plan.push({
        kind: 'ACTIVE_WORK',
        durationMs: null, // hold = progressivo com meta; reps = aberto
        targetMs: isHold && set.targetS ? sec(set.targetS) : undefined,
        autoAdvance: false,
        label: `${name} — série ${j + 1}/${sets.length}`,
        ref: ref(j),
        onEnter: [
          ...(j === 0 ? [] : [{ type: 'sound' as const, sound: 'bell' as const }]),
          { type: 'haptic', style: 'heavy' },
        ],
      });
      plan.push({
        kind: 'REST', durationMs: sec(set.restS), autoAdvance: true, countdownBeeps: true, label: 'Descanso', ref: ref(j),
        onEnter: [{ type: 'haptic', style: 'medium' }],
      });
    });
  });
  if (plan.at(-1)?.kind === 'REST') plan.pop();
  return plan.filter((p) => !(p.kind === 'REST' && p.durationMs === 0));
}

/** Duração da contagem "Prepare-se!" antes de cada exercício. */
export const PREPARE_S = 5;

/**
 * Ciclo (circuito): todos os exercícios do grupo em sequência, SEM descanso entre eles;
 * o descanso só acontece ao fim de cada volta.
 */
export function buildCircuitPlan(items: RoutineItem[], indices: number[], group: CircuitGroup): PhaseSpec[] {
  const plan: PhaseSpec[] = [];
  for (let r = 0; r < group.rounds; r++) {
    indices.forEach((b, pos) => {
      const item = items[b];
      const rx = item.prescription;
      if (rx.kind === 'martial') return;
      const name = getExercise(item.exerciseId)?.name ?? 'Exercício';
      const set = rx.sets[Math.min(r, rx.sets.length - 1)];
      const hold = 'mode' in set && set.mode === 'hold';
      plan.push({
        kind: 'ACTIVE_WORK',
        durationMs: null,
        targetMs: hold && set.targetS ? sec(set.targetS) : undefined,
        autoAdvance: false,
        label: `${name} — volta ${r + 1}/${group.rounds}`,
        ref: {
          blockIndex: b, entryIndex: r, itemId: item.id, exerciseId: item.exerciseId,
          circuitId: group.id, circuitRound: r + 1, circuitRounds: group.rounds, circuitPos: pos, circuitSize: indices.length,
        },
        onEnter: [
          ...(pos === 0 && r === 0 ? [] : [{ type: 'sound' as const, sound: 'bell' as const }]),
          { type: 'haptic', style: 'heavy' },
        ],
      });
    });
    if (r < group.rounds - 1 && group.restS > 0) {
      const last = plan.at(-1)!;
      plan.push({
        kind: 'REST', durationMs: sec(group.restS), autoAdvance: true, countdownBeeps: true, label: 'Descanso do ciclo',
        ref: last.ref,
        onEnter: [{ type: 'haptic', style: 'medium' }],
      });
    }
  }
  return plan;
}

/** Plano completo de um dia de treino (itens podem misturar modalidades e formar circuitos). */
export function buildPlan(items: RoutineItem[], seed = Date.now(), prepareS?: number, ttsRate = 1): PhaseSpec[] {
  const rx0 = items[0]?.prescription;
  const prepS = prepareS ?? (rx0?.kind === 'martial' ? rx0.prepareS : PREPARE_S);
  const plan: PhaseSpec[] = [];
  let pendingRestS = 0; // descanso a inserir antes do próximo bloco
  for (let b = 0; b < items.length; ) {
    const item = items[b];
    const k = item.prescription.kind;
    let part: PhaseSpec[];
    let next = b + 1;
    let restAfter = 60;
    if (item.circuit && k === 'calisthenics') {
      const indices = [b];
      while (next < items.length && items[next].circuit?.id === item.circuit.id && items[next].prescription.kind === 'calisthenics') indices.push(next++);
      part = buildCircuitPlan(items, indices, item.circuit);
      restAfter = item.circuit.restS;
    } else if (k === 'strength') {
      part = buildStrengthPlan([item], b);
      restAfter = item.prescription.kind === 'strength' ? item.prescription.sets.at(-1)?.restS ?? 60 : 60;
    } else if (k === 'martial') {
      part = buildMartialPlan(item, seed + b, b, ttsRate);
      restAfter = item.prescription.kind === 'martial' ? item.prescription.restS : 60;
    } else {
      part = buildCalisthenicsPlan([item], b);
      restAfter = item.prescription.kind === 'calisthenics' ? item.prescription.sets.at(-1)?.restS ?? 60 : 60;
    }
    if (plan.length && part.length && pendingRestS > 0) {
      plan.push({ kind: 'REST', durationMs: sec(pendingRestS), autoAdvance: true, countdownBeeps: true, label: 'Descanso', ref: plan.at(-1)?.ref, onEnter: [{ type: 'haptic', style: 'medium' }] });
    }
    plan.push(...part);
    pendingRestS = restAfter;
    b = next;
  }
  return insertPrepares(plan, items, prepS);
}

/**
 * Contagem "Prepare-se!" (5 s) antes de CADA exercício (bloco ou circuito), com gongo ao começar,
 * e antes de cada série que vem depois de um descanso (início com sino).
 * Luta: só antes do 1º round (os rounds já têm gongo próprio). EMOM e exercícios em sequência
 * dentro de um circuito não ganham preparação (não há descanso entre eles).
 */
function insertPrepares(plan: PhaseSpec[], items: RoutineItem[], prepS: number): PhaseSpec[] {
  if (prepS <= 0) return plan;
  const out: PhaseSpec[] = [];
  let lastKey: string | null = null;
  let firstDone = false;
  let prevKind: PhaseSpec['kind'] | null = null;
  for (const p of plan) {
    if (p.kind === 'ACTIVE_WORK') {
      const key = p.ref?.circuitId ? `c:${p.ref.circuitId}` : `b:${p.ref?.blockIndex ?? 0}`;
      const martial = items[p.ref?.blockIndex ?? 0]?.prescription.kind === 'martial';
      if (key !== lastKey && (!martial || !firstDone)) {
        const name = p.ref?.exerciseId ? getExercise(p.ref.exerciseId)?.name : undefined;
        const voice: Effect[] = martial
          ? [{ type: 'speak', text: 'Prepare-se!' }] // o combo é explicado na instrução de 10 s do round
          : []; // musculação/calistenia: só os bipes da contagem
        out.push({
          kind: 'PREPARE',
          durationMs: sec(firstDone ? PREPARE_S : prepS),
          autoAdvance: true,
          countdownBeeps: true,
          label: name ? `Prepare-se! ${name}` : 'Prepare-se!',
          ref: p.ref,
          onEnter: voice,
        });
        if (!martial) {
          // Início do exercício = gongo (substitui o sino da série).
          const rest = (p.onEnter ?? []).filter((e) => !(e.type === 'sound') && !(e.type === 'haptic'));
          p.onEnter = [{ type: 'sound', sound: 'gong' }, { type: 'haptic', style: 'heavy' }, ...rest];
        }
      } else if (!martial && prevKind === 'REST') {
        // Próxima série do mesmo exercício (ou próxima volta do circuito) depois do descanso.
        out.push({
          kind: 'PREPARE',
          durationMs: sec(PREPARE_S),
          autoAdvance: true,
          countdownBeeps: true,
          label: `Prepare-se! ${p.label}`,
          ref: p.ref,
          onEnter: [],
        });
      }
      lastKey = key;
      firstDone = true;
    }
    prevKind = p.kind;
    out.push(p);
  }
  return out;
}

/** Treino imediato (sem rotina) por modalidade. */
export function quickItems(modality: Modality): RoutineItem[] {
  switch (modality) {
    case 'strength':
      return [{ id: 'q1', exerciseId: 'supino_reto_articulado', prescription: { kind: 'strength', sets: Array.from({ length: 4 }, () => ({ reps: 10, kg: 40, restS: 90 })) } }];
    case 'martial':
      return [{ id: 'q1', exerciseId: 'shadow_boxing', prescription: { kind: 'martial', rounds: 3, workS: 180, restS: 60, prepareS: 10, comboIds: [], calloutEveryS: 12, randomize: true } }];
    case 'calisthenics':
      return [{ id: 'q1', exerciseId: 'pushups', prescription: { kind: 'calisthenics', sets: Array.from({ length: 3 }, () => ({ mode: 'reps' as const, reps: 12, restS: 60, level: 2, loadKg: 0 })) } }];
  }
}

/** Treino rápido com um exercício do catálogo (a partir da tela de detalhe). */
export function quickItemsFor(exerciseId: string): RoutineItem[] {
  const ex = getExercise(exerciseId);
  if (!ex) return [];
  if (ex.modality === 'strength' && ex.groups?.includes('cardio')) {
    return [{ id: 'q1', exerciseId, prescription: { kind: 'strength', sets: [{ reps: 0, kg: 0, restS: 60, durationS: ex.attributes.defaultDurationS ?? 1200 }] } }];
  }
  if (ex.modality === 'strength') {
    return [{ id: 'q1', exerciseId, prescription: { kind: 'strength', sets: Array.from({ length: 4 }, () => ({ reps: 10, kg: 20, restS: ex.attributes.defaultRestS ?? 90 })) } }];
  }
  if (ex.modality === 'martial' && PROGRAM_BY_ID[exerciseId]) {
    return [{ id: 'q1', exerciseId, prescription: programRx(PROGRAM_BY_ID[exerciseId]) }];
  }
  if (ex.modality === 'martial') {
    const style = ex.attributes.style ?? 'boxing';
    return [{ id: 'q1', exerciseId, prescription: { kind: 'martial', rounds: 3, workS: 180, restS: 60, prepareS: 10, comboIds: COMBOS.filter((c) => c.style === style).map((c) => c.id), calloutEveryS: 12, randomize: true } }];
  }
  const level = ex.attributes.progressionLevel ?? 1;
  return [{
    id: 'q1', exerciseId,
    prescription: {
      kind: 'calisthenics',
      sets: Array.from({ length: 3 }, () => (ex.tracking === 'hold' ? { mode: 'hold' as const, targetS: 20, restS: 90, level, loadKg: 0 } : { mode: 'reps' as const, reps: 8, restS: 90, level, loadKg: 0 })),
    },
  }];
}
