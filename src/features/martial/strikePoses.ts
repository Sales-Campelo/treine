/**
 * Esqueleto vetorial do lutador (vista lateral, olhando para a direita, guarda ortodoxa:
 * braço/perna da BASE = lado da frente; braço/perna de TRÁS = lado de trás, desenhado mais apagado).
 *
 * Cada golpe é uma pose-alvo; a animação vai da guarda até a pose e volta:
 *  - carga curta (a mão/pé recua um pouco) → ataque → impacto → retorno com leve passe elástico;
 *  - golpes circulares (cruzados, uppercuts, chutes circulares) levam a extremidade por uma curva de
 *    Bézier quadrática (`arc`) e o cotovelo/joelho é resolvido por IK de 2 ossos (o membro não atravessa
 *    o tronco);
 *  - `twist` = torção de ombros/quadril (transferência de peso) usada pelo desenho.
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
  /** Golpe circular: ponto de controle (Bézier quadrática) da trajetória da mão/pé. */
  arc?: Pt;
  /** Torção de ombros/quadril no impacto (−1..1). Padrão: 1 golpes de trás, 0,5 da frente, 0 defesa/pernas. */
  twist?: number;
  /**
   * Foreshortening: escala de perspectiva da luva que golpeia no pico da extensão (1.18–1.28).
   * Retos 1.28, cruzados 1.22, uppercuts 1.18; sem valor, 1.2 em socos.
   */
  foreshorten?: number;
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
  '1': { limb: 'leadArm', foreshorten: 1.28, durationMs: PUNCH_MS, twist: 0.35, pose: { head: [115, 51], leadElbow: [152, 66], leadHand: [176, 64] }, trail: 'M136 68 L172 64' },
  '2': {
    limb: 'rearArm', foreshorten: 1.28, durationMs: PUNCH_MS,
    pose: { head: [121, 52], neck: [115, 69], hip: [104, 118], rearElbow: [148, 68], rearHand: [176, 64], leadHand: [128, 60], rearKnee: [92, 152], rearFoot: [76, GROUND_Y - 4] },
    trail: 'M122 74 L172 64',
  },
  // ------------------------------------------------------------------ cruzados
  '3': {
    limb: 'leadArm', foreshorten: 1.22, durationMs: PUNCH_MS, arc: [150, 36],
    pose: { head: [116, 52], neck: [112, 70], leadElbow: [146, 70], leadHand: [160, 54] },
    trail: 'M120 86 C134 42, 172 40, 162 56',
  },
  '4': {
    limb: 'rearArm', foreshorten: 1.22, durationMs: PUNCH_MS, arc: [146, 32],
    pose: { head: [122, 53], neck: [116, 70], hip: [104, 118], rearElbow: [146, 68], rearHand: [162, 54], rearKnee: [92, 152], rearFoot: [76, GROUND_Y - 4] },
    trail: 'M110 90 C128 40, 172 38, 164 56',
  },
  // ----------------------------------------------------------------- uppercuts
  '5': {
    limb: 'leadArm', foreshorten: 1.18, durationMs: PUNCH_MS, arc: [150, 104],
    pose: { head: [117, 56], neck: [112, 74], hip: [100, 122], leadElbow: [134, 104], leadHand: [146, 60], leadKnee: [124, 154] },
    trail: 'M128 124 Q150 108 147 62',
  },
  '6': {
    limb: 'rearArm', foreshorten: 1.18, durationMs: PUNCH_MS, arc: [140, 108],
    pose: { head: [121, 56], neck: [115, 74], hip: [103, 122], rearElbow: [130, 106], rearHand: [146, 60], rearKnee: [92, 154], rearFoot: [76, GROUND_Y - 4] },
    trail: 'M114 126 Q148 112 147 62',
  },
  // ----------------------------------------------------------- golpes no corpo
  '1B': { limb: 'leadArm', foreshorten: 1.28, durationMs: PUNCH_MS, pose: { ...LOW, leadElbow: [150, 100], leadHand: [174, 100] }, trail: 'M136 96 L170 100' },
  '2B': { limb: 'rearArm', foreshorten: 1.28, durationMs: PUNCH_MS, pose: { ...LOW, head: [122, 63], rearElbow: [146, 102], rearHand: [174, 102], rearFoot: [76, GROUND_Y - 4] }, trail: 'M120 100 L170 102' },
  '3B': { limb: 'leadArm', foreshorten: 1.22, durationMs: PUNCH_MS, arc: [170, 78], pose: { ...LOW, leadElbow: [146, 102], leadHand: [162, 92] }, trail: 'M120 118 C136 88, 170 84, 162 94' },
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
    limb: 'rearLeg', durationMs: KICK_MS, arc: [118, 190],
    pose: { head: [104, 52], neck: [104, 69], hip: [108, 120], rearKnee: [136, 150], rearFoot: [172, 168], rearElbow: [86, 104], rearHand: [80, 120], leadKnee: [122, 152], leadFoot: [128, GROUND_Y] },
    trail: 'M80 182 Q130 186 172 168',
  },
  K2: {
    limb: 'rearLeg', durationMs: KICK_MS, arc: [140, 168],
    pose: { head: [100, 54], neck: [102, 70], hip: [110, 120], rearKnee: [142, 126], rearFoot: [180, 110], rearElbow: [84, 104], rearHand: [78, 122], leadKnee: [122, 152], leadFoot: [126, GROUND_Y] },
    trail: 'M80 180 Q140 160 180 110',
  },
  K3: {
    limb: 'rearLeg', durationMs: KICK_MS + 80, arc: [150, 140],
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
    limb: 'rearArm', foreshorten: 1.22, durationMs: PUNCH_MS, arc: [164, 76],
    pose: { ...LOW, head: [122, 64], rearElbow: [140, 102], rearHand: [156, 94], rearFoot: [76, GROUND_Y - 4] },
    trail: 'M110 122 C130 92, 168 88, 158 96',
  },
  '5B': {
    limb: 'leadArm', foreshorten: 1.18, durationMs: PUNCH_MS, arc: [142, 124],
    pose: { ...LOW, leadElbow: [132, 114], leadHand: [146, 96] },
    trail: 'M126 132 Q148 120 146 98',
  },
  OH: {
    limb: 'rearArm', foreshorten: 1.22, durationMs: PUNCH_MS + 60, arc: [136, 22],
    pose: { head: [124, 58], neck: [116, 74], hip: [104, 120], rearElbow: [136, 46], rearHand: [162, 62], leadHand: [126, 76], rearFoot: [76, GROUND_Y - 4] },
    trail: 'M104 72 C120 26, 160 30, 164 60',
  },
  BO: {
    limb: 'leadArm', foreshorten: 1.18, durationMs: PUNCH_MS + 120, arc: [118, 140],
    pose: { head: [114, 52], leadElbow: [120, 112], leadHand: [150, 58] },
    trail: 'M98 122 C100 152, 160 124, 152 60',
  },
  GZ: {
    limb: 'leadArm', foreshorten: 1.22, durationMs: KICK_MS,
    pose: { head: [118, 50], leadElbow: [148, 70], leadHand: [162, 56], leadFoot: [138, GROUND_Y - 8], rearFoot: [80, GROUND_Y - 10] },
    shift: [16, -8],
    trail: 'M70 172 Q110 138 152 168',
  },
  SM: {
    limb: 'rearArm', foreshorten: 1.28, durationMs: KICK_MS,
    pose: { head: [128, 50], neck: [120, 68], hip: [106, 116], rearElbow: [150, 66], rearHand: [176, 62], rearKnee: [80, 140], rearFoot: [58, 160], leadKnee: [124, 148], leadFoot: [134, GROUND_Y - 10] },
    shift: [12, -8],
    trail: 'M60 166 Q110 120 174 62',
  },
  CH: {
    limb: 'leadArm', foreshorten: 1.22, durationMs: PUNCH_MS + 120, arc: [154, 38],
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
const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
/** = `Easing.out(Easing.back(s))` do RN: extensão explosiva com leve passe além do alvo (~6,6% com s = 1,35). */
export const easeOutBack = (t: number, s = 1.35) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;
/** = `Easing.inOut(Easing.quad)` do RN: sai e chega suave. */
export const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2);

