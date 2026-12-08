/**
 * Serviço de narração (só Artes Marciais — musculação e calistenia não falam, apenas sons).
 *
 *  1. Voz: na primeira chamada lista as vozes do aparelho/navegador (`getAvailableVoicesAsync`) e escolhe
 *     a pt-BR mais natural (`pickVoice`: Neural/Natural/Online > Enhanced/Premium > Google/rede > padrão),
 *     em vez de cair na primeira voz do sistema.
 *  2. Ritmo de treinador: rate ≈ 1,08 × ajuste do Perfil, pitch 1,0, pausas "..." entre golpes.
 *  3. Fallback híbrido por golpe: MP3 pré-gravado (assets/audio/golpes, `npm run audio:clips`) se existir,
 *     senão a voz neural. Uma nova fala cancela a anterior (nunca acumula fila atrasada).
 */
import { AudioPlayer, createAudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { spokenShort, STRIKES } from '../catalog/martial/strikes';
import { STRIKE_CLIPS } from './strikeClips.generated';
import { COACH_PITCH, effectiveRate, pickVoice, speechSegments, VoiceInfo } from './voiceSelect';

let selected: VoiceInfo | undefined;
let loading: Promise<VoiceInfo | undefined> | null = null;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Carrega e escolhe a voz uma vez (com até 3 tentativas: no web a lista chega de forma assíncrona). */
export function loadVoice(): Promise<VoiceInfo | undefined> {
  if (!loading) {
    loading = (async () => {
      for (let i = 0; i < 3; i++) {
        try {
          const voices = await Speech.getAvailableVoicesAsync();
          if (voices.length) {
            selected = pickVoice(voices);
            return selected;
          }
        } catch {
          // sem suporte a listar vozes: usa a padrão do idioma
        }
        await wait(400);
      }
      return undefined;
    })().then((v) => {
      if (!v) loading = null; // tenta de novo numa próxima fala
      return v;
    });
  }
  return loading;
}

export const currentVoice = () => selected;

export function speechOptions(prefRate = 1): Speech.SpeechOptions {
  return { language: selected?.language ?? 'pt-BR', voice: selected?.identifier, rate: effectiveRate(prefRate), pitch: COACH_PITCH };
}

let token = 0;
let playingClip: AudioPlayer | null = null;
const clipPlayers: Record<string, AudioPlayer> = {};

function speakAsync(text: string, prefRate: number): Promise<void> {
  return new Promise((resolve) => {
    // Rede de segurança: alguns motores não disparam onDone após stop().
    const timer = setTimeout(resolve, 1500 + text.length * 110);
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    Speech.speak(text, { ...speechOptions(prefRate), onDone: done, onStopped: done, onError: done });
  });
}

function playClip(code: string): Promise<void> {
  const src = STRIKE_CLIPS[code];
  if (!src) return Promise.resolve();
  return new Promise((resolve) => {
    try {
      const p = (clipPlayers[code] ??= createAudioPlayer(src));
      playingClip = p;
      const timer = setTimeout(finish, 2500);
      const sub = p.addListener('playbackStatusUpdate', (st) => {
        if (st.didJustFinish) finish();
      });
      function finish() {
        clearTimeout(timer);
        sub.remove();
        if (playingClip === p) playingClip = null;
        resolve();
      }
      p.seekTo(0).then(() => p.play()).catch(finish);
    } catch {
      resolve();
    }
  });
}

/** Interrompe qualquer fala/clipe em andamento. */
export function stopVoice() {
  token++;
  Speech.stop();
  try {
    playingClip?.pause();
  } catch {
    /* clipe já liberado */
  }
  playingClip = null;
}

/**
 * Fala `text` e depois o combo (golpes). Golpes com MP3 tocam a gravação; os demais vão para a voz neural.
 * Chamadas novas cancelam a anterior.
 */
export async function sayHybrid(text: string, combo: string[] | undefined, prefRate = 1, short = false) {
  stopVoice();
  const my = token;
  if (!selected) await Promise.race([loadVoice(), wait(600)]);
  const segs = speechSegments(text, combo, (c) => (short ? spokenShort(c) : STRIKES[c]?.tts ?? c), (c) => !!STRIKE_CLIPS[c], short);
  for (const s of segs) {
    if (my !== token) return;
    if (s.kind === 'tts') await speakAsync(s.text, prefRate);
    else await playClip(s.code);
  }
}

export function releaseVoice() {
  stopVoice();
  for (const k of Object.keys(clipPlayers)) {
    clipPlayers[k].remove();
    delete clipPlayers[k];
  }
}
