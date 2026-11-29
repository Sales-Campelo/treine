/**
 * Esqueleto vetorial do lutador (vista lateral, olhando para a direita, guarda ortodoxa:
 * braço/perna da BASE = lado da frente; braço/perna de TRÁS = lado de trás, desenhado mais apagado).
 *
 * Cada golpe é uma pose-alvo; a animação vai da guarda até a pose e volta (keyframes interpolados).
 * Funções puras (sem React) → testáveis e reutilizáveis em qualquer renderizador (SVG, Skia, Lottie export).
 * Sistema de coordenadas: viewBox 200×200, chão em y = 186.
 */
import { STRIKES } from '../../core/catalog/martial/strikes';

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
export type Limb = 'leadArm' | 'rearArm' | 'leadLeg' | 'rearLeg' | 'body';

export interface StrikeMotion {
  pose: Partial<Pose>;
  /** Segmento que executa o golpe (desenhado em laranja). */
  limb: Limb;
  /** Rastro do movimento (path SVG) — mostra a trajetória: reta, arco do cruzado, subida do upper, "U" do pêndulo. */
  trail?: string;
  durationMs: number;
  /** Ponto de impacto (padrão: mão/pé do segmento). */
  hit?: keyof Pose;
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
};

/** Onde desenhar o impacto: o ponto declarado ou a extremidade do segmento que golpeia. */
export function impactPoint(motion: StrikeMotion | undefined, pose: Pose): Pt | undefined {
  if (!motion || motion.limb === 'body') return undefined;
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

/** Pose no instante `p` do golpe `code` (sem golpe → guarda). */
export function poseAt(code: string | undefined, p: number): { pose: Pose; amount: number; motion?: StrikeMotion } {
  const motion = motionOf(code);
  if (!motion) return { pose: GUARD, amount: 0 };
  const amount = strikeAmount(p);
  return { pose: blend(GUARD, motion.pose, amount), amount, motion };
}
