/**
 * Gerador infinito de treinos de luta (Freestyle / Random Combo Generator).
 *
 * Monta combos a partir do dicionário de golpes com uma cadeia de Markov ponderada +
 * regras de coerência biomecânica (guarda ortodoxa):
 *  - mãos alternam: depois de um golpe da base (jab, cruzado) a mão de trás é favorecida e vice-versa;
 *    dois socos seguidos da mão de trás são proibidos (2-2, 2-4, 6-2…); o jab duplo é permitido;
 *  - golpe repetido em sequência só para jab (1-1) e joelhada no clinch (KN1-KN1);
 *  - defesas nunca em sequência, no máximo 1 (2 no avançado), e são seguidas por contra-ataque;
 *  - chutes no máximo 1 (2 no avançado), preferencialmente fechando o combo, nunca chute após chute;
 *  - cotovelada só em curta distância (depois de soco ou joelhada) — e só no Muay Thai;
 *  - golpe no corpo favorece o próximo na cabeça (troca de nível);
 *  - o nível limita os golpes disponíveis (`minLevel`) e o tamanho do combo, que cresce ao longo dos rounds.
 *
 * Determinístico por `seed` (mulberry32): a mesma configuração gera a mesma sessão.
 */
import { MARTIAL_STYLE_LABEL, LEVEL_LABEL, Level, MartialRound, MartialRx, MartialStyle, RoutineItem } from '../../core/domain/types';
import { COMBOS, STYLE_EXERCISE } from '../../core/catalog/martial';
import { LEGACY_STRIKES, STRIKES, titleOf } from '../../core/catalog/martial/strikes';
import { rng } from '../player/engine/plans';

export interface GeneratorParams {
  style: MartialStyle;
  level: Level;
  rounds: number;
  workS: number;
  restS: number;
  seed: number;
  prepareS?: number;
}

export interface GeneratedSession {
  title: string;
  item: RoutineItem;
  rounds: MartialRound[];
}

const RANK: Record<Level, number> = { beginner: 0, intermediate: 1, advanced: 2 };

export const LEVEL_RULES: Record<Level, { len: [number, number]; maxDefense: number; maxKicks: number; calloutBase: number }> = {
  beginner: { len: [2, 3], maxDefense: 1, maxKicks: 1, calloutBase: 6 },
  intermediate: { len: [3, 4], maxDefense: 1, maxKicks: 1, calloutBase: 5 },
  advanced: { len: [4, 6], maxDefense: 2, maxKicks: 2, calloutBase: 4 },
};

/** Peso-base de cada golpe (frequência relativa no repertório). */
const BASE_WEIGHT: Record<string, number> = {
  '1': 3, '2': 3, '3': 2.2, '4': 0.8, '5': 1.2, '6': 1.2, '1B': 1, '2B': 1, '3B': 1.1,
  S1D: 0.5, S1E: 0.5, D1: 0.9, PB: 0.6, BLK: 0.7, K1: 1.3, K2: 1.2, K3: 0.8, T1: 0.9, KN1: 1, EL1: 0.7,
  // Variações, defesas e footwork (mais raras: temperam o combo, não dominam)
  '4B': 0.6, '5B': 0.6, OH: 0.6, BO: 0.3, GZ: 0.25, SM: 0.25, CH: 0.35,
  PR: 0.5, DK: 0.5, SR: 0.35, CL: 0.25,
  STF: 0.4, STB: 0.4, PV: 0.45, SS: 0.4, SW: 0.2, PD: 0.35, CR: 0.2,
};

const BODY = new Set(['1B', '2B', '3B']);
const REPEATABLE = new Set(['1', 'KN1']);
const cat = (c: string) => STRIKES[c]?.category;
const isDefense = (c: string) => cat(c) === 'defense';
const isFootwork = (c: string) => cat(c) === 'footwork';
const isKick = (c: string) => cat(c) === 'kick';
const isPunch = (c: string) => cat(c) === 'punch';
const isOffense = (c: string) => !!c && !isDefense(c) && !isFootwork(c);
const rearPunch = (c: string) => isPunch(c) && STRIKES[c].side === 'rear';