export function blend(a: Pose, b: Partial<Pose>, t: number): Pose {
  const out = { ...a };
  for (const k of Object.keys(b) as (keyof Pose)[]) out[k] = lerp(a[k], b[k]!, t);
  return out;
}

/** Ponto da Bézier quadrática a → (controle c) → b em t. */
export function bezier(a: Pt, c: Pt, b: Pt, t: number): Pt {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
}

/**
 * IK de 2 ossos: posição da articulação (cotovelo/joelho) entre `root` e `end` com ossos `lenA`/`lenB`.
 * `side` (+1/−1) escolhe para que lado o membro dobra. Fora de alcance, estica o membro.
 */
export function solveJoint(root: Pt, end: Pt, lenA: number, lenB: number, side: number): Pt {
  const dx = end[0] - root[0];
  const dy = end[1] - root[1];
  const d0 = Math.hypot(dx, dy) || 1e-6;
  const d = Math.min(Math.max(d0, Math.abs(lenA - lenB) + 1e-3), lenA + lenB - 1e-3);
  const ux = dx / d0;
  const uy = dy / d0;
  const a = (lenA * lenA - lenB * lenB + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, lenA * lenA - a * a));
  return [root[0] + ux * a - uy * h * side, root[1] + uy * a + ux * h * side];
}

