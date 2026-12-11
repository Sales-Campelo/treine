/**
 * Demonstração vetorial dos exercícios de calistenia que não têm foto: o mesmo boneco do lutador
 * (`Fighter`, sem luvas) animado por PADRÃO de movimento (flexão, barra, agachamento…).
 *
 * Cada padrão é uma sequência de keyframes descritos por ÂNGULOS de articulação (cinemática direta):
 * os comprimentos dos segmentos nunca mudam, nem nas poses intermediárias. Convenção dos ângulos
 * (graus, direção absoluta do segmento no viewBox): 0 = para baixo, 90 = para a frente (+x),
 * 180 = para cima, −90 = para trás. A âncora fixa um ponto (pé no chão, mão na barra) para o corpo
 * não "deslizar" entre keyframes. Mesmo sistema do lutador: viewBox 200×200, chão em y = 186.
 *
 * Funções puras (sem React), testadas em `__tests__/bodyMotions.test.ts`.
 */
import type { Pose, Pt } from '../martial/strikePoses';

const GROUND_Y = 186;

/** Comprimentos dos segmentos (mesmas proporções da guarda do lutador). */
export const SEG = { torso: 50, head: 18, upper: 26, fore: 26, thigh: 38, shin: 37 } as const;

/** Onde fica o ponto `joint`: em `y` explícito, ou apoiado no chão (o ponto mais baixo do corpo em y = 186 − lift). */
export type Anchor = { joint: keyof Pose; x: number; y?: number; lift?: number };
/** Para que lado o peito aponta (o tronco desenha o peitoral desse lado). */
export type Chest = 'fwd' | 'up' | 'down';

export interface BodyKey {
  /** Direção quadril → pescoço. */
  torso: number;
  /** Direção pescoço → cabeça (padrão: a do tronco). */
  head?: number;
  /** [braço, antebraço] da frente e de trás. */
  lArm: readonly [number, number];
  rArm: readonly [number, number];
  /** [coxa, canela] da frente e de trás. */
  lLeg: readonly [number, number];
  rLeg: readonly [number, number];
  at: Anchor;
  chest?: Chest;
}

/** Aparelho desenhado atrás do boneco. Coordenadas no viewBox. */
export type Prop =
  | { kind: 'bar'; at: Pt } // barra alta (corte da barra + suporte)
  | { kind: 'lowBar'; at: Pt } // barra baixa (australiana)
  | { kind: 'rings'; at: Pt }
  | { kind: 'parallels'; y: number; x0: number; x1: number }
  | { kind: 'bench'; x0: number; x1: number; top: number }
  | { kind: 'wall'; x: number };

export type BodyPatternId =
  | 'jumpingJack' | 'highKnees' | 'buttKicks' | 'jump' | 'jumpRope' | 'burpee'
  | 'hinge' | 'hingeSingle' | 'torsoRotation' | 'bridge'
  | 'plankHold' | 'plankTap' | 'elbowPress' | 'birdDog' | 'pushup' | 'pikePushup' | 'handstand' | 'frogstand'
  | 'benchDip' | 'dip' | 'row' | 'hang' | 'pullup' | 'lever' | 'hangingKnee' | 'lSit'
  | 'floorLever' | 'legRaise' | 'crunch' | 'hollow'
  | 'squat' | 'wallSit' | 'lunge' | 'stepUp' | 'pistol';

export interface BodyPattern {
  keys: BodyKey[];
  /** Duração de um ciclo completo (volta ao 1º keyframe). */
  durationMs: number;
  /** Isometria: oscila pouco e devagar (respiração), sem "repetições". */
  hold?: boolean;
  prop?: Prop;
}

// ------------------------------------------------------------------ cinemática
const rad = (d: number) => (d * Math.PI) / 180;
const dir = (a: number): Pt => [Math.sin(rad(a)), Math.cos(rad(a))];
const add = (p: Pt, v: Pt, k = 1): Pt => [p[0] + v[0] * k, p[1] + v[1] * k];
const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;

/** Folga até o chão de cada ponto (espessura do desenho): cabeça, mão, pé, joelho, quadril… */
const CONTACT: Record<keyof Pose, number> = {
  head: 12, neck: 5, hip: 11, leadElbow: 4, rearElbow: 4, leadHand: 4, rearHand: 4, leadKnee: 5, rearKnee: 5, leadFoot: 3, rearFoot: 3,
};

