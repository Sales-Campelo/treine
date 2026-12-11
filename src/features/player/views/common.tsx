import { useRouter } from 'expo-router';
import { SheetModal, useSheetBottomPadding } from '../../../shared/components/insets';
import React, { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { canDrawOverlay, openOverlaySettings, overlaySupported } from '../../../../modules/treine-overlay/src';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getExercise } from '../../../core/catalog/exercises';
import { MUSCLES } from '../../../core/catalog/muscles';
import { useApp } from '../../../core/store/appStore';
import { colors, radius, space } from '../../../core/theme/tokens';
import { mmss } from '../../../core/utils/format';
import { ExerciseThumb } from '../../../shared/components/ExerciseAnimation';
import { Badge, Icon, IconButton, IconName, PillButton, T, Toggle, styles } from '../../../shared/components/ui';
import { doneCount, exerciseProgress, ExerciseStatus } from '../engine/progress';
import { clock, currentPhase } from '../engine/timerMachine';
import { usePlayer } from '../playerStore';

/** Janela do toque duplo no "Voltar". */
export const DOUBLE_BACK_MS = 1000;

/**
 * Botão "Voltar" do player: 1 toque zera o cronômetro e continua na série atual (RESTART);
 * 2 toques em menos de 1 s voltam para a série anterior (PREV).
 */
export function useBackPress() {
  const dispatch = usePlayer((s) => s.dispatch);
  const last = useRef(0);
  return useCallback(() => {
    const now = Date.now();
    const double = now - last.current < DOUBLE_BACK_MS;
    last.current = double ? 0 : now;
    dispatch({ type: double ? 'PREV' : 'RESTART' });
  }, [dispatch]);
}

/** Dados derivados comuns às 3 views do player. */
export function usePlayerView(now: number) {
  const timer = usePlayer((s) => s.timer);
  const items = usePlayer((s) => s.items);
  const session = usePlayer((s) => s.session);
  const drafts = usePlayer((s) => s.drafts);
  const phase = currentPhase(timer);
  const c = clock(timer, now);
  // Bloco exibido: o da fase atual; em descanso entre blocos, mostra o próximo trabalho.
  let block = phase?.ref?.blockIndex ?? 0;
  if (phase?.kind === 'REST') {
    const nextWork = timer.plan.slice(timer.index + 1).find((p) => p.kind === 'ACTIVE_WORK');
    if (nextWork?.ref && nextWork.ref.blockIndex !== block) block = nextWork.ref.blockIndex;
  }
  if (timer.status === 'COMPLETED') block = Math.max(0, items.length - 1);
  const item = items[block];
  const exercise = getExercise(item?.exerciseId);
  const isPaused = timer.status === 'PAUSED';
  const effective = isPaused ? timer.pausedFrom : timer.status;
  return { timer, items, session, drafts, phase, clock: c, block, item, exercise, effective, isPaused };
}

export const muscleList = (ex: ReturnType<typeof getExercise>) =>
  ex?.muscles.filter((m) => m.role !== 'stabilizer').map((m) => MUSCLES[m.muscle].name).join(', ') ?? '';

