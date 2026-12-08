import * as Haptics from 'expo-haptics';
import React, { useCallback, useMemo, useState } from 'react';
import { Animated, PanResponder, useWindowDimensions, View } from 'react-native';
import { getExercise } from '../../core/catalog/exercises';
import { MUSCLE_FAMILIES, MUSCLES } from '../../core/catalog/muscles';
import { MuscleId, Session } from '../../core/domain/types';
import { latestWeight, useApp } from '../../core/store/appStore';
import { colors, fatigueColors, radius, space } from '../../core/theme/tokens';
import { hhmm, kg, MONTHS, sameDay, startOfDay } from '../../core/utils/format';
import { computeFatigue, FATIGUE_TIER_LABEL, fatigueTier, FatigueTier, MuscleFatigue, WORKED_THRESHOLD } from '../../features/fatigue/fatigue';
import { AnatomyBody } from '../../shared/components/AnatomyBody';
import { BarChart } from '../../shared/components/charts';
import { MonthCalendar } from '../../shared/components/MonthCalendar';
import { plannedOn } from '../../core/domain/routinePlan';
import { SessionRow } from '../../features/workouts/SessionRow';
import { EmptyState, Screen, TabHeader } from '../../shared/components/Screen';
import { Badge, Card, Icon, IconButton, Segmented, T, styles } from '../../shared/components/ui';

export default function Atividades() {
  const [tab, setTab] = useState<'activity' | 'history'>('activity');
  return (
    <Screen header={<TabHeader title="Atividades" />}>
      <Segmented value={tab} onChange={setTab} options={[{ key: 'activity', label: 'Atividades' }, { key: 'history', label: 'Histórico' }]} style={{ marginBottom: space.lg }} />
      {tab === 'activity' ? <Activity /> : <History />}
    </Screen>
  );
}

