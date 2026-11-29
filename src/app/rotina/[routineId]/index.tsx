import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';
import { activeRoutineOf, fixedDaysOf, moveInQueue, queueOf } from '../../../core/domain/routinePlan';
import { RoutineDay } from '../../../core/domain/types';
import { useApp } from '../../../core/store/appStore';
import { colors, radius, space } from '../../../core/theme/tokens';
import { WeekdayPills } from '../../../features/workouts/WeekdayPills';
import { EmptyState, Screen, StackHeader } from '../../../shared/components/Screen';
import { Badge, Card, Icon, IconButton, MODALITY_ICON, PillButton, SectionTitle, T, styles } from '../../../shared/components/ui';

/**
 * Tela de Montagem da Rotina.
 *  - "+ Adicionar Treino" → configuração da divisão (nome + dias da semana).
 *  - Fila de rotação (divisões sem dias fixos): topo = próximo; ao concluir, desce para o fim.
 *  - Dias fixos: aparecem na agenda nos dias marcados.
 *  - Tocar numa divisão → exercícios dela.
 */
export default function RoutineBuilder() {
  const router = useRouter();
  const { routineId } = useLocalSearchParams<{ routineId: string }>();
  const routine = useApp((s) => s.routines.find((r) => r.id === routineId));
  const sessions = useApp((s) => s.sessions);
  const activeRoutineId = useApp((s) => s.activeRoutineId);
  const { mutateRoutine, setActiveRoutine, deleteRoutine } = useApp.getState();

  if (!routine) {
    return (
      <Screen tabBar={false} header={<StackHeader title="Rotina" />}>
        <EmptyState icon="clipboard-alert-outline" title="Rotina não encontrada" text="Ela pode ter sido excluída." />
      </Screen>
    );
  }

  const queue = queueOf(routine);
  const fixed = fixedDaysOf(routine);
  const isActive = activeRoutineOf(useApp.getState().routines, sessions, activeRoutineId)?.id === routine.id;
  const totalEx = routine.days.reduce((a, d) => a + d.items.length, 0);

  const openDay = (d: RoutineDay) => router.push({ pathname: '/rotina/[routineId]/exercicios/[dayId]', params: { routineId: routine.id, dayId: d.id } });
  const editDay = (d: RoutineDay) => router.push({ pathname: '/rotina/[routineId]/divisao', params: { routineId: routine.id, dayId: d.id } });
  const startDay = (d: RoutineDay) => router.push({ pathname: '/treino/[routineId]', params: { routineId: routine.id, day: d.id } });

  const confirmDelete = () => {
    const doIt = () => {
      deleteRoutine(routine.id);
      router.replace('/');
    };
    const msg = `Excluir "${routine.name}" e seus ${routine.days.length} treino(s)? O histórico de treinos feitos é mantido.`;
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(msg) ?? true) doIt();
    } else {
      Alert.alert('Excluir rotina', msg, [{ text: 'Cancelar', style: 'cancel' }, { text: 'Excluir', style: 'destructive', onPress: doIt }]);
    }
  };

  return (
    <Screen
      tabBar={false}
      header={
        <StackHeader
          kicker="ROTINA"
          title={routine.name}
          right={<IconButton icon="pencil-outline" label="Editar nome e comentário" onPress={() => router.push({ pathname: '/rotina/nova', params: { id: routine.id } })} />}
        />
      }
      footer={
        <View style={{ position: 'absolute', left: space.margin, right: space.margin, bottom: 24 }}>
          <PillButton label="Adicionar Treino" icon="plus" onPress={() => router.push({ pathname: '/rotina/[routineId]/divisao', params: { routineId: routine.id } })} />
        </View>
      }
    >
      {/* Cabeçalho da rotina */}
      <Card style={{ gap: 10, marginTop: space.sm, marginBottom: space.lg }}>
        {!!routine.comment && (
          <View style={[styles.row, { gap: 8, alignItems: 'flex-start' }]}>
            <Icon name="comment-text-outline" size={18} color={colors.textMuted} />
            <T v="bodyMd" color={colors.textSubtle} style={{ flex: 1 }}>{routine.comment}</T>
          </View>
        )}
        <View style={[styles.row, { gap: 6, flexWrap: 'wrap' }]}>
          <Badge label={`${routine.days.length} treino${routine.days.length === 1 ? '' : 's'}`} tone="muted" />
          <Badge label={`${totalEx} exercício${totalEx === 1 ? '' : 's'}`} tone="muted" />
          {routine.isHybrid && <Badge label="Híbrida" tone="primary" />}
          {isActive && <Badge label="Rotina ativa" tone="success" dot />}
        </View>
        {!isActive && routine.days.length > 0 && (
          <Pressable onPress={() => setActiveRoutine(routine.id)} style={[styles.row, { gap: 6 }]} accessibilityRole="button">
            <Icon name="star-outline" size={18} color={colors.primary} />
            <T v="labelLg" color={colors.primary}>Usar como rotina ativa (define o “Próximo treino”)</T>
          </Pressable>
        )}
      </Card>

      {routine.days.length === 0 && (
        <View style={{ alignItems: 'center', gap: 10, padding: space.lg, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.outlineVariant }}>
          <Icon name="format-list-bulleted-square" size={40} color={colors.textMuted} />
          <T v="headlineMd">Nenhum treino ainda</T>
          <T v="bodyMd" color={colors.textMuted} style={{ textAlign: 'center' }}>
            Adicione as divisões da rotina (ex.: Treino A – Peito e Tríceps, Treino B – Costas e Bíceps). Depois toque em cada uma para escolher os exercícios.
          </T>
        </View>
      )}

      {queue.length > 0 && (
        <View style={{ marginBottom: space.lg }}>
          <SectionTitle title="Fila de rotação" right={<Icon name="sync" size={20} color={colors.textMuted} />} />
          <T v="bodySm" color={colors.textMuted} style={{ marginTop: -8, marginBottom: 12 }}>
            Sem dias fixos: o treino do topo é o próximo. Ao concluí-lo, ele desce para o fim da fila.
          </T>
          <View style={{ gap: 10 }}>
            {queue.map((d, i) => (
              <DivisionCard
                key={d.id}
                day={d}
                position={i + 1}
                isNext={i === 0}
                onOpen={() => openDay(d)}
                onEdit={() => editDay(d)}
                onStart={d.items.length ? () => startDay(d) : undefined}
                onUp={i > 0 ? () => mutateRoutine(routine.id, (r) => moveInQueue(r, d.id, -1)) : undefined}
                onDown={i < queue.length - 1 ? () => mutateRoutine(routine.id, (r) => moveInQueue(r, d.id, 1)) : undefined}
              />
            ))}
          </View>
        </View>
      )}

      {fixed.length > 0 && (
        <View style={{ marginBottom: space.lg }}>
          <SectionTitle title="Dias fixos" right={<Icon name="calendar-week" size={20} color={colors.textMuted} />} />
          <T v="bodySm" color={colors.textMuted} style={{ marginTop: -8, marginBottom: 12 }}>Aparecem na agenda e no calendário semanal nos dias marcados.</T>
          <View style={{ gap: 10 }}>
            {fixed.map((d) => (
              <DivisionCard key={d.id} day={d} onOpen={() => openDay(d)} onEdit={() => editDay(d)} onStart={d.items.length ? () => startDay(d) : undefined} />
            ))}
          </View>
        </View>
      )}

      <Pressable onPress={confirmDelete} style={[styles.row, { gap: 8, justifyContent: 'center', padding: 16 }]} accessibilityRole="button">
        <Icon name="delete-outline" size={18} color={colors.danger} />
        <T v="labelLg" color={colors.danger}>Excluir rotina</T>
      </Pressable>
    </Screen>
  );
}

