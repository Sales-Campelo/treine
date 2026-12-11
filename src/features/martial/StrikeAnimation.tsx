/**
 * Animação do golpe em SVG vetorial desenhado em código (sem arquivos Lottie, sem imagens):
 * um lutador atlético em vista lateral, guarda ortodoxa, paleta do app (grafite + Ice Blue).
 *
 *  - silhueta: tronco em V com gradiente (largura conforme a torção), membros em cápsulas cônicas,
 *    luvas de boxe vermelhas com munhequeira e brilho especular, calção escuro, cabeça de perfil com o
 *    queixo protegido e sombra radial no chão que segue o centro de massa;
 *  - profundidade 2.5D: lado de trás em #1E293B atrás do tronco, lado da frente em #475569 por cima;
 *  - foreshortening: a luva que golpeia cresce até 1.18–1.28 no pico; swoosh translúcido da guarda
 *    até o impacto durante o ataque;
 *  - guarda parada "viva" (respiração/ginga de ~2 px) com `Animated` no driver nativo: sem custo de JS;
 *  - a cada golpe aceso no visor, o lutador executa o movimento uma vez (carga → ataque → impacto →
 *    retorno elástico; arcos nos golpes circulares; torção de ombros/quadril). O membro que golpeia
 *    acende em Ice Blue com brilho, um rastro de velocidade (2 luvas/pés translúcidos) aparece no pico
 *    de aceleração e o impacto se orienta pelo ângulo real do golpe.
 *
 * As poses ficam em `strikePoses.ts` (funções puras, testadas). O golpe é um laço curto de
 * requestAnimationFrame só durante o movimento (~0,5–0,8 s); fora disso não há render.
 */
import React, { useEffect, useId, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { STRIKE_CATEGORY_LABEL, STRIKES } from '../../core/catalog/martial/strikes';
import { colors, radius } from '../../core/theme/tokens';
import { T } from '../../shared/components/ui';
import { ghostPoses, gloveScale, GROUND_Y, hipPoints, IDLE_BOB_PX, IDLE_PERIOD_MS, impactAngle, impactIntensity, impactPoint, Limb, Pose, Pt, poseAt, shoulderPoints, STANCE_MIRRORED, swingFade, swingPath } from './strikePoses';
import type { Stance } from '../../core/domain/types';

const ACCENT = colors.primary;
const ACCENT_SOFT = colors.primarySoft;
/** Profundidade 2.5D: lado da frente mais claro, lado de trás mais escuro; contorno claro de ilustração. */
const FRONT = '#475569';
const REAR = '#1E293B';
const SKIN_SHADE = '#334155';
const OUTLINE = '#A9BCCF';
/** Contorno do lado de trás, mais discreto. */
const REAR_OUTLINE_OPACITY = 0.55;
const CUFF = '#334155';
/** Opacidade do lado de trás (o tom escuro já dá a profundidade). */
const REAR_OPACITY = 0.85;
/** Escala base da luva em guarda; o foreshortening multiplica no pico do golpe. */
const GLOVE_BASE = 1.1;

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
  const swing = active ? swingPath(code, p, stance) : [];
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
          swing={swing}
          swingOpacity={swingFade(p)}
          leadGloveScale={gloveScale(motion, 'lead', amount)}
          rearGloveScale={gloveScale(motion, 'rear', amount)}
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
function torsoPath(neck: Pt, hip: Pt, twist: number, facing: Pt = [1, 0]): string {
  const u = unit(sub(hip, neck)); // para baixo, ao longo do tronco
  let fw = perp(u); // lado do peito: o que aponta para `facing` (de pé: +x; deitado de costas: para cima)
  if (fw[0] * facing[0] + fw[1] * facing[1] < 0) fw = [-fw[0], -fw[1]];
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

/** IDs dos gradientes de um `Fighter` (únicos por instância, para dois lutadores na mesma tela). */
type GradIds = { glow: string; torso: string; shorts: string; gloveLead: string; gloveRear: string; shadow: string; trail: string };
const url = (id: string) => `url(#${id})`;

/**
 * Luva de boxe em coordenadas locais (x = direção do antebraço): munhequeira, corpo com gradiente,
 * polegar, costura e brilho especular. `hot` acende o contorno em Ice Blue; `scale` é o foreshortening.
 */
function Glove({ at, dir, fill, hot, glow, scale = 1, shine = 0.28, glowId }: { at: Pt; dir: Pt; fill: string; hot: boolean; glow: boolean; scale?: number; shine?: number; glowId?: string }) {
  const a = deg(Math.atan2(dir[1], dir[0]));
  const stroke = hot ? ACCENT_SOFT : OUTLINE;
  return (
    <G transform={`translate(${at[0].toFixed(1)},${at[1].toFixed(1)}) rotate(${a.toFixed(1)}) scale(${(GLOVE_BASE * scale).toFixed(3)})`}>
      {glow && glowId && <Circle cx={2} cy={0} r={15} fill={url(glowId)} />}
      <Rect x={-11} y={-5.5} width={7} height={11} rx={2} fill={CUFF} stroke={stroke} strokeWidth={1.2} />
      <Path d="M-11 -1.5 h7 M-11 1.5 h7" stroke={stroke} strokeWidth={0.7} opacity={0.45} />
      <Path d="M-5 -7.5 C2 -10.5 10 -9 11 -2 C12 5 7 9 0 9 C-4 9 -6 6 -6 2 Z" fill={fill} stroke={stroke} strokeWidth={1.4} />
      <Path d="M-3 -6 C1 -8.5 5 -7 4.5 -3.5 C3 -2 -1 -2.5 -3 -6 Z" fill={fill} stroke={stroke} strokeWidth={1} opacity={0.9} />
      <Path d="M2 1 C4 3 7 3 8.5 1" stroke={stroke} strokeWidth={1} fill="none" opacity={0.7} />
      {shine > 0 && <Ellipse cx={5} cy={-5} rx={4.2} ry={1.7} fill="#FFFFFF" opacity={shine} transform="rotate(-12 5 -5)" />}
    </G>
  );
}

/**
 * Swoosh (motion trail): fita fechada ao longo dos pontos, fina na guarda e larga no impacto.
 * Uma `Path` só, com normais por segmento.
 */
function ribbonPath(pts: Pt[], w0: number, w1: number): string {
  const n = pts.length;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const nn = perp(unit(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])));
    const w = (w0 + ((w1 - w0) * i) / (n - 1)) / 2;
    left.push(add(pts[i], nn, w));
    right.push(add(pts[i], nn, -w));
  }
  const tip = add(pts[n - 1], unit(sub(pts[n - 1], pts[n - 2])), w1 * 0.45);
  return `M${left.map(f).join(' L')} Q${f(tip)} ${f(right[n - 1])} L${[...right].reverse().map(f).join(' L')} Z`;
}

