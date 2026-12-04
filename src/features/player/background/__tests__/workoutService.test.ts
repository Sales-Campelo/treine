import { NativeModules, Platform, TurboModuleRegistry } from 'react-native';

const mockSubscribe = jest.fn();
jest.mock('../../playerStore', () => ({
  usePlayer: { getState: () => ({ session: null, timer: { status: 'IDLE', plan: [], index: 0 } }), subscribe: (...a: unknown[]) => mockSubscribe(...a) },
}));

describe('workoutService sem o módulo nativo (Expo Go / build antigo)', () => {
  it('não quebra a abertura do app e deixa o serviço desligado', () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(TurboModuleRegistry, 'get').mockReturnValue(null);
    delete (NativeModules as Record<string, unknown>).NotifeeApiModule;

    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const svc = require('../workoutService') as typeof import('../workoutService');
      expect(() => svc.installWorkoutService()).not.toThrow();
      expect(svc.backgroundServiceActive()).toBe(false);
    });
    expect(mockSubscribe).not.toHaveBeenCalled();
  });
});
