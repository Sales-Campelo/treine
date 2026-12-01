/**
 * Regiões musculares sobre a ilustração anatômica (assets/anatomy/front|back.webp).
 * Coordenadas no sistema da ilustração original: cada metade tem 768×1024 (frente | costas).
 * Cada região é tocável e recebe a cor de fadiga por cima da imagem em tons de cinza.
 * As formas são simétricas: definidas do lado esquerdo da imagem e espelhadas no eixo do corpo.
 */
import { BodyView, MuscleId } from '../../core/domain/types';

export type Shape =
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number; rot?: number }
  | { kind: 'path'; d: string };

/** Recorte (viewBox) de cada figura dentro da sua metade 768×1024, e o eixo de simetria do corpo. */
export const FIGURE: Record<BodyView, { x: number; y: number; w: number; h: number; axis: number }> = {
  front: { x: 222, y: 0, w: 540, h: 1024, axis: 492 },
  back: { x: 20, y: 0, w: 540, h: 1024, axis: 290 },
};

const mirrorShape = (s: Shape, axis: number): Shape =>
  s.kind === 'ellipse'
    ? { ...s, cx: 2 * axis - s.cx, rot: s.rot ? -s.rot : undefined }
    : { kind: 'path', d: s.d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${2 * axis - Number(x)},${y}`) };

const pair = (axis: number, s: Shape): Shape[] => [s, mirrorShape(s, axis)];
const F = (s: Shape) => pair(FIGURE.front.axis, s);
const B = (s: Shape) => pair(FIGURE.back.axis, s);

export const SHAPES: Record<BodyView, [MuscleId, Shape[]][]> = {
  front: [
    ['traps', F({ kind: 'path', d: 'M468,122 L472,158 L440,170 L398,172 L430,150 Z' })],
    ['side_delts', F({ kind: 'ellipse', cx: 356, cy: 228, rx: 16, ry: 42, rot: 10 })],
    ['front_delts', F({ kind: 'ellipse', cx: 385, cy: 212, rx: 24, ry: 42, rot: 8 })],
    ['chest', F({ kind: 'path', d: 'M406,182 Q450,166 488,180 L488,262 Q456,286 414,266 Q398,232 406,182 Z' })],
    ['biceps', F({ kind: 'ellipse', cx: 351, cy: 300, rx: 19, ry: 48, rot: 16 })],
    ['forearms', F({ kind: 'ellipse', cx: 312, cy: 410, rx: 18, ry: 56, rot: 20 })],
    ['obliques', F({ kind: 'path', d: 'M412,286 L452,282 L455,396 L422,402 Q404,344 412,286 Z' })],
    ['abs', [{ kind: 'path', d: 'M458,274 L526,274 L524,402 Q492,424 460,402 Z' }]],
    ['quads', F({ kind: 'ellipse', cx: 440, cy: 560, rx: 40, ry: 118, rot: 3 })],
    ['adductors', F({ kind: 'path', d: 'M470,470 L489,482 L487,600 L468,584 Z' })],
    ['calves', F({ kind: 'ellipse', cx: 418, cy: 802, rx: 24, ry: 70 })],
  ],
  back: [
    ['traps', [{ kind: 'path', d: 'M290,96 L380,166 L332,262 L290,392 L248,262 L200,166 Z' }]],
    ['rear_delts', B({ kind: 'ellipse', cx: 172, cy: 214, rx: 30, ry: 38, rot: 10 })],
    ['side_delts', B({ kind: 'ellipse', cx: 146, cy: 238, rx: 13, ry: 32, rot: 12 })],
    ['upper_back', B({ kind: 'path', d: 'M206,206 L262,226 L254,300 L206,286 Z' })],
    ['lats', B({ kind: 'path', d: 'M206,292 L258,304 L284,408 L236,430 Q204,380 206,292 Z' })],
    ['triceps', B({ kind: 'ellipse', cx: 150, cy: 300, rx: 21, ry: 50, rot: 14 })],
    ['forearms', B({ kind: 'ellipse', cx: 114, cy: 414, rx: 18, ry: 56, rot: 20 })],
    ['lower_back', [{ kind: 'path', d: 'M262,388 L318,388 L322,444 L258,444 Z' }]],
    ['glutes', B({ kind: 'ellipse', cx: 245, cy: 496, rx: 45, ry: 52 })],
    ['hamstrings', B({ kind: 'ellipse', cx: 238, cy: 636, rx: 38, ry: 88, rot: 2 })],
    ['calves', B({ kind: 'ellipse', cx: 210, cy: 792, rx: 37, ry: 70 })],
  ],
};

/** Path SVG de uma forma (elipses viram path para rotacionar/mesclar com facilidade em qualquer renderizador). */
export function shapePath(s: Shape): string {
  if (s.kind === 'path') return s.d;
  const { cx, cy, rx, ry, rot = 0 } = s;
  const a = (rot * Math.PI) / 180;
  const pt = (t: number) => {
    const x = rx * Math.cos(t), y = ry * Math.sin(t);
    return `${(cx + x * Math.cos(a) - y * Math.sin(a)).toFixed(1)},${(cy + x * Math.sin(a) + y * Math.cos(a)).toFixed(1)}`;
  };
  const n = 28;
  return `M${pt(0)} ` + Array.from({ length: n }, (_, i) => `L${pt(((i + 1) / n) * 2 * Math.PI)}`).join(' ') + ' Z';
}
