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
import { RoutineItem } from '../../../core/domain/types';
import { isRunning, TimerState } from '../engine/timerMachine';
import { LIVE_STATUS_LABEL, liveSummary } from '../liveSummary';
import { Draft, usePlayer } from '../playerStore';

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

const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const accent = (v: string) => `<font color="${colors.primary}">${v}</font>`;

/** Mesmo conteúdo do card flutuante (liveSummary), em HTML simples (o notify-kit usa Html.fromHtml). */
export function content(t: TimerState, items: RoutineItem[], drafts: Record<string, Draft>) {
  const sum = liveSummary(t, items, drafts);
  const paused = sum.status === 'PAUSED';
  const countdown = !paused && t.endsAt != null;
  const countUp = !paused && t.endsAt == null;
  const statusColor = paused ? colors.warning : sum.status === 'REST' ? colors.success : colors.primary;
  const title = `<b>${esc(sum.title)}</b>`;
  const subtitle = `<font color="${statusColor}"><b>${LIVE_STATUS_LABEL[sum.status]}</b></font>`;
  const body = esc(sum.detail) + (sum.next ? ` · ${accent('<b>Próximo:</b>')} ${esc(sum.next)}` : '');
  const working = sum.phaseKind === 'ACTIVE_WORK';
  // Até 3 ações (limite do Android), como os botões do card: no descanso, +15s no lugar de "Próximo".
  const actions = working
    ? [
        { title: 'Concluir série', id: 'done' },
        { title: paused ? 'Retomar' : 'Pausar', id: paused ? 'resume' : 'pause' },
        { title: 'Próximo', id: 'skip' },
      ]
    : [
        { title: '+15s', id: 'add15' },
        { title: paused ? 'Retomar' : 'Pausar', id: paused ? 'resume' : 'pause' },
        { title: sum.phaseKind === 'PREPARE' ? 'Começar já' : 'Pular descanso', id: 'skip' },
      ];
  return { title, subtitle, body, paused, countdown, countUp, actions, key: `${sum.title}|${sum.detail}|${sum.next}` };
}

async function render(t: TimerState, c: ReturnType<typeof content>) {
  await ensureChannel();
  await kit!.default.displayNotification({
    id: NOTIF_ID,
    title: c.title,
    subtitle: c.subtitle,
    body: c.body,
    android: {
      channelId: CHANNEL,
      asForegroundService: true,
      foregroundServiceTypes: [kit!.AndroidForegroundServiceType.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK],
      ongoing: true,
      onlyAlertOnce: true,
      autoCancel: false,
      // Fundo escuro do card (só notificações colorizadas mantêm as cores do texto em Ice Blue).
      color: colors.surfaceLow,
      colorized: true,
      showTimestamp: c.countdown || c.countUp,
      showChronometer: c.countdown || c.countUp,
      chronometerDirection: c.countdown ? 'down' : 'up',
      timestamp: c.countdown ? t.endsAt! : t.phaseStartedAt,
      // Mesma barra de progresso do treino que aparece no topo do card.
      progress: { max: Math.max(1, t.plan.length), current: Math.min(t.index, t.plan.length) },
      pressAction: { id: 'default', launchActivity: 'default' },
      actions: c.actions.map((a) => ({ title: a.title, pressAction: { id: a.id } })),
    },
  });
}

function onAction(id?: string) {
  const { dispatch } = usePlayer.getState();
  if (id === 'pause') dispatch({ type: 'PAUSE' });
  else if (id === 'resume') dispatch({ type: 'RESUME' });
  else if (id === 'skip') dispatch({ type: 'SKIP' });
  else if (id === 'done') dispatch({ type: 'SET_DONE' });
  else if (id === 'add15') dispatch({ type: 'ADJUST', deltaMs: 15000 });
}

const handleEvent = async ({ type, detail }: Event) => {
  if (type === kit!.EventType.ACTION_PRESS) onAction(detail.pressAction?.id);
};

/** Mantém a notificação em sincronia com a fase atual; inicia/encerra o serviço conforme o treino. */
function sync() {
  const { session, timer, items, drafts } = usePlayer.getState();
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
  const c = content(timer, items, drafts);
  // Inclui o texto (peso/reps editados mudam a notificação) além da fase.
  const key = `${timer.index}|${timer.status}|${timer.endsAt}|${timer.phaseStartedAt}|${c.key}`;
  if (key === lastKey) return;
  lastKey = key;
  serviceOn = true;
  render(timer, c).catch(() => undefined);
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
