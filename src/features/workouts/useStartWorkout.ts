import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useApp } from '../../core/store/appStore';
import { StartOptions, usePlayer } from '../player/playerStore';

/** Inicia (ou retoma) um treino e abre o player. Só existe uma sessão ativa por vez. */
export function useStartWorkout() {
  const router = useRouter();
  return useCallback(
    (opts: StartOptions) => {
      const active = usePlayer.getState().session;
      const id = active ? active.id : usePlayer.getState().start(opts);
      router.push({ pathname: '/player/[sessionId]', params: { sessionId: id } });
    },
    [router],
  );
}

export { nextWorkout } from '../../core/domain/routinePlan';

export const useActiveSession = () => usePlayer((s) => s.session);
export const useRoutines = () => useApp((s) => s.routines);
