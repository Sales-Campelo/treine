// Modelo de domínio polimórfico — espelha supabase/migrations/0001_init.sql.
// As colunas JSONB (prescription / result / summary) são validadas por Zod.
import { z } from 'zod';

export type Modality = 'strength' | 'martial' | 'calisthenics';
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type Goal = 'hypertrophy' | 'strength' | 'endurance' | 'skill' | 'conditioning' | 'fat_loss';
export type TrackingMode = 'reps' | 'hold' | 'round' | 'reps_or_hold';
export type BodyView = 'front' | 'back';

export const MODALITY_LABEL: Record<Modality, string> = {
  strength: 'Musculação',
  martial: 'Artes Marciais',
  calisthenics: 'Calistenia',
};
export const LEVEL_LABEL: Record<Level, string> = {
  beginner: 'Iniciante',
  intermediate: 'Intermediário',
  advanced: 'Avançado',
};
export const GOAL_LABEL: Record<Goal, string> = {
  hypertrophy: 'Hipertrofia',
  strength: 'Força',
  endurance: 'Resistência',
  skill: 'Habilidade',
  conditioning: 'Condicionamento',
  fat_loss: 'Emagrecimento',
};

// ---------------------------------------------------------------- catálogo
export interface MuscleGroup {
  id: MuscleId;
  name: string;
  region: 'upper' | 'core' | 'lower';
  views: BodyView[];
  /** Tempo (h) para recuperar de 100% → 30% de fadiga. */
  recoveryHours: 24 | 48 | 72;
  /** >1 = músculo grande (dilui estímulo). */
  sizeFactor: number;
}

export type MuscleId =
  | 'chest' | 'front_delts' | 'side_delts' | 'rear_delts' | 'biceps' | 'triceps' | 'forearms'
  | 'abs' | 'obliques' | 'traps' | 'lats' | 'upper_back' | 'lower_back'
  | 'glutes' | 'quads' | 'hamstrings' | 'calves' | 'adductors';

/** Grupos de organização do catálogo (musculação e calistenia). */
export type CatalogGroup = 'chest' | 'back' | 'shoulders' | 'legs' | 'calves' | 'biceps' | 'triceps' | 'core' | 'cardio' | 'plyo' | 'mobility';
/** @deprecated use CatalogGroup */
export type StrengthGroup = CatalogGroup;
export const STRENGTH_GROUP_LABEL: Record<CatalogGroup, string> = {
  chest: 'Peitoral',
  back: 'Costas / Dorsais',
  shoulders: 'Ombros / Trapézio',
  legs: 'Pernas & Glúteos',
  calves: 'Panturrilhas',
  biceps: 'Bíceps / Antebraços',
  triceps: 'Tríceps',
  core: 'Abdômen / Core',
  cardio: 'Cardio',
  plyo: 'Pliometria',
  mobility: 'Mobilidade',
};
export const CATALOG_GROUP_LABEL = STRENGTH_GROUP_LABEL;
export const CATALOG_GROUPS = Object.keys(STRENGTH_GROUP_LABEL) as CatalogGroup[];
export const STRENGTH_GROUPS = CATALOG_GROUPS;

export interface ExerciseMuscle {
  muscle: MuscleId;
  role: 'primary' | 'secondary' | 'stabilizer';
  activation: number; // 0..1
}

export interface Exercise {
  id: string;
  name: string;
  modality: Modality;
  tracking: TrackingMode;
  level: Level;
  goals: Goal[];
  equipment: string[];
  muscles: ExerciseMuscle[];
  tip?: string;
  /** Musculação: grupo(s) do catálogo (um exercício pode aparecer em mais de um). */
  groups?: StrengthGroup[];
  /** Número(s) na lista oficial do catálogo — define a ordem de exibição. */
  catalogNo?: number;
  /** Passo a passo de execução ("Como fazer"). */
  steps?: string[];
  /** Id na base de origem (free-exercise-db) — calistenia. */
  sourceId?: string;
  /** Frames da animação (require de imagens): posição inicial e final. */
  media?: number[];
  /** strength: descanso padrão; calisthenics: árvore/nível; martial: estilo */
  attributes: {
    defaultRestS?: number;
    /** Cardio: duração padrão (s) ao adicionar o exercício. */
    defaultDurationS?: number;
    progressionTree?: string;
    progressionLevel?: number;
    maxLevel?: number;
    style?: MartialStyle;
  };
}

export type MartialStyle = 'boxing' | 'muay_thai' | 'kickboxing';
export const MARTIAL_STYLE_LABEL: Record<MartialStyle, string> = { boxing: 'Boxe', muay_thai: 'Muay Thai', kickboxing: 'Kickboxing' };

