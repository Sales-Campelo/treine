/**
 * Animação do golpe em SVG vetorial desenhado em código (sem arquivos Lottie, sem imagens):
 * um lutador atlético em vista lateral, guarda ortodoxa, paleta do app (grafite + Ice Blue).
 *
 *  - silhueta: tronco anatômico (ombros largos afunilando até a cintura, largura conforme a torção),
 *    membros cônicos com volume muscular, luvas com munhequeira, calção, cabeça de perfil com o queixo
 *    protegido e sombra dinâmica no chão;
 *  - guarda parada "viva" (respiração/ginga de ~2 px) com `Animated` no driver nativo: sem custo de JS;
 *  - a cada golpe aceso no visor, o lutador executa o movimento uma vez (carga → ataque → impacto →
 *    retorno elástico; arcos nos golpes circulares; torção de ombros/quadril). O membro que golpeia
 *    acende em Ice Blue com brilho, um rastro de velocidade (2 luvas/pés translúcidos) aparece no pico
 *    de aceleração e o impacto se orienta pelo ângulo real do golpe.
 *
 * As poses ficam em `strikePoses.ts` (funções puras, testadas). O golpe é um laço curto de
 * requestAnimationFrame só durante o movimento (~0,5–0,8 s); fora disso não há render.
 */
import React, { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { STRIKE_CATEGORY_LABEL, STRIKES } from '../../core/catalog/martial/strikes';
import { colors, radius } from '../../core/theme/tokens';
import { T } from '../../shared/components/ui';
import { ghostPoses, GROUND_Y, hipPoints, IDLE_BOB_PX, IDLE_PERIOD_MS, impactAngle, impactIntensity, impactPoint, Limb, Pose, Pt, poseAt, shoulderPoints, STANCE_MIRRORED } from './strikePoses';
import type { Stance } from '../../core/domain/types';

const ACCENT = colors.primary;
const ACCENT_SOFT = colors.primarySoft;
/** Pele/corpo (grafite) e contorno claro, como numa ilustração em linha. */
const SKIN = '#243142';
const SKIN_SHADE = '#1A2533';
const OUTLINE = '#A9BCCF';
const SHORTS = '#2E3D52';
const GLOVE = '#3A5A7A';
const REAR_OPACITY = 0.42;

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

  // Respiração/ginga da guarda: só quando parado; roda no driver nativo (sem render por quadro).
  const [breath] = useState(() => new Animated.Value(0));
  const striking = active && p > 0;
  useEffect(() => {
    if (striking) {
      breath.stopAnimation();
      breath.setValue(0);
      return;
    }
    const half = IDLE_PERIOD_MS / 2;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, { toValue: 1, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(breath, { toValue: 0, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [striking, breath]);

  const at = poseAt(active ? code : undefined, p, stance);
  const { pose, amount, motion, twist } = at;
  const ghosts = active ? ghostPoses(code, p, stance) : [];
  const hit = impactPoint(motion, pose);
  const size = height - 34;
  const bob = (IDLE_BOB_PX * 2 * size) / 200;

  return (
    <View
      style={{ height, borderRadius: radius.lg, backgroundColor: colors.bgDeep, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 4, overflow: 'hidden' }}
      accessibilityLabel={strike ? `Animação: ${strike.name}` : 'Lutador em guarda'}
    >
      <Animated.View
        style={{
          transform: [
            // ginga: leve balanço da base para a frente junto com a respiração
            { translateX: breath.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6 * bob * (STANCE_MIRRORED[stance] ? -1 : 1)] }) },
            { translateY: breath.interpolate({ inputRange: [0, 1], outputRange: [0, -bob] }) },
            { scaleY: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.008] }) },
          ],
        }}
      >
        <Fighter
          pose={pose}
          limb={motion?.limb}
          amount={amount}
          trail={motion?.trail}
          hit={hit}
          size={size}
          mirrored={STANCE_MIRRORED[stance]}
          twist={twist}
          ghosts={ghosts}
          hitAngle={hit ? impactAngle(motion, pose) : undefined}
          impact={active ? impactIntensity(p) : 0}
          hitJoint={motion?.hit === 'leadElbow' || motion?.hit === 'rearElbow' || motion?.hit === 'leadKnee' || motion?.hit === 'rearKnee'}
        />
      </Animated.View>
      <T v="labelMd" color={strike ? colors.textSubtle : colors.textMuted} numberOfLines={1} style={{ position: 'absolute', bottom: 8 }}>
        {strike ? `${strike.name} • ${STRIKE_CATEGORY_LABEL[strike.category]}` : 'Guarda'}
      </T>
    </View>
  );
}

