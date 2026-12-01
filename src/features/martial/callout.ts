/**
 * Sincronia visor ↔ narração. O combo é falado numa única frase ("Jab... Direto... Esquiva"), que soa
 * mais natural e é mais robusta que uma fala por golpe. O golpe em destaque é estimado pelo
 * tamanho do texto de cada golpe e pela velocidade do TTS. É derivado só do relógio do round,
 * então continua certo depois de pausar, voltar do background ou restaurar o app.
 */
import { STRIKES } from '../../core/catalog/martial/strikes';
import { effectiveRate } from '../../core/audio/voiceSelect';

/** Atraso típico até o TTS começar a falar. */
export const TTS_LATENCY_MS = 150;
const MS_PER_CHAR = 62;
const MS_PER_WORD = 140;
/** Pausa das reticências entre golpes ("Jab... Direto... Cruzado"). */
const STRIKE_PAUSE_MS = 300;
/** Quanto tempo o último golpe continua aceso depois de falado. */
const HOLD_LAST_MS = 600;

/**
 * Início (ms, relativo ao começo da fala) e duração estimada de cada golpe.
 * `prefRate` é o ajuste do Perfil; o ritmo real é o de treinador (`effectiveRate`).
 */
export function strikeTimeline(codes: string[], prefRate = 1): { start: number; dur: number }[] {
  const k = 1 / effectiveRate(prefRate);
  let t = TTS_LATENCY_MS;
  return codes.map((c) => {
    const text = STRIKES[c]?.tts ?? c;
    const dur = (MS_PER_WORD + MS_PER_CHAR * text.length) * k;
    const slot = { start: t, dur };
    t += dur + STRIKE_PAUSE_MS * k;
    return slot;
  });
}

/** Índice da narração mais recente já iniciada (-1 = nenhuma ainda). */
export function currentCallout(callouts: number[] | undefined, elapsedMs: number): number {
  let last = -1;
  for (let i = 0; i < (callouts?.length ?? 0) && callouts![i] <= elapsedMs; i++) last = i;
  return last;
}

/**
 * Golpe aceso agora (-1 = nenhum) e quantas narrações já começaram neste round.
 * `callouts` são os instantes (ms desde o gongo) em que a narração começa.
 */
export function strikeHighlight(callouts: number[] | undefined, codes: string[] | undefined, elapsedMs: number, rate = 1): { index: number; calls: number } {
  if (!callouts?.length || !codes?.length) return { index: -1, calls: 0 };
  let last = -1;
  for (let i = 0; i < callouts.length && callouts[i] <= elapsedMs; i++) last = i;
  if (last < 0) return { index: -1, calls: 0 };
  const dt = elapsedMs - callouts[last];
  const tl = strikeTimeline(codes, rate);
  const end = tl.at(-1)!;
  if (dt < tl[0].start || dt > end.start + end.dur + HOLD_LAST_MS) return { index: -1, calls: last + 1 };
  let index = 0;
  for (let i = 0; i < tl.length; i++) if (dt >= tl[i].start) index = i;
  return { index, calls: last + 1 };
}