/** Pose relativa (quadril na origem) a partir dos ângulos. Ombros/quadris com os mesmos offsets do lutador. */
function forward(k: Omit<BodyKey, 'at'>): Pose {
  const hip: Pt = [0, 0];
  const neck = add(hip, dir(k.torso), SEG.torso);
  const head = add(neck, dir(k.head ?? k.torso), SEG.head);
  const sl: Pt = [neck[0] + 3, neck[1] + 4];
  const sr: Pt = [neck[0] - 3, neck[1] + 5];
  const hl: Pt = [hip[0] + 3, hip[1]];
  const hr: Pt = [hip[0] - 3, hip[1]];
  const leadElbow = add(sl, dir(k.lArm[0]), SEG.upper);
  const rearElbow = add(sr, dir(k.rArm[0]), SEG.upper);
  const leadKnee = add(hl, dir(k.lLeg[0]), SEG.thigh);
  const rearKnee = add(hr, dir(k.rLeg[0]), SEG.thigh);
  return {
    head, neck, hip,
    leadElbow, leadHand: add(leadElbow, dir(k.lArm[1]), SEG.fore),
    rearElbow, rearHand: add(rearElbow, dir(k.rArm[1]), SEG.fore),
    leadKnee, leadFoot: add(leadKnee, dir(k.lLeg[1]), SEG.shin),
    rearKnee, rearFoot: add(rearKnee, dir(k.rLeg[1]), SEG.shin),
  };
}

/** Deslocamento que leva a pose relativa à âncora. */
function offsetFor(rel: Pose, at: Anchor): Pt {
  const p = rel[at.joint];
  const dx = at.x - p[0];
  if (at.y != null) return [dx, at.y - p[1]];
  const lowest = Math.max(...(Object.keys(rel) as (keyof Pose)[]).map((j) => rel[j][1] + CONTACT[j]));
  return [dx, GROUND_Y - (at.lift ?? 0) - lowest];
}

const shift = (rel: Pose, o: Pt): Pose =>
  Object.fromEntries((Object.keys(rel) as (keyof Pose)[]).map((j) => [j, [rel[j][0] + o[0], rel[j][1] + o[1]] as Pt])) as unknown as Pose;

/** Pose absoluta de um keyframe. */
export function keyPose(k: BodyKey): Pose {
  const rel = forward(k);
  return shift(rel, offsetFor(rel, k.at));
}

const lerpPair = (a: readonly [number, number], b: readonly [number, number], t: number): [number, number] => [lerpN(a[0], b[0], t), lerpN(a[1], b[1], t)];

/** Entre dois keyframes: interpola os ÂNGULOS (comprimentos preservados) e o deslocamento da âncora. */
export function blendKeys(a: BodyKey, b: BodyKey, t: number): Pose {
  const k = {
    torso: lerpN(a.torso, b.torso, t),
    head: lerpN(a.head ?? a.torso, b.head ?? b.torso, t),
    lArm: lerpPair(a.lArm, b.lArm, t),
    rArm: lerpPair(a.rArm, b.rArm, t),
    lLeg: lerpPair(a.lLeg, b.lLeg, t),
    rLeg: lerpPair(a.rLeg, b.rLeg, t),
  };
  const oa = offsetFor(forward(a), a.at);
  const ob = offsetFor(forward(b), b.at);
  const rel = forward(k);
  const dx = lerpN(oa[0], ob[0], t);
  // Os dois apoiados no chão: a pose intermediária também se apoia (nunca atravessa o chão).
  if (a.at.y == null && b.at.y == null) {
    const lift = lerpN(a.at.lift ?? 0, b.at.lift ?? 0, t);
    return shift(rel, [dx, offsetFor(rel, { joint: 'hip', x: 0, lift })[1]]);
  }
  return shift(rel, [dx, lerpN(oa[1], ob[1], t)]);
}

const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2);

/**
 * Pose do padrão na fase `phase` (0..1 do ciclo): percorre os keyframes e volta ao primeiro,
 * cada trecho com a mesma duração e `inOut(quad)` (sai e chega suave, como um movimento controlado).
 */
