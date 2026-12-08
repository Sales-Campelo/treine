/**
 * Liga o treino à bolha "sobre outros apps" (módulo nativo treine-overlay, só Android):
 *  - arma a bolha enquanto há treino (rodando, pausado ou concluído e não salvo) e a preferência está ligada;
 *  - envia o conteúdo (mesmo texto do card flutuante e da notificação: liveSummary);
 *  - os botões da bolha voltam como ações da FSM.
 * O nativo mostra a bolha quando o app vai para segundo plano e a esconde quando ele volta.
 */
import { addOverlayActionListener, overlaySupported, setOverlayArmed, updateOverlay, type OverlayState } from '../../../../modules/treine-overlay/src';
import { useApp } from '../../../core/store/appStore';
import { colors } from '../../../core/theme/tokens';
import { clock, isRunning, TimerState } from '../engine/timerMachine';
import { LIVE_STATUS_LABEL, liveSummary } from '../liveSummary';
import { Draft, usePlayer } from '../playerStore';
import { RoutineItem } from '../../../core/domain/types';
import { dispatchLiveAction } from './liveActions';

const STATUS_COLOR = { WORK: colors.primary, PREPARE: colors.primary, REST: colors.success, PAUSED: colors.warning, COMPLETED: colors.success } as const;

/** Conteúdo da bolha para o estado atual do timer. */
export function overlayState(t: TimerState, items: RoutineItem[], drafts: Record<string, Draft>, now = Date.now()): OverlayState {
  const sum = liveSummary(t, items, drafts);
  const c = clock(t, now);
  const paused = sum.status === 'PAUSED';
  const completed = sum.status === 'COMPLETED';
  const countdown = t.endsAt != null;
  const working = sum.phaseKind === 'ACTIVE_WORK';
  const primary: Pick<OverlayState, 'primaryLabel' | 'primaryId' | 'primaryIcon'> = completed
    ? { primaryLabel: 'Ver relatório', primaryId: 'open', primaryIcon: 'chart' }
    : working
      ? { primaryLabel: 'Concluir', primaryId: 'done', primaryIcon: 'check' }
      : { primaryLabel: sum.phaseKind === 'PREPARE' ? 'Começar' : 'Pular', primaryId: 'skip', primaryIcon: 'skip' };
  return {
    title: sum.title,
    detail: sum.detail,
    setLabel: sum.setLabel ?? null,
    metrics: sum.metrics ?? [],
    next: sum.next ?? null,
    status: LIVE_STATUS_LABEL[sum.status],
    statusColor: STATUS_COLOR[sum.status],
    progress: sum.progress,
    timerMode: countdown && !completed ? 'down' : 'up',
    anchorMs: countdown ? t.endsAt! : t.phaseStartedAt,
    paused,
    // Pausado: valor congelado. Concluído: duração total do treino.
    frozenMs: completed ? c.sessionMs : countdown ? (c.remainingMs ?? 0) : c.elapsedMs,
    canAdjust: !completed && (t.endsAt != null || t.targetMs != null),
    completed,
    ...primary,
  };
}

/** Bolha armada? (há treino e a preferência não foi desligada) */
export function shouldArm(): boolean {
  const { session, timer } = usePlayer.getState();
  const pref = useApp.getState().profile.prefs.floatingWindow !== false;
  return pref && !!session && (isRunning(timer) || timer.status === 'PAUSED' || timer.status === 'COMPLETED');
}

let lastArmed: boolean | null = null;
let lastKey = '';

function sync() {
  const armed = shouldArm();
  if (armed !== lastArmed) {
    lastArmed = armed;
    setOverlayArmed(armed);
    if (!armed) lastKey = '';
  }
  if (!armed) return;
  const { timer, items, drafts } = usePlayer.getState();
  const st = overlayState(timer, items, drafts);
  // O relógio roda no nativo: só reenviar quando algo além do tempo muda.
  const key = JSON.stringify({ ...st, frozenMs: st.paused || st.completed ? Math.round(st.frozenMs / 1000) : 0 });
  if (key === lastKey) return;
  lastKey = key;
  updateOverlay(st);
}

let installed = false;
/** Chamar uma vez no boot (root layout). No-op sem o módulo nativo (Expo Go / iOS). */
export function installOverlayBridge() {
  if (installed) return;
  installed = true;
  if (!overlaySupported()) return;
  addOverlayActionListener((id) => dispatchLiveAction(id));
  usePlayer.subscribe(sync);
  useApp.subscribe(sync);
  sync();
}
