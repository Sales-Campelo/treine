import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { getExercise } from '../../core/catalog/exercises';
import { TEMPLATE_BY_ID } from '../../core/catalog/seedRoutines';
import { adoptedFrom } from '../../core/domain/templates';
import { WEEKDAY_SHORT } from '../../core/domain/types';
import { useApp } from '../../core/store/appStore';
import { colors, radius, space } from '../../core/theme/tokens';
import { describeRx } from '../../features/workouts/describe';
import { useStartWorkout } from '../../features/workouts/useStartWorkout';
import { EmptyState, Screen, StackHeader } from '../../shared/components/Screen';
import { Badge, Card, Icon, MODALITY_ICON, PillButton, T, styles } from '../../shared/components/ui';

/** Detalhe de um treino pronto: ver os treinos/exercícios, treinar um deles agora ou copiar a rotina. */
export default function TemplateDetail() {
  const router = useRouter();
  const start = useStartWorkout();
  const { templateId } = useLocalSearchParams<{ templateId: string }>();
  const t = TEMPLATE_BY_ID[templateId];
  const mine = useApp((s) => (t ? adoptedFrom(s.routines, t.id) : undefined));

  if (!t) {
    return (
      <Screen tabBar={false} header={<StackHeader title="Treino pronto" />}>
        <EmptyState icon="compass-off-outline" title="Modelo não encontrado" text="Volte para Explorar e escolha outro treino." />
      </Screen>
    );
  }

  const adopt = () => {
    const id = mine?.id ?? useApp.getState().adoptTemplate(t.id);
    if (id) router.replace({ pathname: '/rotina/[routineId]', params: { routineId: id } });
  };

  return (
    <Screen
      tabBar={false}
      header={<StackHeader kicker="TREINO PRONTO" title={t.name} />}
      footer={
        <View style={{ position: 'absolute', left: space.margin, right: space.margin, bottom: 24 }}>
          <PillButton label={mine ? 'Abrir minha cópia' : 'Usar esta rotina'} icon={mine ? 'folder-open-outline' : 'content-copy'} onPress={adopt} />
        </View>
      }
    >
      <Card style={{ gap: 10, marginTop: space.sm, marginBottom: space.lg }}>
        <T v="bodyMd" color={colors.textSubtle}>{t.description}</T>
        <View style={[styles.row, { gap: 6, flexWrap: 'wrap' }]}>
          <Badge label={t.tag} tone="primary" />
          <Badge label={`${t.days.length} treino${t.days.length === 1 ? '' : 's'}`} tone="muted" />
          {mine && <Badge label="Já está nas suas rotinas" tone="success" dot />}
        </View>
        <T v="bodySm" color={colors.textMuted}>
          “Usar esta rotina” cria uma cópia sua: edite exercícios, cargas e dias à vontade — o modelo continua aqui.
        </T>
      </Card>

      <View style={{ gap: 12 }}>
        {t.days.map((d) => {
          const kinds = [...new Set(d.items.map((i) => i.prescription.kind))];
          return (
            <Card key={d.id} style={{ gap: 10 }}>
              <View style={[styles.row, { gap: 12 }]}>
                <Icon name={kinds.length > 1 ? 'shuffle-variant' : MODALITY_ICON[kinds[0] ?? t.modality]} size={22} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <T v="labelLg" style={{ fontSize: 16 }}>{d.name}</T>
                  <T v="bodySm" color={colors.textMuted}>
                    {d.items.length} exercício{d.items.length === 1 ? '' : 's'} • ~{d.estMinutes} min
                    {d.weekdays?.length ? ` • ${d.weekdays.map((w) => WEEKDAY_SHORT[w]).join(' • ')}` : ''}
                  </T>
                </View>
              </View>
              <View style={{ gap: 6, backgroundColor: colors.surfaceHigh, borderRadius: radius.md, padding: 10 }}>
                {d.items.map((i) => (
                  <View key={i.id} style={styles.rowBetween}>
                    <T v="bodyMd" numberOfLines={1} style={{ flex: 1 }}>{getExercise(i.exerciseId)?.name ?? 'Round livre'}</T>
                    <T v="bodySm" color={colors.textMuted} numberOfLines={1} style={{ maxWidth: '48%', textAlign: 'right' }}>{describeRx(i)}</T>
                  </View>
                ))}
              </View>
              <PillButton
                label="Treinar agora"
                icon="play"
                variant="secondary"
                size="md"
                onPress={() => start({ custom: { items: d.items, title: d.name, modality: d.items[0]?.prescription.kind ?? t.modality } })}
              />
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