export function bodyPoseAt(pattern: BodyPattern, phase: number): { pose: Pose; chest: Chest } {
  const keys = pattern.keys;
  const n = keys.length;
  const x = (((phase % 1) + 1) % 1) * n;
  const i = Math.min(n - 1, Math.floor(x));
  const a = keys[i];
  const b = keys[(i + 1) % n];
  return { pose: blendKeys(a, b, easeInOutQuad(x - i)), chest: a.chest ?? 'fwd' };
}

// ------------------------------------------------------------------ padrões
const K = (torso: number, lArm: [number, number], rArm: [number, number], lLeg: [number, number], rLeg: [number, number], at: Anchor, head?: number, chest?: Chest): BodyKey =>
  ({ torso, lArm, rArm, lLeg, rLeg, at, head, chest });
/** Apoiado no chão, com `joint` em x. */
const G = (x: number, joint: keyof Pose = 'hip', lift = 0): Anchor => ({ joint, x, lift });
/** `joint` preso em (x, y) — mão na barra, pé no banco. */
const AT = (joint: keyof Pose, x: number, y: number): Anchor => ({ joint, x, y });

const ARMS_DOWN: [[number, number], [number, number]] = [[4, 6], [-4, -2]];
const LEGS_STAND: [[number, number], [number, number]] = [[3, -2], [-5, -3]];
const stand = (at: Anchor = G(100)) => K(180, ARMS_DOWN[0], ARMS_DOWN[1], LEGS_STAND[0], LEGS_STAND[1], at);

// Prancha alta: corpo reto, mãos sob os ombros, pés atrás. Âncora na mão de trás (a da frente pode sair do chão).
const PLANK = (x = 148) => K(117, [0, 0], [2, 2], [-63, -63], [-65, -65], G(x, 'rearHand'), 122, 'down');
// Pendurado na barra, joelhos dobrados (cabe no quadro): mãos na barra em (104, 40).
const BAR: Pt = [104, 40];
const HANG = K(180, [178, 178], [176, 176], [12, -78], [8, -82], AT('leadHand', BAR[0], BAR[1]));