// ------------------------------------------------------------------ geometria do desenho
const add = (a: Pt, b: Pt, k = 1): Pt => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const len = (v: Pt) => Math.hypot(v[0], v[1]) || 1e-6;
const unit = (v: Pt): Pt => [v[0] / len(v), v[1] / len(v)];
/** Normal à esquerda de `u` no viewBox (y para baixo). */
const perp = (u: Pt): Pt => [-u[1], u[0]];
const f = (q: Pt) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
const deg = (rad: number) => (rad * 180) / Math.PI;

/**
 * Segmento cônico com volume muscular de `a` (largura `wa`) até `b` (largura `wb`), pontas arredondadas.
 * `bulge` > 0 incha um lado (bíceps/panturrilha: `side` escolhe o lado).
 */
export function taperedLimb(a: Pt, b: Pt, wa: number, wb: number, bulge = 0, side: 1 | -1 = 1): string {
  const u = unit(sub(b, a));
  const n = perp(u);
  const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const wm = (wa + wb) / 2;
  const a1 = add(a, n, wa / 2);
  const a2 = add(a, n, -wa / 2);
  const b1 = add(b, n, wb / 2);
  const b2 = add(b, n, -wb / 2);
  const c1 = add(mid, n, wm / 2 + (side === 1 ? bulge : bulge * 0.3));
  const c2 = add(mid, n, -(wm / 2 + (side === -1 ? bulge : bulge * 0.3)));
  const capB = add(b, u, wb * 0.62);
  const capA = add(a, u, -wa * 0.62);
  return `M${f(a1)} Q${f(c1)} ${f(b1)} Q${f(add(capB, n, wb * 0.35))} ${f(capB)} Q${f(add(capB, n, -wb * 0.35))} ${f(b2)} Q${f(c2)} ${f(a2)} Q${f(add(capA, n, -wa * 0.35))} ${f(capA)} Q${f(add(capA, n, wa * 0.35))} ${f(a1)} Z`;
}

/** Tronco de perfil: ombros largos (conforme a torção), peitoral, cintura afunilada até o quadril. */
function torsoPath(neck: Pt, hip: Pt, twist: number): string {
  const u = unit(sub(hip, neck)); // para baixo, ao longo do tronco
  let fw = perp(u); // frente (+x)
  if (fw[0] < 0) fw = [-fw[0], -fw[1]];
  const at = (k: number, w: number): Pt => add(add(neck, u, k), fw, w);
  const L = len(sub(hip, neck));
  const t = Math.max(-1, Math.min(1, twist));
  const front = 13 + 3 * t; // a torção mostra mais o peito (ombros mais largos de frente)
  const back = 14 - 2 * t;
  return [
    `M${f(at(-2, -3))}`,
    `Q${f(at(-1, front * 0.7))} ${f(at(5, front))}`, // deltoide da frente
    `Q${f(at(L * 0.28, front + 4))} ${f(at(L * 0.42, front + 1))}`, // peitoral
    `Q${f(at(L * 0.7, front - 4))} ${f(at(L * 0.9, front - 3.5))}`, // cintura afunilada
    `L${f(at(L + 3, front - 2))}`,
    `L${f(at(L + 3, -back + 3))}`,
    `Q${f(at(L * 0.72, -back + 2))} ${f(at(L * 0.42, -back - 1))}`, // dorsal
    `Q${f(at(L * 0.12, -back - 2))} ${f(at(4, -back))}`, // trapézio/ombro de trás
    `Q${f(at(-2, -back + 3))} ${f(at(-2, -3))} Z`,
  ].join(' ');
}

