/**
 * Card flutuante (PiP dentro do app): aparece nas abas quando há um treino minimizado.
 * Mostra o timer, ajusta ±15 s e controla o treino (concluir série, pausar, próximo) sem abrir o player.
 * Fora do player, o host deste card é o driver do timer em qualquer tela (nunca há dois drivers).
 */
import { usePathname, useRouter } from 'expo-router';
import React, { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, glow, radius, space } from '../../../core/theme/tokens';
import { mmss, mmssCeil } from '../../../core/utils/format';
import { Icon, IconName, T, styles } from '../../../shared/components/ui';
import { clock } from '../engine/timerMachine';
import { LIVE_STATUS_LABEL, liveSummary } from '../liveSummary';
import { useHasLiveWorkout, usePlayer } from '../playerStore';
import { useTimerDriver } from '../useTimerDriver';

/** Rotas das abas (grupo (tabs) some da URL). O card só aparece nelas, acima da tab bar. */
const TAB_ROUTES = new Set(['/', '/atividades', '/exercicios', '/perfil']);
/** Altura da tab bar sem o inset (ver app/(tabs)/_layout.tsx). */
const TAB_BAR_H = 72;
/** Espaço que o card ocupa: as telas das abas somam isto ao padding inferior quando ele está visível. */
export const MINI_PLAYER_SPACE = 270;

export function MiniPlayer() {
  const pathname = usePathname();
  const live = useHasLiveWorkout();
  // O player tem o próprio driver; fora dele, este mantém o treino andando (bipes, transições).
  if (!live || pathname.startsWith('/player')) return null;
  return <LiveWorkoutHost showCard={TAB_ROUTES.has(pathname)} />;
}

function LiveWorkoutHost({ showCard }: { showCard: boolean }) {
  const now = useTimerDriver();
  const timer = usePlayer((s) => s.timer);
  if (!showCard) return null;
  // O driver bate a cada 200 ms; o card só re-renderiza quando o texto do relógio muda (1×/s).
  const c = clock(timer, now);
  const time = timer.status === 'COMPLETED' ? mmss(c.sessionMs) : c.remainingMs != null ? mmssCeil(c.remainingMs) : mmss(c.elapsedMs);
  return <MiniPlayerCard time={time} />;
}