// ------------------------------------------------------------------ Fadiga
function Activity() {
  const sessions = useApp((s) => s.sessions);
  const measurements = useApp((s) => s.measurements);
  const [selected, setSelected] = useState<MuscleId | null>(null);
  const [now] = useState(() => Date.now());
  const fatigue = useMemo(() => computeFatigue(sessions, latestWeight(measurements), now), [sessions, measurements, now]);
  // Todos os músculos trabalhados (alvos e auxiliares), do mais ao menos desgastado.
  const ranked = Object.values(fatigue).filter((f) => f.pct >= WORKED_THRESHOLD).sort((a, b) => b.pct - a.pct);
  const [showAll, setShowAll] = useState(false);
  const critical = ranked.filter((f) => f.pct >= 80);
  const fresh = Object.values(fatigue).filter((f) => f.state === 'recovered').map((f) => MUSCLES[f.muscle].region);
  const freshRegion = fresh.filter((r) => r === 'lower').length >= 3 ? 'Membros Inferiores & Core' : fresh.filter((r) => r === 'upper').length >= 4 ? 'Membros Superiores' : 'mobilidade e cardio leve';
  const colorFor = (m: MuscleId) => fatigueColors[fatigueTier(fatigue[m])];
  const sel = selected ? fatigue[selected] : null;

  return (
    <View style={{ gap: space.lg }}>
      <Card style={[styles.row, { gap: 12, alignItems: 'flex-start' }]}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="lightbulb-on-outline" size={22} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={styles.rowBetween}>
            <T v="labelMd" color={colors.primary}>KINETIC INSIGHT</T>
            <T v="bodySm" color={colors.textMuted}>● Tempo real</T>
          </View>
          <T v="bodyMd">
            {critical.length
              ? `${critical.slice(0, 2).map((f) => MUSCLES[f.muscle].name).join(' e ')} atingiram fadiga crítica (>80%). Recomendamos descanso ativo ou foco em ${freshRegion} no próximo treino.`
              : ranked.length
                ? `Nenhum músculo em fadiga crítica. ${MUSCLES[ranked[0].muscle].name} é o mais desgastado (${Math.round(ranked[0].pct)}%).`
                : 'Corpo totalmente recuperado — ótimo dia para um treino pesado!'}
          </T>
        </View>
      </Card>

      <Card style={{ gap: space.md }}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <T v="headlineMd">Fadiga Muscular</T>
            <T v="bodySm" color={colors.textSubtle}>Toque em um músculo para ver o detalhe</T>
          </View>
          <Badge label={`Hoje, ${hhmm(now)}`} tone="muted" />
        </View>
        <View style={{ backgroundColor: colors.bgDeep, borderRadius: radius.lg, paddingVertical: space.md, flexDirection: 'row', justifyContent: 'space-around' }}>
          {(['front', 'back'] as const).map((view) => (
            <View key={view} style={{ alignItems: 'center', gap: 8 }}>
              <T v="labelMd" color={colors.textSubtle}>{view === 'front' ? 'ANTERIOR' : 'POSTERIOR'}</T>
              <AnatomyBody view={view} width={130} colorFor={colorFor} selected={selected} onSelect={(m) => setSelected(m === selected ? null : m)} />
            </View>
          ))}
        </View>
        <View style={[styles.row, { flexWrap: 'wrap', gap: 12 }]}>
          {(Object.keys(FATIGUE_TIER_LABEL) as FatigueTier[]).map((s) => (
            <View key={s} style={[styles.row, { gap: 6 }]}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: fatigueColors[s] }} />
              <T v="bodySm" color={colors.textSubtle}>{FATIGUE_TIER_LABEL[s]}</T>
            </View>
          ))}
        </View>
        {sel && <FatigueRow f={sel} sessions={sessions} />}
      </Card>

      <View>
        <View style={[styles.rowBetween, { marginBottom: 12 }]}>
          <T v="headlineMd">Fadiga por Região</T>
          <T v="bodySm" color={colors.textMuted}>Tempo p/ recuperar</T>
        </View>
        <View style={{ gap: 10 }}>
          {ranked.length === 0 && <EmptyState icon="check-circle-outline" title="Tudo recuperado" text="Nenhum grupo muscular com fadiga relevante nos últimos 7 dias." />}
          {(showAll ? ranked : ranked.slice(0, 6)).map((f) => <FatigueRow key={f.muscle} f={f} sessions={sessions} />)}
          {ranked.length > 6 && (
            <T v="labelLg" color={colors.primary} style={{ textAlign: 'center', paddingVertical: 8 }} onPress={() => setShowAll((x) => !x)}>
              {showAll ? 'Mostrar menos' : `Ver todos os ${ranked.length} músculos trabalhados`}
            </T>
          )}
        </View>
      </View>

      <MonthlySummary sessions={sessions} />
    </View>
  );
}

function FatigueRow({ f, sessions }: { f: MuscleFatigue; sessions: Session[] }) {
  const tier = fatigueTier(f);
  const color = fatigueColors[tier];
  // Exercício da sessão mais recente que trabalhou o músculo (como alvo, de preferência; senão como auxiliar).
  const cause = useMemo(() => {
    const roleOf = (id: string | null | undefined) => getExercise(id)?.muscles.find((m) => m.muscle === f.muscle)?.role;
    const s = sessions.find((x) => x.status === 'completed' && x.entries.some((e) => roleOf(e.exerciseId)));
    if (!s) return undefined;
    const ids = s.entries.map((e) => e.exerciseId);
    const id = ids.find((x) => roleOf(x) === 'primary') ?? ids.find((x) => roleOf(x));
    const role = roleOf(id);
    return `${getExercise(id)?.name}${role === 'primary' ? '' : ' (auxiliar)'}`;
  }, [sessions, f.muscle]);
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, gap: 8 }}>
      <View style={styles.rowBetween}>
        <View style={[styles.row, { gap: 8, flex: 1 }]}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
          <T v="labelLg" style={{ fontSize: 15 }}>{MUSCLES[f.muscle].name}</T>
          <Badge label={FATIGUE_TIER_LABEL[tier]} tone={tier === 'fatigued' ? 'danger' : tier === 'recovered' || tier === 'light' ? 'success' : 'muted'} />
        </View>
        <T v="headlineMd" color={color}>{Math.round(f.pct)}%</T>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.surfaceHighest }}>
        <View style={{ width: `${f.pct}%`, height: '100%', borderRadius: 3, backgroundColor: color }} />
      </View>
      <View style={styles.rowBetween}>
        <T v="bodySm" color={colors.textSubtle} style={{ flex: 1 }} numberOfLines={1}>{cause ? `Último estímulo: ${cause}` : 'Sem estímulo recente'}</T>
        <View style={[styles.row, { gap: 4 }]}>
          <Icon name="circle-half-full" size={14} color={colors.textSubtle} />
          <T v="bodySm" color={colors.textSubtle}>{f.hoursToRecover > 0 ? `~${Math.ceil(f.hoursToRecover)}h restantes` : 'Pronto'}</T>
        </View>
      </View>
    </View>
  );
}

