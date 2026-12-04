/**
 * Treino em segundo plano.
 *
 * Android: foreground service (react-native-notify-kit, fork mantido do Notifee) com notificação fixa
 * e cronômetro regressivo nativo até o fim da fase. O serviço roda uma headless task, o que mantém
 * o JS e os timers vivos com a tela bloqueada ou em outro app → os TICKs continuam e os bipes/gongo
 * (expo-audio com `shouldPlayInBackground`) tocam na hora certa.
 *
 * iOS: não há foreground service; o driver agenda notificações locais com som (gongo/sino) para
 * as próximas transições (ver useTimerDriver).
 *
 * Sem o módulo nativo no binário (Expo Go ou dev build antigo) o serviço fica desligado e o app
 * usa o mesmo fallback do iOS. A lib só é carregada (require) quando o módulo nativo existe.
 */
import { AppState, NativeModules, Platform, TurboModuleRegistry } from 'react-native';
import type { Event } from 'react-native-notify-kit';
import { colors } from '../../../core/theme/tokens';
import { isRunning, TimerState } from '../engine/timerMachine';
import { usePlayer } from '../playerStore';

type NotifyKit = typeof import('react-native-notify-kit');

/** O binário tem o módulo nativo do notify-kit? (não lança erro se não tiver) */
function hasNativeModule(): boolean {
  if (Platform.OS !== 'android') return false;
  try {
    return TurboModuleRegistry.get('NotifeeApiModule') != null || NativeModules.NotifeeApiModule != null;
  } catch {
    return false;
  }
}

let kit: NotifyKit | null = null;
let active = false;

/** true quando a notificação com contador (foreground service) está em uso. */
export const backgroundServiceActive = () => active;

const CHANNEL = 'workout-timer';
const NOTIF_ID = 'treine-workout';
const TICK_MS = 250;

let channelReady: Promise<string> | null = null;
let serviceOn = false;
let stopService: (() => void) | null = null;
let lastKey = '';

const ensureChannel = () =>
  (channelReady ??= kit!.default.createChannel({
    id: CHANNEL,
    name: 'Cronômetro do treino',
    description: 'Contagem regressiva do exercício/descanso em andamento',
    importance: kit!.AndroidImportance.LOW, // sem som/vibração da notificação: os sons vêm do player
    visibility: kit!.AndroidVisibility.PUBLIC,
  }));

function nextWorkLabel(t: TimerState): string | undefined {
  for (let i = t.index + 1; i < t.plan.length; i++) if (t.plan[i].kind === 'ACTIVE_WORK') return t.plan[i].label;
  return undefined;
}

function content(t: TimerState) {
  const paused = t.status === 'PAUSED';
  const kind = paused ? t.pausedFrom : t.status;
  const phase = t.plan[t.index];
  const next = nextWorkLabel(t);
  const title =
    paused ? '⏸ Treino pausado'
    : kind === 'REST' ? '⏱ Descanso'
    : kind === 'PREPARE' ? '🔔 Prepare-se'
    : `🔥 ${phase?.label ?? 'Treino em andamento'}`;
  const body = kind === 'ACTIVE_WORK' ? (phase?.durationMs == null ? 'Série em andamento' : 'Trabalho') : next ? `Próximo: ${next}` : 'Última fase';
  const countdown = !paused && t.endsAt != null;
  const countUp = !paused && t.endsAt == null;
  return { title, body, paused, countdown, countUp };
}

async function render(t: TimerState) {
  const c = content(t);
  await ensureChannel();
  await kit!.default.displayNotification({
    id: NOTIF_ID,
    title: c.title,
    body: c.body,
    android: {
      channelId: CHANNEL,
      asForegroundService: true,
      foregroundServiceTypes: [kit!.AndroidForegroundServiceType.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK],
      ongoing: true,
      onlyAlertOnce: true,
      autoCancel: false,
      color: colors.primary,
      colorized: false,
      showTimestamp: c.countdown || c.countUp,
      showChronometer: c.countdown || c.countUp,
      chronometerDirection: c.countdown ? 'down' : 'up',
      timestamp: c.countdown ? t.endsAt! : t.phaseStartedAt,
      pressAction: { id: 'default', launchActivity: 'default' },
      actions: [
        { title: c.paused ? '▶ Retomar' : '⏸ Pausar', pressAction: { id: c.paused ? 'resume' : 'pause' } },
        { title: '⏭ Pular', pressAction: { id: 'skip' } },
      ],
    },
  });
}

function onAction(id?: string) {
  const { dispatch } = usePlayer.getState();
  if (id === 'pause') dispatch({ type: 'PAUSE' });
  else if (id === 'resume') dispatch({ type: 'RESUME' });
  else if (id === 'skip') dispatch({ type: 'SKIP' });
}

const handleEvent = async ({ type, detail }: Event) => {
  if (type === kit!.EventType.ACTION_PRESS) onAction(detail.pressAction?.id);
};

/** Mantém a notificação em sincronia com a fase atual; inicia/encerra o serviço conforme o treino. */
function sync() {
  const { session, timer } = usePlayer.getState();
  const active = !!session && (isRunning(timer) || timer.status === 'PAUSED');
  if (!active) {
    if (serviceOn) {
      serviceOn = false;
      lastKey = '';
      stopService?.();
      stopService = null;
      kit!.default.stopForegroundService().catch(() => undefined);
      kit!.default.cancelNotification(NOTIF_ID).catch(() => undefined);
    }
    return;
  }
  const key = `${timer.index}|${timer.status}|${timer.endsAt}|${timer.phaseStartedAt}`;
  if (key === lastKey) return;
  lastKey = key;
  serviceOn = true;
  render(timer).catch(() => undefined);
}

let installed = false;
/** Chamar uma vez no boot (root layout). Nunca lança erro. */
export function installWorkoutService() {
  if (installed) return;
  installed = true;
  if (!hasNativeModule()) return; // Expo Go / build sem o módulo: fallback de alertas agendados

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- carregado só se o módulo nativo existe
    kit = require('react-native-notify-kit') as NotifyKit;
    const notifee = kit.default;
    // Headless task do foreground service: enquanto pendente, o RN mantém os timers JS ativos.
    // Aqui também despachamos TICK, pois o intervalo da tela pode não existir (tela desmontada).
    notifee.registerForegroundService(
      () =>
        new Promise<void>((resolve) => {
          const id = setInterval(() => {
            if (AppState.currentState !== 'active') usePlayer.getState().dispatch({ type: 'TICK' });
          }, TICK_MS);
          stopService = () => {
            clearInterval(id);
            resolve();
          };
        }),
    );
    notifee.onBackgroundEvent(handleEvent);
    notifee.onForegroundEvent((e) => {
      handleEvent(e).catch(() => undefined);
    });
  } catch (e) {
    console.warn('[treine] notificação com contador indisponível:', e);
    kit = null;
    return;
  }

  active = true;
  usePlayer.subscribe(sync);
  sync();
}
