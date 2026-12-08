/**
 * Dicionário de golpes atômicos — fonte: `artes_marciais_catalogo.json` (`golpes_base`).
 * O JSON é a fonte da verdade (nome, categoria, modalidades, TTS, animação); aqui só
 * acrescentamos o que o gerador precisa para montar combos coerentes (lado e nível mínimo).
 */
import { Level, MartialStyle, Strike, StrikeCategory } from '../../domain/types';
import catalog from './artes_marciais_catalogo.json';

export type RawStrike = {
  codigo: string;
  nome: string;
  categoria: string;
  modalidades: string[];
  tts: string;
  animacao: string;
};

const CATEGORY: Record<string, StrikeCategory> = { soco: 'punch', chute: 'kick', joelho: 'knee', cotovelo: 'elbow', defesa: 'defense', movimentacao: 'footwork' };
export const STYLE_FROM_PT: Record<string, MartialStyle> = { boxe: 'boxing', muay_thai: 'muay_thai', kickboxing: 'kickboxing' };
export const STYLE_TO_PT: Record<MartialStyle, string> = { boxing: 'boxe', muay_thai: 'muay_thai', kickboxing: 'kickboxing' };

/** Guarda ortodoxa: base = esquerda (lead), trás = direita (rear). */
const EXTRA: Record<string, { short: string; side: Strike['side']; minLevel: Level }> = {
  '1': { short: 'Jab', side: 'lead', minLevel: 'beginner' },
  '2': { short: 'Direto', side: 'rear', minLevel: 'beginner' },
  '3': { short: 'Cruzado', side: 'lead', minLevel: 'beginner' },
  '4': { short: 'Cruzado dir.', side: 'rear', minLevel: 'intermediate' },
  '5': { short: 'Upper', side: 'lead', minLevel: 'intermediate' },
  '6': { short: 'Upper dir.', side: 'rear', minLevel: 'intermediate' },
  '1B': { short: 'Jab corpo', side: 'lead', minLevel: 'beginner' },
  '2B': { short: 'Direto corpo', side: 'rear', minLevel: 'beginner' },
  '3B': { short: 'Gancho fígado', side: 'lead', minLevel: 'intermediate' },
  S1: { short: 'Esquiva', side: 'none', minLevel: 'intermediate' }, // legado: sem direção
  S1D: { short: 'Esquiva dir.', side: 'none', minLevel: 'intermediate' },
  S1E: { short: 'Esquiva esq.', side: 'none', minLevel: 'intermediate' },
  D1: { short: 'Pêndulo', side: 'none', minLevel: 'intermediate' },
  PB: { short: 'Recua', side: 'none', minLevel: 'beginner' },
  BLK: { short: 'Bloqueio', side: 'none', minLevel: 'beginner' },
  K1: { short: 'Low kick', side: 'rear', minLevel: 'beginner' },
  K2: { short: 'Chute médio', side: 'rear', minLevel: 'intermediate' },
  K3: { short: 'Chute alto', side: 'rear', minLevel: 'advanced' },
  T1: { short: 'Teep', side: 'lead', minLevel: 'beginner' },
  KN1: { short: 'Joelhada', side: 'rear', minLevel: 'intermediate' },
  EL1: { short: 'Cotovelada', side: 'rear', minLevel: 'advanced' },
  // Variações de golpes
  '4B': { short: 'Gancho corpo dir.', side: 'rear', minLevel: 'intermediate' },
  '5B': { short: 'Upper corpo', side: 'lead', minLevel: 'intermediate' },
  OH: { short: 'Overhand', side: 'rear', minLevel: 'intermediate' },
  BO: { short: 'Bolo', side: 'lead', minLevel: 'advanced' },
  GZ: { short: 'Gazela', side: 'lead', minLevel: 'advanced' },
  SM: { short: 'Superman', side: 'rear', minLevel: 'advanced' },
  CH: { short: 'Check hook', side: 'lead', minLevel: 'advanced' },
  // Defesas
  PR: { short: 'Aparada', side: 'none', minLevel: 'beginner' },
  DK: { short: 'Abaixa', side: 'none', minLevel: 'beginner' },
  SR: { short: 'Rol. ombro', side: 'none', minLevel: 'advanced' },
  CL: { short: 'Clinch', side: 'none', minLevel: 'intermediate' },
  // Movimentação de pernas
  STF: { short: 'Passo frente', side: 'none', minLevel: 'beginner' },
  STB: { short: 'Passo atrás', side: 'none', minLevel: 'beginner' },
  PV: { short: 'Pivô', side: 'none', minLevel: 'intermediate' },
  SS: { short: 'Passo lateral', side: 'none', minLevel: 'intermediate' },
  SW: { short: 'Troca base', side: 'none', minLevel: 'advanced' },
  PD: { short: 'Entra e sai', side: 'none', minLevel: 'intermediate' },
  CR: { short: 'Corta ringue', side: 'none', minLevel: 'advanced' },
};

