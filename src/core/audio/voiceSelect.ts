/**
 * Regras puras da narração (sem expo-speech, testáveis):
 *  - escolha da voz pt-BR mais natural entre as do aparelho/navegador;
 *  - ritmo de "treinador" (rate ~1,08, pitch 1,0);
 *  - montagem da fala híbrida: trechos com MP3 pré-gravado tocam o arquivo, o resto vai para a voz neural.
 */

export interface VoiceInfo {
  identifier: string;
  name: string;
  quality?: string; // 'Default' | 'Enhanced' (expo-speech)
  language: string;
}

/** Ritmo base de treinador: um pouco mais rápido que o normal, sem atropelar. */
export const COACH_RATE = 1.08;
export const COACH_PITCH = 1.0;
/** O ajuste do Perfil (0,5×–2×) multiplica o ritmo de treinador e fica limitado a uma faixa inteligível. */
export const effectiveRate = (prefRate = 1) => Math.min(1.6, Math.max(0.6, COACH_RATE * prefRate));

/** Pausa curta entre golpes: "Jab... Direto... Cruzado" (as reticências viram pausa na maioria dos motores). */
export const STRIKE_SEPARATOR = '... ';
/** Separador da fala abreviada (repetições): "Jab, Direto, Cruzado" — pausa curta, cabe no intervalo. */
export const SHORT_SEPARATOR = ', ';

const norm = (s: string) => s.toLowerCase().replace(/_/g, '-');
const isPtBR = (v: VoiceInfo) => {
  const l = norm(v.language);
  return l === 'pt-br' || l.startsWith('pt-br-') || /\bpt-br\b/.test(norm(v.identifier));
};
const isPt = (v: VoiceInfo) => norm(v.language).startsWith('pt');

/** Vozes brasileiras conhecidas por soarem naturais (Microsoft, Apple, Google). */
const PREFERRED_NAMES = ['francisca', 'antonio', 'luciana', 'thalita', 'felipe', 'fernanda', 'daniel', 'google português do brasil'];

/** Pontuação de naturalidade: neural/natural/online > enhanced/premium > Google/rede > conhecidas > padrão. */
export function voiceScore(v: VoiceInfo): number {
  if (!isPt(v)) return -Infinity;
  const n = norm(`${v.name} ${v.identifier}`);
  let s = isPtBR(v) ? 100 : 0; // pt-PT só se não houver pt-BR
  if (/neural|natural/.test(n)) s += 60;
  if (/online/.test(n)) s += 20; // Edge/Windows: "Microsoft Francisca Online (Natural)"
  if (v.quality === 'Enhanced' || /enhanced|premium/.test(n)) s += 45; // iOS: com.apple.voice.enhanced/premium
  if (/google/.test(n)) s += 35;
  if (/-network\b|network/.test(n)) s += 30; // Android: pt-br-x-afs-network (voz da nuvem, mais natural)
  if (/-local\b/.test(n)) s += 5;
  if (PREFERRED_NAMES.some((p) => n.includes(p))) s += 15;
  if (/compact|espeak|robot|eloquence/.test(n)) s -= 40; // vozes sintéticas antigas
  return s;
}

/** Melhor voz pt-BR (ou pt) disponível; `undefined` = deixa o sistema escolher pelo idioma. */
export function pickVoice(voices: VoiceInfo[]): VoiceInfo | undefined {
  let best: VoiceInfo | undefined;
  let bestScore = -Infinity;
  for (const v of voices) {
    const s = voiceScore(v);
    if (s > bestScore) {
      best = v;
      bestScore = s;
    }
  }
  return bestScore === -Infinity ? undefined : best;
}

export type SpeechSegment = { kind: 'tts'; text: string } | { kind: 'clip'; code: string };

/**
 * Fala híbrida: `text` (frase falada) + `combo` (golpes). Cada golpe com MP3 pré-gravado vira um clipe;
 * golpes sem MP3 são lidos pela voz neural. Trechos de TTS vizinhos são unidos numa frase só
 * (soa mais fluido que uma fala por palavra).
 */
export function speechSegments(
  text: string,
  combo: string[] | undefined,
  ttsOf: (code: string) => string,
  hasClip: (code: string) => boolean,
  short = false,
): SpeechSegment[] {
  const out: SpeechSegment[] = [];
  let lastWasStrike = false;
  const sep = short ? SHORT_SEPARATOR : STRIKE_SEPARATOR;
  const pushTts = (t: string, strike: boolean) => {
    const clean = t.trim();
    if (!clean) return;
    const last = out.at(-1);
    if (last?.kind === 'tts') last.text = `${last.text}${lastWasStrike && strike ? sep : ' '}${clean}`;
    else out.push({ kind: 'tts', text: clean });
  };
  pushTts(text, false);
  lastWasStrike = false;
  for (const c of combo ?? []) {
    // Abreviado: sempre voz (os clipes gravados são da forma completa).
    if (!short && hasClip(c)) out.push({ kind: 'clip', code: c });
    else pushTts(ttsOf(c), true);
    lastWasStrike = true;
  }
  return out;
}