const MiniPlayerCard = React.memo(function MiniPlayerCard({ time }: { time: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const session = usePlayer((s) => s.session);
  const timer = usePlayer((s) => s.timer);
  const items = usePlayer((s) => s.items);
  const drafts = usePlayer((s) => s.drafts);
  const dispatch = usePlayer((s) => s.dispatch);
  if (!session) return null;

  const sum = liveSummary(timer, items, drafts);
  const done = sum.status === 'COMPLETED';
  const paused = sum.status === 'PAUSED';
  const canAdjust = !done && (timer.endsAt != null || timer.targetMs != null);
  const working = sum.phaseKind === 'ACTIVE_WORK';
  const martial = items[timer.plan[timer.index]?.ref?.blockIndex ?? -1]?.prescription.kind === 'martial';
  const statusColor = paused ? colors.warning : sum.status === 'REST' ? colors.success : colors.primary;

  const expand = () => router.push({ pathname: '/player/[sessionId]', params: { sessionId: session.id } });
  // Segurar o card: abre o player direto no editor de reps/carga da série em foco (só musculação).
  const focusBlock = timer.plan.slice(timer.index).find((p) => p.kind === 'ACTIVE_WORK')?.ref?.blockIndex;
  const canEdit = !done && focusBlock != null && items[focusBlock]?.prescription.kind === 'strength' && !!sum.metrics?.some((m) => m.endsWith('reps'));
  const editSet = () => router.push({ pathname: '/player/[sessionId]', params: { sessionId: session.id, edit: '1' } });
  const report = () => {
    const id = usePlayer.getState().finish();
    if (id) router.push({ pathname: '/relatorio/[sessionId]', params: { sessionId: id } });
  };

  return (
    <Animated.View
      entering={FadeInDown.duration(240)}
      exiting={FadeOutDown.duration(180)}
      style={{ position: 'absolute', left: space.md, right: space.md, bottom: TAB_BAR_H + insets.bottom + 10 }}
    >
      <Pressable
        onPress={done ? report : expand}
        accessibilityRole="button"
        accessibilityLabel={done ? 'Ver relatório do treino' : 'Abrir o player do treino'}
        style={{ backgroundColor: colors.surfaceLow, borderRadius: radius.xl, borderWidth: 1, borderColor: 'rgba(56,189,248,0.35)', overflow: 'hidden', ...glow, shadowOpacity: 0.25, elevation: 14 }}
      >
        {/* Progresso do treino */}
        <View style={{ height: 4, backgroundColor: colors.surfaceHigh }}>
          <View style={{ width: `${Math.round(sum.progress * 100)}%`, height: '100%', backgroundColor: colors.primary, borderTopRightRadius: 2, borderBottomRightRadius: 2 }} />
        </View>

        <View style={{ padding: space.md, gap: 12 }}>
          <View style={[styles.rowBetween, { gap: 8 }]}>
            <View style={[styles.row, { gap: 8, flex: 1 }]}>
              <View style={[styles.row, { gap: 8, height: 40, paddingHorizontal: 14, borderRadius: radius.full, backgroundColor: colors.primaryTint, borderWidth: 1, borderColor: colors.primaryBorder }]}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: paused ? colors.warning : colors.primary }} />
                <T v="labelLg" style={{ fontSize: 18, lineHeight: 22, fontVariant: ['tabular-nums'] }}>{time}</T>
              </View>
              {canAdjust && (
                <>
                  <Chip label="-15s" a11y="Menos 15 segundos" onPress={() => dispatch({ type: 'ADJUST', deltaMs: -15000 })} />
                  <Chip label="+15s" a11y="Mais 15 segundos" onPress={() => dispatch({ type: 'ADJUST', deltaMs: 15000 })} />
                </>
              )}
            </View>
            <Pressable
              onPress={expand}
              accessibilityRole="button"
              accessibilityLabel="Expandir para o player"
              hitSlop={6}
              style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : 1 }] })}
            >
              <Icon name="arrow-expand" size={18} color={colors.onSurface} />
            </Pressable>
          </View>

          <View style={{ height: 1, backgroundColor: colors.borderStrong }} />

          <Pressable
            onPress={done ? report : expand}
            onLongPress={canEdit ? editSet : undefined}
            delayLongPress={400}
            accessibilityHint={canEdit ? 'Segure para editar repetições e carga' : undefined}
            style={{ gap: 8 }}
          >
            <View style={[styles.row, { gap: 10, alignItems: 'flex-start' }]}>
              <T v="headlineMd" numberOfLines={2} style={{ flex: 1 }}>{sum.title}</T>
              <T v="labelMd" color={statusColor} style={{ letterSpacing: 1, marginTop: 4 }}>{LIVE_STATUS_LABEL[sum.status]}</T>
            </View>
            {sum.setLabel || sum.metrics?.length ? (
              <View style={[styles.row, { gap: 6, flexWrap: 'wrap' }]}>
                {sum.setLabel && <Pill label={sum.setLabel} strong />}
                {sum.metrics?.map((m) => <Pill key={m} label={m} />)}
                {canEdit && <Icon name="pencil-outline" size={16} color={colors.textMuted} />}
              </View>
            ) : (
              <T v="bodyMd" color={colors.textSubtle} numberOfLines={1}>{sum.detail}</T>
            )}
            {sum.next && (
              <T v="bodySm" numberOfLines={1} color={colors.onSurface}>
                <T v="bodySm" color={colors.primary} style={{ fontWeight: '700' }}>Próximo: </T>
                {sum.next}
              </T>
            )}
          </Pressable>

          {done ? (
            <CardButton kind="primary" icon="chart-bar" label="Ver relatório" onPress={report} />
          ) : (
            <View style={[styles.row, { gap: 8 }]}>
              <CardButton
                kind="primary"
                icon={working ? 'check' : 'skip-forward'}
                label={working ? (martial ? 'Encerrar' : 'Concluir') : sum.phaseKind === 'PREPARE' ? 'Começar' : 'Pular'}
                onPress={() => dispatch(working ? { type: 'SET_DONE' } : { type: 'SKIP' })}
              />
              <CardButton kind="outline" icon={paused ? 'play' : 'pause'} label={paused ? 'Retomar' : 'Pausar'} onPress={() => dispatch({ type: paused ? 'RESUME' : 'PAUSE' })} />
              <CardButton kind="ghost" iconRight="skip-next" label="Próximo" onPress={() => dispatch({ type: 'SKIP' })} />
            </View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
});

function Chip({ label, a11y, onPress }: { label: string; a11y: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      hitSlop={4}
      style={({ pressed }) => ({ height: 32, paddingHorizontal: 12, borderRadius: radius.full, justifyContent: 'center', backgroundColor: pressed ? colors.surfaceHighest : colors.surfaceHigh, borderWidth: 1, borderColor: colors.borderStrong })}
    >
      <T v="labelMd" style={{ fontVariant: ['tabular-nums'] }}>{label}</T>
    </Pressable>
  );
}

function CardButton({ kind, label, icon, iconRight, onPress, flex = 1 }: {
  kind: 'primary' | 'outline' | 'ghost'; label: string; icon?: IconName; iconRight?: IconName; onPress: () => void; flex?: number;
}) {
  const fg = kind === 'primary' ? colors.onPrimary : kind === 'outline' ? colors.primary : colors.onSurface;
  const box = {
    primary: { backgroundColor: colors.primary, borderColor: colors.primary },
    outline: { backgroundColor: colors.primaryTint, borderColor: colors.primaryBorder },
    ghost: { backgroundColor: colors.surface, borderColor: colors.borderStrong },
  }[kind];
  const ico = (name: IconName): ReactNode => <Icon name={name} size={18} color={fg} />;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [{ flex, height: 48, borderRadius: 14, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 8, transform: [{ scale: pressed ? 0.97 : 1 }] }, box]}
    >
      {icon && ico(icon)}
      <T v="labelLg" color={fg} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ flexShrink: 1 }}>{label}</T>
      {iconRight && ico(iconRight)}
    </Pressable>
  );
}

/** Pílula de informação da série: não trunca; o conjunto quebra linha se faltar espaço. */
function Pill({ label, strong }: { label: string; strong?: boolean }) {
  return (
    <View
      style={{
        paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1,
        backgroundColor: strong ? colors.primary : colors.surfaceHigh,
        borderColor: strong ? colors.primary : colors.borderStrong,
      }}
    >
      <T v="labelMd" color={strong ? colors.onPrimary : colors.onSurface} style={{ fontVariant: ['tabular-nums'] }}>{label}</T>
    </View>
  );
}