/** Cabeça de perfil (olhando para +x), queixo baixo protegido; desenhada em coordenadas locais. */
const HEAD_PATH = 'M-11 -1 C-12 -11 -4 -15 3 -14 C9 -13 12 -8 12 -3 L14.5 1 L12 2.5 C12.5 6 11 9.5 7 11 L1 12.5 C-5 12.5 -10 8 -11 -1 Z';

/** Luva de boxe em coordenadas locais (x = direção do antebraço): corpo, polegar e munhequeira. */
function Glove({ at, dir, color, glow }: { at: Pt; dir: Pt; color: string; glow: boolean }) {
  const a = deg(Math.atan2(dir[1], dir[0]));
  return (
    <G transform={`translate(${at[0].toFixed(1)},${at[1].toFixed(1)}) rotate(${a.toFixed(1)}) scale(1.22)`}>
      {glow && <Circle cx={2} cy={0} r={15} fill="url(#glow)" />}
      <Rect x={-11} y={-5.5} width={7} height={11} rx={2} fill={SKIN_SHADE} stroke={OUTLINE} strokeWidth={1.2} />
      <Path d="M-5 -7.5 C2 -10.5 10 -9 11 -2 C12 5 7 9 0 9 C-4 9 -6 6 -6 2 Z" fill={color} stroke={glow ? ACCENT_SOFT : OUTLINE} strokeWidth={1.4} />
      <Path d="M-3 -6 C1 -8.5 5 -7 4.5 -3.5 C3 -2 -1 -2.5 -3 -6 Z" fill={color} stroke={glow ? ACCENT_SOFT : OUTLINE} strokeWidth={1} opacity={0.9} />
      <Path d="M2 1 C4 3 7 3 8.5 1" stroke={glow ? ACCENT_SOFT : OUTLINE} strokeWidth={1} fill="none" opacity={0.7} />
    </G>
  );
}

/** Pé: forma curta perpendicular à canela, apontando para a frente. */
function Foot({ knee, foot, fill, stroke }: { knee: Pt; foot: Pt; fill: string; stroke: string }) {
  const u = unit(sub(foot, knee));
  let px: Pt = perp(u);
  if (px[0] < 0) px = [-px[0], -px[1]];
  const heel = add(foot, px, -3);
  const toe = add(foot, px, 12);
  return <Path d={taperedLimb(heel, toe, 6.5, 5, 0.5, 1)} fill={fill} stroke={stroke} strokeWidth={1.2} />;
}

/** Membro de 3 pontos (ombro/quadril → cotovelo/joelho → mão/pé) com volume muscular. */
function LimbShape({ root, joint, end, w, hot, amount, flip }: { root: Pt; joint: Pt; end: Pt; w: [number, number, number]; hot: boolean; amount: number; flip?: boolean }) {
  const fill = hot ? ACCENT : SKIN;
  const stroke = hot ? ACCENT_SOFT : OUTLINE;
  const upper = taperedLimb(root, joint, w[0], w[1], 1.6, flip ? -1 : 1);
  const lower = taperedLimb(joint, end, w[1], w[2], 1.2, flip ? 1 : -1);
  return (
    <G>
      {hot && (
        <G opacity={0.35 * Math.min(1, amount * 1.4)}>
          <Path d={upper} stroke={ACCENT} strokeWidth={7} strokeLinejoin="round" fill={ACCENT} />
          <Path d={lower} stroke={ACCENT} strokeWidth={7} strokeLinejoin="round" fill={ACCENT} />
        </G>
      )}
      <Path d={upper} fill={fill} stroke={stroke} strokeWidth={1.4} strokeLinejoin="round" />
      <Path d={lower} fill={fill} stroke={stroke} strokeWidth={1.4} strokeLinejoin="round" />
    </G>
  );
}

