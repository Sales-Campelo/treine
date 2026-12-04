import { EXERCISES } from '../../catalog/exercises';
import { MARTIAL_PROGRAMS } from '../../catalog/martial/programs';
import { STRIKES } from '../../catalog/martial/strikes';
import { TEMPLATE_BY_ID, TEMPLATE_ROUTINES } from '../../catalog/seedRoutines';
import { nextWorkout, plannedOn, queueOf } from '../../domain/routinePlan';
import { adoptedFrom, cloneTemplate } from '../../domain/templates';
import { Routine } from '../../domain/types';
import { computeFatigue } from '../../../features/fatigue/fatigue';
import { buildNotices, hasUnread } from '../../../features/notices/notices';
import { summarize } from '../../../features/report/summary';
import { deltas, streakDays } from '../../../features/body/metrics';
import { APP_STATE_VERSION, defaultRoutine, firstName, freshUserData, isOnboarded, migrateAppState, NEW_USER_PROFILE } from '../initialState';
import { GODS_ROUTINE_ID } from '../../catalog/godsRoutine';
import { STRENGTH_FREE } from '../../catalog/strengthFree';

const NOW = new Date(2026, 10, 29, 10).getTime();

describe('instalação nova: estado do usuário zerado', () => {
  const st = freshUserData();

  it('sem perfil, histórico, medidas, agenda nem avisos lidos — rotinas padrão com o "Treino dos Deuses" ativo', () => {
    expect(st.profile.name).toBe('');
    expect(isOnboarded(st.profile)).toBe(false);
    expect(st.profile.targetWeightKg).toBe(0);
    expect(st.routines.map((r) => r.name)).toEqual(['Treino dos Deuses', 'Boxe — 10 Protocolos de Elite', 'Calistenia Progressiva (Etapas 01–06)']);
    expect(st.routines.slice(1).every((r) => r.days.every((d) => !d.weekdays?.length))).toBe(true); // opções em fila
    expect(st.routines[0]).toMatchObject({ name: 'Treino dos Deuses', templateId: GODS_ROUTINE_ID, isHybrid: true });
    expect(st.activeRoutineId).toBe(st.routines[0].id);
    expect(st.sessions).toEqual([]);
    expect(st.measurements).toEqual([]);
    expect(st.schedule).toEqual([]);
    expect(st.noticesSeenAt).toBe(0);
    expect(freshUserData().routines[0].id).toBe(st.routines[0].id); // ids determinísticos (reset = mesma rotina)
  });

  it('cada chamada devolve uma cópia (reset não compartilha referências)', () => {
    const a = freshUserData();
    a.profile.modalities.push('strength');
    a.profile.prefs.tts = false;
    expect(NEW_USER_PROFILE.modalities).toHaveLength(3);
    expect(NEW_USER_PROFILE.prefs.tts).toBe(true);
  });

  it('mapa de fadiga: 100% dos músculos recuperados (0%)', () => {
    const f = Object.values(computeFatigue(st.sessions, 70, NOW));
    expect(f.length).toBeGreaterThan(10);
    for (const m of f) {
      expect(m.pct).toBe(0);
      expect(m.state).toBe('recovered');
      expect(m.hoursToRecover).toBe(0);
    }
  });

  it('sino: sem alertas fictícios — só o lembrete real do treino do dia da rotina padrão', () => {
    const MON = new Date(2026, 10, 30, 10).getTime(); // segunda
    const notices = buildNotices({ now: MON, routines: st.routines, sessions: st.sessions, schedule: st.schedule, measurements: st.measurements });
    expect(notices.every((n) => n.kind === 'weight' || n.kind === 'schedule')).toBe(true);
    expect(notices.some((n) => n.kind === 'recovered' || n.kind === 'streak')).toBe(false);
    expect(notices.filter((n) => n.kind === 'schedule').map((n) => n.title)).toEqual(['Treino de amanhã', 'Treino do dia']);
    // Domingo é descanso: nada para hoje, só o lembrete de amanhã (que só vira "novo" às 18h).
    const sunMorning = buildNotices({ now: NOW, routines: st.routines, sessions: [], schedule: [], measurements: [] });
    expect(hasUnread(sunMorning, 0, NOW)).toBe(false);
  });

  it('Home/agenda/resumos sem dados não quebram (sem undefined/NaN)', () => {
    // Domingo (NOW) é descanso → próximo treino = segunda (dia fixo A).
    const next = nextWorkout(st.routines, st.sessions, st.schedule, NOW, st.activeRoutineId);
    expect(next?.day.name).toMatch(/^A — Peito/);
    expect(plannedOn(NOW, st.routines, st.schedule, NOW)).toEqual([]);
    expect(nextWorkout([], [], [], NOW, undefined)).toBeUndefined();
    expect(streakDays([])).toBe(0);
    expect(deltas([])).toEqual({ last: undefined, prev: undefined, weight30: 0, fat30: 0 });
    const s = summarize([], 'strength', 0, 70);
    for (const v of Object.values(s)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
    expect(firstName(st.profile)).toBe('');
    expect(firstName({ ...st.profile, name: '  Ana  Souza ' })).toBe('Ana');
  });

  it('conteúdo do app continua: catálogos, golpes e treinos prontos', () => {
    expect(EXERCISES.filter((e) => e.modality === 'strength')).toHaveLength(150 + STRENGTH_FREE.length);
    expect(EXERCISES.filter((e) => e.modality === 'calisthenics').length).toBeGreaterThanOrEqual(150);
    expect(Object.keys(STRIKES)).toHaveLength(39);
    expect(MARTIAL_PROGRAMS).toHaveLength(5);
    expect(TEMPLATE_ROUTINES.length).toBeGreaterThanOrEqual(3);
  });
});

describe('migração v6: rotina padrão "Treino dos Deuses"', () => {
  const user = { ...freshUserData(), routines: [{ id: 'minha', name: 'Minha rotina', modality: 'strength', goal: 'hypertrophy', tag: 'Personalizado', description: '', days: [] } as Routine], activeRoutineId: 'minha', sessions: [{ id: 's9' }] as never };

  it('adiciona a rotina padrão sem apagar nada e sem trocar a rotina ativa', () => {
    const m = migrateAppState(user, 5);
    expect(m.routines.map((r) => r.name)).toEqual(['Treino dos Deuses', 'Minha rotina', 'Boxe — 10 Protocolos de Elite', 'Calistenia Progressiva (Etapas 01–06)']);
    expect(m.activeRoutineId).toBe('minha');
    expect(m.sessions).toHaveLength(1);
  });

  it('ativa a rotina padrão quando não há rotina ativa', () => {
    const m = migrateAppState({ ...user, activeRoutineId: undefined }, 5);
    expect(m.activeRoutineId).toBe(m.routines[0].id);
  });

  it('não duplica se o usuário já tem o Treino dos Deuses', () => {
    const once = migrateAppState(user, 5);
    expect(migrateAppState(once, 5).routines).toHaveLength(4);
    expect(migrateAppState(once, 8).routines).toHaveLength(4);
  });
});

describe('migração v7: Treino dos Deuses segue a nova divisão', () => {
  it('a cópia do usuário recebe os dias novos, mantendo ids da rotina e dos dias', () => {
    const old = { ...defaultRoutine(), id: 'deuses_meu', days: defaultRoutine().days.map((d, i) => ({ ...d, id: `dia_${i}`, name: `Velho ${i}`, items: [] })) };
    const other = { id: 'minha', name: 'Minha rotina', modality: 'strength', goal: 'hypertrophy', tag: 'Personalizado', description: '', days: [] } as Routine;
    const m = migrateAppState({ ...freshUserData(), routines: [old, other], activeRoutineId: 'deuses_meu' }, 6);
    const gods = m.routines.find((r) => r.id === 'deuses_meu')!;
    expect(gods.days.map((d) => d.id)).toEqual(old.days.map((d) => d.id));
    expect(gods.days.map((d) => d.name)).toEqual(defaultRoutine().days.map((d) => d.name));
    expect(gods.days.every((d) => d.items.length > 0)).toBe(true);
    expect(m.routines[1]).toBe(other);
    expect(m.activeRoutineId).toBe('deuses_meu');
  });
});

describe('migração v8: esquiva com direção', () => {
  it('troca o S1 dos rounds de luta salvos pela esquiva com direção (título gerado acompanha)', () => {
    const luta = {
      id: 'luta', name: 'Minha luta', modality: 'martial', goal: 'conditioning', tag: 'Personalizado', description: '',
      days: [{ id: 'd', name: 'Boxe', items: [{ id: 'i', exerciseId: 'boxing_rounds', prescription: { kind: 'martial', rounds: 1, workS: 120, restS: 60, comboIds: [], calloutEveryS: 6, randomize: false,
        roundPlan: [{ codes: ['1', 'S1', '2'], title: 'Jab, Esquiva, Direto', workS: 120, restS: 60, calloutEveryS: 6 }, { codes: ['S1', '3'], title: 'Meu nome', workS: 120, restS: 60, calloutEveryS: 6 }] } }] }],
    } as unknown as Routine;
    const m = migrateAppState({ ...freshUserData(), routines: [luta] }, 7);
    const rx = m.routines[0].days[0].items[0].prescription;
    if (rx.kind !== 'martial') throw new Error('kind');
    expect(rx.roundPlan!.map((r) => r.codes)).toEqual([['1', 'S1D', '2'], ['S1E', '3']]);
    expect(rx.roundPlan!.map((r) => r.title)).toEqual(['Jab, Esquiva dir., Direto', 'Meu nome']);
  });
});

describe('migração v9: rotinas padrão opcionais', () => {
  it('acrescenta Boxe e Calistenia Progressiva no fim, sem duplicar e sem trocar a rotina ativa', () => {
    const gods = freshUserData().routines[0];
    const m = migrateAppState({ ...freshUserData(), routines: [gods], activeRoutineId: gods.id }, 8);
    expect(m.routines.map((r) => r.templateId)).toEqual(['r_deuses', 'r_boxe_elite', 'r_cali_progressiva']);
    expect(m.activeRoutineId).toBe(gods.id);
    expect(migrateAppState(m, 8).routines).toHaveLength(3);
  });
});

describe('migração do armazenamento local (v5: fim da demo)', () => {
  const oldDemo = {
    profile: { ...NEW_USER_PROFILE, name: 'Sales', heightCm: 181, targetWeightKg: 84 },
    routines: [{ id: 'x', name: 'Treino dos deuses', modality: 'strength', goal: 'hypertrophy', tag: 'Personalizado', description: '', days: [] } as Routine, ...TEMPLATE_ROUTINES],
    sessions: [{ id: 's1' }],
    measurements: [{ id: 'm1', weightKg: 84 }],
    schedule: [{ id: 'sc1' }],
    activeRoutineId: 'x',
    noticesSeenAt: 123,
    seededAt: 999,
  };

  it('instalação anterior (v4) volta ao estado de usuário novo', () => {
    const m = migrateAppState(oldDemo, 4) as ReturnType<typeof freshUserData> & { seededAt?: number };
    expect(m).toMatchObject(freshUserData());
    expect(m.routines.map((r) => r.name)).toEqual(['Treino dos Deuses', 'Boxe — 10 Protocolos de Elite', 'Calistenia Progressiva (Etapas 01–06)']); // a "Treino dos deuses" fictícia some
    expect(m.seededAt).toBeUndefined();
    expect(isOnboarded(m.profile)).toBe(false);
  });

  it('a partir da v5 os dados reais do usuário são preservados', () => {
    const real = { ...freshUserData(), routines: [oldDemo.routines[0]], profile: { ...NEW_USER_PROFILE, name: 'Ana', onboardedAt: 1 } };
    expect(migrateAppState(real, APP_STATE_VERSION)).toBe(real);
  });
});

describe('treinos prontos → "Usar esta rotina"', () => {
  let n = 0;
  const id = () => `id${++n}`;

  it('cria uma cópia independente, com ids novos e fila montada', () => {
    const t = TEMPLATE_BY_ID.r_hipertrofia;
    const copy = cloneTemplate(t, id);
    expect(copy.id).not.toBe(t.id);
    expect(copy.templateId).toBe(t.id);
    expect(copy.name).toBe(t.name);
    expect(copy.days).toHaveLength(t.days.length);
    const ids = [copy.id, ...copy.days.map((d) => d.id), ...copy.days.flatMap((d) => d.items.map((i) => i.id))];
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.some((x) => t.days.some((d) => d.id === x))).toBe(false);
    expect(queueOf(copy).map((d) => d.name)).toEqual(t.days.map((d) => d.name));
    // editar a cópia não altera o modelo
    if (copy.days[0].items[0].prescription.kind === 'strength') copy.days[0].items[0].prescription.sets[0].kg = 999;
    expect(t.days[0].items[0].prescription.kind === 'strength' && t.days[0].items[0].prescription.sets[0].kg).not.toBe(999);
  });

  it('ciclos (circuitos) mantêm o agrupamento com um id novo', () => {
    const t = TEMPLATE_ROUTINES.find((r) => r.days.some((d) => d.items.some((i) => i.circuit)))!;
    const copy = cloneTemplate(t, id);
    const day = copy.days.find((d) => d.items.some((i) => i.circuit))!;
    const cids = new Set(day.items.filter((i) => i.circuit).map((i) => i.circuit!.id));
    expect(cids.size).toBe(1);
    expect([...cids][0]).not.toBe('c_fullbody');
  });

  it('identifica a cópia já criada a partir do modelo', () => {
    const copy = cloneTemplate(TEMPLATE_BY_ID.r_boxe, id);
    expect(adoptedFrom([copy], 'r_boxe')?.id).toBe(copy.id);
    expect(adoptedFrom([copy], 'r_cali')).toBeUndefined();
  });
});
