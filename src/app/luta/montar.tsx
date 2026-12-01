import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { estimateMinutes, upsertDay } from '../../core/domain/routinePlan';
import { martialMinutes } from '../../core/domain/martialRx';
import { MARTIAL_STYLE_LABEL, MartialRx } from '../../core/domain/types';
import { useApp } from '../../core/store/appStore';
import { colors, radius, space } from '../../core/theme/tokens';
import { uuid } from '../../core/utils/id';
import { newCustomItem, styleOf } from '../../features/martial/martialEdit';
import { MartialRoundsEditor } from '../../features/martial/MartialRoundsEditor';
import { useStartWorkout } from '../../features/workouts/useStartWorkout';
import { FixedFooter, SheetModal, useSheetBottomPadding } from '../../shared/components/insets';
import { Screen, StackHeader } from '../../shared/components/Screen';
import { Icon, MODALITY_ICON, PillButton, T, styles } from '../../shared/components/ui';

/**
 * "Montar meu treino" de luta: o usuário escolhe rounds, tempos, guarda e os combos de cada round.
 * Pode iniciar na hora ou salvar como um treino dentro de uma rotina (existente ou nova).
 */
export default function MontarLuta() {
  const router = useRouter();
  const start = useStartWorkout();
  const routines = useApp((s) => s.routines);
  const [item, setItem] = useState(() => newCustomItem('boxing', uuid()));
  const [saving, setSaving] = useState(false);
  const [dayName, setDayName] = useState('');
  const sheetPad = useSheetBottomPadding();
  const style = styleOf(item);
  const rx = item.prescription as MartialRx;
  const minutes = Math.round(martialMinutes(rx));
  const defaultName = `${MARTIAL_STYLE_LABEL[style]} — meu treino`;

  const saveTo = (routineId: string | null) => {
    const app = useApp.getState();
    const id = routineId ?? app.createRoutine('Minhas lutas', 'Treinos de luta montados por mim');
    const items = [{ ...item, id: uuid() }];
    app.mutateRoutine(id, (r) => upsertDay(r, { id: uuid(), name: dayName.trim() || defaultName, items, estMinutes: estimateMinutes(items) }));
    setSaving(false);
    router.replace({ pathname: '/rotina/[routineId]', params: { routineId: id } });
  };

  return (
    <Screen
      tabBar={false}
      header={<StackHeader title="Montar meu treino" kicker="ARTES MARCIAIS" />}
      footer={
        <FixedFooter style={{ gap: 10 }}>
          <PillButton label="Salvar em uma rotina" icon="content-save-outline" variant="secondary" onPress={() => setSaving(true)} />
          <PillButton label={`Iniciar agora • ~${minutes} min`} icon="play" onPress={() => start({ custom: { items: [item], title: dayName.trim() || defaultName, modality: 'martial' } })} />
        </FixedFooter>
      }
    >
      <T v="bodyMd" color={colors.textSubtle} style={{ marginVertical: space.md }}>
        Monte cada round com um ou mais combos — a voz alterna entre eles durante o round. Toque num combo para trocar os golpes.
      </T>
      <MartialRoundsEditor item={item} onChange={setItem} />

      <SheetModal visible={saving} onRequestClose={() => setSaving(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' }} onPress={() => setSaving(false)}>
          <Pressable style={{ backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.lg, paddingBottom: sheetPad, gap: 12, maxHeight: '85%' }}>
            <T v="headlineMd">Salvar em uma rotina</T>
            <T v="labelMd" color={colors.textSubtle}>NOME DO TREINO</T>
            <TextInput
              value={dayName}
              onChangeText={setDayName}
              placeholder={defaultName}
              placeholderTextColor={colors.textMuted}
              maxLength={50}
              accessibilityLabel="Nome do treino de luta"
              style={{ backgroundColor: colors.bg, borderRadius: radius.md, paddingHorizontal: 14, height: 48, color: colors.onSurface, borderWidth: 1, borderColor: colors.borderStrong }}
            />
            <T v="labelMd" color={colors.textSubtle}>ESCOLHA A ROTINA</T>
            <ScrollView style={{ maxHeight: 280 }} contentContainerStyle={{ gap: 8 }}>
              {routines.map((r) => (
                <Pressable key={r.id} onPress={() => saveTo(r.id)} accessibilityRole="button" style={[styles.row, { gap: 12, backgroundColor: colors.surfaceHigh, padding: 14, borderRadius: radius.md }]}>
                  <Icon name={r.isHybrid ? 'shuffle-variant' : MODALITY_ICON[r.modality]} size={20} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <T v="labelLg" numberOfLines={1}>{r.name}</T>
                    <T v="bodySm" color={colors.textMuted}>{r.days.length} treino{r.days.length === 1 ? '' : 's'} • o novo entra na fila de rotação</T>
                  </View>
                  <Icon name="plus-circle-outline" size={22} color={colors.primary} />
                </Pressable>
              ))}
              <Pressable onPress={() => saveTo(null)} accessibilityRole="button" style={[styles.row, { gap: 12, padding: 14, borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.outlineVariant }]}>
                <Icon name="plus" size={20} color={colors.primary} />
                <T v="labelLg" color={colors.primary}>Nova rotina com este treino</T>
              </Pressable>
            </ScrollView>
            <PillButton label="Cancelar" variant="secondary" onPress={() => setSaving(false)} />
          </Pressable>
        </Pressable>
      </SheetModal>
    </Screen>
  );
}
