/**
 * Treinos prontos de luta — fonte: `artes_marciais_catalogo.json` (`treinos_prontos`).
 * Cada treino vira:
 *  - um `MartialProgram` (rounds com duração, descanso, intervalo de narração e sequência de golpes);
 *  - um `Exercise` do catálogo (modalidade martial) cujos músculos vêm de `impacto_muscular` —
 *    é assim que o round executado entra no mapa de fadiga (mesmo algoritmo das outras modalidades).
 */
import { Exercise, ExerciseMuscle, Level, MartialRound, MartialRx, MartialStyle, MuscleId } from '../../domain/types';
import { PT_MUSCLE_MAP } from '../muscles';
import catalog from './artes_marciais_catalogo.json';
import { STYLE_FROM_PT, titleOf } from './strikes';
import { roundInstructionS } from '../../domain/martialRx';

export interface RawProgram {
  id: string;
  titulo: string;
  modalidade: string;
  nivel: string;
  duracao_total_min: number;
  tempo_preparacao_seg: number;
  impacto_muscular: Record<string, number>;
  rounds: { round: number; duracao_seg: number; descanso_seg: number; intervalo_tts_seg: number; combo_titulo: string; sequencia: string[] }[];
}

export interface MartialProgram {
  id: string;
  title: string;
  style: MartialStyle;
  /** null = "todos os níveis". */
  level: Level | null;
  totalMin: number;
  prepareS: number;
  impact: Partial<Record<MuscleId, number>>;
  rounds: MartialRound[];
}

export const LEVEL_FROM_PT: Record<string, Level | null> = { iniciante: 'beginner', intermediario: 'intermediate', avancado: 'advanced', todos: null };
export const LEVEL_TO_PT: Record<Level, string> = { beginner: 'iniciante', intermediate: 'intermediario', advanced: 'avancado' };

/** "Ombros: 0.85" → { front_delts: 0.85, side_delts: 0.85 } (mantém o maior se repetir). */
export function impactToMuscles(impact: Record<string, number>): Partial<Record<MuscleId, number>> {
  const out: Partial<Record<MuscleId, number>> = {};
  for (const [pt, w] of Object.entries(impact)) {
    for (const m of PT_MUSCLE_MAP[pt] ?? []) out[m] = Math.max(out[m] ?? 0, Math.min(1, Math.max(0, w)));
  }
  return out;
}

export function toProgram(raw: RawProgram): MartialProgram {
  return {
    id: raw.id,
    title: raw.titulo,
    style: STYLE_FROM_PT[raw.modalidade] ?? 'boxing',
    level: LEVEL_FROM_PT[raw.nivel] ?? null,
    totalMin: raw.duracao_total_min,
    prepareS: raw.tempo_preparacao_seg,
    impact: impactToMuscles(raw.impacto_muscular),
    rounds: [...raw.rounds]
      .sort((a, b) => a.round - b.round)
      .map((r) => ({ codes: r.sequencia, title: r.combo_titulo || titleOf(r.sequencia), workS: r.duracao_seg, restS: r.descanso_seg, calloutEveryS: r.intervalo_tts_seg })),
  };
}

export const MARTIAL_PROGRAMS: MartialProgram[] = (catalog.treinos_prontos as unknown as RawProgram[]).map(toProgram);
export const PROGRAM_BY_ID: Record<string, MartialProgram> = Object.fromEntries(MARTIAL_PROGRAMS.map((p) => [p.id, p]));

/** Rounds de trabalho + instruções (10 s por combo) + descansos entre rounds (sem descanso após o último), em minutos. */
export const programMinutes = (rounds: MartialRound[]) =>
  rounds.reduce((a, r, i) => a + r.workS + roundInstructionS(r) + (i < rounds.length - 1 ? r.restS : 0), 0) / 60;

/** Prescrição pronta para o player/rotina a partir de um treino pronto. */
export function programRx(p: MartialProgram): MartialRx {
  const r0 = p.rounds[0];
  return {
    kind: 'martial',
    rounds: p.rounds.length,
    workS: r0.workS,
    restS: r0.restS,
    prepareS: p.prepareS,
    comboIds: [],
    calloutEveryS: r0.calloutEveryS,
    randomize: false,
    roundPlan: p.rounds.map((r) => ({ ...r, codes: [...r.codes] })),
  };
}

const EQUIPMENT: Record<MartialStyle, string[]> = {
  boxing: ['Saco de pancada ou sombra', 'Luvas'],
  muay_thai: ['Saco de pancada ou sombra', 'Luvas', 'Caneleiras'],
  kickboxing: ['Saco de pancada ou sombra', 'Luvas'],
};

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function programExercise(p: MartialProgram): Exercise {
  const muscles: ExerciseMuscle[] = Object.entries(p.impact).map(([m, w]) => ({
    muscle: m as MuscleId,
    role: (w ?? 0) >= 0.75 ? 'primary' : 'secondary',
    activation: Math.round((w ?? 0) * 100) / 100,
  }));
  return {
    id: p.id,
    name: p.title,
    modality: 'martial',
    tracking: 'round',
    level: p.level ?? 'beginner',
    goals: ['conditioning', 'skill'],
    equipment: EQUIPMENT[p.style],
    muscles,
    tip: `${p.rounds.length} rounds narrados por voz • ~${p.totalMin} min${p.level ? '' : ' • todos os níveis'}`,
    steps: p.rounds.map((r, i) => `Round ${i + 1} (${fmt(r.workS)}${r.restS ? ` / ${r.restS}s descanso` : ''}): ${r.title}`),
    attributes: { style: p.style },
  };
}