/** Golpe atômico do dicionário (`golpes_base`): 1 = Jab, 2 = Direto, S1D/S1E = Esquiva para a direita/esquerda… */
export type StrikeCategory = 'punch' | 'kick' | 'knee' | 'elbow' | 'defense' | 'footwork';
export interface Strike {
  code: string;
  name: string;
  /** Rótulo curto do visor ("Jab", "Cruzado", "Low kick"). */
  short: string;
  category: StrikeCategory;
  styles: MartialStyle[];
  /** Texto falado pelo TTS. */
  tts: string;
  /** Arquivo da animação Lottie (ex.: "jab.json"). */
  animation: string;
  /** Lado que executa (guarda ortodoxa): base alterna com trás para combos coerentes. */
  side: 'lead' | 'rear' | 'none';
  /** Nível mínimo em que o gerador usa o golpe. */
  minLevel: Level;
}

export interface Combo {
  id: string;
  style: MartialStyle;
  name: string;
  /** Códigos dos golpes (["1","2","S1D"]). */
  codes: string[];
  strikes: string[];
  callout: string; // texto lido pelo TTS
  difficulty: 1 | 2 | 3 | 4 | 5;
}

// ------------------------------------------------------- prescrição (JSONB)
export const StrengthSetRx = z.object({
  reps: z.number().int().min(0),
  repsMax: z.number().int().optional(),
  kg: z.number().min(0),
  restS: z.number().int().min(0),
  rpe: z.number().min(1).max(10).optional(),
  toFailure: z.boolean().optional(),
  /** Cardio (esteira, corda, escada…): série cronometrada em segundos no lugar de reps × kg. */
  durationS: z.number().int().min(10).optional(),
});
export const CaliSetRx = z.object({
  mode: z.enum(['reps', 'hold']),
  reps: z.number().int().optional(),
  targetS: z.number().int().optional(),
  restS: z.number().int().min(0),
  level: z.number().int().min(1).max(10),
  loadKg: z.number(), // + lastro / − assistência
  toFailure: z.boolean().optional(),
});
export const StrengthRx = z.object({ kind: z.literal('strength'), sets: z.array(StrengthSetRx).min(1) });
export const CaliRx = z.object({
  kind: z.literal('calisthenics'),
  sets: z.array(CaliSetRx).min(1),
  timed: z.object({ kind: z.enum(['emom', 'amrap']), minutes: z.number().int().min(1) }).optional(),
});
export const MartialRx = z.object({
  kind: z.literal('martial'),
  rounds: z.number().int().min(1),
  workS: z.number().int().min(5),
  restS: z.number().int().min(0),
  prepareS: z.number().int().min(0),
  comboIds: z.array(z.string()),
  calloutEveryS: z.number().int().min(3),
  randomize: z.boolean(),
  freestyle: z.boolean().optional(),
  /**
   * Plano explícito round a round (treinos prontos e gerador). Quando presente, manda:
   * `rounds/workS/restS` passam a ser só o resumo (rounds = length, valores do 1º round).
   */
  roundPlan: z
    .array(
      z.object({
        /** 1º combo do round (compatibilidade: treinos prontos/sessões antigas têm só este). */
        codes: z.array(z.string()).min(1),
        /** Vários combos no round: a narração alterna entre eles (combos[0] === codes). */
        combos: z.array(z.array(z.string()).min(1)).min(1).optional(),
        title: z.string().optional(),
        workS: z.number().int().min(5),
        restS: z.number().int().min(0),
        calloutEveryS: z.number().int().min(3),
      }),
    )
    .min(1)
    .optional(),
  /** Guarda usada pelo lutador animado (não é falada). */
  stance: z.enum(['orthodox', 'southpaw', 'peekaboo', 'philly']).optional(),
});
export type Stance = 'orthodox' | 'southpaw' | 'peekaboo' | 'philly';
export const STANCE_LABEL: Record<Stance, string> = { orthodox: 'Ortodoxa', southpaw: 'Canhota', peekaboo: 'Peek-a-boo', philly: 'Philly Shell' };
export type MartialRound = NonNullable<z.infer<typeof MartialRx>['roundPlan']>[number];
export const Prescription = z.discriminatedUnion('kind', [StrengthRx, CaliRx, MartialRx]);
export type StrengthSetRx = z.infer<typeof StrengthSetRx>;
export type CaliSetRx = z.infer<typeof CaliSetRx>;
export type Prescription = z.infer<typeof Prescription>;
export type MartialRx = z.infer<typeof MartialRx>;