/** Golpes disponíveis para o estilo e nível. */
export function strikePool(style: MartialStyle, level: Level): string[] {
  return Object.values(STRIKES)
    .filter((s) => !LEGACY_STRIKES.has(s.code) && s.styles.includes(style) && RANK[s.minLevel] <= RANK[level])
    .map((s) => s.code);
}

/** Lista de violações das regras de coerência (vazia = combo válido). */
export function comboViolations(codes: string[], style: MartialStyle, level: Level): string[] {
  const v: string[] = [];
  const rules = LEVEL_RULES[level];
  const pool = new Set(strikePool(style, level));
  if (codes.length < rules.len[0] || codes.length > rules.len[1]) v.push(`tamanho ${codes.length}`);
  codes.forEach((c, i) => {
    const prev = codes[i - 1];
    if (!pool.has(c)) v.push(`${c} fora do estilo/nível`);
    if (prev === c && !REPEATABLE.has(c)) v.push(`${c} repetido`);
    if (prev && isDefense(prev) && isDefense(c)) v.push('defesas seguidas');
    if (prev && rearPunch(prev) && rearPunch(c)) v.push(`${prev}-${c} mão de trás seguida`);
    if (prev && isKick(prev) && isKick(c)) v.push('chute após chute');
    if (c === 'EL1' && !(prev && (isPunch(prev) || prev === 'KN1'))) v.push('cotovelada fora da curta distância');
    if (c === 'T1' && i > 0 && prev && !isPunch(prev)) v.push('teep fora de posição');
  });
  if (codes.filter(isDefense).length > rules.maxDefense) v.push('defesas demais');
  if (codes.filter(isFootwork).length > 1) v.push('movimentação demais');
  if (codes.some((c, i) => i > 0 && isFootwork(c) && isFootwork(codes[i - 1]))) v.push('movimentações seguidas');
  if (codes.filter(isKick).length > rules.maxKicks) v.push('chutes demais');
  if (codes.filter(isOffense).length < 2) v.push('poucos golpes ofensivos');
  return v;
}

function pickWeighted(cands: string[], weights: number[], r: () => number): string | undefined {
  const total = weights.reduce((a, w) => a + w, 0);
  if (total <= 0) return undefined;
  let x = r() * total;
  for (let i = 0; i < cands.length; i++) {
    x -= weights[i];
    if (x <= 0) return cands[i];
  }
  return cands.at(-1);
}

function weight(cand: string, seq: string[], pos: number, len: number, level: Level): number {
  const prev = seq.at(-1);
  const w0 = BASE_WEIGHT[cand] ?? 1;
  const rules = LEVEL_RULES[level];
  // Regras duras (mesmas do validador) → peso 0
  if (prev === cand && !REPEATABLE.has(cand)) return 0;
  if (prev && isDefense(prev) && isDefense(cand)) return 0;
  if (prev && rearPunch(prev) && rearPunch(cand)) return 0;
  if (prev && isKick(prev) && isKick(cand)) return 0;
  if (cand === 'EL1' && !(prev && (isPunch(prev) || prev === 'KN1'))) return 0;
  if (cand === 'T1' && pos > 0 && prev && !isPunch(prev)) return 0;
  if (isDefense(cand) && seq.filter(isDefense).length >= rules.maxDefense) return 0;
  if (isFootwork(cand) && (seq.some(isFootwork) || level === 'beginner')) return 0;
  if (isKick(cand) && seq.filter(isKick).length >= rules.maxKicks) return 0;
  // Garante ao menos 2 golpes ofensivos: as últimas posições não podem ser defesa se faltar ataque.
  const offenseLeft = 2 - seq.filter(isOffense).length;
  if ((isDefense(cand) || isFootwork(cand)) && len - pos - 1 < offenseLeft) return 0;

  let w = w0;
  const last = pos === len - 1;
  if (pos === 0) {
    if (cand === '1') w *= 3;
    if (cand === 'T1') w *= 1.6;
    if (cand === '4' || cand === '6') w *= 0.35; // abrir com gancho/upper de trás é raro (telegrafa)
    if (isKick(cand) || cand === 'KN1') w *= 0.35;
    if (isDefense(cand)) w *= level === 'beginner' ? 0.3 : 1.2;
  }
  if (prev) {
    if (isPunch(prev) && isPunch(cand)) {
      const ps = STRIKES[prev].side;
      const cs = STRIKES[cand].side;
      w *= ps !== cs ? 2.2 : prev === '1' ? 1.1 : 0.6;
    }
    if (isDefense(prev)) w *= rearPunch(cand) ? 2.2 : cand === '3' || cand === '3B' ? 1.6 : 1;
    if (BODY.has(prev) && isPunch(cand) && !BODY.has(cand)) w *= 1.6;
    if (prev === 'KN1' && (cand === 'KN1' || cand === 'EL1')) w *= 1.5;
  }
  if (isKick(cand)) w *= last ? 2.4 : 0.6;
  if (isDefense(cand) && last) w *= 0.7;
  return w;
}

