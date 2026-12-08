/**
 * Player de Artes Marciais (Apex Stealth: canvas #0A0A0A · cards #121316/#1A1C20 · ação Ice Blue #38BDF8).
 *
 *  ┌ Banner de fase ─ PREPARE-SE / ROUND ATIVO / DESCANSO / PAUSADO + "Round 3/7" + combo atual/próximo
 *  ├ Visor do combo ─ 1 – 2 – S1, cada golpe acende sincronizado com a narração (TTS)
 *  │                  + container da animação Lottie do golpe em destaque
 *  ├ Contador        ─ retângulo: fase + combo k/N + tempo do combo, barra segmentada (instrução de 10 s
 *  │                  + fatia de cada combo), golpes acendendo e a contagem do round embaixo. É a ÚNICA
 *  │                  zona de pausar/retomar (toque com luva), com trava de 700 ms contra toque duplo
 *  └ Dock           ─ voz, round anterior, pular fase, encerrar (botões menores, longe do anel)
 *
 * Tudo é derivado do relógio da FSM (timestamps absolutos): funciona offline, em background e
 * depois de restaurar o app. O áudio (gongo, bipes, TTS) é disparado pelos cues do plano.
 */
import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { STRIKES, titleOf } from '../../../core/catalog/martial/strikes';
import { martialRounds } from '../../../core/domain/martialRx';
import { MARTIAL_STYLE_LABEL, MartialRx } from '../../../core/domain/types';
import { useApp } from '../../../core/store/appStore';
import { colors, radius, space, type } from '../../../core/theme/tokens';
import { mmss, mmssCeil } from '../../../core/utils/format';
import { Icon, IconButton, PillButton, Segmented, T, styles } from '../../../shared/components/ui';
import { martialRoundClock, RoundClock, strikeHighlight } from '../../martial/callout';
import { StrikeAnimation } from '../../martial/StrikeAnimation';
import { StrikeVisor } from '../../martial/StrikeVisor';
import { PhaseRef } from '../engine/timerMachine';
import { draftKey, usePlayer } from '../playerStore';
import { AudioPrefs, PlayerTopBar, TopAction, useExitFlow, usePlayerView } from './common';

/** Toques no contador mais próximos que isso são ignorados (luva batendo duas vezes). */
const TAP_GUARD_MS = 700;

