/**
 * Card de compartilhamento do treino (formato Stories 9:16), no estilo Apex Stealth:
 * foto do usuário (colorida, levemente escurecida) ao fundo, cabeçalho TREINE + @usuário, e painel de telemetria com
 * título, métricas e manequim com os músculos trabalhados.
 */
import { LinearGradient } from 'expo-linear-gradient';
import React, { forwardRef } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { MUSCLES } from '../../core/catalog/muscles';
import { LEVEL_LABEL, MuscleId, Profile, Session } from '../../core/domain/types';
import { colors, fatigueColors, font, radius } from '../../core/theme/tokens';
import { duration, kg, num } from '../../core/utils/format';
import { WORKED_THRESHOLD } from '../fatigue/fatigue';
import { AnatomyBody } from '../../shared/components/AnatomyBody';
import { SHAPES } from '../../shared/components/anatomyShapes';
import { Icon, IconName, T } from '../../shared/components/ui';

export interface ShareLayers {
  photo: boolean;
  body: boolean;
  metrics: boolean;
}

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const shortDate = (t: number) => {
  const d = new Date(t);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

/** Cor graduada pela carga relativa do músculo na sessão: alvos em destaque, auxiliares mais suaves. */
export const loadColor = (v: number, max: number) => {
  const r = max > 0 ? v / max : 0;
  return r >= 0.6 ? colors.primary : r >= 0.25 ? '#0284C7' : '#075985';
};

export const handleOf = (name: string) =>
  '@' + (name.trim() || 'atleta').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');

export const ShareCard = forwardRef<React.ComponentRef<typeof View>, {
  session: Session;
  profile: Profile;
  photoUri?: string;
  layers: ShareLayers;
  exercises: number;
  topMuscles: MuscleId[];
  /** Carga de todos os músculos trabalhados (alvos e auxiliares) — pinta o manequim inteiro. */
  muscleLoad?: Partial<Record<MuscleId, number>>;
  volumeGain: number;
  width: number;
}>(function ShareCard({ session, profile, photoUri, layers, exercises, topMuscles, muscleLoad, volumeGain, width }, ref) {
  const s = session.summary;
  const height = Math.round((width * 16) / 9);
  const pad = Math.round(width * 0.075);
  const sets = s.sets ?? session.entries.length;

  const third: { icon: IconName; label: string; value: string } =
    (s.tonnageKg ?? 0) > 0 ? { icon: 'weight-kilogram', label: 'VOLUME', value: kg(s.tonnageKg ?? 0) }
    : (s.reps ?? 0) > 0 ? { icon: 'repeat', label: 'REPETIÇÕES', value: num(s.reps ?? 0) }
    : { icon: 'boxing-glove', label: 'ROUNDS', value: String(s.rounds ?? 0) };
  const metrics: { icon: IconName; label: string; value: string }[] = [
    { icon: 'timer-outline', label: 'DURAÇÃO', value: duration(session.activeSeconds) },
    third,
    { icon: 'fire', label: 'CALORIAS', value: `${num(s.calories ?? 0)} kcal` },
  ];

  const top = new Set(topMuscles);
  const maxLoad = Math.max(0, ...Object.values(muscleLoad ?? {}).map((x) => x ?? 0));
  const bodyColor = (m: MuscleId) => {
    const v = muscleLoad?.[m] ?? 0;
    if (muscleLoad && v >= WORKED_THRESHOLD) return loadColor(v, maxLoad);
    return top.has(m) ? colors.primary : fatigueColors.idle;
  };
  const backFirst = topMuscles[0] && !SHAPES.front.some(([m]) => m === topMuscles[0]);
  const bodyW = Math.round(width * 0.2);

  return (
    <View ref={ref} collapsable={false} style={{ width, height, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.borderStrong }}>
      {layers.photo && photoUri ? (
        <>
          {/* Foto colorida, só levemente escurecida para manter o texto legível. */}
          <Image source={{ uri: photoUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,10,10,0.12)' }]} />
        </>
      ) : (
        <LinearGradient colors={['#0B2433', '#0A0A0A', '#0A0A0A']} style={StyleSheet.absoluteFill} />
      )}
      <LinearGradient colors={['rgba(10,10,10,0.55)', 'rgba(10,10,10,0)', 'rgba(10,10,10,0)', 'rgba(10,10,10,0.75)']} locations={[0, 0.22, 0.55, 1]} style={StyleSheet.absoluteFill} />

      {/* Cabeçalho */}
      <View style={{ position: 'absolute', top: pad, left: pad, right: pad, flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={{ gap: 4, flexShrink: 1 }}>
          <T style={{ fontFamily: font.labelBold, fontSize: 13, lineHeight: 16, letterSpacing: 3.5, color: colors.white }}>TREINE</T>
          <T numberOfLines={1} style={{ fontFamily: font.labelSemibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.4, color: colors.primary }}>
            {handleOf(profile.name)} • {LEVEL_LABEL[profile.level].toUpperCase()}
          </T>
        </View>
        <T style={{ fontFamily: font.labelSemibold, fontSize: 12, lineHeight: 16, color: colors.white }}>{shortDate(session.startedAt)}</T>
      </View>

      {/* Painel de telemetria */}
      <View
        style={{
          position: 'absolute', left: pad * 0.6, right: pad * 0.6, bottom: pad * 0.6,
          backgroundColor: 'rgba(18,19,22,0.92)', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.primaryBorder,
          padding: pad * 0.65, flexDirection: 'row', gap: 10,
        }}
      >
        <View style={{ flex: 1, gap: 8 }}>
          <View style={styles.chip}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary }} />
            <T style={styles.chipText}>TREINO CONCLUÍDO</T>
          </View>
          {volumeGain > 0 && (
            <View style={styles.chip}>
              <Icon name="trophy" size={12} color={colors.warning} />
              <T style={[styles.chipText, { color: colors.onSurface }]}>Novo Recorde (+{num(volumeGain)} kg)</T>
            </View>
          )}
          <T numberOfLines={3} style={{ fontFamily: font.extrabold, fontSize: 20, lineHeight: 24, color: colors.white }}>{session.title}</T>
          <T style={{ fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: colors.textMuted }}>
            {exercises} exercício{exercises === 1 ? '' : 's'} • {sets} série{sets === 1 ? '' : 's'}{session.rpe ? ` • RPE ${num(session.rpe, session.rpe % 1 ? 1 : 0)}` : ''}
          </T>
          {layers.metrics && (
            <View style={{ borderTopWidth: 1, borderTopColor: colors.borderStrong, paddingTop: 8, flexDirection: 'row', justifyContent: 'space-between', gap: 6 }}>
              {metrics.map((m) => (
                <View key={m.label} style={{ gap: 3, flexShrink: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <Icon name={m.icon} size={11} color={colors.primary} />
                    <T numberOfLines={1} style={{ fontFamily: font.labelSemibold, fontSize: 8, lineHeight: 10, letterSpacing: 0.6, color: colors.textMuted }}>{m.label}</T>
                  </View>
                  <T numberOfLines={1} style={{ fontFamily: font.labelBold, fontSize: 13, lineHeight: 16, color: colors.white, fontVariant: ['tabular-nums'] }}>{m.value}</T>
                </View>
              ))}
            </View>
          )}
        </View>
        {layers.body && topMuscles.length > 0 && (
          <View style={{ alignItems: 'center', justifyContent: 'center', gap: 4 }}>
            <AnatomyBody view={backFirst ? 'back' : 'front'} width={bodyW} colorFor={bodyColor} />
            {topMuscles.slice(0, 3).map((m) => (
              <View key={m} style={{ borderWidth: 1, borderColor: colors.primaryBorder, backgroundColor: colors.primaryTint, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }}>
                <T numberOfLines={1} style={{ fontFamily: font.labelSemibold, fontSize: 9, lineHeight: 13, color: colors.primary }}>{MUSCLES[m].name}</T>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1, borderColor: colors.primaryBorder, backgroundColor: colors.primaryTint,
    borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 3,
  },
  chipText: { fontFamily: font.labelBold, fontSize: 10, lineHeight: 14, letterSpacing: 0.8, color: colors.primary },
});
