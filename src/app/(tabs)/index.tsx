import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { MODALITY_LABEL, Modality } from '../../core/domain/types';
import { useApp } from '../../core/store/appStore';
import { colors, glow, radius, space } from '../../core/theme/tokens';
import { sameDay, startOfDay, WEEKDAYS_SHORT } from '../../core/utils/format';
import { quoteOfDay } from '../../core/catalog/quotes';
import { activeRoutineOf, nextWorkout, plannedOn, queueOf } from '../../core/domain/routinePlan';
import { useActiveSession } from '../../features/workouts/useStartWorkout';
import { firstName } from '../../core/store/initialState';
import { Screen, TabHeader } from '../../shared/components/Screen';
import { Badge, Card, HeroGradient, Icon, MODALITY_ICON, PillButton, SectionTitle, T, styles } from '../../shared/components/ui';

const DAY = 86_400_000;
const MODALITY_SUB: Record<Modality, string> = {
  strength: 'Registro livre de séries e cargas',
  martial: 'Cronômetro de rounds e intervalos',
  calisthenics: 'Peso corporal, barras e isometria',
};

export default function Home() {
  const router = useRouter();
  const { profile, routines, sessions, schedule, activeRoutineId, measurements } = useApp();
  const name = firstName(profile);
  const openTemplates = () => router.push({ pathname: '/exercicios', params: { tab: 'prontos' } });
  const active = useActiveSession();
  // Semana corrente (segunda → domingo)
  const [today] = useState(() => startOfDay(Date.now()));
  const [now] = useState(() => Date.now());
  const next = nextWorkout(routines, sessions, schedule, now, activeRoutineId);
  const activeRoutine = activeRoutineOf(routines, sessions, activeRoutineId);
  const quote = quoteOfDay(today);
  const openPreview = () => {
    if (next) router.push({ pathname: '/treino/[routineId]', params: { routineId: next.routine.id, day: next.day.id } });
  };
  // Fila: o que vem depois do próximo (só quando o próximo veio da fila)
  const afterNext = next?.source === 'queue' ? queueOf(next.routine).filter((d) => d.id !== next.day.id && d.items.length)[0] : undefined;
  const week = useMemo(() => {
    const dow = (new Date(today).getDay() + 6) % 7;
    const monday = today - dow * DAY;
    return Array.from({ length: 7 }, (_, i) => {
      const t = monday + i * DAY;
      return {
        t,
        today: t === today,
        trained: sessions.some((s) => s.status === 'completed' && sameDay(s.startedAt, t)),
        planned: t >= today && plannedOn(t, routines, schedule, today).length > 0,
      };
    });
  }, [sessions, schedule, routines, today]);
  const whenLabel = next?.scheduledFor == null || next.scheduledFor === today
    ? 'Hoje'
    : new Date(next.scheduledFor).toLocaleDateString('pt-BR', { weekday: 'long' });
  const exerciseCount = next?.day.items.length ?? 0;
  const sourceLabel = next?.source === 'weekday' ? 'PRÓXIMO TREINO • DIA FIXO' : next?.source === 'date' ? 'PRÓXIMO TREINO • AGENDADO' : 'PRÓXIMO TREINO • FILA';

  return (
    <Screen header={<TabHeader title="Treinos" />}>
      <View style={{ marginTop: 4, marginBottom: space.lg }}>
        <T v="headlineXl">{name ? `Olá, ${name} 🔥` : 'Olá! 🔥'}</T>
        <T v="bodyMd" color={colors.textSubtle}>
          {sessions.length === 0 ? 'Bora para o primeiro treino?' : measurements.length ? 'Atualize seu peso e suas medidas no app' : 'Registre seu peso no Perfil para cálculos mais precisos'}
        </T>
      </View>

      {/* Faixa semanal */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }} style={{ marginHorizontal: -space.margin, paddingHorizontal: space.margin, marginBottom: space.lg }}>
        {week.map((d) => {
          const date = new Date(d.t);
          return (
            <Pressable
              key={d.t}
              accessibilityRole="button"
              accessibilityLabel={`Calendário ${date.getDate()}`}
              onPress={() => router.push({ pathname: '/calendario', params: { date: String(d.t) } })}
              style={({ pressed }) => [{ width: d.today ? 76 : 64, height: d.today ? 92 : 80, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: d.today ? colors.primary : colors.surface, alignSelf: 'center', borderWidth: !d.today && d.planned ? 1 : 0, borderColor: colors.outlineVariant, borderStyle: 'dashed', transform: [{ scale: pressed ? 0.95 : 1 }] }, d.today && glow]}
            >
              <T v="labelLg" color={d.today ? colors.bg : colors.textSubtle} style={d.today && { textTransform: 'uppercase' }}>{WEEKDAYS_SHORT[date.getDay()]}</T>
              <T v="headlineLg" color={d.today ? colors.bg : colors.onSurface} style={d.today && { fontSize: 30, lineHeight: 34 }}>{date.getDate()}</T>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: d.trained ? (d.today ? colors.bg : colors.primary) : d.today ? colors.bg : colors.surfaceHighest }} />
            </Pressable>
          );
        })}
      </ScrollView>

      {active && (
        <Card style={{ marginBottom: space.md, borderColor: colors.primary, flexDirection: 'row', alignItems: 'center', gap: 12 }} onPress={() => router.push({ pathname: '/player/[sessionId]', params: { sessionId: active.id } })}>
          <Icon name="timer-sand" size={26} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <T v="labelMd" color={colors.primary}>TREINO EM ANDAMENTO</T>
            <T v="labelLg" numberOfLines={1}>{active.title}</T>
          </View>
          <Icon name="chevron-right" size={24} color={colors.textMuted} />
        </Card>
      )}

      {/* Próximo treino */}
      <HeroGradient style={{ padding: space.md + 4, borderWidth: 1, borderColor: colors.border, marginBottom: space.xl }}>
        {next ? (
          <>
            <View style={[styles.rowBetween, { marginBottom: 14, gap: 8 }]}>
              <Badge label={next.routine.name} tone="muted" dot style={{ backgroundColor: 'rgba(255,255,255,0.06)', flexShrink: 1 }} />
              <Badge label={`Semana ${Math.max(1, Math.ceil(sessions.length / profile.weeklyTarget))}`} tone="muted" />
            </View>
            <View style={[styles.row, { gap: 6, marginBottom: 6 }]}>
              <Icon name={next.source === 'queue' ? 'sync' : 'calendar-check'} size={16} color={colors.primary} />
              <T v="labelLg" color={colors.primary}>{sourceLabel}</T>
            </View>
            <T v="headlineLg" style={{ fontSize: 26, lineHeight: 32 }}>{next.day.name}</T>
            <T v="bodyMd" color={colors.textSubtle} style={{ marginTop: 4, marginBottom: afterNext ? 4 : space.md }}>
              <T v="bodyMd" color={colors.textSubtle} style={{ textTransform: 'capitalize' }}>{whenLabel}</T> • ~{next.day.estMinutes} min • {exerciseCount} exercício{exerciseCount > 1 ? 's' : ''}
            </T>
            {afterNext && <T v="bodySm" color={colors.textMuted} style={{ marginBottom: space.md }}>Depois: {afterNext.name}</T>}
            <PillButton label="Abrir Próximo Treino" icon="arrow-right-circle-outline" onPress={openPreview} />
          </>
        ) : (
          <>
            <T v="labelLg" color={colors.primary} style={{ marginBottom: 6 }}>COMECE POR AQUI</T>
            <T v="headlineLg" style={{ marginBottom: 6 }}>Crie sua primeira rotina</T>
            <T v="bodyMd" color={colors.textSubtle} style={{ marginBottom: space.md }}>Monte os treinos A, B, C… e escolha dias fixos ou deixe a fila girar sozinha.</T>
            <PillButton label="Criar nova rotina de treino" icon="plus" onPress={() => router.push('/rotina/nova')} />
            <PillButton label="Ver treinos prontos" icon="compass-outline" variant="secondary" style={{ marginTop: 10 }} onPress={openTemplates} />
          </>
        )}
        <View style={{ height: 1, backgroundColor: colors.borderStrong, marginVertical: space.md }} />
        {/* Frase motivacional do dia (muda automaticamente a cada dia) */}
        <View style={[styles.row, { gap: 10, alignItems: 'flex-start' }]}>
          <Icon name="format-quote-open" size={22} color={colors.primary} />
          <T v="bodyMd" color={colors.onSurfaceVariant} style={{ flex: 1, fontStyle: 'italic' }}>{quote}</T>
        </View>
      </HeroGradient>

      {/* Meus treinos */}
      <SectionTitle
        title="Meus treinos"
        right={
          <View style={[styles.row, { gap: 12 }]}>
            <Pressable style={[styles.row, { gap: 4, backgroundColor: colors.primaryTint, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full }]} onPress={() => router.push('/rotina/nova')}>
              <Icon name="plus" size={16} color={colors.primary} />
              <T v="labelLg" color={colors.primary}>Criar</T>
            </Pressable>
          </View>
        }
      />
      {routines.length === 0 ? (
        <View style={{ alignItems: 'center', gap: 10, padding: space.lg, marginBottom: space.xl, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.outlineVariant, backgroundColor: colors.surfaceLow }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="clipboard-plus-outline" size={28} color={colors.primary} />
          </View>
          <T v="headlineMd" style={{ textAlign: 'center' }}>Você ainda não tem rotinas</T>
          <T v="bodyMd" color={colors.textSubtle} style={{ textAlign: 'center' }}>
            Monte a sua do zero (treinos A, B, C… com dias fixos ou fila automática) ou comece por um treino pronto.
          </T>
          <PillButton label="+ Criar minha primeira rotina" onPress={() => router.push('/rotina/nova')} style={{ alignSelf: 'stretch', marginTop: 4 }} />
          <PillButton label="Explorar treinos prontos" icon="compass-outline" variant="secondary" onPress={openTemplates} style={{ alignSelf: 'stretch' }} />
        </View>
      ) : (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.margin, marginBottom: space.xl }} contentContainerStyle={{ gap: 12, paddingHorizontal: space.margin }}>
        <Pressable accessibilityRole="button" onPress={() => router.push('/rotina/nova')} style={{ width: 250, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.outlineVariant, padding: space.md, backgroundColor: colors.surfaceLow, justifyContent: 'space-between', minHeight: 200 }}>
          <View style={styles.rowBetween}>
            <Badge label="Personalizado" tone="primary" />
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="plus" size={20} color={colors.primary} />
            </View>
          </View>
          <View>
            <T v="headlineMd">Criar nova rotina de treino</T>
            <T v="bodySm" color={colors.textSubtle} style={{ marginTop: 4 }}>Rotina → treinos A, B, C… → exercícios. Dias fixos ou fila automática.</T>
          </View>
          <View style={[styles.row, { gap: 4 }]}>
            <T v="labelLg" color={colors.primary}>Começar</T>
            <Icon name="arrow-right" size={16} color={colors.primary} />
          </View>
        </Pressable>
        {routines.map((r) => {
          const ex = new Set(r.days.flatMap((d) => d.items.map((i) => i.exerciseId))).size;
          const isActive = activeRoutine?.id === r.id;
          return (
            <Pressable key={r.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/rotina/[routineId]', params: { routineId: r.id } })} style={{ width: 250, borderRadius: radius.lg, padding: space.md, backgroundColor: colors.surface, borderWidth: isActive ? 1.5 : 1, borderColor: isActive ? colors.primary : colors.border, justifyContent: 'space-between', minHeight: 200 }}>
              <View style={[styles.row, { gap: 6 }]}>
                <Badge label={r.tag} tone="muted" />
                {isActive && <Badge label="Ativa" tone="success" dot />}
              </View>
              <View>
                <T v="headlineMd" numberOfLines={2}>{r.name}</T>
                <T v="bodySm" color={colors.textSubtle} numberOfLines={2} style={{ marginTop: 4 }}>{r.description}</T>
              </View>
              <View style={styles.rowBetween}>
                <View style={[styles.row, { gap: 6 }]}>
                  <Icon name={r.isHybrid ? 'shuffle-variant' : MODALITY_ICON[r.modality]} size={16} color={colors.textMuted} />
                  <T v="labelMd" color={colors.textSubtle}>{r.days.length} treino{r.days.length === 1 ? '' : 's'} • {ex} exercícios</T>
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      )}

      {/* Treino imediato por modalidade */}
      <SectionTitle title="Modalidade de Treino" />
      <View style={{ gap: 12 }}>
        {(['strength', 'martial', 'calisthenics'] as Modality[]).map((m) => (
          <Card key={m} style={[styles.row, { gap: 14 }]} onPress={() => router.push({ pathname: '/modalidade/[modality]', params: { modality: m } })}>
            <View style={{ width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.surfaceHighest, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={MODALITY_ICON[m]} size={26} color={colors.primarySoft} />
            </View>
            <View style={{ flex: 1 }}>
              <T v="headlineMd">{MODALITY_LABEL[m]}</T>
              <T v="bodySm" color={colors.textSubtle}>{MODALITY_SUB[m]}</T>
            </View>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="play" size={20} color={colors.onSurface} />
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}