export function MartialPlayer({ now }: { now: number }) {
  const insets = useSafeAreaInsets();
  const v = usePlayerView(now);
  const dispatch = usePlayer((s) => s.dispatch);
  const setDraft = usePlayer((s) => s.setDraft);
  const prefs = useApp((s) => s.profile.prefs);
  const setPrefs = useApp((s) => s.setPrefs);
  const { openExit, finish, sheet } = useExitFlow();
  const [showPrefs, setShowPrefs] = useState(false);
  const lastTap = useRef(0);

  const { timer } = v;
  const rx = v.item?.prescription.kind === 'martial' ? (v.item.prescription as MartialRx) : undefined;
  const idle = timer.status === 'IDLE';
  const completed = timer.status === 'COMPLETED';
  const inRound = v.effective === 'ACTIVE_WORK';
  // No round: o round atual. Na preparação/descanso: o próximo. Concluído: o último.
  const upcoming = timer.plan.slice(timer.index).find((p) => p.kind === 'ACTIVE_WORK');
  const lastRound = [...timer.plan].reverse().find((p) => p.kind === 'ACTIVE_WORK');
  const ref: PhaseRef | undefined = inRound ? v.phase?.ref : completed ? lastRound?.ref : upcoming?.ref;
  // Linha do tempo do round: [instrução 10 s][combo 1][instrução 10 s][combo 2]…
  const roundPhaseMs = (inRound ? v.phase?.durationMs : completed ? lastRound?.durationMs : upcoming?.durationMs) ?? 0;
  const roundElapsed = inRound ? v.clock.elapsedMs : completed ? roundPhaseMs : 0;
  const rc = martialRoundClock(ref, roundElapsed, roundPhaseMs);
  const comboCount = ref?.combos?.length ?? (ref?.codes ? 1 : 0);
  const comboIdx = Math.min(rc.segIdx, Math.max(0, comboCount - 1));
  const instructing = inRound && !!ref?.segments && rc.inInstruction;
  const codes = ref?.combos?.[comboIdx] ?? ref?.codes;
  const totalRounds = ref?.rounds ?? (rx ? martialRounds(rx).length : 1);
  const round = ref?.round ?? 1;
  const roundsDone = v.session?.entries.filter((e) => e.blockIndex === v.block).length ?? 0;
  const callouts = ref?.callouts ?? [];
  const repeats = callouts.filter((_, i) => ref?.calloutShort?.[i]);
  const everyS = repeats.length > 1 ? Math.round((repeats[1] - repeats[0]) / 1000) : rx?.calloutEveryS ?? 0;

  const hl = inRound ? strikeHighlight(callouts, codes, v.clock.elapsedMs, prefs.ttsRate, ref?.calloutShort, ref?.calloutText) : { index: -1, calls: 0 };
  const animCode = codes ? codes[hl.index >= 0 ? hl.index : 0] : undefined;
  const intensity = v.drafts[draftKey(v.block, ref?.entryIndex ?? 0)]?.intensity ?? 0.8;

  const status =
    idle ? { label: 'PRONTO', color: colors.textSubtle }
    : completed ? { label: 'CONCLUÍDO', color: colors.success }
    : v.isPaused ? { label: 'PAUSADO', color: colors.warning }
    : v.effective === 'PREPARE' ? { label: 'PREPARE-SE', color: colors.warning }
    : v.effective === 'REST' ? { label: 'DESCANSO', color: colors.success }
    : instructing ? { label: 'INSTRUÇÃO', color: colors.warning }
    : { label: 'ROUND ATIVO', color: colors.primary };
  const firstWorkMs = ref?.workMs ?? upcoming?.durationMs ?? (rx?.workS ?? 180) * 1000;
  // Embaixo: contagem do round (só trabalho; congela na instrução). Preparação/descanso: tempo da fase.
  const display = idle ? mmss(firstWorkMs) : completed ? '00:00' : inRound ? mmssCeil(rc.workLeftMs) : mmssCeil(v.clock.remainingMs ?? 0);
  const comboTitle = codes ? (comboCount > 1 ? titleOf(codes) : ref?.comboTitle ?? titleOf(codes)) : 'Round livre';

  const onRing = () => {
    const t = Date.now();
    if (t - lastTap.current < TAP_GUARD_MS || completed) return;
    lastTap.current = t;
    if (idle) dispatch({ type: 'START' });
    else dispatch({ type: v.isPaused ? 'RESUME' : 'PAUSE' });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <PlayerTopBar sessionMs={v.clock.sessionMs} onClose={openExit} right={<TopAction icon="tune-variant" label="Áudio" onPress={() => setShowPrefs((x) => !x)} />} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.margin, paddingBottom: 130 + insets.bottom, gap: space.md }} showsVerticalScrollIndicator={false}>
        {showPrefs && <AudioPrefs />}

        {/* Banner de fase */}
        <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, gap: 8, borderLeftWidth: 4, borderLeftColor: status.color }} accessibilityRole="header">
          <View style={styles.rowBetween}>
            <View style={[styles.row, { gap: 8, backgroundColor: `${status.color}26`, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 6 }]}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: status.color }} />
              <T v="labelLg" color={status.color} style={{ letterSpacing: 1.5 }}>{status.label}</T>
            </View>
            <T v="labelLg" color={colors.textSubtle}>Round {Math.min(round, totalRounds)}/{totalRounds}</T>
          </View>
          <T v="labelMd" color={colors.textMuted}>{instructing ? 'PRÓXIMO COMBO' : inRound ? 'COMBO ATUAL' : completed ? 'ÚLTIMO COMBO' : 'PRÓXIMO COMBO'}</T>
          <T v="headlineMd" numberOfLines={2}>{comboTitle}</T>
          <T v="bodySm" color={colors.textSubtle} numberOfLines={1}>
            {v.exercise?.name ?? 'Shadow boxing'}{v.exercise?.attributes.style ? ` • ${MARTIAL_STYLE_LABEL[v.exercise.attributes.style]}` : ''}
          </T>
        </View>

        {/* Contador retangular = zona segura de pausar/retomar */}
        <RoundCounter
          onPress={onRing}
          disabled={completed}
          accessibilityLabel={idle ? 'Iniciar treino' : v.isPaused ? 'Retomar' : 'Pausar'}
          status={status}
          rc={rc}
          live={inRound}
          instructing={instructing}
          comboIdx={comboIdx}
          comboCount={comboCount}
          phaseProgress={idle ? 0 : completed ? 1 : v.clock.progress}
          phaseLeftMs={v.clock.remainingMs ?? 0}
          codes={codes}
          active={hl.index}
          display={display}
          hint={completed ? 'Treino concluído' : idle ? 'Toque para começar' : v.isPaused ? 'Toque para retomar' : 'Toque para pausar'}
          hintIcon={completed ? 'flag-checkered' : idle || v.isPaused ? 'play' : 'gesture-tap'}
          roundLabel={inRound || idle || completed ? 'TEMPO DO ROUND' : v.effective === 'REST' ? 'DESCANSO' : 'PREPARAÇÃO'}
        />

        {/* Animação do golpe em destaque */}
        {codes && (
          <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md }}>
            <StrikeAnimation code={animCode} stance={rx?.stance} trigger={`${timer.index}:${hl.calls}:${hl.index}`} playing={inRound && !v.isPaused && hl.index >= 0} />
          </View>
        )}

        {/* Progresso + narração + intensidade */}
        <View style={[styles.row, { gap: 10 }]}>
          <MiniStat label="Rounds">
            <T v="headlineLg">{roundsDone}<T v="bodyMd" color={colors.textMuted}>/{totalRounds}</T></T>
            <View style={[styles.row, { gap: 4, flexWrap: 'wrap', justifyContent: 'center' }]}>
              {Array.from({ length: Math.min(totalRounds, 12) }, (_, i) => (
                <View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: i < roundsDone ? colors.primary : colors.surfaceHighest }} />
              ))}
            </View>
          </MiniStat>
          <MiniStat label="Narração">
            <Icon name={prefs.tts ? 'account-voice' : 'microphone-off'} size={26} color={prefs.tts ? colors.primary : colors.textMuted} />
            <T v="bodySm" color={colors.textSubtle}>{prefs.tts ? `a cada ${everyS}s` : 'só visual'}</T>
          </MiniStat>
          <MiniStat label="Golpes">
            <T v="headlineLg" color={colors.primary}>{codes?.length ?? 0}</T>
            <T v="bodySm" color={colors.textSubtle} numberOfLines={1}>{codes ? [...new Set(codes.map((c) => STRIKES[c]?.category))].length : 0} tipo(s)</T>
          </MiniStat>
        </View>

        <View style={{ gap: 8 }}>
          <T v="labelLg" color={colors.textSubtle}>INTENSIDADE DO ROUND</T>
          <Segmented
            value={intensity <= 0.6 ? 'low' : intensity >= 0.95 ? 'high' : 'mid'}
            onChange={(k) => setDraft(draftKey(v.block, ref?.entryIndex ?? 0), { intensity: k === 'low' ? 0.6 : k === 'high' ? 1 : 0.8 })}
            options={[{ key: 'low', label: 'Técnica' }, { key: 'mid', label: 'Moderada' }, { key: 'high', label: 'Alta' }]}
          />
        </View>
      </ScrollView>

      {/* Dock — longe do contador para não pausar sem querer */}
      <View style={{ position: 'absolute', left: space.margin, right: space.margin, bottom: insets.bottom + 16 }}>
        {completed ? (
          <PillButton label="Ver relatório" icon="flag-checkered" onPress={finish} />
        ) : (
          <View style={{ backgroundColor: colors.surface, borderRadius: radius.xl, padding: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.borderStrong }}>
            <IconButton icon={prefs.tts ? 'account-voice' : 'microphone-off'} size={52} bg={colors.surfaceHigh} color={prefs.tts ? colors.onSurface : colors.textMuted} label="Alternar narração" onPress={() => setPrefs({ tts: !prefs.tts })} />
            <IconButton icon="skip-previous" size={52} bg={colors.surfaceHigh} label="Round anterior" onPress={() => dispatch({ type: 'PREV' })} />
            <IconButton icon="skip-next" size={52} bg={colors.surfaceHigh} label="Pular fase" onPress={() => dispatch({ type: 'SKIP' })} />
            <IconButton icon="stop" size={52} bg={colors.surfaceHigh} color={colors.danger} label="Encerrar treino" onPress={openExit} />
          </View>
        )}
      </View>
      {sheet}
    </View>
  );
}