/** Ombros (da base e de trás) a partir do pescoço; `twist` gira o ombro de trás para a frente. */
export function shoulderPoints(pose: Pose, twist = 0): { lead: Pt; rear: Pt } {
  return {
    lead: [pose.neck[0] + 3 - 1.5 * twist, pose.neck[1] + 4],
    rear: [pose.neck[0] - 3 + 6 * twist, pose.neck[1] + 5 - 1 * twist],
  };
}

/** Quadril de cada perna (a base um pouco à frente). */
export function hipPoints(pose: Pose): { lead: Pt; rear: Pt } {
  return { lead: [pose.hip[0] + 3, pose.hip[1]], rear: [pose.hip[0] - 3, pose.hip[1]] };
}

type Chain = { root: (p: Pose) => Pt; joint: keyof Pose; end: keyof Pose };
const CHAINS: Partial<Record<Limb, Chain>> = {
  leadArm: { root: (p) => shoulderPoints(p).lead, joint: 'leadElbow', end: 'leadHand' },
  rearArm: { root: (p) => shoulderPoints(p).rear, joint: 'rearElbow', end: 'rearHand' },
  leadLeg: { root: (p) => hipPoints(p).lead, joint: 'leadKnee', end: 'leadFoot' },
  rearLeg: { root: (p) => hipPoints(p).rear, joint: 'rearKnee', end: 'rearFoot' },
};

const LOAD_END = 0.12;
const ATTACK_END = 0.35;
const HOLD_END = 0.55;
/** Recuo da carga (fração da pose-alvo, para trás). */
const LOAD_DEPTH = 0.12;
/** Passe elástico além da guarda no fim do retorno. */
const SETTLE_DEPTH = 0.05;

/**
 * Quanto da pose-alvo aplicar no instante `p` (0..1 da duração do golpe):
 * carga (recua um pouco) até 12%, ataque explosivo `out(back(1.35))` até 35% (passa ~6% do alvo e
 * assenta), segura até 55% (impacto) e volta para a guarda até 100% em `inOut(quad)`, com um leve
 * passe elástico antes de assentar.
 */
export function strikeAmount(p: number): number {
  if (p <= 0 || p >= 1) return 0;
  if (p < LOAD_END) return -LOAD_DEPTH * Math.sin((Math.PI * p) / LOAD_END);
  if (p < ATTACK_END) return easeOutBack((p - LOAD_END) / (ATTACK_END - LOAD_END));
  if (p < HOLD_END) return 1;
  const r = (p - HOLD_END) / (1 - HOLD_END);
  const main = 1 - easeInOutQuad(Math.min(1, r / 0.8));
  const settle = r > 0.6 ? -SETTLE_DEPTH * Math.sin((Math.PI * (r - 0.6)) / 0.4) : 0;
  return main + settle;
}

