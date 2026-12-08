// Apex Stealth — "Monochrome Stealth & Ice Blue" (DESIGN.md).
import { TextStyle } from 'react-native';

export const colors = {
  bg: '#0A0A0A', // Surface 0 — void
  bgDeep: '#050506',
  surfaceLow: '#121316', // Surface 1 — card
  surface: '#1A1C20', // Surface 2 — elevado
  surfaceHigh: '#292a2d',
  surfaceHighest: '#343538',
  surfaceBright: '#38393c',
  onSurface: '#e3e2e6',
  onSurfaceVariant: '#bdc8d1',
  textMuted: '#94A3B8', // slate frio — unidades/secundário
  textSubtle: '#bdc8d1',
  white: '#ffffff',
  outline: '#87929a',
  outlineVariant: '#2A2E35',
  primary: '#38BDF8', // Ice Blue — ação/timer/progresso
  primaryDeep: '#0EA5E9',
  primarySoft: '#7DD3FC',
  onPrimary: '#0A0A0A',
  primaryTint: 'rgba(56,189,248,0.12)',
  primaryGlow: 'rgba(56,189,248,0.25)',
  primaryBorder: 'rgba(56,189,248,0.2)',
  success: '#2DD4BF',
  successSoft: 'rgba(45,212,191,0.14)',
  danger: '#F43F5E',
  dangerSoft: 'rgba(244,63,94,0.16)',
  warning: '#FBBF24',
  border: 'rgba(42,46,53,0.75)',
  borderStrong: '#2A2E35',
  navBg: 'rgba(10,10,10,0.92)',
  scrim: 'rgba(0,0,0,0.6)',
} as const;

export const fatigueColors = {
  recovered: '#2DD4BF',
  /** Trabalhado de leve (auxiliar/estabilizador), ainda abaixo de 30%. */
  light: '#A78BFA',
  recovering: '#7DD3FC',
  weakened: '#FBBF24',
  fatigued: '#F43F5E',
  idle: '#1A1C20',
} as const;

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, margin: 20, gutter: 16 } as const;
export const radius = { sm: 4, md: 12, lg: 16, xl: 24, full: 9999 } as const;

export const font = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
  /** Labels/telemetria (mesma família do app: Plus Jakarta Sans). */
  labelSemibold: 'PlusJakartaSans_600SemiBold',
  labelBold: 'PlusJakartaSans_700Bold',
} as const;

const t = (fontFamily: string, fontSize: number, lineHeight: number, letterSpacing = 0): TextStyle => ({
  fontFamily,
  fontSize,
  lineHeight,
  letterSpacing,
  color: colors.onSurface,
});

export const type = {
  headlineXl: t(font.extrabold, 28, 34, -0.6),
  headlineLg: t(font.bold, 24, 30, -0.5),
  headlineMd: t(font.bold, 20, 26, -0.2),
  bodyLg: t(font.regular, 16, 24),
  bodyMd: t(font.regular, 14, 20),
  bodySm: t(font.regular, 12, 16),
  labelLg: { ...t(font.semibold, 14, 18, 0.14), fontVariant: ['tabular-nums'] } as TextStyle,
  labelMd: { ...t(font.semibold, 12, 16, 0.24), fontVariant: ['tabular-nums'] } as TextStyle,
  labelSm: { ...t(font.bold, 10, 14, 0.8), fontVariant: ['tabular-nums'] } as TextStyle,
  metric: { ...t(font.extrabold, 44, 48, -1.7), fontVariant: ['tabular-nums'] } as TextStyle,
  metricSm: { ...t(font.extrabold, 28, 32, -0.8), fontVariant: ['tabular-nums'] } as TextStyle,
} as const;

export const glow = {
  shadowColor: colors.primary,
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.35,
  shadowRadius: 16,
  elevation: 10,
} as const;

// ------------------------------------------------------------- escala global de fonte
/**
 * Escala global aplicada no componente de texto (`T`) sobre o tamanho FINAL de cada texto
 * (tokens + `fontSize` inline). Títulos e números de destaque perdem ~5 px; textos médios, proporcionalmente
 * menos; legendas (≤ 13 px) ficam iguais para não perder legibilidade.
 *   ≥ 28 → −5 · 20–27 → −4 · 16–19 → −2 · 14–15 → −1 · ≤ 13 → igual
 */
export function scaleFont(size: number): number {
  if (size >= 28) return size - 5;
  if (size >= 20) return size - 4;
  if (size >= 16) return size - 2;
  if (size >= 14) return size - 1;
  return size;
}

/** Aplica `scaleFont` a um estilo já achatado; a altura de linha acompanha a proporção. */
export function scaleTextStyle<S extends TextStyle>(s: S): S {
  if (typeof s.fontSize !== 'number') return s;
  const size = scaleFont(s.fontSize);
  if (size === s.fontSize) return s;
  const lineHeight = typeof s.lineHeight === 'number' ? Math.round((s.lineHeight * size) / s.fontSize) : s.lineHeight;
  return { ...s, fontSize: size, lineHeight };
}

/** Números/títulos a partir deste tamanho (já escalado) não quebram linha: encolhem para caber. */
export const FIT_ONE_LINE_FROM = 34;
