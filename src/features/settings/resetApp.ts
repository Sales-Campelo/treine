/**
 * "Resetar dados do aplicativo": volta ao estado de instalação nova.
 *
 * Apaga SÓ dados do usuário: perfil/onboarding, rotinas, histórico (sessões, fotos, relatórios),
 * medidas, agenda, avisos, treino em andamento, fila de sincronização e notificações agendadas.
 * Catálogos (musculação, calistenia, golpes) e os treinos prontos da aba Explorar são conteúdo do
 * app (código), então não são afetados.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { releaseWorkoutAudio } from '../../core/audio/effects';
import { useApp } from '../../core/store/appStore';
import { clearOutbox } from '../../core/sync/outbox';
import { usePlayer } from '../player/playerStore';

export async function resetAppData() {
  usePlayer.getState().discard();
  releaseWorkoutAudio();
  useApp.getState().resetAll();
  await clearOutbox();
  if (Platform.OS !== 'web') await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
}