export function motionOf(code?: string): StrikeMotion | undefined {
  return code ? MOTIONS[code] ?? (STRIKES[code] ? MOTIONS['1'] : undefined) : undefined;
}

/** Torção padrão do golpe (−1..1). */
export function motionTwist(motion: StrikeMotion): number {
  if (motion.twist != null) return motion.twist;
  if (motion.limb === 'rearArm' || motion.limb === 'rearLeg') return 1;
  if (motion.limb === 'leadArm' || motion.limb === 'leadLeg') return 0.5;
  return 0;
}

/** Sinal do lado em que a articulação dobra (produto vetorial raiz→fim × raiz→articulação). */
const bendSide = (root: Pt, joint: Pt, end: Pt) =>
  Math.sign((end[0] - root[0]) * (joint[1] - root[1]) - (end[1] - root[1]) * (joint[0] - root[0])) || 1;

/** Golpe circular: extremidade pela Bézier e articulação por IK (comprimentos interpolados). */
function applyArc(base: Pose, target: Pose, pose: Pose, motion: StrikeMotion, t: number): Pose {
  const chain = CHAINS[motion.limb];
  if (!chain || !motion.arc) return pose;
  const end = bezier(base[chain.end], motion.arc, target[chain.end], t);
  const rb = chain.root(base);
  const rt = chain.root(target);
  const lenA = lerp([dist(rb, base[chain.joint]), 0], [dist(rt, target[chain.joint]), 0], t)[0];
  const lenB = lerp([dist(base[chain.joint], base[chain.end]), 0], [dist(target[chain.joint], target[chain.end]), 0], t)[0];
  const side = bendSide(rt, target[chain.joint], target[chain.end]);
  const joint = solveJoint(chain.root(pose), end, lenA, lenB, side);
  return { ...pose, [chain.end]: end, [chain.joint]: joint };
}

/** Pose no instante `p` do golpe `code` (sem golpe → guarda), a partir da guarda escolhida. */
export function poseAt(code: string | undefined, p: number, stance: Stance = 'orthodox'): { pose: Pose; amount: number; motion?: StrikeMotion; twist: number } {
  const base = GUARDS[stance];
  const motion = motionOf(code);
  if (!motion) return { pose: base, amount: 0, twist: 0 };
  const amount = strikeAmount(p);
  let pose = blend(base, motion.pose, amount);
  // Arco só durante o trajeto (na carga e no passe elástico é linear; no pico é a pose-alvo exata).
  if (motion.arc && amount > 0 && amount < 1) pose = applyArc(base, blend(base, motion.pose, 1), pose, motion, amount);
  if (motion.shift) {
    const [dx, dy] = motion.shift;
    const out = { ...pose };
    for (const k of Object.keys(out) as (keyof Pose)[]) out[k] = [out[k][0] + dx * amount, out[k][1] + dy * amount];
    pose = out;
  }
  return { pose, amount, motion, twist: motionTwist(motion) * amount };
}

/** Janela do pico de aceleração em que o rastro de velocidade aparece. */
export const GHOST_WINDOW: readonly [number, number] = [0.15, 0.4];

/**
 * Poses anteriores (p−0,05 e p−0,10, mais recente primeiro) para desenhar as cópias fantasma da
 * luva/pé no pico de aceleração. Vazio fora da janela ou em golpes sem extremidade de impacto.
 */
export function ghostPoses(code: string | undefined, p: number, stance: Stance = 'orthodox'): Pose[] {
  const motion = motionOf(code);
  if (!motion || p < GHOST_WINDOW[0] || p > GHOST_WINDOW[1]) return [];
  if (!impactPoint(motion, GUARDS[stance])) return [];
  return [0.05, 0.1].map((d) => poseAt(code, p - d, stance).pose);
}

