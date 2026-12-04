import { buildPlan } from '../../../features/player/engine/plans';
import { MUSCLES } from '../muscles';
import { EXERCISES, getExercise, STRENGTH_FREE } from '../exercises';
import { GODS_ROUTINE } from '../godsRoutine';
import { STRIKES } from '../martial/strikes';
import { TEMPLATE_BY_ID } from '../seedRoutines';
import { Prescription } from '../../domain/types';

describe('pesos livres e cardio no catálogo (nº 151–203)', () => {
  it('53 exercícios com dados completos, ids únicos e numeração após o JSON', () => {
    expect(STRENGTH_FREE).toHaveLength(53);
    expect(STRENGTH_FREE.map((e) => e.catalogNo)).toEqual(Array.from({ length: 53 }, (_, i) => 151 + i));
    const ids = EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of STRENGTH_FREE) {
      expect(e.modality).toBe('strength');
      expect(e.groups?.length).toBeGreaterThan(0);
      expect(e.equipment.length).toBeGreaterThan(0);
      expect(e.tip?.length).toBeGreaterThan(10);
      expect(e.steps!.length).toBeGreaterThanOrEqual(3);
      expect(e.muscles.some((m) => m.role === 'primary')).toBe(true);
      for (const m of e.muscles) expect(MUSCLES[m.muscle]).toBeDefined();
      expect(e.attributes.defaultRestS).toBeGreaterThan(0);
    }
  });
});

describe('Treino dos Deuses (rotina padrão do app)', () => {
  const r = GODS_ROUTINE;
  const items = r.days.flatMap((d) => d.items);

  it('6 dias fixos (Seg–Sáb), domingo livre', () => {
    expect(r.days).toHaveLength(6);
    expect(r.days.map((d) => d.weekdays)).toEqual([[1], [2], [3], [4], [5], [6]]);
    expect(r.days.flatMap((d) => d.weekdays ?? [])).not.toContain(0);
  });

  it('todos os exercícios existem e as prescrições são válidas', () => {
    for (const it of items) {
      expect(getExercise(it.exerciseId)).toBeDefined();
      expect(Prescription.safeParse(it.prescription).success).toBe(true);
    }
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
  });

  it('mescla as 3 modalidades: musculação A/B/C (Seg/Qua/Sex) + calistenia e boxe (Ter/Qui/Sáb)', () => {
    const kinds = new Set(items.map((i) => i.prescription.kind));
    expect([...kinds].sort()).toEqual(['calisthenics', 'martial', 'strength']);
    const byDay = (w: number) => r.days.find((d) => d.weekdays?.[0] === w)!;
    for (const w of [1, 3, 5]) expect(byDay(w).items.every((i) => i.prescription.kind === 'strength')).toBe(true);
    for (const w of [2, 4, 6]) {
      const ks = byDay(w).items.map((i) => i.prescription.kind);
      expect(ks.filter((k) => k === 'martial')).toHaveLength(1);
      expect(ks).toContain('calisthenics');
    }
    expect(byDay(2).items[0].prescription.kind).toBe('martial'); // Ter: boxe primeiro
    expect(byDay(4).items.at(-1)!.prescription.kind).toBe('martial');
    expect(byDay(6).items.at(-1)!.prescription.kind).toBe('martial');
    expect(r.days.map((d) => d.name.slice(0, 3)).filter((n) => /^[ABC] —/.test(n))).toEqual(['A —', 'C —', 'B —']);
  });

  it('boxe: 8R / 9R / 7R de 2 min com 60 s de descanso e golpes válidos do boxe', () => {
    const martial = items.flatMap((it) => (it.prescription.kind === 'martial' ? [it.prescription] : []));
    expect(martial.map((p) => p.roundPlan!.length)).toEqual([8, 9, 7]);
    for (const p of martial) {
      expect(p.rounds).toBe(p.roundPlan!.length);
      for (const round of p.roundPlan!) {
        expect(round.workS).toBe(120);
        expect(round.restS).toBe(60);
        for (const c of round.codes) expect(STRIKES[c]?.styles).toContain('boxing');
      }
    }
  });

  it('hipertrofia distribuída: a semana trabalha todas as regiões como músculo primário', () => {
    const primary = new Set(items.flatMap((i) => getExercise(i.exerciseId)?.muscles.filter((m) => m.role === 'primary').map((m) => m.muscle) ?? []));
    for (const m of ['chest', 'lats', 'front_delts', 'side_delts', 'rear_delts', 'biceps', 'triceps', 'quads', 'glutes', 'hamstrings', 'calves', 'abs']) {
      expect(primary).toContain(m);
    }
  });

  it('cada dia vira um plano executável (ciclo LEG no sábado)', () => {
    for (const d of r.days) {
      const plan = buildPlan(d.items, 1);
      expect(plan[0].kind).toBe('PREPARE');
      expect(plan.filter((p) => p.kind === 'ACTIVE_WORK').length).toBeGreaterThan(10);
      expect(d.estMinutes).toBeGreaterThanOrEqual(30);
    }
    const sat = r.days.find((d) => d.weekdays?.[0] === 6)!;
    expect(buildPlan(sat.items, 1).some((p) => p.ref?.circuitId)).toBe(true);
  });

  it('também está em Explorar (treinos prontos)', () => {
    expect(TEMPLATE_BY_ID[r.id]).toBe(r);
  });
});
