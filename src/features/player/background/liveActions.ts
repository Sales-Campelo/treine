/** Ações vindas de fora da tela do player (notificação, bolha sobre outros apps) → eventos da FSM. */
import { usePlayer } from '../playerStore';

export type LiveActionId = 'done' | 'skip' | 'pause' | 'resume' | 'minus15' | 'plus15';

export function dispatchLiveAction(id?: string) {
  const { dispatch } = usePlayer.getState();
  switch (id as LiveActionId | undefined) {
    case 'done': return dispatch({ type: 'SET_DONE' });
    case 'skip': return dispatch({ type: 'SKIP' });
    case 'pause': return dispatch({ type: 'PAUSE' });
    case 'resume': return dispatch({ type: 'RESUME' });
    case 'minus15': return dispatch({ type: 'ADJUST', deltaMs: -15000 });
    case 'plus15': return dispatch({ type: 'ADJUST', deltaMs: 15000 });
  }
}
