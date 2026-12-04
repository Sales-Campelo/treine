/**
 * Esqueleto vetorial do lutador (vista lateral, olhando para a direita, guarda ortodoxa:
 * braço/perna da BASE = lado da frente; braço/perna de TRÁS = lado de trás, desenhado mais apagado).
 *
 * Cada golpe é uma pose-alvo; a animação vai da guarda até a pose e volta (keyframes interpolados).
 * Funções puras (sem React) → testáveis e reutilizáveis em qualquer renderizador (SVG, Skia, Lottie export).
 * Sistema de coordenadas: viewBox 200×200, chão em y = 186.
 */
import { STRIKES } from '../../core/catalog/martial/strikes';
import type { Stance } from '../../core/domain/types';

export type Pt = readonly [number, number];
export interface Pose {
  head: Pt;
  neck: Pt;
  hip: Pt;
  leadElbow: Pt;
  leadHand: Pt;
  rearElbow: Pt;
  rearHand: Pt;
  leadKnee: Pt;
  leadFoot: Pt;
  rearKnee: Pt;
  rearFoot: Pt;
}
/** `legs` = movimentação de pernas (footwork): as duas pernas em destaque. */
export type Limb = 'leadArm' | 'rearArm' | 'leadLeg' | 'rearLeg' | 'body' | 'legs';

export interface StrikeMotion {
  pose: Partial<Pose>;
  /** Segmento que executa o golpe (desenhado em laranja). */
  limb: Limb;
  /** Rastro do movimento (path SVG) — mostra a trajetória: reta, arco do cruzado, subida do upper, "U" do pêndulo. */
  trail?: string;
  durationMs: number;
  /** Ponto de impacto (padrão: mão/pé do segmento). */
  hit?: keyof Pose;
  /** Deslocamento do corpo inteiro no auge do movimento (footwork, saltos). */
  shift?: Pt;
}

export const GROUND_Y = 186;

export const GUARD: Pose = {
  head: [112, 50],
  neck: [108, 68],
  hip: [100, 118],
  leadElbow: [124, 94],
  leadHand: [134, 68],
  rearElbow: [104, 96],
  rearHand: [119, 72],
  leadKnee: [121, 151],
  leadFoot: [132, GROUND_Y],
  rearKnee: [88, 151],
  rearFoot: [72, GROUND_Y],
};

/**
 * Guardas (configuração do treino). A canhota usa a mesma pose da ortodoxa e é desenhada espelhada
 * (`STANCE_MIRRORED`); peek-a-boo fecha as luvas nas têmporas; philly shell baixa a mão da frente.
 */
export const GUARDS: Record<Stance, Pose> = {
  orthodox: GUARD,
  southpaw: GUARD,
  peekaboo: { ...GUARD, head: [114, 54], neck: [109, 71], leadElbow: [123, 92], leadHand: [125, 52], rearElbow: [112, 94], rearHand: [119, 56] },
  philly: { ...GUARD, head: [109, 53], neck: [107, 70], leadElbow: [121, 98], leadHand: [130, 112], rearElbow: [106, 94], rearHand: [120, 64] },
};
export const STANCE_MIRRORED: Record<Stance, boolean> = { orthodox: false, southpaw: true, peekaboo: false, philly: false };

/** Base agachada para golpes no corpo e defesas (troca de nível). */
const LOW: Partial<Pose> = { head: [116, 62], neck: [111, 80], hip: [100, 128], leadKnee: [126, 158], rearKnee: [84, 158] };

const PUNCH_MS = 520;
const KICK_MS = 760;
const DEF_MS = 680;