/** Mão sem luva (demonstração de calistenia): punho curto na direção do antebraço. */
function Hand({ at, dir, fill, stroke }: { at: Pt; dir: Pt; fill: string; stroke: string }) {
  return <Path d={taperedLimb(at, add(at, unit(dir), 5), 6.5, 5.5)} fill={fill} stroke={stroke} strokeWidth={1.2} />;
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
function LimbShape({ root, joint, end, w, hot, amount, flip, tone = FRONT, outlineOpacity = 1 }: { root: Pt; joint: Pt; end: Pt; w: [number, number, number]; hot: boolean; amount: number; flip?: boolean; tone?: string; outlineOpacity?: number }) {
  const fill = hot ? ACCENT : tone;
  const stroke = hot ? ACCENT_SOFT : OUTLINE;
  const so = hot ? 1 : outlineOpacity;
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
      <Path d={upper} fill={fill} stroke={stroke} strokeOpacity={so} strokeWidth={1.4} strokeLinejoin="round" />
      <Path d={lower} fill={fill} stroke={stroke} strokeOpacity={so} strokeWidth={1.4} strokeLinejoin="round" />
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
        <Glove at={hand} dir={sub(hand, elbow)} fill={ACCENT} hot glow={false} shine={0} />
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
  swing = [], swingOpacity = 1, leadGloveScale = 1, rearGloveScale = 1, gear = 'boxing', chest = [1, 0], scenery,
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
  /** Motion trail: pontos da guarda até a extremidade que golpeia (vazio = sem swoosh). */
  swing?: Pt[];
  /** Opacidade do swoosh (0..1): apaga durante a sustentação. */
  swingOpacity?: number;
  /** Foreshortening das luvas (1 = guarda; 1.18–1.28 no pico do golpe). */
  leadGloveScale?: number;
  rearGloveScale?: number;
  /** `none`: sem luvas (mão simples) e cabeça seguindo o pescoço por inteiro (poses invertidas/deitadas). */
  gear?: 'boxing' | 'none';
  /** Para onde o peito aponta (de pé: +x; deitado de costas: para cima; prancha: para baixo). */
  chest?: Pt;
  /** Aparelho (barra, paralelas, banco, parede) desenhado atrás do corpo. */
  scenery?: React.ReactNode;
}) {
  const boxing = gear === 'boxing';
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const ids: GradIds = {
    glow: `glow${uid}`, torso: `torso${uid}`, shorts: `shorts${uid}`, gloveLead: `gloveL${uid}`, gloveRear: `gloveR${uid}`, shadow: `shadow${uid}`, trail: `trail${uid}`,
  };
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
  const headTilt = deg(Math.atan2(head[0] - pose.neck[0], pose.neck[1] - head[1])) * (boxing ? 0.6 : 1);
  // Calção e cós alinhados ao tronco (de pé, quase vertical; na prancha, deitado).
  const down = unit(sub(pose.hip, pose.neck));
  const side = perp(down);
  const front: Pt = side[0] * chest[0] + side[1] * chest[1] < 0 ? [-side[0], -side[1]] : side;
  const rearArmHot = hot('rearArm');
  const rearLegHot = hot('rearLeg');
  const end = trail ? trailEnd(trail) : undefined;
  // Centro de massa no chão: quadril com peso, puxado para o meio dos pés.
  const comX = 0.5 * pose.hip[0] + 0.25 * (pose.leadFoot[0] + pose.rearFoot[0]);
  const showSwing = swing.length >= 2 && swingOpacity > 0 && amount > 0.05;
  const swingStart = swing[0];
  const swingEnd = swing[swing.length - 1];

  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Defs>
        <RadialGradient id={ids.glow} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={ACCENT} stopOpacity={0.75} />
          <Stop offset="1" stopColor={ACCENT} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={ids.torso} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor={FRONT} />
          <Stop offset="1" stopColor={REAR} />
        </LinearGradient>
        <LinearGradient id={ids.shorts} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopColor="#0F172A" />
          <Stop offset="1" stopColor="#020617" />
        </LinearGradient>
        <LinearGradient id={ids.gloveLead} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor="#EF4444" />
          <Stop offset="1" stopColor="#B91C1C" />
        </LinearGradient>
        <LinearGradient id={ids.gloveRear} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor="#B91C1C" />
          <Stop offset="1" stopColor="#7F1D1D" />
        </LinearGradient>
        <RadialGradient id={ids.shadow} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#000000" stopOpacity={0.7} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0} />
        </RadialGradient>
        {showSwing && (
          <LinearGradient id={ids.trail} gradientUnits="userSpaceOnUse" x1={swingStart[0]} y1={swingStart[1]} x2={swingEnd[0]} y2={swingEnd[1]}>
            <Stop offset="0" stopColor={ACCENT} stopOpacity={0} />
            <Stop offset="1" stopColor={ACCENT} stopOpacity={0.35} />
          </LinearGradient>
        )}
      </Defs>
      {/* Canhota: o mesmo lutador espelhado (mão/pé direitos à frente). */}
      <G transform={mirrored ? 'translate(200,0) scale(-1,1)' : undefined}>
        {/* sombra radial no chão, segue o centro de massa e encolhe com o pé no ar */}
        <Ellipse cx={comX} cy={GROUND_Y + 3} rx={58 * shadowK} ry={7 * shadowK} fill={url(ids.shadow)} opacity={shadowK} />
        {scenery}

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
          <LimbShape root={hp.rear} joint={pose.rearKnee} end={pose.rearFoot} w={[13, 9, 6]} hot={rearLegHot} amount={amount} flip tone={REAR} outlineOpacity={REAR_OUTLINE_OPACITY} />
          <Foot knee={pose.rearKnee} foot={pose.rearFoot} fill={rearLegHot ? ACCENT : REAR} stroke={rearLegHot ? ACCENT_SOFT : OUTLINE} />
          <Path d={shortsLeg(hp.rear, pose.rearKnee)} fill={url(ids.shorts)} stroke={OUTLINE} strokeOpacity={REAR_OUTLINE_OPACITY} strokeWidth={1.2} />
        </G>
        <G opacity={rearArmHot ? 1 : REAR_OPACITY}>
          <LimbShape root={sh.rear} joint={pose.rearElbow} end={pose.rearHand} w={[9, 7, 5.5]} hot={rearArmHot} amount={amount} tone={REAR} outlineOpacity={REAR_OUTLINE_OPACITY} />
          {boxing ? (
            <Glove
              at={pose.rearHand} dir={sub(pose.rearHand, pose.rearElbow)} fill={url(rearArmHot ? ids.gloveLead : ids.gloveRear)}
              hot={rearArmHot} glow={rearArmHot && impact > 0} glowId={ids.glow} scale={rearGloveScale} shine={rearArmHot ? 0.28 : 0.12}
            />
          ) : <Hand at={pose.rearHand} dir={sub(pose.rearHand, pose.rearElbow)} fill={REAR} stroke={OUTLINE} />}
        </G>

        {/* tronco em V (gradiente), calção e cabeça */}
        <Path d={taperedLimb(pose.neck, add(pose.neck, sub(head, pose.neck), 0.55), 9, 8)} fill={SKIN_SHADE} stroke={OUTLINE} strokeWidth={1.2} />
        <Path d={torsoPath(pose.neck, pose.hip, twist, chest)} fill={hot('body') ? ACCENT : url(ids.torso)} stroke={hot('body') ? ACCENT_SOFT : OUTLINE} strokeWidth={1.5} strokeLinejoin="round" />
        <Path
          d={`M${f(add(pose.neck, unit(sub(pose.hip, pose.neck)), 20))} Q${f(add(add(pose.neck, sub(pose.hip, pose.neck), 0.6), front, 6))} ${f(add(add(pose.hip, front, 4), down, -8))}`}
          stroke={OUTLINE} strokeWidth={0.9} fill="none" opacity={0.35}
        />
        {/* calção: corpo + cós */}
        <Path d={taperedLimb(add(pose.hip, down, -9), add(pose.hip, down, 7), 25, 23)} fill={url(ids.shorts)} stroke={OUTLINE} strokeWidth={1.2} />
        <Path d={taperedLimb(add(add(pose.hip, down, -8), side, -11), add(add(pose.hip, down, -8), side, 11), 5, 5)} fill={SKIN_SHADE} stroke={OUTLINE} strokeWidth={1.2} />
        <G transform={`translate(${head[0].toFixed(1)},${head[1].toFixed(1)}) rotate(${headTilt.toFixed(1)})`}>
          <Path d={HEAD_PATH} fill={hot('body') ? ACCENT : FRONT} stroke={hot('body') ? ACCENT_SOFT : OUTLINE} strokeWidth={1.5} strokeLinejoin="round" />
          {!hot('body') && <Ellipse cx={-2} cy={-7} rx={6.5} ry={4} fill="#94A3B8" opacity={0.18} />}
          <Ellipse cx={-2.5} cy={0.5} rx={2.4} ry={3.2} fill="none" stroke={OUTLINE} strokeWidth={1} opacity={0.7} />
          <Path d="M5 -4 h5" stroke={OUTLINE} strokeWidth={1.6} strokeLinecap="round" />
        </G>

        {/* lado da BASE (frente) */}
        <LimbShape root={hp.lead} joint={pose.leadKnee} end={pose.leadFoot} w={[13.5, 9.5, 6]} hot={hot('leadLeg')} amount={amount} flip />
        <Foot knee={pose.leadKnee} foot={pose.leadFoot} fill={hot('leadLeg') ? ACCENT : FRONT} stroke={hot('leadLeg') ? ACCENT_SOFT : OUTLINE} />
        <Path d={shortsLeg(hp.lead, pose.leadKnee)} fill={url(ids.shorts)} stroke={OUTLINE} strokeWidth={1.2} />

        {/* swoosh: arco de trajetória da guarda até o impacto (por trás do braço da frente) */}
        {showSwing && <Path d={ribbonPath(swing, 1, 9)} fill={url(ids.trail)} opacity={swingOpacity} />}

        <LimbShape root={sh.lead} joint={pose.leadElbow} end={pose.leadHand} w={[9.5, 7.5, 5.5]} hot={hot('leadArm')} amount={amount} />
        {boxing ? (
          <Glove
            at={pose.leadHand} dir={sub(pose.leadHand, pose.leadElbow)} fill={url(ids.gloveLead)}
            hot={hot('leadArm')} glow={hot('leadArm') && impact > 0} glowId={ids.glow} scale={leadGloveScale}
          />
        ) : <Hand at={pose.leadHand} dir={sub(pose.leadHand, pose.leadElbow)} fill={FRONT} stroke={OUTLINE} />}

        {/* rastro de velocidade: cópias fantasma da luva/pé no pico de aceleração */}
        {limb && ghosts.slice(0, GHOST_OPACITY.length).map((g, i) => (
          <GhostLimb key={i} pose={g} limb={limb} twist={twist} hitJoint={hitJoint} opacity={GHOST_OPACITY[i]} />
        ))}

        {/* impacto orientado pela direção do golpe */}
        {hit && impact > 0 && (
          <G opacity={impact}>
            <Circle cx={hit[0] + dir[0] * 6} cy={hit[1] + dir[1] * 6} r={18} fill={url(ids.glow)} />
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