export const BODY_PATTERNS: Record<BodyPatternId, BodyPattern> = {
  // ---------------------------------------------------------- cardio / mobilidade
  jumpingJack: {
    durationMs: 900,
    keys: [stand(), K(180, [150, 160], [146, 156], [16, 10], [-16, -10], G(100, 'hip', 6))],
  },
  highKnees: {
    durationMs: 700,
    keys: [
      K(182, [-40, 40], [40, 140], [95, 0], [-3, -5], G(100, 'hip', 2)),
      K(182, [40, 140], [-40, 40], [-3, -5], [95, 0], G(100, 'hip', 2)),
    ],
  },
  buttKicks: {
    durationMs: 700,
    keys: [
      K(178, [-40, 40], [40, 140], [-15, -160], [-3, -5], G(100, 'hip', 2)),
      K(178, [40, 140], [-40, 40], [-3, -5], [-15, -160], G(100, 'hip', 2)),
    ],
  },
  jump: {
    durationMs: 1100,
    keys: [
      K(150, [-60, -40], [-65, -45], [62, -25], [56, -30], G(100), 165),
      K(182, [150, 165], [146, 160], [4, -4], [-4, -6], G(100, 'hip', 12)),
    ],
  },
  jumpRope: {
    durationMs: 520,
    keys: [
      K(180, [14, 70], [8, 64], [6, -4], [2, -6], G(100)),
      K(180, [10, 60], [4, 54], [4, -10], [0, -12], G(100, 'hip', 7)),
    ],
  },
  burpee: {
    durationMs: 3000,
    keys: [
      stand(),
      K(112, [2, 2], [-2, -2], [80, -30], [75, -35], G(140, 'rearHand'), 118, 'down'),
      PLANK(140),
      K(112, [2, 2], [-2, -2], [80, -30], [75, -35], G(140, 'rearHand'), 118, 'down'),
      K(182, [150, 165], [146, 160], [4, -4], [-4, -6], G(100, 'hip', 10)),
    ],
  },
  hinge: {
    durationMs: 2200,
    keys: [stand(G(110, 'leadFoot')), K(95, [0, 0], [-2, -2], [12, 12], [8, 8], G(110, 'leadFoot'), 60)],
  },
  hingeSingle: {
    durationMs: 2400,
    keys: [stand(G(108, 'leadFoot')), K(98, [0, 0], [-2, -2], [8, 8], [-82, -82], G(108, 'leadFoot'), 70)],
  },
  torsoRotation: {
    durationMs: 1600,
    keys: [
      K(180, [90, 90], [-90, -90], LEGS_STAND[0], LEGS_STAND[1], G(100)),
      K(180, [-90, -90], [90, 90], LEGS_STAND[0], LEGS_STAND[1], G(100)),
    ],
  },
  bridge: {
    durationMs: 2600,
    keys: [
      K(-90, [-160, -20], [-165, -25], [150, 10], [145, 8], G(128, 'leadFoot'), -90, 'up'),
      K(-50, [-25, 75], [-28, 72], [40, 10], [36, 8], G(128, 'leadFoot'), -30, 'up'),
    ],
  },
  // --------------------------------------------------------- prancha / empurrar
  plankHold: { durationMs: 3000, hold: true, keys: [PLANK(), { ...PLANK(), torso: 116, lLeg: [-64, -64] }] },
  plankTap: { durationMs: 1400, keys: [PLANK(), { ...PLANK(), lArm: [-30, 160] }] },
  elbowPress: {
    durationMs: 2000,
    keys: [
      { ...PLANK(), at: G(40, 'leadFoot') },
      K(101, [0, 90], [2, 92], [-79, -79], [-80, -80], G(40, 'leadFoot'), 106, 'down'),
    ],
  },
  birdDog: {
    durationMs: 2200,
    keys: [
      K(111, [0, 0], [2, 2], [0, -90], [2, -88], G(96, 'hip'), 100, 'down'),
      K(111, [92, 92], [2, 2], [0, -90], [-92, -92], G(96, 'hip'), 100, 'down'),
    ],
  },
  pushup: {
    durationMs: 1700,
    keys: [
      { ...PLANK(), at: G(40, 'leadFoot') },
      K(96, [-135, 20], [-133, 22], [-84, -84], [-86, -86], G(40, 'leadFoot'), 100, 'down'),
    ],
  },
  pikePushup: {
    durationMs: 1900,
    keys: [
      K(47, [48, 48], [50, 50], [-16, -16], [-18, -18], G(146, 'leadHand'), 40, 'down'),
      K(35, [-60, 40], [-58, 42], [-20, -20], [-22, -22], G(146, 'leadHand'), 25, 'down'),
    ],
  },
  handstand: {
    durationMs: 3000, hold: true, prop: { kind: 'wall', x: 84 },
    keys: [
      K(-8, [-2, -2], [0, 0], [-170, -120], [-168, -118], G(118, 'leadHand'), -5),
      K(-6, [-2, -2], [0, 0], [-172, -124], [-170, -122], G(118, 'leadHand'), -4),
    ],
  },
  frogstand: {
    durationMs: 3000, hold: true,
    keys: [
      K(50, [-20, 5], [-18, 7], [32, -120], [28, -125], G(112, 'leadHand'), 60, 'down'),
      K(52, [-19, 6], [-17, 8], [33, -118], [29, -123], G(112, 'leadHand'), 62, 'down'),
    ],
  },
  // ------------------------------------------------------------ paralelas / banco
  benchDip: {
    durationMs: 1800, prop: { kind: 'bench', x0: 40, x1: 80, top: 142 },
    keys: [
      K(175, [-10, -10], [-12, -12], [88, 0], [84, 2], AT('rearHand', 70, 138), 178),
      K(170, [-105, 15], [-108, 12], [110, 33], [106, 35], AT('rearHand', 70, 138), 176),
    ],
  },
  dip: {
    durationMs: 1800, prop: { kind: 'parallels', y: 100, x0: 66, x1: 150 },
    keys: [
      K(180, [0, 0], [2, 2], [15, -70], [10, -75], AT('leadHand', 108, 96)),
      K(165, [-100, 10], [-98, 12], [20, -60], [15, -65], AT('leadHand', 108, 96), 168),
    ],
  },
  // ------------------------------------------------------------------- puxar
  row: {
    durationMs: 1800, prop: { kind: 'lowBar', at: [142, 67] },
    keys: [
      K(125, [178, 178], [176, 176], [-55, -55], [-57, -57], G(36, 'leadFoot'), 130, 'up'),
      K(140, [82, 174], [80, 172], [-40, -40], [-42, -42], G(36, 'leadFoot'), 150, 'up'),
    ],
  },
  hang: { durationMs: 3000, hold: true, prop: { kind: 'bar', at: BAR }, keys: [HANG, { ...HANG, torso: 178, lLeg: [14, -76] }] },
  pullup: {
    durationMs: 2000, prop: { kind: 'bar', at: BAR },
    keys: [HANG, K(180, [35, 165], [33, 163], [12, -78], [8, -82], AT('leadHand', BAR[0], BAR[1]))],
  },
  lever: {
    durationMs: 2600, prop: { kind: 'bar', at: [152, 40] },
    keys: [
      K(180, [178, 178], [176, 176], [130, 10], [126, 8], AT('leadHand', 152, 40)),
      K(92, [168, 168], [166, 166], [-88, -88], [-90, -90], AT('leadHand', 152, 40), 92, 'up'),
    ],
  },
  hangingKnee: {
    durationMs: 2400, prop: { kind: 'bar', at: BAR },
    keys: [HANG, K(180, [178, 178], [176, 176], [115, -30], [110, -35], AT('leadHand', BAR[0], BAR[1]))],
  },
  lSit: {
    durationMs: 3000, hold: true, prop: { kind: 'parallels', y: 116, x0: 60, x1: 150 },
    keys: [
      K(180, [0, 0], [2, 2], [90, 90], [88, 88], AT('leadHand', 92, 112)),
      K(178, [0, 0], [2, 2], [86, 86], [84, 84], AT('leadHand', 92, 112)),
    ],
  },
  // ------------------------------------------------------------------- abdômen
  floorLever: {
    durationMs: 2600,
    keys: [
      K(-90, [-160, -20], [-165, -25], [90, 90], [88, 88], G(50, 'neck'), -90, 'up'),
      K(-55, [-160, -20], [-165, -25], [125, 125], [123, 123], G(50, 'neck'), -70, 'up'),
    ],
  },
  legRaise: {
    durationMs: 2000,
    keys: [
      K(-90, [88, 88], [86, 86], [90, 90], [88, 88], G(110, 'hip'), -90, 'up'),
      K(-90, [88, 88], [86, 86], [178, 178], [176, 176], G(110, 'hip'), -90, 'up'),
    ],
  },
  crunch: {
    durationMs: 1600,
    keys: [
      K(-90, [-160, -20], [-165, -25], [150, 10], [145, 8], G(110, 'hip'), -90, 'up'),
      K(-125, [-160, -20], [-165, -25], [150, 10], [145, 8], G(110, 'hip'), -120, 'up'),
    ],
  },
  hollow: {
    durationMs: 3000, hold: true,
    keys: [
      K(-100, [-130, -150], [-132, -152], [100, 100], [98, 98], G(105, 'hip'), -100, 'up'),
      K(-104, [-132, -152], [-134, -154], [104, 104], [102, 102], G(105, 'hip'), -104, 'up'),
    ],
  },
  // --------------------------------------------------------------------- pernas
  squat: {
    durationMs: 1800,
    keys: [
      K(180, [80, 85], [78, 83], LEGS_STAND[0], LEGS_STAND[1], G(104, 'leadFoot')),
      K(150, [82, 86], [80, 84], [80, -30], [75, -35], G(104, 'leadFoot'), 165),
    ],
  },
  wallSit: {
    durationMs: 3000, hold: true, prop: { kind: 'wall', x: 70 },
    keys: [
      K(180, [80, 85], [78, 83], [90, 0], [88, -2], G(84, 'hip')),
      K(180, [78, 83], [76, 81], [89, -1], [87, -3], G(84, 'hip')),
    ],
  },
  lunge: {
    durationMs: 1800,
    keys: [
      K(180, ARMS_DOWN[0], ARMS_DOWN[1], [22, -6], [-22, -12], G(100)),
      K(180, ARMS_DOWN[0], ARMS_DOWN[1], [82, 0], [2, -82], G(100)),
    ],
  },
  stepUp: {
    durationMs: 2000, prop: { kind: 'bench', x0: 116, x1: 162, top: 155 },
    keys: [
      K(176, ARMS_DOWN[0], ARMS_DOWN[1], [80, 0], [-5, -5], G(90, 'hip')),
      K(180, ARMS_DOWN[0], ARMS_DOWN[1], [2, -2], [-10, -40], AT('leadFoot', 130.4, 152)),
    ],
  },
  pistol: {
    durationMs: 2200,
    keys: [
      K(180, [80, 85], [78, 83], [3, -2], [60, 60], G(104, 'leadFoot')),
      K(140, [85, 88], [83, 86], [85, -30], [92, 92], G(104, 'leadFoot'), 160),
    ],
  },
};