// ---------------------------------------------------------- planejamento
/** Itens consecutivos com o mesmo `circuit.id` formam um ciclo (super-set / circuito). */
export interface CircuitGroup {
  id: string;
  rounds: number; // voltas
  restS: number; // descanso só ao fim de cada volta
}
export interface RoutineItem {
  id: string;
  exerciseId: string | null; // null = round freestyle
  prescription: Prescription;
  circuit?: CircuitGroup;
  notes?: string;
}
/** Dia da semana no padrão JS `Date.getDay()`: 0 = Domingo … 6 = Sábado. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export const WEEKDAY_SHORT: Record<Weekday, string> = { 0: 'Dom', 1: 'Seg', 2: 'Ter', 3: 'Qua', 4: 'Qui', 5: 'Sex', 6: 'Sáb' };

/** Treino / divisão de uma rotina (ex.: "Treino A – Peito, Ombro e Tríceps"). */
export interface RoutineDay {
  id: string;
  name: string;
  estMinutes: number;
  items: RoutineItem[];
  /**
   * Dias fixos da semana. Com dias → aparece na agenda nesses dias (Cenário A).
   * Vazio/ausente → entra na fila de rotação automática da rotina (Cenário B).
   */
  weekdays?: Weekday[];
  /** Posição na fila de rotação (só para divisões sem dias fixos). Menor = próximo. */
  queueOrder?: number;
  /** Última sessão que fez esta divisão girar na fila (idempotência / desfazer). */
  lastCompletedSessionId?: string;
}
export interface Routine {
  id: string;
  name: string;
  modality: Modality;
  goal: Goal;
  tag: string;
  description: string;
  /** Comentário/observação do usuário (ex.: "Foco em progressão de carga"). */
  comment?: string;
  days: RoutineDay[];
  /** Itens de mais de uma modalidade; `modality` = modalidade do primeiro item. */
  isHybrid?: boolean;
  /** Criada a partir de um treino pronto da aba Explorar (id do modelo). */
  templateId?: string;
}

/** Treino agendado para uma data (início do dia, epoch ms). */
export interface ScheduledWorkout {
  id: string;
  date: number;
  routineId: string;
  dayId: string;
}

// ---------------------------------------------------------- execução (JSONB)
export const StrengthResult = z.object({
  kind: z.literal('strength'),
  reps: z.number().int().min(0),
  kg: z.number().min(0),
  rpe: z.number().optional(),
  /** Cardio: tempo efetivamente feito (s). */
  durationS: z.number().int().min(0).optional(),
});
export const MartialResult = z.object({
  kind: z.literal('martial'),
  workS: z.number().int().min(1),
  comboIds: z.array(z.string()),
  /** Sequência de golpes narrada no round (códigos do dicionário). */
  codes: z.array(z.string()).optional(),
  freestyle: z.boolean(),
  intensity: z.number().min(0).max(1),
});
export const CaliResult = z.object({
  kind: z.literal('calisthenics'),
  mode: z.enum(['reps', 'hold']),
  reps: z.number().int().optional(),
  holdS: z.number().int().optional(),
  targetS: z.number().int().optional(),
  level: z.number().int(),
  loadKg: z.number(),
});
export const EntryResult = z.discriminatedUnion('kind', [StrengthResult, MartialResult, CaliResult]);
export type EntryResult = z.infer<typeof EntryResult>;

export interface SessionEntry {
  id: string;
  exerciseId: string | null;
  blockIndex: number;
  entryIndex: number;
  completedAt: number; // epoch ms
  result: EntryResult;
}

export interface SessionSummary {
  tonnageKg?: number;
  sets?: number;
  reps?: number;
  rounds?: number;
  workS?: number;
  holdS?: number;
  maxLevel?: number;
  calories?: number;
}

export interface Session {
  id: string;
  modality: Modality;
  title: string;
  routineId?: string;
  routineDayId?: string;
  status: 'in_progress' | 'completed' | 'abandoned';
  startedAt: number;
  endedAt?: number;
  activeSeconds: number;
  entries: SessionEntry[];
  summary: SessionSummary;
  rpe?: number;
  isHybrid?: boolean;
  photoUri?: string;
  notes?: string;
}

export interface BodyMeasurement {
  id: string;
  measuredAt: number;
  weightKg: number;
  bodyFatPct?: number;
  muscleMassKg?: number;
  circumferences: Partial<Record<CircumferenceKey, number>>;
}
export type CircumferenceKey = 'chest' | 'arm_r' | 'arm_l' | 'waist' | 'abdomen' | 'hip' | 'thigh_r' | 'calf_r';
export const CIRCUMFERENCE_LABEL: Record<CircumferenceKey, string> = {
  chest: 'Tórax / Peitoral',
  arm_r: 'Braço D. (contraído)',
  arm_l: 'Braço E. (contraído)',
  waist: 'Cintura umbilical',
  abdomen: 'Abdômen infra',
  hip: 'Quadril / Glúteo',
  thigh_r: 'Coxa direita',
  calf_r: 'Panturrilha D.',
};

export interface Profile {
  name: string;
  heightCm: number;
  birthYear: number;
  sex: 'male' | 'female' | 'other';
  goal: Goal;
  level: Level;
  weeklyTarget: number;
  targetWeightKg: number;
  modalities: Modality[];
  /** Quando o onboarding foi concluído (ou pulado). Ausente = primeira abertura. */
  onboardedAt?: number;
  prefs: { tts: boolean; ttsRate: number; haptics: boolean; sounds: boolean; defaultRestS: number; reminders: boolean; /** Bolha do treino sobre outros apps (Android). Ausente = ligada. */ floatingWindow?: boolean };
}
