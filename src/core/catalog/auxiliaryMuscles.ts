/**
 * Músculos auxiliares (secundários e estabilizadores) que faltavam nas fontes do catálogo:
 *  - musculação: o JSON de máquinas não lista secundários em alguns exercícios;
 *  - calistenia: a free-exercise-db (calisthenics.generated.ts, gerado por script) traz `secondary: []` em vários;
 *  - lutas: o impacto_muscular do Muay Thai só tem primários.
 * Fica num arquivo à parte para sobreviver à regeneração das fontes. É aplicado em exercises.ts:
 * só acrescenta músculos que o exercício ainda não tem (nunca rebaixa um primário).
 *
 * Ativação: secundário 0,3–0,9 (quanto o músculo ajuda de fato); estabilizador 0,2–0,5 (sustenta a posição).
 * Em alongamentos, o secundário é o músculo que também é alongado (estímulo baixo).
 */
import { ExerciseMuscle } from '../domain/types';
import { s, st } from './helpers';

export const AUXILIARY_MUSCLES: Record<string, ExerciseMuscle[]> = {
  // ------------------------------------------------------------ musculação (máquinas e polias)
  abducao_quadril_polia: [st('obliques', 0.3)],
  aducao_quadril_polia: [st('glutes', 0.3), st('obliques', 0.3)],
  panturrilha_em_pe_maquina: [st('traps', 0.3), st('abs', 0.2)],
  panturrilha_leg_45: [st('quads', 0.3)],
  panturrilha_leg_horizontal: [st('quads', 0.3)],
  panturrilha_smith_step: [st('traps', 0.3), st('abs', 0.3), st('lower_back', 0.2)],
  panturrilha_unilateral_smith: [st('traps', 0.3), st('abs', 0.3), st('obliques', 0.2)],
  panturrilha_hack: [st('traps', 0.3), st('quads', 0.2)],
  panturrilha_burro: [st('lower_back', 0.3), st('abs', 0.2)],
  triceps_frances_polia_baixa: [st('front_delts', 0.3), st('abs', 0.3)],
  triceps_testa_polia: [st('forearms', 0.3)],
  triceps_coice_polia: [st('rear_delts', 0.3), st('lower_back', 0.2)],

  // ------------------------------------------------------------ musculação (pesos livres)
  rosca_martelo_halteres: [st('front_delts', 0.2)],
  rosca_concentrada_halter: [s('forearms', 0.3)],
  triceps_testa_barra_w: [st('forearms', 0.3)],
  triceps_coice_halter: [st('rear_delts', 0.3), st('lower_back', 0.2)],
  panturrilha_em_pe_halteres: [st('forearms', 0.4), st('traps', 0.3)],

  // ------------------------------------------------------------ calistenia: abdômen e core
  '3_4_sit_up': [s('obliques', 0.5), st('quads', 0.3)],
  air_bike: [s('obliques', 0.6), st('quads', 0.3)],
  alternate_heel_touchers: [s('obliques', 0.7)],
  bent_knee_hip_raise: [s('obliques', 0.4), st('quads', 0.3)],
  bottoms_up: [s('obliques', 0.4), st('quads', 0.3)],
  butt_ups: [s('obliques', 0.4), st('front_delts', 0.4)],
  cocoons: [s('obliques', 0.4), st('quads', 0.3)],
  cross_body_crunch: [s('obliques', 0.8)],
  crunch_hands_overhead: [s('obliques', 0.4)],
  crunches: [s('obliques', 0.4)],
  dead_bug: [s('obliques', 0.5), st('quads', 0.3)],
  decline_crunch: [s('obliques', 0.4), st('quads', 0.3)],
  decline_oblique_crunch: [s('obliques', 0.9)],
  decline_reverse_crunch: [s('obliques', 0.4), st('quads', 0.3)],
  elbow_to_knee: [s('obliques', 0.8), st('quads', 0.3)],
  flat_bench_leg_pull_in: [s('obliques', 0.4), st('quads', 0.4)],
  flat_bench_lying_leg_raise: [s('obliques', 0.4), st('quads', 0.5)],
  frog_sit_ups: [s('obliques', 0.4), st('adductors', 0.3)],
  hanging_leg_raise: [s('obliques', 0.5), s('quads', 0.5), st('forearms', 0.5), st('lats', 0.3)],
  hanging_pike: [s('obliques', 0.5), s('quads', 0.5), st('forearms', 0.5), st('lats', 0.4)],
  jackknife_sit_up: [s('obliques', 0.4), s('quads', 0.4)],
  janda_sit_up: [s('obliques', 0.4), st('hamstrings', 0.3)],
  knee_hip_raise_on_parallel_bars: [s('obliques', 0.4), s('quads', 0.4), st('triceps', 0.4), st('chest', 0.3)],
  leg_pull_in: [s('obliques', 0.4), st('quads', 0.4)],
  oblique_crunches: [s('obliques', 0.9)],
  oblique_crunches_on_the_floor: [s('obliques', 0.9)],
  plank: [s('obliques', 0.5), st('front_delts', 0.4), st('glutes', 0.3), st('quads', 0.3), st('lower_back', 0.3)],
  reverse_crunch: [s('obliques', 0.4), st('quads', 0.3)],
  seated_flat_bench_leg_pull_in: [s('obliques', 0.4), st('quads', 0.4)],
  seated_leg_tucks: [s('obliques', 0.4), st('quads', 0.4)],
  side_jackknife: [s('obliques', 0.9)],
  sit_up: [s('obliques', 0.4), s('quads', 0.4)],
  suspended_reverse_crunch: [s('obliques', 0.4), st('front_delts', 0.4), st('chest', 0.3)],
  tuck_crunch: [s('obliques', 0.4), st('quads', 0.3)],
  wind_sprints: [s('quads', 0.5), s('obliques', 0.4), st('forearms', 0.5), st('lats', 0.3)],
  scissor_kick: [s('obliques', 0.4), s('quads', 0.4)],
  stomach_vacuum: [s('obliques', 0.4)],
  toe_touchers: [s('obliques', 0.4), st('quads', 0.3)],
  abdominal_toe_touch: [s('obliques', 0.4), st('quads', 0.3)],
  lower_back_curl: [s('lower_back', 0.6), st('glutes', 0.3)],

  // ------------------------------------------------------------ calistenia: membros e corpo inteiro
  body_tricep_press: [s('chest', 0.4), s('front_delts', 0.3), st('abs', 0.4)],
  standing_towel_triceps_extension: [st('lats', 0.3)],
  donkey_calf_raises: [st('lower_back', 0.3), st('abs', 0.2)],
  inchworm: [s('abs', 0.5), s('front_delts', 0.4), st('triceps', 0.3), st('calves', 0.3)],
  groiners: [s('abs', 0.5), s('quads', 0.4), st('front_delts', 0.4)],
  side_leg_raises: [s('glutes', 0.5), st('obliques', 0.3)],
  front_leg_raises: [s('quads', 0.4), st('abs', 0.3)],
  rear_leg_raises: [s('glutes', 0.5), s('hamstrings', 0.4), st('lower_back', 0.3)],
  pelvic_tilt_into_bridge: [s('glutes', 0.6), s('hamstrings', 0.4), st('abs', 0.3)],

  // ------------------------------------------------------------ calistenia: alongamentos e mobilidade
  adductor_groin: [s('hamstrings', 0.3)],
  chin_to_chest_stretch: [s('upper_back', 0.3)],
  dynamic_back_stretch: [s('upper_back', 0.4), s('rear_delts', 0.3), st('obliques', 0.3)],
  groin_and_back_stretch: [s('lower_back', 0.4), s('hamstrings', 0.3)],
  hamstring_stretch: [s('calves', 0.3)],
  intermediate_groin_stretch: [s('adductors', 0.5)],
  iron_crosses_stretch: [s('obliques', 0.4), s('lower_back', 0.3)],
  isometric_neck_exercise_front_and_back: [s('upper_back', 0.3)],
  isometric_neck_exercise_sides: [s('upper_back', 0.3)],
  kneeling_hip_flexor: [st('glutes', 0.3)],
  leg_up_hamstring_stretch: [s('calves', 0.3)],
  looking_at_ceiling: [s('abs', 0.4), st('glutes', 0.3), st('lower_back', 0.3)],
  lying_crossover: [s('lower_back', 0.3), s('obliques', 0.3)],
  lying_glute: [s('lower_back', 0.3)],
  one_arm_against_wall: [s('triceps', 0.3)],
  prone_manual_hamstring: [s('calves', 0.3)],
  seated_overhead_stretch: [s('obliques', 0.6), s('lats', 0.4)],
  shoulder_stretch: [s('rear_delts', 0.4), s('upper_back', 0.3)],
  side_lying_floor_stretch: [s('obliques', 0.5)],
  standing_hamstring_and_calf_stretch: [s('calves', 0.6), st('lower_back', 0.2)],
  standing_hip_flexors: [st('glutes', 0.3)],
  standing_lateral_stretch: [s('obliques', 0.7), s('lats', 0.4)],
  upper_back_stretch: [s('rear_delts', 0.4), s('traps', 0.3)],

  // ------------------------------------------------------------ lutas
  // Muay Thai — socos, cotoveladas, joelhadas e chutes: posteriores e adutores nos chutes, tríceps/peitoral nos socos.
  am_muaythai_01: [s('hamstrings', 0.5), s('adductors', 0.4), s('triceps', 0.4), s('chest', 0.3), st('lower_back', 0.3)],
};

