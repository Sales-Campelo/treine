import { buildPlan } from '../../../features/player/engine/plans';
import { Prescription } from '../../domain/types';
import { BOXING_ELITE_ROUTINE, CALI_PROGRESSIVE_ROUTINE } from '../defaultRoutines';
import { getExercise } from '../exercises';
import { STRIKES } from '../martial/strikes';
import { TEMPLATE_BY_ID, TEMPLATE_ROUTINES } from '../seedRoutines';

describe.each([BOXING_ELITE_ROUTINE, CALI_PROGRESSIVE_ROUTINE])('rotina padrão $name', (r) => {
  const items = r.days.flatMap((d) => d.items);

  it('exercícios existem, prescrições válidas, ids únicos e sem dias fixos (fila)', () => {
    for (const it of items) {
      expect(getExercise(it.exerciseId)).toBeDefined();
      expect(Prescription.safeParse(it.prescription).success).toBe(true);
    }
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    expect(r.days.every((d) => !d.weekdays?.length)).toBe(true);
    expect(new Set(r.days.map((d) => d.id)).size).toBe(r.days.length);
  });

  it('cada dia vira um plano executável', () => {
    for (const d of r.days) {
      const plan = buildPlan(d.items, 1);
      expect(plan[0].kind).toBe('PREPARE');
      expect(plan.filter((p) => p.kind === 'ACTIVE_WORK').length).toBeGreaterThanOrEqual(6);
      expect(d.estMinutes).toBeGreaterThanOrEqual(20);
    }
  });

  it('está em Explorar, logo depois do Treino dos Deuses', () => {
    expect(TEMPLATE_BY_ID[r.id]).toBe(r);
    expect(TEMPLATE_ROUTINES.slice(0, 3).map((t) => t.id)).toEqual(['r_deuses', 'r_boxe_elite', 'r_cali_progressiva']);
  });
});

describe('Boxe — 10 Protocolos de Elite', () => {
  const rx = BOXING_ELITE_ROUTINE.days.map((d) => {
    const p = d.items[0].prescription;
    if (p.kind !== 'martial') throw new Error('não é luta');
    return p;
  });

  it('10 protocolos com rounds de 3 min e os descansos do PDF', () => {
    expect(BOXING_ELITE_ROUTINE.days.map((d) => d.name.slice(0, 2))).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10']);
    expect(rx.map((p) => p.roundPlan!.length)).toEqual([8, 6, 8, 9, 8, 6, 6, 8, 6, 12]);
    expect(rx.map((p) => p.roundPlan![0].restS)).toEqual([60, 60, 45, 45, 60, 60, 60, 30, 60, 60]);
    for (const p of rx) {
      expect(p.rounds).toBe(p.roundPlan!.length);
      expect(p.roundPlan!.every((r) => r.workS === 180)).toBe(true);
    }
  });

  it('todos os golpes valem para o boxe e as esquivas têm direção', () => {
    const codes = rx.flatMap((p) => p.roundPlan!.flatMap((r) => [r.codes, ...(r.combos ?? [])].flat()));
    for (const c of codes) expect(STRIKES[c]?.styles).toContain('boxing');
    expect(codes).not.toContain('S1');
    for (const p of rx) for (const r of p.roundPlan!) if (r.combos) expect(r.combos[0]).toEqual(r.codes);
  });
});

describe('Calistenia Progressiva', () => {
  it('4 fases × 4 dias (A–D), só calistenia, com circuitos de 3 voltas', () => {
    const r = CALI_PROGRESSIVE_ROUTINE;
    expect(r.days.map((d) => d.name.slice(0, 6))).toEqual(['F1', 'F2', 'F3', 'F4'].flatMap((f) => ['A', 'B', 'C', 'D'].map((x) => `${f} · ${x}`)));
    const items = r.days.flatMap((d) => d.items);
    expect(items.every((i) => i.prescription.kind === 'calisthenics')).toBe(true);
    expect(items.filter((i) => i.circuit).every((i) => i.circuit!.rounds === 3)).toBe(true);
    expect(r.days.every((d) => d.items.some((i) => i.circuit))).toBe(true);
  });
});