/** Rastro de velocidade: 2 posições anteriores da luva/pé (p−0,05 e p−0,10) no pico de aceleração. */
export function motionGhosts(code: string | undefined, p: number, stance: Stance = 'orthodox'): Pt[] {
  const motion = motionOf(code);
  return ghostPoses(code, p, stance).map((q) => impactPoint(motion, q)).filter((q): q is Pt => !!q);
}

/**
 * Escala de perspectiva (foreshortening) da luva `side` no instante: 1 na guarda e no braço que não
 * golpeia (ou em cotovelada, cujo impacto é a articulação); cresce até `foreshorten` no pico.
 */
export function gloveScale(motion: StrikeMotion | undefined, side: 'lead' | 'rear', amount: number): number {
  if (!motion || motion.limb !== (side === 'lead' ? 'leadArm' : 'rearArm') || motion.hit) return 1;
  const peak = motion.foreshorten ?? 1.2;
  return 1 + (peak - 1) * Math.min(1, Math.max(0, amount));
}

/** Janela do swoosh (arco de trajetória): do fim da carga ao fim da sustentação. */
export const SWING_WINDOW: readonly [number, number] = [LOAD_END, HOLD_END];

/**
 * Motion trail: pontos (`samples`) percorridos pela extremidade que golpeia, da posição de guarda
 * (fim da carga) até o instante `p` (no máximo até o impacto). Segue o arco/IK real porque vem de
 * `poseAt`. Vazio fora da janela, em defesas/footwork e em cotoveladas/joelhadas.
 */
export function swingPath(code: string | undefined, p: number, stance: Stance = 'orthodox', samples = 8): Pt[] {
  const motion = motionOf(code);
  if (!motion || motion.hit || p < SWING_WINDOW[0] || p > SWING_WINDOW[1]) return [];
  if (!impactPoint(motion, GUARDS[stance])) return [];
  const end = Math.min(p, ATTACK_END);
  if (end - LOAD_END < 0.01) return [];
  return Array.from({ length: samples }, (_, i) => {
    const t = LOAD_END + ((end - LOAD_END) * i) / (samples - 1);
    return impactPoint(motion, poseAt(code, t, stance).pose)!;
  });
}

/** Opacidade do swoosh: cheio durante o ataque, apaga ao longo da sustentação. */
export function swingFade(p: number): number {
  if (p < SWING_WINDOW[0] || p > SWING_WINDOW[1]) return 0;
  if (p <= ATTACK_END) return 1;
  return 1 - (p - ATTACK_END) / (HOLD_END - ATTACK_END);
}

/** Intensidade do impacto (0..1): acende de 0,30 a 0,35, segura na sustentação até 0,55 e apaga até 0,62. */
export function impactIntensity(p: number): number {
  if (p <= 0.3 || p >= 0.62) return 0;
  if (p < ATTACK_END) return (p - 0.3) / (ATTACK_END - 0.3);
  if (p <= HOLD_END) return 1;
  return 1 - (p - HOLD_END) / (0.62 - HOLD_END);
}

/** Ângulo (rad, atan2 no viewBox) da direção do golpe no ponto de impacto: antebraço→luva, canela→pé. */
export function impactAngle(motion: StrikeMotion | undefined, pose: Pose): number {
  if (!motion) return -Math.PI / 2;
  const chain = CHAINS[motion.limb];
  if (!chain) return -Math.PI / 2;
  const [from, to] = motion.hit === chain.joint ? [chain.root(pose), pose[chain.joint]] : [pose[chain.joint], pose[chain.end]];
  return Math.atan2(to[1] - from[1], to[0] - from[0]);
}

/** Respiração/ginga da guarda parada: ~2 px de pico a pico, período ~1,8 s. */
export const IDLE_PERIOD_MS = 1800;
export const IDLE_BOB_PX = 1;
export function idleOffset(tMs: number): { dy: number; sway: number } {
  const w = (2 * Math.PI * tMs) / IDLE_PERIOD_MS;
  return { dy: IDLE_BOB_PX * Math.sin(w), sway: 0.6 * IDLE_BOB_PX * Math.sin(w / 2) };
}
