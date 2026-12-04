/**
 * Catálogo de artes marciais (fase 3) — arquitetura modular por golpes atômicos:
 *  - `martial/strikes.ts`  dicionário de golpes (1 = Jab, 2 = Direto, S1D/S1E = Esquiva para a direita/esquerda…) do JSON;
 *  - `martial/programs.ts` treinos prontos (rounds + sequências) do JSON;
 *  - aqui: exercícios-base de luta, os treinos prontos como exercícios e os combos nomeados.
 * Nada de vídeo/GIF: o combo é texto (códigos) narrado por TTS + animação Lottie leve por golpe.
 */
import { Combo, Exercise, MartialStyle } from '../domain/types';
import { p, s, st } from './helpers';
import { MARTIAL_PROGRAMS, programExercise } from './martial/programs';
import { calloutOf, titleOf } from './martial/strikes';

export { MARTIAL_PROGRAMS, PROGRAM_BY_ID, programRx } from './martial/programs';
export { STRIKES, calloutOf, titleOf } from './martial/strikes';

const BASE: Exercise[] = [
  { id: 'boxing_rounds', name: 'Rounds de Boxe (saco)', modality: 'martial', tracking: 'round', level: 'intermediate', goals: ['conditioning'], equipment: ['Saco de pancada', 'Luvas'], muscles: [p('front_delts', 0.8), p('side_delts', 0.6), s('triceps', 0.5), s('obliques', 0.6), s('calves', 0.5), st('abs')], attributes: { style: 'boxing' } },
  { id: 'muay_thai_rounds', name: 'Rounds de Muay Thai', modality: 'martial', tracking: 'round', level: 'intermediate', goals: ['conditioning'], equipment: ['Saco de pancada', 'Caneleiras'], muscles: [p('front_delts', 0.7), p('obliques', 0.7), s('quads', 0.6), s('glutes', 0.6), s('calves', 0.6), s('abs', 0.5)], attributes: { style: 'muay_thai' } },
  { id: 'kickboxing_rounds', name: 'Rounds de Kickboxing', modality: 'martial', tracking: 'round', level: 'beginner', goals: ['conditioning', 'fat_loss'], equipment: ['Saco de pancada', 'Luvas'], muscles: [p('front_delts', 0.7), p('quads', 0.6), s('obliques', 0.6), s('glutes', 0.5), s('calves', 0.5)], attributes: { style: 'kickboxing' } },
  { id: 'shadow_boxing', name: 'Shadow Boxing', modality: 'martial', tracking: 'round', level: 'beginner', goals: ['conditioning', 'skill'], equipment: ['Nenhum'], muscles: [p('front_delts', 0.6), s('side_delts', 0.4), s('calves', 0.5), s('obliques', 0.4)], attributes: { style: 'boxing' } },
  { id: 'jump_rope', name: 'Pular Corda', modality: 'martial', tracking: 'round', level: 'beginner', goals: ['conditioning'], equipment: ['Corda'], muscles: [p('calves'), s('forearms', 0.4), s('front_delts', 0.3)], attributes: { style: 'boxing' } },
];

/** Exercício-base de rounds para cada estilo (usado pelo gerador freestyle). */
export const STYLE_EXERCISE: Record<MartialStyle, string> = { boxing: 'boxing_rounds', muay_thai: 'muay_thai_rounds', kickboxing: 'kickboxing_rounds' };

export const MARTIAL: Exercise[] = [...BASE, ...MARTIAL_PROGRAMS.map(programExercise)];

const combo = (id: string, style: MartialStyle, codes: string[], difficulty: Combo['difficulty'], name?: string): Combo => ({
  id,
  style,
  codes,
  name: name ?? titleOf(codes),
  strikes: codes.map((c) => titleOf([c])),
  callout: calloutOf(codes),
  difficulty,
});

// Ids antigos preservados (rotinas/sessões salvas referenciam por id).
export const COMBOS: Combo[] = [
  combo('c_1_2', 'boxing', ['1', '2'], 1),
  combo('c_11_2', 'boxing', ['1', '1', '2'], 1, 'Jab Duplo, Direto'),
  combo('c_1_2_3', 'boxing', ['1', '2', '3'], 2),
  combo('c_1b_2', 'boxing', ['1B', '2'], 2),
  combo('c_1_2_3b', 'boxing', ['1', '2', '3B'], 3),
  combo('c_1_2_3_2', 'boxing', ['1', '2', '3', '2'], 3),
  combo('c_slip_2_3', 'boxing', ['S1D', '2', '3'], 3),
  combo('c_1_2_d1_3', 'boxing', ['1', '2', 'D1', '3'], 4),
  combo('c_1_6_3_2', 'boxing', ['1', '6', '3', '2'], 4),
  combo('c_blk_3b_5_2', 'boxing', ['BLK', '3B', '5', '2'], 5),
  combo('m_teep_2', 'muay_thai', ['T1', '2'], 1),
  combo('m_1_2_kick', 'muay_thai', ['1', '2', 'K2'], 2),
  combo('m_1_2_low', 'muay_thai', ['1', '2', 'K1'], 2),
  combo('m_knee_elbow', 'muay_thai', ['KN1', 'EL1'], 3),
  combo('m_1_2_3_kick', 'muay_thai', ['1', '2', '3', 'K2'], 3),
  combo('m_1_2_el_kn', 'muay_thai', ['1', '2', 'EL1', 'KN1'], 4),
  combo('k_1_2_low', 'kickboxing', ['1', '2', 'K1'], 2),
  combo('k_switch', 'kickboxing', ['1', 'K2'], 3, 'Jab, Chute médio (switch)'),
  combo('k_1_2b_3', 'kickboxing', ['1', '2B', '3'], 2),
  combo('k_low_3_2_high', 'kickboxing', ['K1', '3', '2', 'K3'], 5),
];
