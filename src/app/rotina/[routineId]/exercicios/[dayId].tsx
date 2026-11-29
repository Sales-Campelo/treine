import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { estimateMinutes, upsertDay, weekdaysLabel } from '../../../../core/domain/routinePlan';
import { useApp } from '../../../../core/store/appStore';
import { DayExerciseEditor } from '../../../../features/workouts/DayExerciseEditor';
import { EmptyState, Screen, StackHeader } from '../../../../shared/components/Screen';

/** Etapa 3 — selecionar e adicionar exercícios (musculação, lutas e calistenia) a uma divisão. */
export default function DivisionExercises() {
  const router = useRouter();
  const { routineId, dayId } = useLocalSearchParams<{ routineId: string; dayId: string }>();
  const routine = useApp((s) => s.routines.find((r) => r.id === routineId));
  const day = routine?.days.find((d) => d.id === dayId);

  if (!routine || !day) {
    return (
      <Screen tabBar={false} header={<StackHeader title="Exercícios" />}>
        <EmptyState icon="alert-circle-outline" title="Treino não encontrado" text="Ele pode ter sido excluído." />
      </Screen>
    );
  }

  const when = day.weekdays?.length ? `Dias fixos: ${weekdaysLabel(day.weekdays)}` : 'Na fila de rotação da rotina';
  return (
    <DayExerciseEditor
      key={day.id}
      title={day.name}
      kicker={routine.name.toUpperCase()}
      subtitle={`${when} • monte a lista abaixo e salve.`}
      initialItems={day.items}
      onSave={(items) => {
        useApp.getState().mutateRoutine(routine.id, (r) => upsertDay(r, { ...day, items, estMinutes: estimateMinutes(items) }));
        if (router.canGoBack()) router.back();
        else router.replace({ pathname: '/rotina/[routineId]', params: { routineId: routine.id } });
      }}
    />
  );
}
