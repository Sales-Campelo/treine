/**
 * Animação do golpe em SVG vetorial desenhado em código (sem arquivos Lottie, sem dependências novas):
 * um lutador em vista lateral, guarda ortodoxa, paleta do app (branco + laranja #F28522).
 *
 *  - guarda base parada quando não há golpe sendo narrado (descanso, pausa, entre narrações);
 *  - a cada golpe aceso no visor, o lutador executa o movimento uma vez: socos retos (jab/direto),
 *    cruzados, uppercuts, golpes no corpo, esquiva, pêndulo, passo atrás, bloqueio, chutes (baixo,
 *    médio, alto, teep), joelhada e cotovelada;
 *  - o segmento que golpeia fica laranja e um rastro tracejado mostra a trajetória (reta, arco, subida, "U").
 *
 * As poses ficam em `strikePoses.ts` (funções puras, testadas). A animação é um laço curto de
 * requestAnimationFrame só durante o golpe (~0,5–0,8 s); fora disso não há custo de render.
 */
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path } from 'react-native-svg';
import { STRIKE_CATEGORY_LABEL, STRIKES } from '../../core/catalog/martial/strikes';
import { colors, radius } from '../../core/theme/tokens';
import { T } from '../../shared/components/ui';
import { GROUND_Y, impactPoint, Limb, Pose, Pt, poseAt, STANCE_MIRRORED } from './strikePoses';
import type { Stance } from '../../core/domain/types';

const WHITE = '#ffffff';
const ORANGE = colors.primary;

export function StrikeAnimation({ code, trigger, playing = true, height = 170, stance = 'orthodox' }: { code?: string; trigger: string; playing?: boolean; height?: number; stance?: Stance }) {
  const strike = code ? STRIKES[code] : undefined;
  const [p, setP] = useState(0);
  const active = playing && !!strike;

  useEffect(() => {
    if (!active || !code) return;
    const dur = poseAt(code, 0).motion?.durationMs ?? 600;
    const t0 = Date.now();
    let raf = 0;
    const step = () => {
      const k = (Date.now() - t0) / dur;
      setP(k >= 1 ? 0 : k);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      setP(0);
    };
  }, [trigger, active, code]);

  const { pose, amount, motion } = poseAt(active ? code : undefined, p, stance);

  return (
    <View
      style={{ height, borderRadius: radius.lg, backgroundColor: colors.bgDeep, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 4, overflow: 'hidden' }}
      accessibilityLabel={strike ? `Animação: ${strike.name}` : 'Lutador em guarda'}
    >
      <Fighter pose={pose} limb={motion?.limb} amount={amount} trail={motion?.trail} hit={impactPoint(motion, pose)} size={height - 34} mirrored={STANCE_MIRRORED[stance]} />
      <T v="labelMd" color={strike ? colors.textSubtle : colors.textMuted} numberOfLines={1} style={{ position: 'absolute', bottom: 8 }}>
        {strike ? `${strike.name} • ${STRIKE_CATEGORY_LABEL[strike.category]}` : 'Guarda'}
      </T>
    </View>
  );
}