const SWIPE_MIN = 60;

function MonthlySummary({ sessions }: { sessions: Session[] }) {
  const [offset, setOffset] = useState(0);
  const [base] = useState(() => Date.now());
  const width = useWindowDimensions().width;
  const [tx] = useState(() => new Animated.Value(0));

  // Troca de mês com o conteúdo saindo por um lado e entrando pelo outro.
  const go = useCallback((dir: -1 | 1) => {
    if (dir === 1 && offset >= 0) {
      Animated.spring(tx, { toValue: 0, useNativeDriver: true, bounciness: 8 }).start();
      return;
    }
    Haptics.selectionAsync().catch(() => undefined);
    Animated.timing(tx, { toValue: -dir * width, duration: 160, useNativeDriver: true }).start(() => {
      setOffset((o) => Math.min(0, o + dir));
      tx.setValue(dir * width * 0.6);
      Animated.timing(tx, { toValue: 0, duration: 180, useNativeDriver: true }).start();
    });
  }, [offset, tx, width]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        // Só gestos claramente horizontais: a rolagem vertical da tela continua livre.
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => {
          // Sem próximo mês (mês atual): arrasto para a esquerda com resistência.
          const resist = g.dx < 0 && offset >= 0 ? 0.25 : 1;
          tx.setValue(g.dx * resist);
        },
        onPanResponderRelease: (_, g) => {
          if (g.dx <= -SWIPE_MIN || g.vx < -0.6) go(1);
          else if (g.dx >= SWIPE_MIN || g.vx > 0.6) go(-1);
          else Animated.spring(tx, { toValue: 0, useNativeDriver: true }).start();
        },
        onPanResponderTerminate: () => Animated.spring(tx, { toValue: 0, useNativeDriver: true }).start(),
      }),
    [go, offset, tx],
  );
  const canNext = offset < 0;
  const ref = new Date(base);
  ref.setDate(1);
  ref.setMonth(ref.getMonth() + offset);
  const month = sessions.filter((s) => s.status === 'completed' && new Date(s.startedAt).getMonth() === ref.getMonth() && new Date(s.startedAt).getFullYear() === ref.getFullYear());
  const volume = month.reduce((a, s) => a + (s.summary.tonnageKg ?? 0), 0);
  const weeks = Math.max(1, new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate() / 7);
  // Séries por família muscular (primários)
  const counts: Record<string, number> = {};
  for (const s of month) for (const e of s.entries) {
    const ex = getExercise(e.exerciseId);
    for (const m of ex?.muscles.filter((x) => x.role === 'primary') ?? []) {
      const fam = MUSCLE_FAMILIES.find((f) => f.muscles.includes(m.muscle));
      if (fam) counts[fam.name] = (counts[fam.name] ?? 0) + 1;
    }
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
  const data: { label: string; value: number; highlight?: boolean }[] = MUSCLE_FAMILIES.map((f) => ({ label: f.name, value: (100 * (counts[f.name] ?? 0)) / total }));
  const top = [...data].sort((a, b) => b.value - a.value)[0];
  data.forEach((d) => (d.highlight = d === top));

  return (
    <Card style={{ gap: space.md, overflow: 'hidden' }}>
      <View>
        <T v="headlineMd">Resumo Mensal</T>
        <T v="bodySm" color={colors.textSubtle}>Volume de tonelagem e frequência · arraste para trocar o mês</T>
      </View>
      <View style={[styles.rowBetween, { gap: 8 }]}>
        <IconButton icon="chevron-left" size={36} bg={colors.surfaceHigh} onPress={() => go(-1)} label="Mês anterior" />
        <T v="labelLg" numberOfLines={1} style={{ flex: 1, textAlign: 'center' }}>{MONTHS[ref.getMonth()]} {ref.getFullYear()}</T>
        <IconButton icon="chevron-right" size={36} bg={colors.surfaceHigh} onPress={() => go(1)} disabled={!canNext} style={{ opacity: canNext ? 1 : 0.35 }} label="Próximo mês" />
      </View>
      <Animated.View {...pan.panHandlers} style={{ gap: space.md, transform: [{ translateX: tx }] }}>
      <View style={[styles.row, { gap: 8 }]}>
        <MiniBox label="Volume total" value={kg(volume)} />
        <MiniBox label="Treinos" value={String(month.length)} sub={`${(month.length / weeks).toFixed(1)} sessões/sem`} />
        <MiniBox label="Foco maior" value={top && top.value > 0 ? top.label : '—'} sub={top && top.value > 0 ? `${Math.round(top.value)}% das séries` : undefined} />
      </View>
      <T v="bodySm" color={colors.textSubtle}>Distribuição de esforço por grupo (séries efetivas)</T>
      <BarChart data={data} height={120} />
      </Animated.View>
    </Card>
  );
}

