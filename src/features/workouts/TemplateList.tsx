/**
 * Treinos prontos da aba Explorar: modelos do app (não são do usuário). Tocar abre o detalhe,
 * onde dá para treinar direto ou "Usar esta rotina" (cópia editável nas rotinas do usuário).
 */
import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { MARTIAL_PROGRAMS } from '../../core/catalog/martial/programs';
import { TEMPLATE_ROUTINES } from '../../core/catalog/seedRoutines';
import { adoptedFrom } from '../../core/domain/templates';
import { useApp } from '../../core/store/appStore';
import { colors, radius, space } from '../../core/theme/tokens';
import { Badge, Card, Icon, MODALITY_ICON, SectionTitle, T, styles } from '../../shared/components/ui';

export function TemplateList() {
  const router = useRouter();
  const routines = useApp((s) => s.routines);
  return (
    <View>
      <T v="headlineXl">Treinos prontos</T>
      <T v="bodyMd" color={colors.textSubtle} style={{ marginBottom: space.md }}>
        Modelos montados para você treinar agora ou copiar para as suas rotinas e personalizar.
      </T>
      <View style={{ gap: 12, marginBottom: space.xl }}>
        {TEMPLATE_ROUTINES.map((t) => {
          const exercises = new Set(t.days.flatMap((d) => d.items.map((i) => i.exerciseId))).size;
          const mine = adoptedFrom(routines, t.id);
          return (
            <Card key={t.id} style={{ gap: 10 }} onPress={() => router.push({ pathname: '/explorar/[templateId]', params: { templateId: t.id } })}>
              <View style={[styles.row, { gap: 14 }]}>
                <View style={{ width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.surfaceHighest, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={MODALITY_ICON[t.modality]} size={26} color={colors.primarySoft} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <T v="labelLg" style={{ fontSize: 16 }} numberOfLines={1}>{t.name}</T>
                  <T v="bodySm" color={colors.textMuted} numberOfLines={2}>{t.description}</T>
                </View>
                <Icon name="chevron-right" size={22} color={colors.textMuted} />
              </View>
              <View style={[styles.row, { gap: 6, flexWrap: 'wrap' }]}>
                <Badge label={t.tag} tone="primary" />
                <Badge label={`${t.days.length} treino${t.days.length === 1 ? '' : 's'}`} tone="muted" />
                <Badge label={`${exercises} exercício${exercises === 1 ? '' : 's'}`} tone="muted" />
                {mine && <Badge label="Nas suas rotinas" tone="success" dot />}
              </View>
            </Card>
          );
        })}
      </View>

      <SectionTitle title="Lutas: rounds guiados" />
      <Card style={[styles.row, { gap: 14, marginBottom: space.md }]} onPress={() => router.push({ pathname: '/modalidade/[modality]', params: { modality: 'martial' } })}>
        <View style={{ width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="boxing-glove" size={26} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <T v="labelLg" style={{ fontSize: 16 }}>{MARTIAL_PROGRAMS.length} treinos de Boxe, Muay Thai e Kickboxing</T>
          <T v="bodySm" color={colors.textMuted}>Combos narrados por voz + gerador infinito freestyle</T>
        </View>
        <Icon name="chevron-right" size={22} color={colors.textMuted} />
      </Card>
    </View>
  );
}