/** Desenho do lutador numa pose (viewBox 200×200). */
export function Fighter({ pose, limb, amount = 0, trail, hit, size = 120, mirrored = false }: { pose: Pose; limb?: Limb; amount?: number; trail?: string; hit?: Pt; size?: number; mirrored?: boolean }) {
  // Footwork (`legs`) acende as duas pernas.
  const hot = (l: Limb) => amount > 0.08 && (limb === l || (limb === 'legs' && (l === 'leadLeg' || l === 'rearLeg')));
  const rearShoulder: Pt = [pose.neck[0] - 3, pose.neck[1] + 5];
  const leadShoulder: Pt = [pose.neck[0] + 3, pose.neck[1] + 4];
  const end = hit;
  const impact = Math.max(0, (amount - 0.7) / 0.3);

  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      {/* Canhota: o mesmo lutador espelhado (mão/pé direitos à frente). */}
      <G transform={mirrored ? 'translate(200,0) scale(-1,1)' : undefined}>
      {/* chão */}
      <Ellipse cx={102} cy={GROUND_Y + 3} rx={56} ry={5} fill={WHITE} opacity={0.06} />

      {/* rastro da trajetória */}
      {trail && amount > 0.05 && (
        <Path d={trail} stroke={ORANGE} strokeWidth={3} strokeDasharray="6 6" strokeLinecap="round" fill="none" opacity={0.85 * amount} />
      )}

      {/* lado de TRÁS (mais apagado) */}
      <Seg pts={[pose.hip, pose.rearKnee, pose.rearFoot]} color={hot('rearLeg') ? ORANGE : WHITE} opacity={hot('rearLeg') ? 1 : 0.42} w={8} />
      <Foot knee={pose.rearKnee} foot={pose.rearFoot} color={hot('rearLeg') ? ORANGE : WHITE} opacity={hot('rearLeg') ? 1 : 0.42} />
      <Seg pts={[rearShoulder, pose.rearElbow, pose.rearHand]} color={hot('rearArm') ? ORANGE : WHITE} opacity={hot('rearArm') ? 1 : 0.42} w={7} />
      <Circle cx={pose.rearHand[0]} cy={pose.rearHand[1]} r={8.5} fill={ORANGE} opacity={hot('rearArm') ? 1 : 0.55} />

      {/* tronco e cabeça */}
      <Seg pts={[pose.neck, pose.hip]} color={hot('body') ? ORANGE : WHITE} w={11} />
      <Circle cx={pose.head[0]} cy={pose.head[1]} r={12.5} fill={WHITE} />
      <Path d={`M${pose.head[0] + 4} ${pose.head[1] - 3} h6`} stroke={colors.bgDeep} strokeWidth={2.5} strokeLinecap="round" />

      {/* lado da BASE (frente) */}
      <Seg pts={[pose.hip, pose.leadKnee, pose.leadFoot]} color={hot('leadLeg') ? ORANGE : WHITE} w={8.5} />
      <Foot knee={pose.leadKnee} foot={pose.leadFoot} color={hot('leadLeg') ? ORANGE : WHITE} />
      <Seg pts={[leadShoulder, pose.leadElbow, pose.leadHand]} color={hot('leadArm') ? ORANGE : WHITE} w={7.5} />
      <Circle cx={pose.leadHand[0]} cy={pose.leadHand[1]} r={9} fill={ORANGE} />

      {/* impacto */}
      {end && impact > 0 && (
        <G opacity={impact}>
          <Circle cx={end[0]} cy={end[1]} r={10 + 8 * impact} stroke={ORANGE} strokeWidth={2.5} fill="none" />
          {[0, 1, 2, 3, 4].map((i) => {
            const a = -Math.PI / 2 + (i - 2) * 0.55;
            const r1 = 16 + 6 * impact;
            const r2 = r1 + 7;
            return <Line key={i} x1={end[0] + Math.cos(a) * r1 + 6} y1={end[1] + Math.sin(a) * r1} x2={end[0] + Math.cos(a) * r2 + 6} y2={end[1] + Math.sin(a) * r2} stroke={WHITE} strokeWidth={2} strokeLinecap="round" />;
          })}
        </G>
      )}
      </G>
    </Svg>
  );
}

function Seg({ pts, color, w, opacity = 1 }: { pts: Pt[]; color: string; w: number; opacity?: number }) {
  const d = pts.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
  return <Path d={d} stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={opacity} />;
}

/** Pé: segmento curto perpendicular à canela, apontando para a frente. */
function Foot({ knee, foot, color, opacity = 1 }: { knee: Pt; foot: Pt; color: string; opacity?: number }) {
  const dx = foot[0] - knee[0];
  const dy = foot[1] - knee[1];
  const len = Math.hypot(dx, dy) || 1;
  // perpendicular à canela, virada para a frente (x+)
  let px = -dy / len;
  let py = dx / len;
  if (px < 0) {
    px = -px;
    py = -py;
  }
  return <Line x1={foot[0]} y1={foot[1]} x2={foot[0] + px * 11} y2={foot[1] + py * 11} stroke={color} strokeWidth={7} strokeLinecap="round" opacity={opacity} />;
}