/** Exercícios de calistenia sem foto → padrão de movimento. */
export const CALI_MOTION: Record<string, BodyPatternId> = {
  polichinelo: 'jumpingJack',
  joelho_alto: 'highKnees',
  calcanhar_alto: 'buttKicks',
  protracao_escapular: 'plankHold',
  retracao_escapular: 'row',
  retracao_argolas: 'row',
  cocoras: 'squat',
  alongamento_posterior_caminhada: 'hinge',
  alongamento_balistico_posterior: 'hinge',
  rotacao_tronco: 'torsoRotation',
  rotacao_externa_quadril: 'highKnees',
  rotacao_cruzada: 'hinge',
  salto_na_linha: 'jump',
  burpee_classico: 'burpee',
  prancha_abre_fecha: 'plankHold',
  prancha_tocando_ombros: 'plankTap',
  prancha_com_balanco: 'plankHold',
  suspensao_ativa: 'hang',
  muscle_up_pulando: 'pullup',
  flexao_joelhos: 'pushup',
  flexao_diamante_joelhos: 'pushup',
  flexao_hindu: 'pikePushup',
  flexao_pike: 'pikePushup',
  flexao_arqueiro: 'pushup',
  flexao_hannibal: 'pushup',
  flexao_superman: 'pushup',
  flexao_explosiva_inclinada: 'pushup',
  flexao_explosiva_palma: 'pushup',
  triceps_banco_pe_elevado: 'benchDip',
  mergulho_negativo: 'dip',
  mergulho_na_barra: 'dip',
  handstand_parede: 'handstand',
  escalada_parede: 'handstand',
  frogstand: 'frogstand',
  elbow_press: 'elbowPress',
  shoulder_flag: 'floorLever',
  barra_australiana_joelho_flexionado: 'row',
  barra_australiana_supinada: 'row',
  barra_australiana_neutra: 'row',
  barra_australiana_explosiva: 'row',
  rosca_biceps_corporal: 'row',
  posterior_ombros_argola: 'row',
  barra_supinada_negativa: 'pullup',
  barra_pronada_negativa: 'pullup',
  barra_commando: 'pullup',
  barra_pronada_explosiva: 'pullup',
  barra_reloginho: 'pullup',
  skin_the_cat: 'lever',
  back_lever_grupado: 'lever',
  back_lever: 'lever',
  front_lever_grupado: 'lever',
  oitava: 'pullup',
  elevacao_pernas_solo: 'legRaise',
  elevacao_joelhos_isometria: 'hangingKnee',
  abdominal_unilateral: 'crunch',
  abdominal_toe_touch: 'crunch',
  abdominal_parabrisa: 'legRaise',
  abdominal_canoinha: 'hollow',
  boat_pose: 'hollow',
  bird_dog: 'birdDog',
  k2e: 'crunch',
  l_sit_grupado: 'lSit',
  l_sit_paralelas: 'lSit',
  l_sit_kick: 'lSit',
  l_sit_tesoura: 'lSit',
  dragon_flag: 'floorLever',
  agachamento_sumo: 'squat',
  agachamento_abre_fecha: 'squat',
  afundo_estatico: 'lunge',
  subida_no_banco: 'stepUp',
  stiff_unilateral: 'hingeSingle',
  squat_walk_lateral: 'squat',
  rolling_squat: 'squat',
  pistol_squat_banco: 'pistol',
  pistol_squat_livre: 'pistol',
  duck_walk: 'squat',
  salto_ajoelhado: 'lunge',
  cadeirinha_isometrica: 'wallSit',
  ponte_completa: 'bridge',
  // luta sem golpe: pular corda
  jump_rope: 'jumpRope',
};
