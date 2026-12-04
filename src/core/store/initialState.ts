/**
 * Estado inicial de um usuário novo (instalação limpa) e migração do armazenamento local.
 *
 * O que é do USUÁRIO começa vazio: perfil (sem nome/medidas), sessões (histórico, fotos,
 * relatórios), medidas, agenda e avisos. Exceção: a rotina padrão "Treino dos Deuses" já vem em
 * Meus treinos (ativa), como cópia editável do modelo. A fadiga é derivada das sessões → 0% em todos os músculos.
 * O que é CONTEÚDO DO APP não mora aqui e nunca é apagado: catálogos (musculação, calistenia, golpes),
 * treinos prontos da aba Explorar (`TEMPLATE_ROUTINES`) e treinos de luta do JSON.
 *
 * Funções puras (sem AsyncStorage) — testáveis.
 */
import { GODS_ROUTINE } from '../catalog/godsRoutine';
import { cloneTemplate } from '../domain/templates';
import { BodyMeasurement, Profile, Routine, ScheduledWorkout, Session } from '../domain/types';

export const NEW_USER_PROFILE: Profile = {
  name: '',
  heightCm: 170,
  birthYear: 2000,
  sex: 'other',
  goal: 'hypertrophy',
  level: 'beginner',
  weeklyTarget: 3,
  /** 0 = meta ainda não definida. */
  targetWeightKg: 0,
  modalities: ['strength', 'martial', 'calisthenics'],
  prefs: { tts: true, ttsRate: 1.0, haptics: true, sounds: true, defaultRestS: 90, reminders: true },
};

export interface UserData {
  profile: Profile;
  routines: Routine[];
  sessions: Session[];
  measurements: BodyMeasurement[];
  schedule: ScheduledWorkout[];
  activeRoutineId?: string;
  noticesSeenAt: number;
}

/** Cópia do "Treino dos Deuses" para as rotinas do usuário (ids determinísticos: mesma rotina em todo reset). */
export function defaultRoutine(): Routine {
  let k = 0;
  return cloneTemplate(GODS_ROUTINE, () => `deuses_${++k}`);
}

export const freshUserData = (): UserData => {
  const gods = defaultRoutine();
  return {
    profile: { ...NEW_USER_PROFILE, modalities: [...NEW_USER_PROFILE.modalities], prefs: { ...NEW_USER_PROFILE.prefs } },
    routines: [gods],
    sessions: [],
    measurements: [],
    schedule: [],
    activeRoutineId: gods.id,
    noticesSeenAt: 0,
  };
};

/**
 * v5: fim dos dados de demonstração. Instalações anteriores tinham histórico, medidas, agenda e
 * rotinas fictícias (inclusive rotinas de teste criadas sobre a demo) → voltam ao estado de
 * instalação nova uma única vez. Daqui em diante, dados reais do usuário são preservados.
 */
export const APP_STATE_VERSION = 7;

export function migrateAppState<T extends object>(persisted: T, version: number): T & UserData {
  if (version < 5) {
    // Remove também chaves antigas que não existem mais (ex.: `seededAt` da demo).
    const { seededAt: _drop, ...rest } = persisted as T & { seededAt?: number };
    void _drop;
    return { ...(rest as T), ...freshUserData() };
  }
  const st = persisted as T & UserData;
  // v6: rotina padrão "Treino dos Deuses" — adicionada (e ativada se não houver ativa) sem tocar nos dados do usuário.
  if (version < 6 && !(st.routines ?? []).some((r) => r.templateId === GODS_ROUTINE.id)) {
    const gods = defaultRoutine();
    return { ...st, routines: [gods, ...(st.routines ?? [])], activeRoutineId: st.activeRoutineId ?? gods.id };
  }
  // v7: "Treino dos Deuses" segue a nova divisão do PDF → a cópia do usuário recebe os dias novos
  // (mantém o id da rotina e, dia a dia, o id do dia, para o histórico continuar ligado).
  if (version < 7) {
    const fresh = defaultRoutine();
    return {
      ...st,
      routines: (st.routines ?? []).map((r) =>
        r.templateId !== GODS_ROUTINE.id
          ? r
          : { ...r, name: fresh.name, description: fresh.description, days: fresh.days.map((d, i) => ({ ...d, id: r.days[i]?.id ?? d.id })) },
      ),
    };
  }
  return st;
}

/** O perfil já passou pelo onboarding (ou o usuário pulou)? */
export const isOnboarded = (p: Profile) => p.onboardedAt != null;
/** Primeiro nome para saudações; vazio se o usuário ainda não informou. */
export const firstName = (p: Profile) => p.name.trim().split(/\s+/)[0] ?? '';
