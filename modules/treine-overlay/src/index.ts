/**
 * Bolha do treino sobre outros apps (Android). No Expo Go, no iOS ou num build sem o módulo,
 * tudo vira no-op: `overlaySupported()` retorna false.
 */
import { Platform } from 'react-native';
import { requireOptionalNativeModule, type EventSubscription } from 'expo';

export type OverlayActionId = 'done' | 'skip' | 'pause' | 'resume' | 'minus15' | 'plus15';

export interface OverlayState {
  title: string;
  detail: string;
  /** "Série 2/4" / "Próx. série 2/4" / "Round 3/8" — pílula em destaque. */
  setLabel?: string | null;
  /** Pílulas de métricas da série (["8 reps", "26 kg"]). Vazio = usa `detail`. */
  metrics?: string[];
  next?: string | null;
  status: string;
  statusColor: string;
  progress: number;
  timerMode: 'down' | 'up';
  anchorMs: number;
  paused: boolean;
  frozenMs: number;
  canAdjust: boolean;
  primaryLabel: string;
  primaryId: OverlayActionId | 'open';
  primaryIcon: 'check' | 'skip' | 'chart';
  completed: boolean;
}

interface NativeOverlay {
  isSupported(): boolean;
  canDraw(): boolean;
  openPermissionSettings(): boolean;
  setArmed(armed: boolean): void;
  update(state: OverlayState): void;
  addListener(event: 'onOverlayAction', cb: (e: { id: OverlayActionId }) => void): EventSubscription;
}

const native = Platform.OS === 'android' ? requireOptionalNativeModule<NativeOverlay>('TreineOverlay') : null;

const safe = <T>(fn: () => T, fallback: T): T => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

export const overlaySupported = () => !!native && safe(() => native.isSupported(), false);
export const canDrawOverlay = () => !!native && safe(() => native.canDraw(), false);
export const openOverlaySettings = () => !!native && safe(() => native.openPermissionSettings(), false);
export const setOverlayArmed = (armed: boolean) => native && safe(() => native.setArmed(armed), undefined);
export const updateOverlay = (state: OverlayState) => native && safe(() => native.update(state), undefined);

export function addOverlayActionListener(cb: (id: OverlayActionId) => void): EventSubscription | null {
  if (!native) return null;
  return native.addListener('onOverlayAction', (e) => cb(e.id));
}
