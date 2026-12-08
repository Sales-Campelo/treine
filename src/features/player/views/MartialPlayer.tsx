/**
 * Player de Artes Marciais (Apex Stealth: canvas #0A0A0A · cards #121316/#1A1C20 · ação Ice Blue #38BDF8).
 *
 *  ┌ Banner de fase ─ PREPARE-SE / ROUND ATIVO / DESCANSO / PAUSADO + "Round 3/7" + combo atual/próximo
 *  ├ Visor do combo ─ 1 – 2 – S1, cada golpe acende sincronizado com a narração (TTS)
 *  │                  + container da animação Lottie do golpe em destaque
 *  ├ Anel central   ─ cronômetro regressivo; é a ÚNICA zona de pausar/retomar (toque com luva):
 *  │                  área grande, isolada dos outros botões, com trava de 700 ms contra toque duplo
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
import { ProgressRing } from '../../../shared/components/charts';
import { Icon, IconButton, PillButton, Segmented, T, styles } from '../../../shared/components/ui';
import { currentCallout, strikeHighlight } from '../../martial/callout';
import { StrikeAnimation } from '../../martial/StrikeAnimation';
import { StrikeVisor } from '../../martial/StrikeVisor';
import { PhaseRef } from '../engine/timerMachine';
import { draftKey, usePlayer } from '../playerStore';
import { AudioPrefs, PlayerTopBar, TopAction, useExitFlow, usePlayerView } from './common';

/** Toques no anel mais próximos que isso são ignorados (luva batendo duas vezes). */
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
  // Round com vários combos: o visor mostra o combo da narração atual (antes da 1ª, o primeiro).
  const callIdx = inRound ? currentCallout(ref?.callouts, v.clock.elapsedMs) : -1;
  const comboCount = ref?.combos?.length ?? (ref?.codes ? 1 : 0);
  // Vários combos: cada um tem a sua fatia de tempo do round; o visor segue a janela atual.
  const windows = ref?.comboWindows;
  const winIdx = inRound && windows?.length ? Math.max(0, windows.findLastIndex((w) => w <= v.clock.elapsedMs)) : 0;
  const roundMs = (inRound ? v.phase?.durationMs : upcoming?.durationMs) ?? 0;
  const winEnd = windows ? (windows[winIdx + 1] ?? roundMs) : roundMs;
  const winStart = windows?.[winIdx] ?? 0;
  const winLeftMs = inRound ? Math.max(0, winEnd - v.clock.elapsedMs) : winEnd - winStart;
  const winProgress = inRound && winEnd > winStart ? Math.min(1, (v.clock.elapsedMs - winStart) / (winEnd - winStart)) : 0;
  const codes = windows?.length ? ref?.combos?.[winIdx] ?? ref?.codes : (callIdx >= 0 ? ref?.calloutCodes?.[callIdx] : undefined) ?? ref?.codes;
  const totalRounds = ref?.rounds ?? (rx ? martialRounds(rx).length : 1);
  const round = ref?.round ?? 1;
  const roundsDone = v.session?.entries.filter((e) => e.blockIndex === v.block).length ?? 0;
  const callouts = ref?.callouts ?? [];
  const everyS = callouts.length > 1 ? Math.round((callouts[1] - callouts[0]) / 1000) : rx?.calloutEveryS ?? 0;

  const hl = inRound ? strikeHighlight(callouts, codes, v.clock.elapsedMs, prefs.ttsRate) : { index: -1, calls: 0 };
  const animCode = codes ? codes[hl.index >= 0 ? hl.index : 0] : undefined;
  const intensity = v.drafts[draftKey(v.block, ref?.entryIndex ?? 0)]?.intensity ?? 0.8;

  const status =
    idle ? { label: 'PRONTO', color: colors.textSubtle }
    : completed ? { label: 'CONCLUÍDO', color: colors.success }
    : v.isPaused ? { label: 'PAUSADO', color: colors.warning }
    : v.effective === 'PREPARE' ? { label: 'PREPARE-SE', color: colors.warning }
    : v.effective === 'REST' ? { label: 'DESCANSO', color: colors.success }
    : { label: 'ROUND ATIVO', color: colors.primary };
  const ringColor = v.isPaused ? colors.textMuted : v.effective === 'REST' ? colors.success : v.effective === 'PREPARE' ? colors.warning : colors.primary;
  const firstWorkS = upcoming?.durationMs ?? (rx?.workS ?? 180) * 1000;
  const display = idle ? mmss(firstWorkS) : completed ? '00:00' : mmssCeil(v.clock.remainingMs ?? 0);
  const comboTitle = codes ? (comboCount > 1 ? titleOf(codes) : ref?.comboTitle ?? titleOf(codes)) : 'Round livre';
  const comboPos =
    comboCount > 1
      ? `Combo ${winIdx + 1}/${comboCount} • ${mmssCeil(winLeftMs)}${inRound ? '' : ` cada`}`
      : null;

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
          <T v="labelMd" color={colors.textMuted}>{inRound ? 'COMBO ATUAL' : completed ? 'ÚLTIMO COMBO' : 'PRÓXIMO COMBO'}</T>
          <T v="headlineMd" numberOfLines={2}>{comboTitle}</T>
          {comboPos && (
            <View style={{ gap: 6 }}>
              <T v="labelMd" color={colors.primary}>{comboPos}</T>
              {inRound && (
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {Array.from({ length: comboCount }, (_, k) => (
                    <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.surfaceHighest, overflow: 'hidden' }}>
                      <View style={{ width: `${(k < winIdx ? 1 : k === winIdx ? winProgress : 0) * 100}%`, height: '100%', backgroundColor: colors.primary }} />
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
          <T v="bodySm" color={colors.textSubtle} numberOfLines={1}>
            {v.exercise?.name ?? 'Shadow boxing'}{v.exercise?.attributes.style ? ` • ${MARTIAL_STYLE_LABEL[v.exercise.attributes.style]}` : ''}
          </T>
        </View>

        {/* Visor sequencial + animação do golpe */}
        <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, gap: 12 }}>
          {codes ? <StrikeVisor codes={codes} active={hl.index} /> : <T v="bodyMd" color={colors.textMuted} style={{ textAlign: 'center' }}>Round livre: combine golpes à vontade.</T>}
          <StrikeAnimation code={animCode} stance={rx?.stance} trigger={`${timer.index}:${hl.calls}:${hl.index}`} playing={inRound && !v.isPaused && hl.index >= 0} />
        </View>

        {/* Anel central = zona segura de pausar/retomar */}
        <Pressable
          onPress={onRing}
          disabled={completed}
          accessibilityRole="button"
          accessibilityLabel={idle ? 'Iniciar treino' : v.isPaused ? 'Retomar' : 'Pausar'}
          style={({ pressed }) => ({ alignSelf: 'center', borderRadius: 999, padding: 8, opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}
        >
          <ProgressRing size={250} stroke={16} progress={idle ? 0 : completed ? 1 : v.clock.progress} color={ringColor}>
            <T v="labelLg" color={ringColor} style={{ letterSpacing: 2 }}>{status.label}</T>
            <T style={[type.metric, { fontSize: 64, lineHeight: 72 }]}>{display}</T>
            <View style={[styles.row, { gap: 6 }]}>
              <Icon name={completed ? 'flag-checkered' : idle || v.isPaused ? 'play' : 'gesture-tap'} size={16} color={colors.textMuted} />
              <T v="bodySm" color={colors.textMuted}>
                {completed ? 'Treino concluído' : idle ? 'Toque para começar' : v.isPaused ? 'Toque para retomar' : 'Toque para pausar'}
              </T>
            </View>
          </ProgressRing>
        </Pressable>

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

      {/* Dock — longe do anel para não pausar sem querer */}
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