/** Perna do calção: cobre o alto da coxa (do quadril até ~45% do joelho). */
function shortsLeg(hip: Pt, knee: Pt): string {
  const end = add(hip, sub(knee, hip), 0.56);
  return taperedLimb(hip, end, 20, 17, 0.8, 1);
}

/** Opacidades das cópias fantasma (mais recente → mais antiga). */
const GHOST_OPACITY = [0.22, 0.08] as const;

/**
 * Cópia fantasma do segmento que golpeia numa pose anterior: luva + antebraço, pé + canela,
 * ou (cotovelada/joelhada) o braço/coxa até a articulação.
 */
function GhostLimb({ pose, limb, twist, hitJoint, opacity }: { pose: Pose; limb: Limb; twist: number; hitJoint: boolean; opacity: number }) {
  const sh = shoulderPoints(pose, twist);
  const hp = hipPoints(pose);
  const seg = (a: Pt, b: Pt, wa: number, wb: number) => <Path d={taperedLimb(a, b, wa, wb)} fill={ACCENT} />;
  let body: React.ReactNode = null;
  if (limb === 'leadArm' || limb === 'rearArm') {
    const lead = limb === 'leadArm';
    const [root, elbow, hand] = lead ? [sh.lead, pose.leadElbow, pose.leadHand] : [sh.rear, pose.rearElbow, pose.rearHand];
    body = hitJoint ? seg(root, elbow, 9, 7) : (
      <>
        {seg(elbow, hand, 7, 5.5)}
        <Glove at={hand} dir={sub(hand, elbow)} color={ACCENT} glow={false} />
      </>
    );
  } else if (limb === 'leadLeg' || limb === 'rearLeg') {
    const lead = limb === 'leadLeg';
    const [root, knee, foot] = lead ? [hp.lead, pose.leadKnee, pose.leadFoot] : [hp.rear, pose.rearKnee, pose.rearFoot];
    body = hitJoint ? seg(root, knee, 13, 9) : (
      <>
        {seg(knee, foot, 9, 6)}
        <Foot knee={knee} foot={foot} fill={ACCENT} stroke={ACCENT} />
      </>
    );
  }
  return <G opacity={opacity}>{body}</G>;
}

/** Último ponto e direção final de um path de rastro ("M… L x y" / "Q… x y" / "C… x y"). */
function trailEnd(d: string): { end: Pt; dir: Pt } | undefined {
  const n = d.match(/-?\d+(\.\d+)?/g)?.map(Number);
  if (!n || n.length < 4) return undefined;
  const end: Pt = [n[n.length - 2], n[n.length - 1]];
  const prev: Pt = [n[n.length - 4], n[n.length - 3]];
  return { end, dir: unit(sub(end, prev)) };
}

