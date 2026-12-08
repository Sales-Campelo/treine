import { AUXILIARY_MUSCLES, ISOLATION_EXERCISES } from '../auxiliaryMuscles';
import { EXERCISES, EXERCISE_BY_ID } from '../exercises';

describe('músculos auxiliares do catálogo (mapa de fadiga)', () => {
  it('todo exercício tem auxiliar (secundário/estabilizador) ou está marcado como isolado', () => {
    const missing = EXERCISES.filter((e) => !e.muscles.some((m) => m.role !== 'primary') && !ISOLATION_EXERCISES.has(e.id)).map((e) => e.id);
    expect(missing).toEqual([]);
  });

  it('complementos e isolados apontam para exercícios que existem', () => {
    const unknown = [...Object.keys(AUXILIARY_MUSCLES), ...ISOLATION_EXERCISES].filter((id) => !EXERCISE_BY_ID[id]);
    expect(unknown).toEqual([]);
  });

  it('exercício isolado não recebe complemento, e complemento nunca rebaixa um primário', () => {
    for (const id of ISOLATION_EXERCISES) expect(AUXILIARY_MUSCLES[id]).toBeUndefined();
    for (const e of EXERCISES) {
      const ids = e.muscles.map((m) => m.muscle);
      expect(new Set(ids).size).toBe(ids.length);
    }
    expect(EXERCISE_BY_ID.hanging_leg_raise.muscles.find((m) => m.muscle === 'abs')?.role).toBe('primary');
    expect(EXERCISE_BY_ID.plank.muscles.map((m) => m.muscle)).toEqual(expect.arrayContaining(['abs', 'obliques', 'front_delts', 'glutes']));
  });
});