/** Um combo coerente (até 40 tentativas; se nada servir, cai num combo nomeado do estilo). */
export function generateCombo(style: MartialStyle, level: Level, len: number, r: () => number, avoid = new Set<string>()): string[] {
  const pool = strikePool(style, level);
  const rules = LEVEL_RULES[level];
  const n = Math.max(rules.len[0], Math.min(rules.len[1], len));
  for (let attempt = 0; attempt < 40; attempt++) {
    const seq: string[] = [];
    for (let pos = 0; pos < n; pos++) {
      const next = pickWeighted(pool, pool.map((c) => weight(c, seq, pos, n, level)), r);
      if (!next) break;
      seq.push(next);
    }
    if (seq.length === n && comboViolations(seq, style, level).length === 0 && (attempt > 25 || !avoid.has(seq.join('-')))) return seq;
  }
  const fallback = COMBOS.filter((c) => c.style === style && comboViolations(c.codes, style, level).length === 0);
  return [...(fallback[0]?.codes ?? ['1', '2'])];
}

/** Intervalo entre narrações: combos maiores pedem mais tempo para executar. */
export const calloutIntervalFor = (level: Level, len: number) => Math.max(4, Math.min(8, Math.round(LEVEL_RULES[level].calloutBase + (len - 3) * 0.75)));

/** Sessão completa: um combo por round, tamanho crescendo ao longo dos rounds, sem repetir combos. */
export function generateSession(params: GeneratorParams): GeneratedSession {
  const { style, level, workS, restS, seed } = params;
  const total = Math.max(1, Math.min(30, Math.round(params.rounds)));
  const r = rng(seed);
  const [min, max] = LEVEL_RULES[level].len;
  const used = new Set<string>();
  const rounds: MartialRound[] = Array.from({ length: total }, (_, i) => {
    const t = total > 1 ? i / (total - 1) : 0;
    const len = Math.round(min + t * (max - min) + (r() - 0.5) * 0.9);
    const codes = generateCombo(style, level, len, r, used);
    used.add(codes.join('-'));
    return { codes, title: titleOf(codes), workS, restS, calloutEveryS: calloutIntervalFor(level, codes.length) };
  });
  const prescription: MartialRx = {
    kind: 'martial',
    rounds: total,
    workS,
    restS,
    prepareS: params.prepareS ?? 10,
    comboIds: [],
    calloutEveryS: rounds[0].calloutEveryS,
    randomize: false,
    roundPlan: rounds,
  };
  return {
    title: `Freestyle ${MARTIAL_STYLE_LABEL[style]} • ${LEVEL_LABEL[level]}`,
    item: { id: `gen_${seed}`, exerciseId: STYLE_EXERCISE[style], prescription },
    rounds,
  };
}