export const MOTIONS: Record<string, StrikeMotion> = {
  // ---------------------------------------------------------------- socos retos
  '1': { limb: 'leadArm', durationMs: PUNCH_MS, pose: { head: [115, 51], leadElbow: [152, 66], leadHand: [176, 64] }, trail: 'M136 68 L172 64' },
  '2': {
    limb: 'rearArm', durationMs: PUNCH_MS,
    pose: { head: [121, 52], neck: [115, 69], hip: [104, 118], rearElbow: [148, 68], rearHand: [176, 64], leadHand: [128, 60], rearKnee: [92, 152], rearFoot: [76, GROUND_Y - 4] },
    trail: 'M122 74 L172 64',
  },
  // ------------------------------------------------------------------ cruzados
  '3': {
    limb: 'leadArm', durationMs: PUNCH_MS,
    pose: { head: [116, 52], neck: [112, 70], leadElbow: [146, 70], leadHand: [160, 54] },
    trail: 'M120 86 C134 42, 172 40, 162 56',
  },
  '4': {
    limb: 'rearArm', durationMs: PUNCH_MS,
    pose: { head: [122, 53], neck: [116, 70], hip: [104, 118], rearElbow: [146, 68], rearHand: [162, 54], rearKnee: [92, 152], rearFoot: [76, GROUND_Y - 4] },
    trail: 'M110 90 C128 40, 172 38, 164 56',
  },
  // ----------------------------------------------------------------- uppercuts
  '5': {
    limb: 'leadArm', durationMs: PUNCH_MS,
    pose: { head: [117, 56], neck: [112, 74], hip: [100, 122], leadElbow: [134, 104], leadHand: [146, 60], leadKnee: [124, 154] },
    trail: 'M128 124 Q150 108 147 62',
  },
  '6': {
    limb: 'rearArm', durationMs: PUNCH_MS,
    pose: { head: [121, 56], neck: [115, 74], hip: [103, 122], rearElbow: [130, 106], rearHand: [146, 60], rearKnee: [92, 154], rearFoot: [76, GROUND_Y - 4] },
    trail: 'M114 126 Q148 112 147 62',
  },
  // ----------------------------------------------------------- golpes no corpo
  '1B': { limb: 'leadArm', durationMs: PUNCH_MS, pose: { ...LOW, leadElbow: [150, 100], leadHand: [174, 100] }, trail: 'M136 96 L170 100' },
  '2B': { limb: 'rearArm', durationMs: PUNCH_MS, pose: { ...LOW, head: [122, 63], rearElbow: [146, 102], rearHand: [174, 102], rearFoot: [76, GROUND_Y - 4] }, trail: 'M120 100 L170 102' },
  '3B': { limb: 'leadArm', durationMs: PUNCH_MS, pose: { ...LOW, leadElbow: [146, 102], leadHand: [162, 92] }, trail: 'M120 118 C136 88, 170 84, 162 94' },
  // ------------------------------------------------------------------- defesas
  S1: {
    limb: 'body', durationMs: DEF_MS,
    pose: { head: [128, 64], neck: [117, 80], hip: [101, 124], leadKnee: [126, 156], rearKnee: [86, 156], leadElbow: [128, 100], leadHand: [140, 76], rearElbow: [110, 104], rearHand: [126, 80] },
    trail: 'M112 50 Q124 54 128 64',
  },
  // Esquiva com direção: de perfil, a esquerda leva a cabeça à frente (como o S1) e a direita
  // afunda e recua um pouco a cabeça para o lado de trás.
  S1E: {
    limb: 'body', durationMs: DEF_MS,
    pose: { head: [128, 64], neck: [117, 80], hip: [101, 124], leadKnee: [126, 156], rearKnee: [86, 156], leadElbow: [128, 100], leadHand: [140, 76], rearElbow: [110, 104], rearHand: [126, 80] },
    trail: 'M112 50 Q124 54 128 64',
  },
  S1D: {
    limb: 'body', durationMs: DEF_MS,
    pose: { head: [104, 66], neck: [106, 82], hip: [98, 126], leadKnee: [124, 158], rearKnee: [84, 158], leadElbow: [124, 100], leadHand: [134, 74], rearElbow: [106, 104], rearHand: [120, 78] },
    trail: 'M112 50 Q104 56 104 66',
  },
  D1: {
    limb: 'body', durationMs: DEF_MS + 140,
    pose: { head: [124, 86], neck: [114, 98], hip: [98, 134], leadKnee: [124, 162], rearKnee: [82, 160], leadElbow: [130, 116], leadHand: [140, 90], rearElbow: [112, 118], rearHand: [128, 94] },
    trail: 'M150 52 Q124 132 98 52',
  },
  PB: {
    limb: 'body', durationMs: DEF_MS,
    pose: { head: [94, 54], neck: [96, 70], hip: [94, 118], leadElbow: [114, 94], leadHand: [122, 66], rearElbow: [92, 96], rearHand: [106, 70], leadKnee: [116, 152], leadFoot: [128, GROUND_Y], rearKnee: [80, 150], rearFoot: [68, GROUND_Y] },
    trail: 'M112 50 L94 54',
  },
  BLK: {
    limb: 'body', durationMs: DEF_MS,
    pose: { head: [110, 54], leadElbow: [124, 86], leadHand: [126, 52], rearElbow: [114, 88], rearHand: [119, 55] },
  },
  // -------------------------------------------------------------------- chutes
  K1: {
    limb: 'rearLeg', durationMs: KICK_MS,
    pose: { head: [104, 52], neck: [104, 69], hip: [108, 120], rearKnee: [136, 150], rearFoot: [172, 168], rearElbow: [86, 104], rearHand: [80, 120], leadKnee: [122, 152], leadFoot: [128, GROUND_Y] },
    trail: 'M80 182 Q130 186 172 168',
  },
  K2: {
    limb: 'rearLeg', durationMs: KICK_MS,
    pose: { head: [100, 54], neck: [102, 70], hip: [110, 120], rearKnee: [142, 126], rearFoot: [180, 110], rearElbow: [84, 104], rearHand: [78, 122], leadKnee: [122, 152], leadFoot: [126, GROUND_Y] },
    trail: 'M80 180 Q140 160 180 110',
  },
  K3: {
    limb: 'rearLeg', durationMs: KICK_MS + 80,
    pose: { head: [92, 62], neck: [96, 77], hip: [110, 122], rearKnee: [140, 104], rearFoot: [176, 62], rearElbow: [82, 108], rearHand: [74, 128], leadKnee: [122, 154], leadFoot: [126, GROUND_Y] },
    trail: 'M80 180 Q150 140 176 62',
  },
  T1: {
    limb: 'leadLeg', durationMs: KICK_MS,
    pose: { head: [98, 52], neck: [100, 69], hip: [102, 120], leadKnee: [138, 120], leadFoot: [172, 122], rearKnee: [90, 152], rearFoot: [76, GROUND_Y] },
    trail: 'M126 150 L172 122',
  },
  // ---------------------------------------------------------- joelho/cotovelo
  KN1: {
    limb: 'rearLeg', durationMs: KICK_MS - 80, hit: 'rearKnee',
    pose: { head: [120, 56], neck: [114, 72], hip: [106, 120], rearKnee: [142, 108], rearFoot: [122, 144], leadElbow: [146, 80], leadHand: [158, 92], rearElbow: [136, 84], rearHand: [152, 96] },
    trail: 'M90 160 Q130 140 142 108',
  },
  EL1: {
    limb: 'rearArm', durationMs: PUNCH_MS, hit: 'rearElbow',
    pose: { head: [121, 53], neck: [115, 70], hip: [104, 118], rearElbow: [154, 64], rearHand: [128, 60], rearFoot: [76, GROUND_Y - 4] },
    trail: 'M112 86 C132 50, 166 52, 156 64',
  },
  // ------------------------------------------------------ variações de golpes
  '4B': {
    limb: 'rearArm', durationMs: PUNCH_MS,
    pose: { ...LOW, head: [122, 64], rearElbow: [140, 102], rearHand: [156, 94], rearFoot: [76, GROUND_Y - 4] },
    trail: 'M110 122 C130 92, 168 88, 158 96',
  },
  '5B': {
    limb: 'leadArm', durationMs: PUNCH_MS,
    pose: { ...LOW, leadElbow: [132, 114], leadHand: [146, 96] },
    trail: 'M126 132 Q148 120 146 98',
  },
  OH: {
    limb: 'rearArm', durationMs: PUNCH_MS + 60,
    pose: { head: [124, 58], neck: [116, 74], hip: [104, 120], rearElbow: [136, 46], rearHand: [162, 62], leadHand: [126, 76], rearFoot: [76, GROUND_Y - 4] },
    trail: 'M104 72 C120 26, 160 30, 164 60',
  },
  BO: {
    limb: 'leadArm', durationMs: PUNCH_MS + 120,
    pose: { head: [114, 52], leadElbow: [120, 112], leadHand: [150, 58] },
    trail: 'M98 122 C100 152, 160 124, 152 60',
  },
  GZ: {
    limb: 'leadArm', durationMs: KICK_MS,
    pose: { head: [118, 50], leadElbow: [148, 70], leadHand: [162, 56], leadFoot: [138, GROUND_Y - 8], rearFoot: [80, GROUND_Y - 10] },
    shift: [16, -8],
    trail: 'M70 172 Q110 138 152 168',
  },
  SM: {
    limb: 'rearArm', durationMs: KICK_MS,
    pose: { head: [128, 50], neck: [120, 68], hip: [106, 116], rearElbow: [150, 66], rearHand: [176, 62], rearKnee: [80, 140], rearFoot: [58, 160], leadKnee: [124, 148], leadFoot: [134, GROUND_Y - 10] },
    shift: [12, -8],
    trail: 'M60 166 Q110 120 174 62',
  },
  CH: {
    limb: 'leadArm', durationMs: PUNCH_MS + 120,
    pose: { head: [114, 52], neck: [110, 70], hip: [104, 118], leadElbow: [146, 70], leadHand: [160, 54], rearKnee: [100, 152], rearFoot: [98, GROUND_Y] },
    trail: 'M72 192 A30 8 0 0 0 132 192',
  },
  // ------------------------------------------------------------- defesas
  PR: {
    limb: 'rearArm', durationMs: DEF_MS - 200,
    pose: { rearElbow: [124, 88], rearHand: [144, 80] },
    trail: 'M126 70 Q142 70 144 82',
  },
  DK: {
    limb: 'body', durationMs: DEF_MS,
    pose: { head: [112, 82], neck: [108, 98], hip: [100, 140], leadKnee: [126, 164], rearKnee: [84, 164], leadElbow: [124, 124], leadHand: [132, 98], rearElbow: [106, 126], rearHand: [118, 102] },
    trail: 'M112 50 L112 80',
  },
  SR: {
    limb: 'body', durationMs: DEF_MS,
    pose: { head: [104, 56], neck: [104, 71], leadElbow: [116, 98], leadHand: [124, 108], rearElbow: [100, 92], rearHand: [114, 62] },
    trail: 'M132 74 Q120 60 106 66',
  },
  CL: {
    limb: 'body', durationMs: DEF_MS + 80,
    pose: { head: [120, 54], neck: [114, 70], hip: [104, 118], leadElbow: [146, 78], leadHand: [164, 66], rearElbow: [134, 82], rearHand: [160, 72] },
  },
  // ------------------------------------------------- movimentação de pernas
  STF: { limb: 'legs', durationMs: DEF_MS, pose: { leadKnee: [130, 150], leadFoot: [146, GROUND_Y - 4] }, shift: [16, 0], trail: 'M74 194 L150 194' },
  STB: { limb: 'legs', durationMs: DEF_MS, pose: { rearKnee: [80, 150], rearFoot: [62, GROUND_Y - 4] }, shift: [-16, 0], trail: 'M140 194 L66 194' },
  PV: {
    limb: 'legs', durationMs: DEF_MS + 80,
    pose: { head: [118, 50], neck: [112, 68], hip: [106, 118], rearKnee: [100, 152], rearFoot: [98, GROUND_Y] },
    trail: 'M108 192 A24 7 0 1 1 156 192',
  },
  SS: { limb: 'legs', durationMs: DEF_MS, pose: { leadFoot: [132, GROUND_Y - 8], rearFoot: [72, GROUND_Y - 8] }, shift: [-10, -3], trail: 'M126 194 Q104 184 82 194' },
  SW: {
    limb: 'legs', durationMs: DEF_MS + 80,
    pose: { leadKnee: [94, 150], leadFoot: [80, GROUND_Y], rearKnee: [116, 150], rearFoot: [126, GROUND_Y] },
    trail: 'M78 192 Q102 174 128 192',
  },
  PD: { limb: 'legs', durationMs: DEF_MS, pose: { leadFoot: [134, GROUND_Y - 6], rearFoot: [74, GROUND_Y - 6] }, shift: [18, 0], trail: 'M76 194 L150 194' },
  CR: { limb: 'legs', durationMs: DEF_MS, pose: { leadKnee: [128, 150], leadFoot: [142, GROUND_Y] }, shift: [12, 0], trail: 'M70 196 L150 178' },
};