function MiniBox({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.surfaceHigh, borderRadius: radius.md, padding: 10, gap: 2 }}>
      <T v="bodySm" color={colors.textSubtle}>{label}</T>
      <T v="headlineMd" color={colors.primarySoft} numberOfLines={1}>{value}</T>
      {sub && <T v="bodySm" color={colors.textMuted} style={{ fontSize: 10 }}>{sub}</T>}
    </View>
  );
}

// ------------------------------------------------------------------ Histórico
function History() {
  const sessions = useApp((s) => s.sessions).filter((s) => s.status === 'completed');
  const schedule = useApp((s) => s.schedule);
  const routines = useApp((s) => s.routines);
  const [today] = useState(() => startOfDay(Date.now()));
  const [cursor, setCursor] = useState(() => ({ y: new Date(today).getFullYear(), m: new Date(today).getMonth() }));
  const [day, setDay] = useState<number | null>(null);
  const move = (delta: number) => {
    const d = new Date(cursor.y, cursor.m + delta, 1);
    setCursor({ y: d.getFullYear(), m: d.getMonth() });
    setDay(null);
  };
  const first = new Date(cursor.y, cursor.m, 1).getTime();
  const end = new Date(cursor.y, cursor.m + 1, 1).getTime();
  const isCurrent = cursor.y === new Date(today).getFullYear() && cursor.m === new Date(today).getMonth();
  const inMonth = sessions.filter((s) => s.startedAt >= first && s.startedAt < end);
  const list = day ? inMonth.filter((s) => sameDay(s.startedAt, day)) : inMonth;

  return (
    <View style={{ gap: space.lg }}>
      <MonthCalendar year={cursor.y} month={cursor.m} sessions={sessions} isPlanned={(t) => plannedOn(t, routines, schedule, today).length > 0} selected={day} today={today} onSelect={setDay} onPrev={() => move(-1)} onNext={() => move(1)} canNext={!isCurrent} />
      <View style={{ gap: 10 }}>
        <T v="headlineMd">{day ? new Date(day).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) : `${inMonth.length} sessões no mês`}</T>
        {list.length === 0 && <EmptyState icon="calendar-blank-outline" title="Sem treinos" text="Nenhuma sessão registrada neste período." />}
        {list.map((s) => <SessionRow key={s.id} s={s} />)}
      </View>
    </View>
  );
}