export function toStrike(raw: RawStrike): Strike {
  const extra = EXTRA[raw.codigo] ?? { short: raw.nome, side: 'none' as const, minLevel: 'advanced' as const };
  return {
    code: raw.codigo,
    name: raw.nome,
    short: extra.short,
    category: CATEGORY[raw.categoria] ?? 'punch',
    styles: raw.modalidades.map((m) => STYLE_FROM_PT[m]).filter(Boolean),
    tts: raw.tts,
    animation: raw.animacao,
    side: extra.side,
    minLevel: extra.minLevel,
  };
}

export const STRIKES: Record<string, Strike> = Object.fromEntries(
  Object.values(catalog.golpes_base as unknown as Record<string, RawStrike>).map((g) => [g.codigo, toStrike(g)]),
);
export const STRIKE_CODES = Object.keys(STRIKES);

export const STRIKE_CATEGORY_LABEL: Record<StrikeCategory, string> = { punch: 'Soco', kick: 'Chute', knee: 'Joelhada', elbow: 'Cotovelada', defense: 'Defesa', footwork: 'Movimentação' };

/** Texto falado para uma sequência: ["1","2","S1D"] → "Jab, Direto, Esquiva para a direita". */
export const calloutOf = (codes: string[]) => codes.map((c) => STRIKES[c]?.tts ?? c).join(', ');
/** Título curto: ["1","2","S1D"] → "Jab, Direto, Esquiva dir." (rótulos do visor). */
export const titleOf = (codes: string[]) => codes.map((c) => STRIKES[c]?.short ?? c).join(', ');

/**
 * Forma falada abreviada de um golpe (repetições durante o combo): o nome curto sem as palavras
 * abreviadas com ponto. "Cruzado dir." → "Cruzado", "Esquiva esq." → "Esquiva", "Low kick" → "Low kick".
 */
export function spokenShort(code: string): string {
  const short = STRIKES[code]?.short ?? code;
  const words = short.split(/\s+/).filter((w) => !w.endsWith('.'));
  return words.length ? words.join(' ') : short.replace(/\./g, '');
}

/** Golpes antigos que só existem para ler o histórico: não aparecem no editor nem no gerador. */
export const LEGACY_STRIKES = new Set(['S1']);

/**
 * Dá direção às esquivas sem lado (`S1`), em guarda ortodoxa: antes de um golpe de trás esquiva
 * para a direita (carrega a mão de trás); antes de um golpe da frente, para a esquerda; no fim do
 * combo, para a direita. Esquivas seguidas alternam, terminando no lado certo para o golpe seguinte.
 */
export function directSlips(codes: string[]): string[] {
  const out = [...codes];
  let next: 'S1D' | 'S1E' = 'S1D';
  for (let i = out.length - 1; i >= 0; i--) {
    const c = out[i];
    if (c === 'S1') {
      out[i] = next;
      next = next === 'S1D' ? 'S1E' : 'S1D';
    } else {
      const side = STRIKES[c]?.side;
      next = side === 'lead' ? 'S1E' : 'S1D';
    }
  }
  return out;
}
