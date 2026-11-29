/**
 * Store local-first. Fonte da verdade no device (AsyncStorage → SQLite kv no native).
 * Toda mutação de entidade sincronizável grava também na outbox (core/sync/outbox.ts),
 * que será drenada para o Supabase quando houver conexão/conta.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { TEMPLATE_BY_ID } from '../catalog/seedRoutines';
import { BodyMeasurement, Profile, Routine, ScheduledWorkout, Session } from '../domain/types';
import { enqueue } from '../sync/outbox';
import { APP_STATE_VERSION, freshUserData, migrateAppState } from './initialState';
import { cloneTemplate } from '../domain/templates';
import { uuid } from '../utils/id';
import { resolveExerciseId } from '../catalog/exercises';
import { deriveRoutineMeta, rotateQueue, undoRotation } from '../domain/routinePlan';

interface AppState {
  hydrated: boolean;
  profile: Profile;
  routines: Routine[];
  sessions: Session[];
  measurements: BodyMeasurement[];
  schedule: ScheduledWorkout[];
  /** Rotina em uso: a fila de rotação dela define o "Próximo treino" da Home. */
  activeRoutineId?: string;
  /** Último momento em que a central de avisos foi aberta. */
  noticesSeenAt: number;
  setProfile: (p: Partial<Profile>) => void;
  setPrefs: (p: Partial<Profile['prefs']>) => void;
  addSession: (s: Session) => void;
  updateSession: (id: string, patch: Partial<Session>) => void;
  deleteSession: (id: string) => void;
  addMeasurement: (m: BodyMeasurement) => void;
  upsertRoutine: (r: Routine) => void;
  /** Etapa 1: cria a rotina vazia (nome + comentário) e a torna ativa. Retorna o id. */
  createRoutine: (name: string, comment?: string) => string;
  /** Aplica uma transformação pura a uma rotina e persiste. */
  mutateRoutine: (id: string, fn: (r: Routine) => Routine) => void;
  deleteRoutine: (id: string) => void;
  setActiveRoutine: (id: string) => void;
  scheduleWorkout: (date: number, routineId: string, dayId: string) => void;
  unschedule: (id: string) => void;
  markNoticesSeen: () => void;
  /** "Usar esta rotina": copia um treino pronto da aba Explorar para as rotinas do usuário. Retorna o id. */
  adoptTemplate: (templateId: string) => string | undefined;
  /** Volta ao estado de instalação nova (só dados do usuário; catálogos e modelos ficam). */
  resetAll: () => void;
}

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      ...freshUserData(),
      setProfile: (p) => set({ profile: { ...get().profile, ...p } }),
      setPrefs: (p) => set({ profile: { ...get().profile, prefs: { ...get().profile.prefs, ...p } } }),
      addSession: (s) => {
        set({ sessions: [s, ...get().sessions.filter((x) => x.id !== s.id)] });
        enqueue('sessions', 'upsert', s);
        // Cenário B: concluiu uma divisão da fila → ela vai para o fim (A,B,C,D → B,C,D,A).
        if (s.status === 'completed' && s.routineId && s.routineDayId) {
          const dayId = s.routineDayId;
          get().mutateRoutine(s.routineId, (r) => rotateQueue(r, dayId, s.id));
        }
      },
      updateSession: (id, patch) => {
        const sessions = get().sessions.map((s) => (s.id === id ? { ...s, ...patch } : s));
        set({ sessions });
        const s = sessions.find((x) => x.id === id);
        if (s) enqueue('sessions', 'upsert', s);
      },
      deleteSession: (id) => {
        const s = get().sessions.find((x) => x.id === id);
        set({ sessions: get().sessions.filter((x) => x.id !== id) });
        enqueue('sessions', 'delete', { id });
        // Registro descartado → a divisão volta ao topo da fila.
        if (s?.routineId) get().mutateRoutine(s.routineId, (r) => undoRotation(r, id));
      },
      addMeasurement: (m) => {
        set({ measurements: [...get().measurements, m].sort((a, b) => a.measuredAt - b.measuredAt) });
        enqueue('body_measurements', 'upsert', m);
      },
      upsertRoutine: (r) => {
        const exists = get().routines.some((x) => x.id === r.id);
        set({ routines: exists ? get().routines.map((x) => (x.id === r.id ? r : x)) : [...get().routines, r] });
        enqueue('routines', 'upsert', r);
      },
      createRoutine: (name, comment) => {
        const id = uuid();
        get().upsertRoutine(
          deriveRoutineMeta({ id, name: name.trim(), comment: comment?.trim() ?? '', modality: 'strength', goal: 'hypertrophy', tag: 'Personalizado', description: '', days: [] }),
        );
        set({ activeRoutineId: id });
        return id;
      },
      mutateRoutine: (id, fn) => {
        const r = get().routines.find((x) => x.id === id);
        if (!r) return;
        const next = fn(r);
        if (next !== r) get().upsertRoutine(next);
      },
      deleteRoutine: (id) => {
        set({
          routines: get().routines.filter((r) => r.id !== id),
          schedule: get().schedule.filter((x) => x.routineId !== id),
          activeRoutineId: get().activeRoutineId === id ? undefined : get().activeRoutineId,
        });
        enqueue('routines', 'delete', { id });
      },
      setActiveRoutine: (id) => set({ activeRoutineId: id }),
      scheduleWorkout: (date, routineId, dayId) => {
        const item: ScheduledWorkout = { id: uuid(), date, routineId, dayId };
        set({ schedule: [...get().schedule, item].sort((a, b) => a.date - b.date) });
        enqueue('scheduled_workouts', 'upsert', item);
      },
      unschedule: (id) => {
        set({ schedule: get().schedule.filter((x) => x.id !== id) });
        enqueue('scheduled_workouts', 'delete', { id });
      },
      markNoticesSeen: () => set({ noticesSeenAt: Date.now() }),
      adoptTemplate: (templateId) => {
        const t = TEMPLATE_BY_ID[templateId];
        if (!t) return undefined;
        const r = cloneTemplate(t, uuid);
        get().upsertRoutine(r);
        if (!get().activeRoutineId) set({ activeRoutineId: r.id });
        return r.id;
      },
      resetAll: () => set({ ...freshUserData() }),
    }),
    {
      name: 'treine/app/v1',
      version: APP_STATE_VERSION,
      // v5: fim da demo — instalações antigas voltam ao estado de usuário novo (ver initialState.ts).
      migrate: (persisted, version) => migrateAppState(persisted as object, version) as unknown as AppState,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hydrated, ...rest }) => rest,
      onRehydrateStorage: () => () => useApp.setState({ hydrated: true }),
    },
  ),
);

/** Troca ids de exercícios legados nos itens de uma ficha. */
export const remapRoutine = (r: Routine): Routine => ({
  ...r,
  days: r.days.map((d) => ({ ...d, items: d.items.map((i) => ({ ...i, exerciseId: resolveExerciseId(i.exerciseId) })) })),
});

/** Peso mais recente (fallback 80 kg) — usado no cálculo de fadiga e calorias. */
export const latestWeight = (ms: BodyMeasurement[]) => ms.at(-1)?.weightKg ?? 80;
