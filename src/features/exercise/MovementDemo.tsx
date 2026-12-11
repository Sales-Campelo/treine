/**
 * Demonstração vetorial para exercícios SEM foto:
 *  - luta: o lutador (`StrikeAnimation`) executa em loop os golpes de um combo do estilo;
 *  - calistenia (e pular corda): o mesmo boneco, sem luvas, repete o padrão de movimento
 *    (`bodyMotions.ts`) com o aparelho ao fundo.
 * O laço de quadros só roda com `playing` (pausado/descanso: congela no 1º keyframe).
 */
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Circle, G, Line, Rect } from 'react-native-svg';
import { PROGRAM_BY_ID } from '../../core/catalog/martial';
import { Exercise, MartialStyle } from '../../core/domain/types';
import { colors, radius } from '../../core/theme/tokens';
import { Fighter, StrikeAnimation } from '../martial/StrikeAnimation';
import { poseAt } from '../martial/strikePoses';
import type { Pt } from '../martial/strikePoses';
import { BODY_PATTERNS, bodyPoseAt, BodyPatternId, CALI_MOTION, Chest, Prop } from './bodyMotions';

/** Combo demonstrado por estilo (exercícios-base de luta). */
const STYLE_DEMO: Record<MartialStyle, string[]> = {
  boxing: ['1', '2', '3', '2'],
  muay_thai: ['1', '2', '3', 'K2'],
  kickboxing: ['1', '2', 'K1'],
};

export type MovementDemoSpec = { kind: 'strikes'; codes: string[] } | { kind: 'body'; pattern: BodyPatternId };

/** Qual demonstração vetorial um exercício sem foto recebe (ou nenhuma). */
export function movementDemoFor(ex?: Exercise): MovementDemoSpec | undefined {
  if (!ex || (ex.media && ex.media.length > 0)) return undefined;
  const pattern = CALI_MOTION[ex.id];
  if (pattern) return { kind: 'body', pattern };
  if (ex.modality !== 'martial') return undefined;
  const program = PROGRAM_BY_ID[ex.id];
  const codes = program?.rounds[0]?.codes ?? STYLE_DEMO[ex.attributes?.style ?? 'boxing'];
  return codes?.length ? { kind: 'strikes', codes } : undefined;
}

/** Tem foto ou demonstração vetorial (mostra o bloco "como fazer" animado). */
export const hasDemo = (ex?: Exercise) => !!ex && (!!ex.media?.length || !!movementDemoFor(ex));

export function MovementDemo({ exercise, height = 200, playing = true }: { exercise?: Exercise; height?: number; playing?: boolean }) {
  const spec = movementDemoFor(exercise);
  if (!spec) return null;
  return spec.kind === 'strikes'
    ? <StrikeLoop codes={spec.codes} height={height} playing={playing} />
    : <BodyAnimation pattern={spec.pattern} height={height} playing={playing} label={exercise?.name} />;
}

/** Golpes do combo, um após o outro, em loop (meio segundo de guarda entre eles). */
function StrikeLoop({ codes, height, playing }: { codes: string[]; height: number; playing: boolean }) {
  const [i, setI] = useState(0);
  const code = codes[i % codes.length];
  useEffect(() => {
    if (!playing) return;
    const ms = (poseAt(code, 0).motion?.durationMs ?? 600) + 500;
    const t = setTimeout(() => setI((n) => n + 1), ms);
    return () => clearTimeout(t);
  }, [i, code, playing]);
  return <StrikeAnimation code={code} trigger={String(i)} playing={playing} height={height} />;
}

const CHEST: Record<Chest, Pt> = { fwd: [1, 0], up: [0, -1], down: [0, 1] };
const FRAME_MS = 33;

/** Boneco sem luvas repetindo o padrão de movimento; ~30 quadros/s só enquanto `playing`. */
export function BodyAnimation({ pattern, height = 200, playing = true, label }: { pattern: BodyPatternId; height?: number; playing?: boolean; label?: string }) {
  const pat = BODY_PATTERNS[pattern];
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const t0 = Date.now();
    let last = 0;
    let raf = 0;
    const step = () => {
      const now = Date.now();
      if (now - last >= FRAME_MS) {
        last = now;
        setPhase(((now - t0) % pat.durationMs) / pat.durationMs);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, pat]);

  // Pausado/descanso: congela no 1º keyframe.
  const { pose, chest } = bodyPoseAt(pat, playing ? phase : 0);
  const size = height - 8;
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={label ? `Demonstração animada: ${label}` : 'Demonstração animada do exercício'}
      style={{ height, borderRadius: radius.lg, backgroundColor: colors.bgDeep, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
    >
      <Fighter pose={pose} size={size} gear="none" chest={CHEST[chest]} scenery={pat.prop ? <Scenery prop={pat.prop} /> : undefined} />
    </View>
  );
}

const PROP_FILL = '#334155';
const PROP_EDGE = '#64748B';

/** Aparelho em vista lateral: barra (corte + suporte), argolas, paralelas, banco, parede. */
function Scenery({ prop }: { prop: Prop }) {
  switch (prop.kind) {
    case 'bar':
    case 'lowBar': {
      const [x, y] = prop.at;
      const post = x + 34;
      return (
        <G>
          <Line x1={x} y1={y} x2={post} y2={y} stroke={PROP_EDGE} strokeWidth={3} strokeLinecap="round" />
          <Line x1={post} y1={y} x2={post} y2={186} stroke={PROP_FILL} strokeWidth={5} strokeLinecap="round" />
          <Circle cx={x} cy={y} r={4.5} fill={PROP_EDGE} stroke="#94A3B8" strokeWidth={1} />
        </G>
      );
    }
    case 'rings': {
      const [x, y] = prop.at;
      return (
        <G>
          <Line x1={x} y1={0} x2={x} y2={y - 5} stroke={PROP_EDGE} strokeWidth={2} />
          <Circle cx={x} cy={y} r={5} fill="none" stroke="#94A3B8" strokeWidth={2.5} />
        </G>
      );
    }
    case 'parallels':
      return (
        <G>
          <Line x1={prop.x0 + 8} y1={prop.y} x2={prop.x0 + 8} y2={186} stroke={PROP_FILL} strokeWidth={5} />
          <Line x1={prop.x1 - 8} y1={prop.y} x2={prop.x1 - 8} y2={186} stroke={PROP_FILL} strokeWidth={5} />
          <Rect x={prop.x0} y={prop.y} width={prop.x1 - prop.x0} height={5} rx={2.5} fill={PROP_EDGE} />
        </G>
      );
    case 'bench':
      return (
        <G>
          <Rect x={prop.x0} y={prop.top} width={prop.x1 - prop.x0} height={6} rx={2} fill={PROP_EDGE} />
          <Rect x={prop.x0 + 4} y={prop.top + 6} width={5} height={186 - prop.top - 6} fill={PROP_FILL} />
          <Rect x={prop.x1 - 9} y={prop.top + 6} width={5} height={186 - prop.top - 6} fill={PROP_FILL} />
        </G>
      );
    case 'wall':
      return <Rect x={prop.x - 10} y={0} width={10} height={186} fill={PROP_FILL} stroke={PROP_EDGE} strokeWidth={1} />;
  }
}