/** Onde desenhar o impacto: o ponto declarado ou a extremidade do segmento que golpeia. */
export function impactPoint(motion: StrikeMotion | undefined, pose: Pose): Pt | undefined {
  if (!motion || motion.limb === 'body' || motion.limb === 'legs') return undefined;
  if (motion.hit) return pose[motion.hit];
  return { leadArm: pose.leadHand, rearArm: pose.rearHand, leadLeg: pose.leadFoot, rearLeg: pose.rearFoot }[motion.limb];
}

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
export const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export function blend(a: Pose, b: Partial<Pose>, t: number): Pose {
  const out = { ...a };
  for (const k of Object.keys(b) as (keyof Pose)[]) out[k] = lerp(a[k], b[k]!, t);
  return out;
}

/**
 * Quanto da pose-alvo aplicar no instante `p` (0..1 da duração do golpe):
 * ataque rápido até 35%, segura até 55% (impacto), volta para a guarda até 100%.
 */
export function strikeAmount(p: number): number {
  if (p <= 0 || p >= 1) return 0;
  if (p < 0.35) return easeOutCubic(p / 0.35);
  if (p < 0.55) return 1;
  return 1 - easeInOutQuad((p - 0.55) / 0.45);
}

export function motionOf(code?: string): StrikeMotion | undefined {
  return code ? MOTIONS[code] ?? (STRIKES[code] ? MOTIONS['1'] : undefined) : undefined;
}

/** Pose no instante `p` do golpe `code` (sem golpe → guarda), a partir da guarda escolhida. */
export function poseAt(code: string | undefined, p: number, stance: Stance = 'orthodox'): { pose: Pose; amount: number; motion?: StrikeMotion } {
  const base = GUARDS[stance];
  const motion = motionOf(code);
  if (!motion) return { pose: base, amount: 0 };
  const amount = strikeAmount(p);
  let pose = blend(base, motion.pose, amount);
  if (motion.shift) {
    const [dx, dy] = motion.shift;
    const out = { ...pose };
    for (const k of Object.keys(out) as (keyof Pose)[]) out[k] = [out[k][0] + dx * amount, out[k][1] + dy * amount];
    pose = out;
  }
  return { pose, amount, motion };
}
