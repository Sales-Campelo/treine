import { SEED_ROUTINES } from '../../../../core/catalog/seedRoutines';
import { buildPlan } from '../../engine/plans';
import { createTimer, TimerEvent, TimerState, transition } from '../../engine/timerMachine';

const mockNative = {
  setOverlayArmed: jest.fn(),
  updateOverlay: jest.fn(),
  listener: null as null | ((id: string) => void),
};
jest.mock('../../../../../modules/treine-overlay/src', () => ({
  overlaySupported: () => true,
  setOverlayArmed: (a: boolean) => mockNative.setOverlayArmed(a),
  updateOverlay: (s: unknown) => mockNative.updateOverlay(s),
  addOverlayActionListener: (cb: (id: string) => void) => {
    mockNative.listener = cb;
    return { remove: () => undefined };
  },
}));

type Listener = () => void;
const mockPlayer = {
  state: { session: null as null | { id: string }, timer: createTimer([]), items: [] as unknown[], drafts: {}, dispatch: jest.fn() },
  listeners: [] as Listener[],
};
const mockApp = { state: { profile: { prefs: { floatingWindow: undefined as boolean | undefined } } }, listeners: [] as Listener[] };
jest.mock('../../playerStore', () => ({
  usePlayer: { getState: () => mockPlayer.state, subscribe: (l: Listener) => mockPlayer.listeners.push(l) },
}));
jest.mock('../../../../core/store/appStore', () => ({
  useApp: { getState: () => mockApp.state, subscribe: (l: Listener) => mockApp.listeners.push(l) },
}));

// eslint-disable-next-line import/first
import { installOverlayBridge, overlayState } from '../overlayBridge';

const T0 = 1_000_000;
const run = (s: TimerState, ...events: TimerEvent[]) => events.reduce((acc, e) => transition(acc, e).state, s);
const items = SEED_ROUTINES[0].days[0].items.filter((i) => i.prescription.kind === 'strength').slice(0, 2);
const plan = buildPlan(items, 1);
const emit = () => [...mockPlayer.listeners, ...mockApp.listeners].forEach((l) => l());

describe('overlayBridge (bolha sobre outros apps)', () => {
  beforeAll(() => installOverlayBridge());

  it('sem treino: bolha desarmada', () => {
    expect(mockNative.setOverlayArmed).toHaveBeenLastCalledWith(false);
  });

  it('arma com treino ativo, envia o conteúdo e desarma se a preferência for desligada', () => {
    mockPlayer.state = { ...mockPlayer.state, session: { id: 's1' }, items, timer: run(createTimer(plan), { type: 'START', now: T0 }) };
    emit();
    expect(mockNative.setOverlayArmed).toHaveBeenLastCalledWith(true);
    expect(mockNative.updateOverlay).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'PREPARE-SE', primaryId: 'skip', timerMode: 'down', canAdjust: true }));

    mockApp.state = { profile: { prefs: { floatingWindow: false } } };
    emit();
    expect(mockNative.setOverlayArmed).toHaveBeenLastCalledWith(false);
    mockApp.state = { profile: { prefs: { floatingWindow: undefined } } };
    emit();
    expect(mockNative.setOverlayArmed).toHaveBeenLastCalledWith(true);
  });

  it('não reenvia a cada tick: só quando o conteúdo muda', () => {
    mockNative.updateOverlay.mockClear();
    emit();
    emit();
    expect(mockNative.updateOverlay).not.toHaveBeenCalled();
    mockPlayer.state = { ...mockPlayer.state, drafts: { '0:0': { kg: 99, reps: 3 } } };
    emit();
    expect(mockNative.updateOverlay).toHaveBeenCalledTimes(1);
    expect(mockNative.updateOverlay.mock.calls[0][0].detail).toContain('3 reps • 99 kg');
  });

  it('botões da bolha viram ações da FSM', () => {
    mockNative.listener?.('done');
    mockNative.listener?.('minus15');
    expect(mockPlayer.state.dispatch).toHaveBeenCalledWith({ type: 'SET_DONE' });
    expect(mockPlayer.state.dispatch).toHaveBeenCalledWith({ type: 'ADJUST', deltaMs: -15000 });
  });

  it('trabalho, pausa e conclusão', () => {
    let s = run(createTimer(plan), { type: 'START', now: T0 }, { type: 'SKIP', now: T0 + 1000 });
    expect(overlayState(s, items, {}, T0 + 5000)).toMatchObject({ status: 'EM ANDAMENTO', primaryId: 'done', timerMode: 'up', anchorMs: T0 + 1000 });
    s = run(s, { type: 'PAUSE', now: T0 + 6000 });
    expect(overlayState(s, items, {}, T0 + 9000)).toMatchObject({ status: 'PAUSADO', paused: true, frozenMs: 5000 });
    const done = { ...s, status: 'COMPLETED' as const, index: s.plan.length };
    expect(overlayState(done, items, {})).toMatchObject({ completed: true, primaryId: 'open', primaryLabel: 'Ver relatório' });
  });
});
