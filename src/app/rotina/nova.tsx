import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSheetBottomPadding } from '../../shared/components/insets';
import { deriveRoutineMeta } from '../../core/domain/routinePlan';
import { useApp } from '../../core/store/appStore';
import { colors, radius, space } from '../../core/theme/tokens';
import { Icon, IconButton, PillButton, T, styles } from '../../shared/components/ui';

const NAME_MAX = 60;
const COMMENT_MAX = 240;

/**
 * Etapa 1 — Criar nova rotina (card sobre a tela anterior).
 * Nome obrigatório + comentário opcional. Salvar → Tela de Montagem da Rotina.
 * Com `?id=` edita nome/comentário de uma rotina existente e volta.
 */
export default function NovaRotina() {
  const router = useRouter();
  const sheetPad = useSheetBottomPadding();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = useApp((s) => (id ? s.routines.find((r) => r.id === id) : undefined));
  const [name, setName] = useState(editing?.name ?? '');
  const [comment, setComment] = useState(editing?.comment ?? (editing ? editing.description : ''));
  const [touched, setTouched] = useState(false);
  const valid = name.trim().length >= 2;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const save = () => {
    setTouched(true);
    if (!valid) return;
    const app = useApp.getState();
    if (editing) {
      app.mutateRoutine(editing.id, (r) => deriveRoutineMeta({ ...r, name: name.trim(), comment: comment.trim() }));
      close();
      return;
    }
    const newId = app.createRoutine(name, comment);
    router.replace({ pathname: '/rotina/[routineId]', params: { routineId: newId } });
  };

  return (
    // Edge-to-edge: o KeyboardAvoidingView do keyboard-controller sobe o sheet com o teclado (Android e iOS).
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Pressable accessibilityLabel="Fechar" onPress={close} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' }}>
        <Pressable onPress={() => undefined} style={{ maxHeight: '100%' }}>
        <ScrollView
          bounces={false}
          keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0, backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderTopWidth: 1, borderColor: colors.borderStrong }}
          contentContainerStyle={{ padding: space.lg, paddingBottom: sheetPad, gap: space.md }}
        >
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.surfaceHighest }} />
          <View style={styles.rowBetween}>
            <View style={[styles.row, { gap: 10 }]}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={editing ? 'pencil-outline' : 'clipboard-plus-outline'} size={20} color={colors.primary} />
              </View>
              <T v="headlineMd">{editing ? 'Editar rotina' : 'Criar nova rotina'}</T>
            </View>
            <IconButton icon="close" size={36} bg={colors.surfaceHigh} onPress={close} label="Fechar" />
          </View>

          <View style={{ gap: 6 }}>
            <T v="labelMd" color={colors.textSubtle}>NOME DA ROTINA *</T>
            <TextInput
              autoFocus
              value={name}
              onChangeText={(t) => setName(t.slice(0, NAME_MAX))}
              onBlur={() => setTouched(true)}
              placeholder="Ex.: Hipertrofia ABC, Treino dos Deuses"
              placeholderTextColor={colors.textMuted}
              returnKeyType="next"
              accessibilityLabel="Nome da rotina"
              style={[input, touched && !valid && { borderColor: colors.danger }]}
            />
            <View style={styles.rowBetween}>
              <T v="bodySm" color={touched && !valid ? colors.danger : colors.textMuted}>{touched && !valid ? 'Dê um nome com pelo menos 2 letras.' : 'Obrigatório'}</T>
              <T v="bodySm" color={colors.textMuted}>{name.length}/{NAME_MAX}</T>
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <T v="labelMd" color={colors.textSubtle}>COMENTÁRIO / OBSERVAÇÃO</T>
            <TextInput
              value={comment}
              onChangeText={(t) => setComment(t.slice(0, COMMENT_MAX))}
              placeholder="Opcional — ex.: Foco em progressão de carga"
              placeholderTextColor={colors.textMuted}
              multiline
              accessibilityLabel="Comentário da rotina"
              style={[input, { minHeight: 84, textAlignVertical: 'top' }]}
            />
          </View>

          <View style={[styles.row, { gap: 12 }]}>
            <PillButton label="Cancelar" variant="secondary" style={{ flex: 0.6 }} onPress={close} />
            <PillButton label={editing ? 'Salvar' : 'Salvar e montar'} icon={editing ? 'check' : 'arrow-right'} style={{ flex: 1 }} onPress={save} disabled={touched && !valid} />
          </View>
        </ScrollView>
        </Pressable>
      </Pressable>
    </KeyboardAvoidingView>
  );
}

const input = {
  backgroundColor: colors.bg,
  color: colors.onSurface,
  borderRadius: radius.md,
  padding: 14,
  fontSize: 16,
  borderWidth: 1,
  borderColor: colors.borderStrong,
} as const;