/** Desenho do lutador numa pose (viewBox 200×200, chão em y = 186). */
export function Fighter({
  pose, limb, amount = 0, trail, hit, size = 120, mirrored = false, twist = 0, ghosts = [], hitAngle, impact: impactProp, hitJoint = false,
}: {
  pose: Pose; limb?: Limb; amount?: number; trail?: string; hit?: Pt; size?: number; mirrored?: boolean;
  /** Torção de ombros/quadril (−1..1) no instante atual. */
  twist?: number;
  /** Rastro de velocidade: poses anteriores (mais recente primeiro); desenha só o segmento que golpeia. */
  ghosts?: Pose[];
  /** Ângulo (rad) do golpe no impacto: orienta o anel e os risquinhos. */
  hitAngle?: number;
  /** Intensidade do impacto (0..1); sem valor, deriva de `amount`. */
  impact?: number;
  /** O impacto é na articulação (cotovelada/joelhada): o fantasma é o braço/coxa. */
  hitJoint?: boolean;
}) {
  // Footwork (`legs`) acende as duas pernas.
  const hot = (l: Limb) => amount > 0.08 && (limb === l || (limb === 'legs' && (l === 'leadLeg' || l === 'rearLeg')));
  const sh = shoulderPoints(pose, twist);
  const hp = hipPoints(pose);
  const impact = impactProp ?? Math.max(0, (amount - 0.7) / 0.3);
  const angle = hitAngle ?? -Math.PI / 2;
  const dir: Pt = [Math.cos(angle), Math.sin(angle)];

  // Sombra: segue o quadril; encolhe/clareia com o pé no ar (chutes, saltos).
  const lift = (q: Pt) => Math.max(0, GROUND_Y - q[1]);
  const highest = Math.max(lift(pose.leadFoot), lift(pose.rearFoot));
  const lowest = Math.min(lift(pose.leadFoot), lift(pose.rearFoot));
  const shadowK = Math.max(0.45, 1 - 0.3 * Math.min(1, highest / 120) - 0.5 * Math.min(1, lowest / 20));

  const head = pose.head;
  const headTilt = deg(Math.atan2(head[0] - pose.neck[0], pose.neck[1] - head[1])) * 0.6;
  const rearArmHot = hot('rearArm');
  const rearLegHot = hot('rearLeg');
  const end = trail ? trailEnd(trail) : undefined;

  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Defs>
        <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={ACCENT} stopOpacity={0.75} />
          <Stop offset="1" stopColor={ACCENT} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {/* Canhota: o mesmo lutador espelhado (mão/pé direitos à frente). */}
      <G transform={mirrored ? 'translate(200,0) scale(-1,1)' : undefined}>
        {/* sombra dinâmica no chão */}
        <Ellipse cx={pose.hip[0] + 2} cy={GROUND_Y + 3} rx={50 * shadowK} ry={5.5 * shadowK} fill="#000000" opacity={0.55 * shadowK} />
        <Ellipse cx={pose.hip[0] + 2} cy={GROUND_Y + 3} rx={58 * shadowK} ry={6.5 * shadowK} fill={ACCENT} opacity={0.05} />

        {/* trajetória tracejada com seta */}
        {trail && amount > 0.05 && (
          <G opacity={0.85 * Math.min(1, amount)}>
            <Path d={trail} stroke={ACCENT} strokeWidth={2.5} strokeDasharray="5 5" strokeLinecap="round" fill="none" />
            {end && (
              <Path
                d={`M${f(add(add(end.end, end.dir, -7), perp(end.dir), 4))} L${f(end.end)} L${f(add(add(end.end, end.dir, -7), perp(end.dir), -4))}`}
                stroke={ACCENT} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none"
              />
            )}
          </G>
        )}

        {/* lado de TRÁS (mais apagado) */}
        <G opacity={rearLegHot ? 1 : REAR_OPACITY}>
          <LimbShape root={hp.rear} joint={pose.rearKnee} end={pose.rearFoot} w={[13, 9, 6]} hot={rearLegHot} amount={amount} flip />
          <Foot knee={pose.rearKnee} foot={pose.rearFoot} fill={rearLegHot ? ACCENT : SKIN} stroke={rearLegHot ? ACCENT_SOFT : OUTLINE} />
          <Path d={shortsLeg(hp.rear, pose.rearKnee)} fill={SHORTS} stroke={OUTLINE} strokeWidth={1.2} />
        </G>
        <G opacity={rearArmHot ? 1 : REAR_OPACITY}>
          <LimbShape root={sh.rear} joint={pose.rearElbow} end={pose.rearHand} w={[9, 7, 5.5]} hot={rearArmHot} amount={amount} />
          <Glove at={pose.rearHand} dir={sub(pose.rearHand, pose.rearElbow)} color={rearArmHot ? ACCENT : GLOVE} glow={rearArmHot && impact > 0} />
        </G>

        {/* tronco, calção e cabeça */}
        <Path d={taperedLimb(pose.neck, add(pose.neck, sub(head, pose.neck), 0.55), 9, 8)} fill={SKIN_SHADE} stroke={OUTLINE} strokeWidth={1.2} />
        <Path d={torsoPath(pose.neck, pose.hip, twist)} fill={hot('body') ? ACCENT : SKIN} stroke={hot('body') ? ACCENT_SOFT : OUTLINE} strokeWidth={1.5} strokeLinejoin="round" />
        <Path
          d={`M${f(add(pose.neck, unit(sub(pose.hip, pose.neck)), 20))} Q${f(add(add(pose.neck, sub(pose.hip, pose.neck), 0.6), [6, 0]))} ${f(add(pose.hip, [4, -8]))}`}
          stroke={OUTLINE} strokeWidth={0.9} fill="none" opacity={0.35}
        />
        {/* calção: corpo + cós */}
        <Path d={taperedLimb(add(pose.hip, [0, -9]), add(pose.hip, [0, 7]), 25, 23)} fill={SHORTS} stroke={OUTLINE} strokeWidth={1.2} />
        <Path d={taperedLimb(add(pose.hip, [-11, -8]), add(pose.hip, [11, -8]), 5, 5)} fill={SKIN_SHADE} stroke={OUTLINE} strokeWidth={1.2} />
        <G transform={`translate(${head[0].toFixed(1)},${head[1].toFixed(1)}) rotate(${headTilt.toFixed(1)})`}>
          <Path d={HEAD_PATH} fill={hot('body') ? ACCENT : SKIN} stroke={hot('body') ? ACCENT_SOFT : OUTLINE} strokeWidth={1.5} strokeLinejoin="round" />
          <Ellipse cx={-2.5} cy={0.5} rx={2.4} ry={3.2} fill="none" stroke={OUTLINE} strokeWidth={1} opacity={0.7} />
          <Path d="M5 -4 h5" stroke={OUTLINE} strokeWidth={1.6} strokeLinecap="round" />
        </G>

        {/* lado da BASE (frente) */}
        <LimbShape root={hp.lead} joint={pose.leadKnee} end={pose.leadFoot} w={[13.5, 9.5, 6]} hot={hot('leadLeg')} amount={amount} flip />
        <Foot knee={pose.leadKnee} foot={pose.leadFoot} fill={hot('leadLeg') ? ACCENT : SKIN} stroke={hot('leadLeg') ? ACCENT_SOFT : OUTLINE} />
        <Path d={shortsLeg(hp.lead, pose.leadKnee)} fill={SHORTS} stroke={OUTLINE} strokeWidth={1.2} />
        <LimbShape root={sh.lead} joint={pose.leadElbow} end={pose.leadHand} w={[9.5, 7.5, 5.5]} hot={hot('leadArm')} amount={amount} />
        <Glove at={pose.leadHand} dir={sub(pose.leadHand, pose.leadElbow)} color={hot('leadArm') ? ACCENT : GLOVE} glow={hot('leadArm') && impact > 0} />

        {/* rastro de velocidade: cópias fantasma da luva/pé no pico de aceleração */}
        {limb && ghosts.slice(0, GHOST_OPACITY.length).map((g, i) => (
          <GhostLimb key={i} pose={g} limb={limb} twist={twist} hitJoint={hitJoint} opacity={GHOST_OPACITY[i]} />
        ))}

        {/* impacto orientado pela direção do golpe */}
        {hit && impact > 0 && (
          <G opacity={impact}>
            <Circle cx={hit[0] + dir[0] * 6} cy={hit[1] + dir[1] * 6} r={18} fill="url(#glow)" />
            <Path
              d={`M${f(add(add(hit, dir, 9), perp(dir), -(9 + 6 * impact)))} Q${f(add(hit, dir, 16 + 4 * impact))} ${f(add(add(hit, dir, 9), perp(dir), 9 + 6 * impact))}`}
              stroke={ACCENT} strokeWidth={2.5} fill="none" strokeLinecap="round"
            />
            {[0, 1, 2, 3, 4].map((i) => {
              const a = angle + (i - 2) * 0.45;
              const r1 = 16 + 6 * impact;
              const r2 = r1 + 7;
              return <Line key={i} x1={hit[0] + Math.cos(a) * r1} y1={hit[1] + Math.sin(a) * r1} x2={hit[0] + Math.cos(a) * r2} y2={hit[1] + Math.sin(a) * r2} stroke="#ffffff" strokeWidth={2} strokeLinecap="round" />;
            })}
          </G>
        )}
      </G>
    </Svg>
  );
}