function MiniStat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 12, alignItems: 'center', gap: 4, minHeight: 104, justifyContent: 'center' }}>
      <T v="bodySm" color={colors.textSubtle}>{label}</T>
      {children}
    </View>
  );
}

interface RoundCounterProps {
  onPress: () => void;
  disabled: boolean;
  accessibilityLabel: string;
  status: { label: string; color: string };
  rc: RoundClock;
  /** Round em andamento (a barra acompanha o relógio). */
  live: boolean;
  instructing: boolean;
  comboIdx: number;
  comboCount: number;
  phaseProgress: number;
  phaseLeftMs: number;
  codes?: string[];
  active: number;
  display: string;
  hint: string;
  hintIcon: React.ComponentProps<typeof Icon>['name'];
  roundLabel: string;
}

/**
 * Contador retangular do round: topo com fase + combo k/N + tempo do combo; barra segmentada
 * (trecho de instrução esmaecido + fatia de trabalho de cada combo); golpes do combo; contagem embaixo.
 */
function RoundCounter(p: RoundCounterProps) {
  const { rc, live, status } = p;
  const segs = rc.segments;
  const multi = p.comboCount > 1;
  const comboTime = p.instructing ? `Instrução ${mmssCeil(rc.instrLeftMs)}` : mmssCeil(live ? rc.comboLeftMs : rc.segments[p.comboIdx] ? rc.segments[p.comboIdx].workEnd - rc.segments[p.comboIdx].workStart : 0);
  return (
    <Pressable
      onPress={p.onPress}
      disabled={p.disabled}
      accessibilityRole="button"
      accessibilityLabel={p.accessibilityLabel}
      style={({ pressed }) => ({
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        borderWidth: 2,
        borderColor: `${status.color}66`,
        padding: space.md,
        gap: 14,
        opacity: pressed ? 0.85 : 1,
        transform: [{ scale: pressed ? 0.99 : 1 }],
      })}
    >
      {/* Topo: fase + combo + tempo do combo */}
      <View style={styles.rowBetween}>
        <T v="labelLg" color={status.color} style={{ letterSpacing: 2 }}>{status.label}</T>
        {p.codes && (
          <T v="labelLg" color={p.instructing ? colors.warning : colors.primary}>
            {multi ? `Combo ${p.comboIdx + 1}/${p.comboCount} • ` : ''}{comboTime}
          </T>
        )}
      </View>

      {/* Barra segmentada: instrução (esmaecida) + fatia de trabalho de cada combo */}
      {live ? (
        <View style={{ flexDirection: 'row', gap: 4, height: 12 }}>
          {segs.map((g, k) => {
            const instrMs = g.workStart - g.instrStart;
            const workMs = g.workEnd - g.workStart;
            const past = k < rc.segIdx;
            const cur = k === rc.segIdx;
            const instrFill = past ? 1 : cur ? rc.instrProgress : 0;
            const workFill = past ? 1 : cur ? rc.comboProgress : 0;
            return (
              <View key={k} style={{ flex: instrMs + workMs, flexDirection: 'row', borderRadius: 4, overflow: 'hidden', backgroundColor: colors.surfaceHighest }}>
                {instrMs > 0 && (
                  <View style={{ flex: instrMs, backgroundColor: `${colors.warning}33` }}>
                    <View style={{ width: `${instrFill * 100}%`, height: '100%', backgroundColor: colors.warning }} />
                  </View>
                )}
                <View style={{ flex: workMs }}>
                  <View style={{ width: `${workFill * 100}%`, height: '100%', backgroundColor: cur ? colors.primary : colors.primarySoft }} />
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={{ height: 12, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.surfaceHighest }}>
          <View style={{ width: `${p.phaseProgress * 100}%`, height: '100%', backgroundColor: status.color }} />
        </View>
      )}

      {/* Golpes do combo */}
      {p.codes ? (
        <StrikeVisor codes={p.codes} active={p.active} />
      ) : (
        <T v="bodyMd" color={colors.textMuted} style={{ textAlign: 'center' }}>Round livre: combine golpes à vontade.</T>
      )}

      {/* Contagem embaixo */}
      <View style={{ backgroundColor: colors.surfaceHigh, borderRadius: radius.md, paddingVertical: 10, alignItems: 'center', gap: 2 }}>
        <T v="labelMd" color={colors.textMuted} style={{ letterSpacing: 1.5 }}>{p.roundLabel}{p.instructing ? ' • PARADO' : ''}</T>
        <T style={[type.metric, { fontSize: 56, lineHeight: 64, color: p.instructing ? colors.textMuted : colors.onSurface }]}>{p.display}</T>
        <View style={[styles.row, { gap: 6 }]}>
          <Icon name={p.hintIcon} size={16} color={colors.textMuted} />
          <T v="bodySm" color={colors.textMuted}>{p.hint}</T>
        </View>
      </View>
    </Pressable>
  );
}
