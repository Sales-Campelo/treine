import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { queueOf, removeDay, upsertDay } from '../../../core/domain/routinePlan';
import { Weekday } from '../../../core/domain/types';
import { useApp } from '../../../core/store/appStore';
import { colors, radius, space } from '../../../core/theme/tokens';
import { uuid } from '../../../core/utils/id';
import { WeekdayPills } from '../../../features/workouts/WeekdayPills';
import { EmptyState, Screen, StackHeader } from '../../../shared/components/Screen';
import { Chip, Icon, PillButton, T, styles } from '../../../shared/components/ui';

const SUGGESTIONS = ['Treino A – Peito, Ombro e Tríceps', 'Treino B – Costas e Bíceps', 'Treino C – Pernas', 'Boxe – Combos', 'Calistenia – Superior'];

/**
 * Etapa 2 — Configurar treino/divisão: nome + dias da semana (opcional, múltipla escolha).
 * Sem dias → entra na fila de rotação. Com dias → agenda nos dias marcados.
 * Com `?dayId=` edita (ou exclui) uma divisão existente.
 */
export default function DivisionConfig() {
  const router = useRouter();
  const { routineId, dayId } = useLocalSearchParams<{ routineId: string; dayId?: string }>();
  const routine = useApp((s) => s.routines.find((r) => r.id === routineId));
  const existing = routine?.days.find((d) => d.id === dayId);
  const nextLetter = String.fromCharCode(65 + (routine?.days.length ?? 0));
  const [name, setName] = useState(existing?.name ?? '');
  const [weekdays, setWeekdays] = useState<Weekday[]>(existing?.weekdays ?? []);
  const [touched, setTouched] = useState(false);
  const valid = name.trim().length >= 1;

  if (!routine) return <Screen tabBar={false} header={<StackHeader title="Treino" />}><EmptyState icon="alert-circle-outline" title="Rotina não encontrada" text="" /></Screen>;

  const queueLen = queueOf(routine).filter((d) => d.id !== existing?.id).length;
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/rotina/[routineId]', params: { routineId: routine.id } }));

  const save = () => {
    setTouched(true);
    if (!valid) return;
    const day = existing
      ? { ...existing, name: name.trim(), weekdays }
      : { id: uuid(), name: name.trim(), estMinutes: 0, items: [], weekdays };
    useApp.getState().mutateRoutine(routine.id, (r) => upsertDay(r, day));
    back();
  };

  const remove = () => {
    if (!existing) return;
    const doIt = () => {
      useApp.getState().mutateRoutine(routine.id, (r) => removeDay(r, existing.id));
      back();
    };
    const msg = `Excluir "${existing.name}" e seus ${existing.items.length} exercício(s)?`;
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(msg) ?? true) doIt();
    } else {
      Alert.alert('Excluir treino', msg, [{ text: 'Cancelar', style: 'cancel' }, { text: 'Excluir', style: 'destructive', onPress: doIt }]);
    }
  };

  return (
    <Screen
      tabBar={false}
      header={<StackHeader icon="close" kicker={routine.name.toUpperCase()} title={existing ? 'Configurar treino' : 'Adicionar treino'} />}
      footer={
        <View style={{ position: 'absolute', left: space.margin, right: space.margin, bottom: 24 }}>
          <PillButton label={existing ? 'Salvar alterações' : 'Salvar treino'} icon="check" onPress={save} disabled={touched && !valid} />
        </View>
      }
    >
      <View style={{ gap: 6, marginTop: space.md }}>
        <T v="labelMd" color={colors.textSubtle}>NOME DO TREINO / DIVISÃO *</T>
        <TextInput
          autoFocus={!existing}
          value={name}
          onChangeText={(t) => setName(t.slice(0, 60))}
          onBlur={() => setTouched(true)}
          placeholder={`Ex.: Treino ${nextLetter} – Peito, Ombro e Tríceps`}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Nome do treino"
          style={{ backgroundColor: colors.surface, color: colors.onSurface, borderRadius: radius.md, padding: 16, fontSize: 16, borderWidth: 1, borderColor: touched && !valid ? colors.danger : colors.borderStrong }}
        />
        {touched && !valid && <T v="bodySm" color={colors.danger}>Dê um nome ao treino.</T>}
      </View>
      {!existing && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.margin, marginTop: 10 }} contentContainerStyle={{ gap: 8, paddingHorizontal: space.margin }}>
          {SUGGESTIONS.map((s) => <Chip key={s} label={s} onPress={() => setName(s)} />)}
        </ScrollView>
      )}

      <View style={{ gap: 10, marginTop: space.xl }}>
        <View style={styles.rowBetween}>
          <T v="labelMd" color={colors.textSubtle}>DIAS DA SEMANA (OPCIONAL)</T>
          {weekdays.length > 0 && (
            <Pressable onPress={() => setWeekdays([])} accessibilityRole="button">
              <T v="labelMd" color={colors.primary}>Limpar</T>
            </Pressable>
          )}
        </View>
        <WeekdayPills value={weekdays} onChange={setWeekdays} />
        <View style={[styles.row, { gap: 10, alignItems: 'flex-start', backgroundColor: weekdays.length ? colors.primaryTint : colors.surface, borderRadius: radius.md, padding: 14 }]}>
          <Icon name={weekdays.length ? 'calendar-check' : 'sync'} size={20} color={colors.primary} />
          <T v="bodySm" color={colors.textSubtle} style={{ flex: 1 }}>
            {weekdays.length
              ? 'Dia fixo: este treino vai aparecer na agenda e no calendário semanal nos dias marcados.'
              : `Sem dias fixos: este treino entra na fila de rotação${queueLen ? ` (posição ${existing && !existing.weekdays?.length ? queueOf(routine).findIndex((d) => d.id === existing.id) + 1 : queueLen + 1})` : ''}. Ao concluir o treino do topo, ele vai para o fim da fila.`}
          </T>
        </View>
      </View>

      {existing && (
        <View style={{ gap: 10, marginTop: space.xl }}>
          <PillButton
            label={existing.items.length ? `Editar exercícios (${existing.items.length})` : 'Adicionar exercícios'}
            icon="dumbbell"
            variant="secondary"
            onPress={() => router.push({ pathname: '/rotina/[routineId]/exercicios/[dayId]', params: { routineId: routine.id, dayId: existing.id } })}
          />
          <Pressable onPress={remove} style={[styles.row, { gap: 8, justifyContent: 'center', padding: 14 }]} accessibilityRole="button">
            <Icon name="delete-outline" size={18} color={colors.danger} />
            <T v="labelLg" color={colors.danger}>Excluir este treino</T>
          </Pressable>
        </View>
      )}
    </Screen>
  );
}
