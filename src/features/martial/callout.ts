/**
 * Sincronia visor ↔ narração. O combo é falado numa única frase ("Jab... Direto... Esquiva"), que soa
 * mais natural e é mais robusta que uma fala por golpe. O golpe em destaque é estimado pelo
 * tamanho do texto de cada golpe e pela velocidade do TTS. É derivado só do relógio do round,
 * então continua certo depois de pausar, voltar do background ou restaurar o app.
 *
 * Cada combo tem 10 s de instrução (fala completa, relógio do round congelado) e depois as
 * repetições abreviadas ("Jab, Direto, Cruzado") durante a fatia de trabalho do combo.
 */
import { spokenShort, STRIKES } from '../../core/catalog/martial/strikes';
import { effectiveRate } from '../../core/audio/voiceSelect';
import type { PhaseRef, RoundSegment } from '../player/engine/timerMachine';

/** Atraso típico até o TTS começar a falar. */
export const TTS_LATENCY_MS = 150;
const MS_PER_CHAR = 62;
const MS_PER_WORD = 140;
/** Pausa das reticências entre golpes ("Jab... Direto... Cruzado"). */
const STRIKE_PAUSE_MS = 300;
/** Pausa da vírgula na fala abreviada ("Jab, Direto, Cruzado"). */
const SHORT_PAUSE_MS = 120;
/** Quanto tempo o último golpe continua aceso depois de falado. */
const HOLD_LAST_MS = 600;

const textMs = (text: string) => MS_PER_WORD + MS_PER_CHAR * text.length;

/**
 * Início (ms, relativo ao começo da fala) e duração estimada de cada golpe.
 * `prefRate` é o ajuste do Perfil; o ritmo real é o de treinador (`effectiveRate`).
 * `short` = fala abreviada; `prefix` = frase dita antes dos golpes ("Combo 2:").
 */
export function strikeTimeline(codes: string[], prefRate = 1, short = false, prefix = ''): { start: number; dur: number }[] {
  const k = 1 / effectiveRate(prefRate);
  let t = TTS_LATENCY_MS + (prefix.trim() ? (textMs(prefix.trim()) + STRIKE_PAUSE_MS) * k : 0);
  return codes.map((c) => {
    const text = short ? spokenShort(c) : STRIKES[c]?.tts ?? c;
    const dur = textMs(text) * k;
    const slot = { start: t, dur };
    t += dur + (short ? SHORT_PAUSE_MS : STRIKE_PAUSE_MS) * k;
    return slot;
  });
}

/** Duração estimada (ms) de uma fala de combo, do início ao fim do último golpe. */
export function comboSpeechMs(codes: string[], prefRate = 1, short = false, prefix = ''): number {
  const end = strikeTimeline(codes, prefRate, short, prefix).at(-1);
  return end ? end.start + end.dur : 0;
}

/** Índice da narração mais recente já iniciada (-1 = nenhuma ainda). */
export function currentCallout(callouts: number[] | undefined, elapsedMs: number): number {
  let last = -1;
  for (let i = 0; i < (callouts?.length ?? 0) && callouts![i] <= elapsedMs; i++) last = i;
  return last;
}

/**
 * Golpe aceso agora (-1 = nenhum) e quantas narrações já começaram neste round.
 * `callouts` são os instantes (ms desde o gongo) em que a narração começa; `short[i]`/`prefix[i]`
 * dizem se a narração i é abreviada e qual frase vem antes dos golpes.
 */
export function strikeHighlight(
  callouts: number[] | undefined,
  codes: string[] | undefined,
  elapsedMs: number,
  rate = 1,
  short?: boolean[],
  prefix?: string[],
): { index: number; calls: number } {
  if (!callouts?.length || !codes?.length) return { index: -1, calls: 0 };
  const last = currentCallout(callouts, elapsedMs);
  if (last < 0) return { index: -1, calls: 0 };
  const dt = elapsedMs - callouts[last];
  const tl = strikeTimeline(codes, rate, short?.[last] ?? false, prefix?.[last] ?? '');
  const end = tl.at(-1)!;
  if (dt < tl[0].start || dt > end.start + end.dur + HOLD_LAST_MS) return { index: -1, calls: last + 1 };
  let index = 0;
  for (let i = 0; i < tl.length; i++) if (dt >= tl[i].start) index = i;
  return { index, calls: last + 1 };
}

export interface RoundClock {
  /** Combo (trecho) atual. */
  segIdx: number;
  /** Dentro dos 10 s de instrução (relógio do round congelado). */
  inInstruction: boolean;
  instrLeftMs: number;
  /** 0..1 da instrução atual. */
  instrProgress: number;
  /** Tempo de trabalho restante do combo atual (na instrução: a fatia inteira). */
  comboLeftMs: number;
  /** 0..1 da fatia de trabalho do combo atual. */
  comboProgress: number;
  /** Trabalho já feito no round (sem instruções). */
  workElapsedMs: number;
  /** Trabalho restante do round (congela durante a instrução). */
  workLeftMs: number;
  segments: RoundSegment[];
}

/**
 * Relógio do round de luta derivado do tempo da fase. Planos sem `segments` (antigos ou round
 * livre) tratam a fase inteira como trabalho.
 */
export function martialRoundClock(ref: PhaseRef | undefined, elapsedMs: number, phaseDurationMs: number): RoundClock {
  const segments = ref?.segments?.length ? ref.segments : [{ instrStart: 0, workStart: 0, workEnd: phaseDurationMs }];
  let segIdx = 0;
  for (let i = 0; i < segments.length; i++) if (segments[i].instrStart <= elapsedMs) segIdx = i;
  const s = segments[segIdx];
  const sliceMs = Math.max(0, s.workEnd - s.workStart);
  const inInstruction = elapsedMs < s.workStart;
  const instrMs = s.workStart - s.instrStart;
  let workElapsedMs = 0;
  for (const g of segments) workElapsedMs += Math.min(Math.max(0, elapsedMs - g.workStart), g.workEnd - g.workStart);
  const workMs = ref?.workMs ?? segments.reduce((a, g) => a + (g.workEnd - g.workStart), 0);
  return {
    segIdx,
    inInstruction,
    instrLeftMs: inInstruction ? s.workStart - elapsedMs : 0,
    instrProgress: inInstruction && instrMs > 0 ? Math.min(1, Math.max(0, (elapsedMs - s.instrStart) / instrMs)) : inInstruction ? 0 : 1,
    comboLeftMs: inInstruction ? sliceMs : Math.max(0, s.workEnd - elapsedMs),
    comboProgress: inInstruction || sliceMs === 0 ? 0 : Math.min(1, (elapsedMs - s.workStart) / sliceMs),
    workElapsedMs,
    workLeftMs: Math.max(0, workMs - workElapsedMs),
    segments,
  };
}