function DivisionCard({ day, position, isNext, onOpen, onEdit, onStart, onUp, onDown }: {
  day: RoutineDay;
  position?: number;
  isNext?: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onStart?: () => void;
  onUp?: () => void;
  onDown?: () => void;
}) {
  const kinds = [...new Set(day.items.map((i) => i.prescription.kind))];
  const empty = day.items.length === 0;
  return (
    <Card onPress={onOpen} style={{ gap: 10, borderColor: isNext ? colors.primary : colors.border, borderWidth: isNext ? 1.5 : 1 }}>
      <View style={[styles.row, { gap: 12 }]}>
        <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: isNext ? colors.primary : colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' }}>
          {position != null ? (
            <T v="headlineMd" color={isNext ? colors.bg : colors.textSubtle}>{position}</T>
          ) : (
            <Icon name={kinds.length > 1 ? 'shuffle-variant' : MODALITY_ICON[kinds[0] ?? 'strength']} size={22} color={colors.primarySoft} />
          )}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          {isNext && <T v="labelMd" color={colors.primary}>PRÓXIMO</T>}
          <T v="labelLg" style={{ fontSize: 16 }} numberOfLines={2}>{day.name}</T>
          <T v="bodySm" color={empty ? colors.primary : colors.textMuted}>
            {empty ? 'Toque para adicionar exercícios' : `${day.items.length} exercício${day.items.length === 1 ? '' : 's'} • ~${day.estMinutes} min`}
          </T>
        </View>
        {onStart && <IconButton icon="play" size={40} bg={colors.primary} color={colors.bg} label={`Iniciar ${day.name}`} onPress={onStart} />}
      </View>
      <View style={styles.rowBetween}>
        {day.weekdays?.length ? (
          <WeekdayPills value={day.weekdays} size="sm" style={{ flex: 1 }} />
        ) : (
          <View style={{ flex: 1 }} />
        )}
        <View style={[styles.row, { gap: 6 }]}>
          {onUp !== undefined || onDown !== undefined ? (
            <>
              <IconButton icon="chevron-up" size={32} bg={colors.surfaceHigh} color={onUp ? colors.onSurface : colors.surfaceHighest} onPress={onUp} label="Subir na fila" />
              <IconButton icon="chevron-down" size={32} bg={colors.surfaceHigh} color={onDown ? colors.onSurface : colors.surfaceHighest} onPress={onDown} label="Descer na fila" />
            </>
          ) : null}
          <IconButton icon="cog-outline" size={32} bg={colors.surfaceHigh} onPress={onEdit} label={`Configurar ${day.name}`} />
        </View>
      </View>
    </Card>
  );
}