/** Sai do player sem encerrar: o treino segue no card flutuante (MiniPlayer) e na notificação. */
export function minimizePlayer(router: ReturnType<typeof useRouter>) {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function PlayerTopBar({ sessionMs, right, onClose }: { sessionMs: number; right?: ReactNode; onClose: () => void }) {
  const router = useRouter();
  const wide = useWindowDimensions().width >= 400;
  const sessionId = usePlayer((s) => s.session?.id);
  const floating = useApp((s) => s.profile.prefs.floatingWindow !== false);
  const [askOverlay, setAskOverlay] = useState(false);
  const sheetPad = useSheetBottomPadding();

  // 1ª minimização do treino sem a permissão: explica a bolha sobre outros apps antes de sair.
  const minimize = () => {
    if (floating && sessionId && overlayAskedFor !== sessionId && overlaySupported() && !canDrawOverlay()) {
      overlayAskedFor = sessionId;
      setAskOverlay(true);
      return;
    }
    minimizePlayer(router);
  };
  const closeAsk = (allow: boolean) => {
    setAskOverlay(false);
    if (allow) openOverlaySettings();
    minimizePlayer(router);
  };

  return (
    <View style={[styles.rowBetween, { paddingHorizontal: space.margin, paddingVertical: 8, gap: 6 }]}>
      <View style={[styles.row, { gap: 6 }]}>
        <IconButton icon="close" size={42} onPress={onClose} label="Fechar treino" />
        <IconButton icon="picture-in-picture-bottom-right" size={42} iconSize={20} color={colors.primary} onPress={minimize} label="Minimizar treino em card flutuante" />
      </View>
      <View style={[styles.row, { gap: 6, backgroundColor: colors.surfaceHigh, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full }]}>
        <Icon name="timer-outline" size={18} color={colors.primary} />
        <T v="labelLg" style={{ fontVariant: ['tabular-nums'] }}>{mmss(sessionMs)}</T>
        {wide && <T v="bodySm" color={colors.textMuted}>total</T>}
      </View>
      <View style={{ minWidth: 44, alignItems: 'flex-end' }}>{right}</View>
      <SheetModal visible={askOverlay} onRequestClose={() => closeAsk(false)}>
        <Pressable style={{ flex: 1, backgroundColor: colors.scrim, justifyContent: 'flex-end' }} onPress={() => closeAsk(false)}>
          <Pressable style={{ backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.lg, paddingBottom: sheetPad, gap: 12 }}>
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="picture-in-picture-bottom-right" size={26} color={colors.primary} />
            </View>
            <T v="headlineMd">Treino sobre outros apps</T>
            <T v="bodyMd" color={colors.textMuted}>
              Para acompanhar o timer e concluir séries enquanto usa outros apps, ative “Exibir sobre outros apps” para o Treine na tela que vai abrir. Depois é só voltar.
            </T>
            <PillButton label="Permitir" icon="check" onPress={() => closeAsk(true)} />
            <PillButton label="Agora não" variant="ghost" onPress={() => closeAsk(false)} />
          </Pressable>
        </Pressable>
      </SheetModal>
    </View>
  );
}

/** Treino em que já pedimos a permissão da bolha (uma vez por treino). */
let overlayAskedFor: string | null = null;

/** Permissão "Exibir sobre outros apps", reconferida quando o app volta (o usuário pode ter mudado). */
function useOverlayPermission() {
  const [granted, setGranted] = useState(canDrawOverlay);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') setGranted(canDrawOverlay());
    });
    return () => sub.remove();
  }, []);
  return granted;
}

export function TopAction({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.row, { gap: 6, backgroundColor: colors.surface, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.full }]}>
      <Icon name={icon} size={18} color={colors.textSubtle} />
      <T v="labelLg" color={colors.textSubtle}>{label}</T>
    </Pressable>
  );
}

export function StatusBadges({ items, extra }: { items: string[]; extra?: ReactNode }) {
  return (
    <View style={[styles.row, { gap: 8, flexWrap: 'wrap' }]}>
      <Badge label="EM ANDAMENTO" tone="primary" dot />
      {items.map((t) => <Badge key={t} label={t} tone="muted" />)}
      {extra}
    </View>
  );
}

const STATUS_LABEL: Record<ExerciseStatus, string> = { done: 'Feito', partial: 'Em andamento', pending: 'Pendente' };

/**
 * "Z/Y feitos": abre a lista de TODOS os exercícios do treino com o status de cada um
 * (feito, em andamento k/n, pendente). Tocar num exercício abre o "como fazer".
 */