/**
 * Exercícios de fato isolados: só o músculo-alvo trabalha de forma relevante (cadeira extensora, rosca de
 * punho, alongamentos de um músculo só…). Não recebem auxiliares inventados.
 */
export const ISOLATION_EXERCISES = new Set([
  'cadeira_extensora',
  'cadeira_extensora_unilateral',
  'cadeira_abdutora',
  'panturrilha_sentado',
  'rosca_punho_polia',
  'rosca_punho_inversa_polia',
  'rosca_punho_barra',
  'triceps_maquina_articulada',
  'triceps_cruzado_polia',
  'all_fours_quad_stretch',
  'ankle_circles',
  'ankle_on_the_knee',
  'calf_stretch_elbows_against_wall',
  'calf_stretch_hands_against_wall',
  'it_band_and_glute_stretch',
  'intermediate_hip_flexor_and_quad_stretch',
  'kneeling_forearm_stretch',
  'lying_bent_leg_groin',
  'lying_prone_quadriceps',
  'on_your_back_quad_stretch',
  'on_your_side_quad_stretch',
  'peroneals_stretch',
  'posterior_tibialis_stretch',
  'quad_stretch',
  'side_neck_stretch',
  'standing_elevated_quad_stretch',
  'standing_soleus_and_achilles_stretch',
  'wrist_circles',
]);

/** Acrescenta os auxiliares que faltam (sem duplicar nem rebaixar músculos já cadastrados). */
export function withAuxiliary(muscles: ExerciseMuscle[], id: string): ExerciseMuscle[] {
  const extra = AUXILIARY_MUSCLES[id];
  if (!extra) return muscles;
  const have = new Set(muscles.map((m) => m.muscle));
  return [...muscles, ...extra.filter((m) => !have.has(m.muscle))];
}
