import { StrengthGroup } from '../../domain/types';
import { EXERCISES, getExercise, LEGACY_EXERCISE_IDS, STRENGTH } from '../exercises';
import { GROUP_FROM_PT, STRENGTH_SOURCE } from '../strength';
import { CALISTHENICS } from '../calisthenics';
import { readFileSync } from 'fs';
import { join } from 'path';
import { MUSCLES, PT_MUSCLE_MAP } from '../muscles';
import { SEED_ROUTINES } from '../seedRoutines';
import { quickItems } from '../../../features/player/engine/plans';

describe('catálogo de musculação (fase 1)', () => {
  it('importa os 150 exercícios do JSON, um cadastro por número', () => {
    expect(STRENGTH_SOURCE).toHaveLength(150);
    expect(STRENGTH).toHaveLength(150);
    expect(STRENGTH.map((e) => e.catalogNo)).toEqual(Array.from({ length: 150 }, (_, i) => i + 1));
  });

  it.each(STRENGTH_SOURCE.map((r) => [r.id, r]))('nº %s espelha o JSON (nome, equipamento, grupos → músculos)', (_n, r) => {
    const e = STRENGTH.find((x) => x.catalogNo === r.id)!;
    expect(e.name).toBe(r.nome);
    expect(e.tracking).toBe('reps');
    expect(e.equipment[0]).toBe(r.equipamento);
    expect(e.groups).toEqual([GROUP_FROM_PT[r.grupo_muscular_primario]]);
    // primário do JSON → ao menos um músculo primário do grupo; secundários → presentes no exercício
    const prim = e.muscles.filter((m) => m.role === 'primary').map((m) => m.muscle);
    expect(PT_MUSCLE_MAP[r.grupo_muscular_primario].some((m) => prim.includes(m))).toBe(true);
    for (const g of r.grupos_musculares_secundarios) {
      expect(PT_MUSCLE_MAP[g].some((m) => e.muscles.some((x) => x.muscle === m))).toBe(true);
    }
  });

  it('ids únicos em todo o catálogo', () => {
    const ids = EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('contagem por grupo bate com a lista oficial', () => {
    const count = (g: StrengthGroup) => STRENGTH.filter((e) => e.groups?.includes(g)).length;
    expect({
      chest: count('chest'), back: count('back'), shoulders: count('shoulders'), legs: count('legs'),
      calves: count('calves'), biceps: count('biceps'), triceps: count('triceps'), core: count('core'),
    }).toEqual({ chest: 20, back: 25, shoulders: 22, legs: 35, calves: 8, biceps: 16, triceps: 14, core: 10 });
  });

  it('nº 9 e nº 139 (foco em tríceps) são cadastros separados, como no JSON', () => {
    expect(getExercise('supino_fechado_smith')).toMatchObject({ catalogNo: 9, groups: ['chest'] });
    const t = getExercise('supino_fechado_smith_triceps')!;
    expect(t).toMatchObject({ catalogNo: 139, name: 'Supino fechado no Smith (foco em tríceps)', groups: ['triceps'] });
    expect(t.muscles.find((m) => m.role === 'primary')?.muscle).toBe('triceps');
  });

  it.each(STRENGTH.map((e) => [e.catalogNo, e]))('nº %s tem dados completos', (_n, e) => {
    expect(e.modality).toBe('strength');
    expect(e.name.length).toBeGreaterThan(5);
    expect(e.tip && e.tip.length).toBeGreaterThan(20);
    expect(e.equipment.length).toBeGreaterThan(0);
    expect(e.attributes.defaultRestS).toBeGreaterThan(0);
    expect(e.muscles.some((m) => m.role === 'primary')).toBe(true);
    for (const m of e.muscles) {
      expect(MUSCLES[m.muscle]).toBeDefined();
      expect(m.activation).toBeGreaterThan(0);
      expect(m.activation).toBeLessThanOrEqual(1);
    }
  });

  it('adutores existem no mapa e são treinados pela cadeira adutora', () => {
    expect(MUSCLES.adductors.name).toBe('Adutores');
    expect(getExercise('cadeira_adutora')?.muscles[0]).toMatchObject({ muscle: 'adductors', role: 'primary' });
  });

  it('todas as fichas seed e o treino livre usam exercícios existentes', () => {
    const ids = [
      ...SEED_ROUTINES.flatMap((r) => r.days.flatMap((d) => d.items.map((i) => i.exerciseId))),
      ...(['strength', 'martial', 'calisthenics'] as const).flatMap((m) => quickItems(m).map((i) => i.exerciseId)),
    ].filter(Boolean);
    for (const id of ids) expect(getExercise(id)).toBeDefined();
    // as fichas de musculação usam só o catálogo novo
    const strengthIds = SEED_ROUTINES.filter((r) => r.modality === 'strength').flatMap((r) => r.days.flatMap((d) => d.items.map((i) => i.exerciseId!)));
    for (const id of strengthIds) expect(STRENGTH.some((e) => e.id === id)).toBe(true);
  });

  it('ids legados resolvem para o catálogo novo', () => {
    for (const [old, now] of Object.entries(LEGACY_EXERCISE_IDS)) {
      expect(getExercise(old)?.id).toBe(now);
    }
  });
});

describe('catálogo de calistenia (fase 2 — free-exercise-db)', () => {
  const db: { id: string }[] = JSON.parse(readFileSync(join(__dirname, '../../../../exerciciosGifs/calisteniaGifs/free-exercise-db/dist/exercises.json'), 'utf8'));
  const dbIds = new Set(db.map((e) => e.id));

  const fromDb = CALISTHENICS.filter((e) => e.sourceId);
  const fromCourse = CALISTHENICS.filter((e) => !e.sourceId);
  const selection: string[] = JSON.parse(readFileSync(join(__dirname, '../../../../scripts/cali/selection.json'), 'utf8'));

  it('inclui todos os exercícios selecionados da base + os do curso, sem ids repetidos', () => {
    expect(fromDb).toHaveLength(selection.length);
    expect(fromDb.length).toBeGreaterThan(250);
    expect(fromCourse.length).toBeGreaterThan(50);
    expect(new Set(CALISTHENICS.map((e) => e.id)).size).toBe(CALISTHENICS.length);
    expect(EXERCISES.filter((e) => e.modality === 'calisthenics')).toHaveLength(CALISTHENICS.length);
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
    // ids novos não podem sombrear aliases legados (rotinas salvas antigas)
    for (const e of CALISTHENICS) expect(LEGACY_EXERCISE_IDS[e.id]).toBeUndefined();
  });

  it.each(fromDb.map((e) => [e.id, e]))('%s tem animação, conteúdo PT e origem válida', (_id, e) => {
    expect(e.media).toHaveLength(2);
    expect(e.sourceId && dbIds.has(e.sourceId)).toBe(true);
    expect(e.name).not.toEqual(e.sourceId);
    expect(e.tip && e.tip.length).toBeGreaterThan(15);
    expect(e.steps!.length).toBeGreaterThanOrEqual(2);
    expect(e.groups!.length).toBeGreaterThan(0);
    expect(e.muscles.some((m) => m.role === 'primary')).toBe(true);
    for (const m of e.muscles) expect(MUSCLES[m.muscle]).toBeDefined();
  });

  it.each(fromCourse.map((e) => [e.id, e]))('%s (curso, sem imagem) tem nome, músculos e passos', (_id, e) => {
    expect(e.media).toBeUndefined();
    expect(e.name.length).toBeGreaterThan(3);
    expect(e.steps!.length).toBeGreaterThanOrEqual(2);
    expect(e.groups!.length).toBeGreaterThan(0);
    expect(e.muscles.some((m) => m.role === 'primary')).toBe(true);
    for (const m of e.muscles) expect(MUSCLES[m.muscle]).toBeDefined();
  });

  it('cobre todas as partes do corpo', () => {
    const n = (g: string) => CALISTHENICS.filter((e) => e.groups?.includes(g as never)).length;
    for (const g of ['chest', 'back', 'shoulders', 'core', 'legs', 'triceps', 'plyo', 'mobility']) expect(n(g)).toBeGreaterThanOrEqual(3);
    expect(CALISTHENICS.some((e) => e.muscles.some((m) => m.muscle === 'calves'))).toBe(true);
  });

  it('isometrias usam cronômetro de hold', () => {
    expect(getExercise('plank')?.tracking).toBe('hold');
    expect(getExercise('side_bridge')?.tracking).toBe('hold');
    expect(getExercise('pullups')?.tracking).toBe('reps');
  });

  it('as fichas de calistenia usam só o catálogo novo', () => {
    const ids = SEED_ROUTINES.filter((r) => r.modality === 'calisthenics').flatMap((r) => r.days.flatMap((d) => d.items.map((i) => i.exerciseId!)));
    for (const id of ids) expect(CALISTHENICS.some((e) => e.id === id)).toBe(true);
  });
});