export function ExercisesButton({ current }: { current: number }) {
  const router = useRouter();
  const plan = usePlayer((s) => s.timer.plan);
  const items = usePlayer((s) => s.items);
  const entries = usePlayer((s) => s.session?.entries);
  const [open, setOpen] = useState(false);
  const sheetPad = useSheetBottomPadding();
  const progress = exerciseProgress(plan, items.length, entries);
  const done = doneCount(progress);
  const show = (exerciseId: string) => {
    setOpen(false);
    router.push({ pathname: '/exercicio/[id]', params: { id: exerciseId } });
  };
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${done} de ${items.length} exercícios feitos. Ver todos`}
        hitSlop={6}
        style={({ pressed }) => [styles.row, { gap: 6, backgroundColor: colors.primaryTint, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.full, opacity: pressed ? 0.7 : 1 }]}
      >
        <Icon name="format-list-checks" size={16} color={colors.primary} />
        <T v="labelMd" color={colors.primary}>{done}/{items.length} feitos</T>
      </Pressable>
      <SheetModal visible={open} onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: colors.scrim, justifyContent: 'flex-end' }} onPress={() => setOpen(false)}>
          <Pressable style={{ backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.lg, paddingBottom: sheetPad, gap: 12, maxHeight: '80%' }}>
            <View style={styles.rowBetween}>
              <T v="headlineMd">Exercícios do treino</T>
              <Badge label={`${done}/${items.length} feitos`} tone="primary" />
            </View>
            <ScrollView contentContainerStyle={{ gap: 8 }} showsVerticalScrollIndicator={false}>
              {items.map((it, i) => {
                const ex = getExercise(it.exerciseId);
                const pr = progress[i];
                const isCurrent = i === current;
                const tone = pr.status === 'done' ? colors.primary : pr.status === 'partial' ? colors.primarySoft : colors.textMuted;
                return (
                  <Pressable
                    key={it.id}
                    disabled={!ex}
                    onPress={() => ex && show(ex.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`${ex?.name ?? 'Exercício'}: ${STATUS_LABEL[pr.status]}. Ver como fazer`}
                    style={({ pressed }) => [styles.row, { gap: 12, padding: 10, borderRadius: radius.lg, backgroundColor: isCurrent ? colors.surfaceHigh : colors.surfaceLow, borderWidth: isCurrent ? 1 : 0, borderColor: colors.primary, opacity: pressed ? 0.7 : 1 }]}
                  >
                    <ExerciseThumb exercise={ex} size={44} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <T v="labelLg" numberOfLines={1}>{i + 1}. {ex?.name ?? 'Round livre'}</T>
                      <T v="bodySm" color={colors.textMuted}>
                        {pr.planned > 0 ? `${pr.done}/${pr.planned} ${it.prescription.kind === 'martial' ? 'rounds' : 'séries'}` : ''}{isCurrent ? ' • atual' : ''}
                      </T>
                    </View>
                    <View style={[styles.row, { gap: 4 }]}>
                      <Icon name={pr.status === 'done' ? 'check-circle' : pr.status === 'partial' ? 'progress-clock' : 'circle-outline'} size={18} color={tone} />
                      <T v="labelMd" color={tone}>{STATUS_LABEL[pr.status]}</T>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </SheetModal>
    </>
  );
}

export function TipCard({ title, text, icon = 'lightbulb-on-outline' }: { title?: string; text: string; icon?: IconName }) {
  return (
    <View style={[styles.row, { gap: 14, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, alignItems: 'flex-start' }]}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={22} color={colors.primary} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        {title && <T v="labelLg" color={colors.primary}>{title}</T>}
        <T v="bodyMd" color={colors.textSubtle}>{text}</T>
      </View>
    </View>
  );
}

/** "Como fazer": passo a passo numerado da execução. */
export function HowTo({ steps, title = 'Como fazer' }: { steps: string[]; title?: string }) {
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, gap: 10 }}>
      <View style={[styles.row, { gap: 8 }]}>
        <Icon name="format-list-numbered" size={20} color={colors.primary} />
        <T v="labelLg" color={colors.primary}>{title}</T>
      </View>
      {steps.map((st, i) => (
        <View key={i} style={[styles.row, { gap: 10, alignItems: 'flex-start' }]}>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
            <T v="labelMd" color={colors.primary} style={{ fontSize: 11 }}>{i + 1}</T>
          </View>
          <T v="bodyMd" color={colors.textSubtle} style={{ flex: 1 }}>{st}</T>
        </View>
      ))}
    </View>
  );
}

/** Folha inferior fixa com mensagem + ações primárias. */
export function BottomDock({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.surfaceLow, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.margin, paddingBottom: space.margin + insets.bottom, gap: 14, borderTopWidth: 1, borderColor: colors.borderStrong }}>
      {children}
    </View>
  );
}

/** Modal de saída: finalizar → relatório; descartar; continuar. Também: preferências de áudio. */
export function useExitFlow() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const finish = () => {
    setOpen(false);
    const id = usePlayer.getState().finish();
    if (id) router.replace({ pathname: '/relatorio/[sessionId]', params: { sessionId: id } });
  };
  const discard = () => {
    setOpen(false);
    usePlayer.getState().discard();
    router.replace('/');
  };
  const minimize = () => {
    setOpen(false);
    minimizePlayer(router);
  };
  const sheetPad = useSheetBottomPadding();
  const sheet = (
    <SheetModal visible={open} onRequestClose={() => setOpen(false)}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' }} onPress={() => setOpen(false)}>
        <Pressable style={{ backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.lg, paddingBottom: sheetPad, gap: 12 }}>
          <T v="headlineMd">Encerrar treino?</T>
          <T v="bodyMd" color={colors.textMuted}>As séries concluídas serão salvas no histórico e o mapa de fadiga será atualizado.</T>
          <AudioPrefs />
          <PillButton label="Finalizar e ver relatório" icon="flag-checkered" onPress={finish} />
          <PillButton label="Minimizar (continua rodando)" icon="arrow-collapse-down" variant="secondary" onPress={minimize} />
          <PillButton label="Descartar treino" icon="delete-outline" variant="danger" onPress={discard} />
        </Pressable>
      </Pressable>
    </SheetModal>
  );
  return { openExit: () => setOpen(true), finish, sheet };
}

export function AudioPrefs() {
  const prefs = useApp((s) => s.profile.prefs);
  const setPrefs = useApp((s) => s.setPrefs);
  const overlayGranted = useOverlayPermission();
  // Voz só existe em treinos com Artes Marciais; musculação e calistenia usam apenas sons.
  const hasVoice = usePlayer((s) => s.items.some((i) => i.prescription.kind === 'martial'));
  const rows: { label: string; k: 'tts' | 'sounds' | 'haptics' }[] = [
    ...(hasVoice ? [{ label: 'Narração dos golpes (voz)', k: 'tts' as const }] : []),
    { label: 'Sons (gongo / bipes)', k: 'sounds' },
    { label: 'Vibração', k: 'haptics' },
  ];
  const floating = prefs.floatingWindow !== false;
  return (
    <View style={{ gap: 8, backgroundColor: colors.surfaceHigh, borderRadius: radius.lg, padding: space.md }}>
      {rows.map(({ label, k }) => (
        <View key={k} style={styles.rowBetween}>
          <T v="labelLg">{label}</T>
          <Toggle value={prefs[k]} onChange={(v) => setPrefs({ [k]: v })} />
        </View>
      ))}
      {overlaySupported() && (
        <View style={[styles.rowBetween, { gap: 8 }]}>
          <View style={{ flex: 1 }}>
            <T v="labelLg">Janela flutuante fora do app</T>
            {floating && !overlayGranted && (
              <Pressable onPress={() => openOverlaySettings()} hitSlop={6}>
                <T v="bodySm" color={colors.primary}>Permitir “Exibir sobre outros apps” ›</T>
              </Pressable>
            )}
          </View>
          <Toggle value={floating} onChange={(v) => setPrefs({ floatingWindow: v })} />
        </View>
      )}
    </View>
  );
}
