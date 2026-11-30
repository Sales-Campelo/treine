import { useBottomInset } from '../shared/components/insets';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { GOAL_LABEL, Goal, LEVEL_LABEL, Level, MODALITY_LABEL, Modality } from '../core/domain/types';
import { useApp } from '../core/store/appStore';
import { colors, radius, space } from '../core/theme/tokens';
import { num } from '../core/utils/format';
import { uuid } from '../core/utils/id';
import { Screen } from '../shared/components/Screen';
import { Chip, HeroGradient, Icon, MODALITY_ICON, PillButton, Stepper, T, styles } from '../shared/components/ui';

const GOALS: Goal[] = ['hypertrophy', 'fat_loss', 'strength', 'conditioning', 'endurance', 'skill'];

/**
 * Primeira abertura: configuração rápida (nome, peso atual, altura, objetivo e meta).
 * Gera a 1ª avaliação física (peso) — a partir dela o app calcula IMC, carga relativa e calorias.
 * Tudo é opcional: "Pular por enquanto" entra no app com o perfil em branco.
 */
export default function BoasVindas() {
  const router = useRouter();
  const { setProfile, addMeasurement } = useApp.getState();
  const [name, setName] = useState('');
  const [weight, setWeight] = useState(70);
  const [height, setHeight] = useState(170);
  const [goal, setGoal] = useState<Goal>('hypertrophy');
  const [level, setLevel] = useState<Level>('beginner');
  const [target, setTarget] = useState<number | null>(null);
  const [mods, setMods] = useState<Modality[]>(['strength', 'martial', 'calisthenics']);
  const targetValue = target ?? weight;
  const footerPad = useBottomInset(14);

  const finish = (save: boolean) => {
    const now = Date.now();
    if (save) {
      setProfile({ name: name.trim(), heightCm: height, goal, level, targetWeightKg: target ?? 0, modalities: mods.length ? mods : ['strength'], onboardedAt: now });
      addMeasurement({ id: uuid(), measuredAt: now, weightKg: weight, circumferences: {} });
    } else {
      setProfile({ onboardedAt: now });
    }
    router.replace('/');
  };

  return (
    <Screen
      tabBar={false}
      footer={
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.margin, paddingTop: 12, paddingBottom: footerPad, gap: 2, backgroundColor: colors.bg, borderTopWidth: 1, borderColor: colors.border }}>
          <PillButton label="Começar a treinar" icon="arrow-right" onPress={() => finish(true)} />
          <Pressable onPress={() => finish(false)} style={{ alignItems: 'center', padding: 10 }} accessibilityRole="button">
            <T v="labelLg" color={colors.textSubtle}>Pular por enquanto</T>
          </Pressable>
        </View>
      }
    >
      <HeroGradient style={{ padding: space.lg, marginTop: space.md, marginBottom: space.lg, borderWidth: 1, borderColor: colors.border }}>
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: space.md }}>
          <Icon name="lightning-bolt" size={28} color={colors.bg} />
        </View>
        <T v="headlineXl">Bem-vindo ao Treine</T>
        <T v="bodyMd" color={colors.textSubtle} style={{ marginTop: 6 }}>
          Musculação, artes marciais e calistenia num só lugar. Leva 30 segundos: com isso calculamos seu IMC, a carga dos treinos e o mapa de fadiga.
        </T>
      </HeroGradient>

      <Field label="Como podemos te chamar?">
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Seu nome"
          placeholderTextColor={colors.textMuted}
          maxLength={40}
          accessibilityLabel="Seu nome"
          style={{ backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: 16, height: 52, color: colors.onSurface, fontSize: 16, borderWidth: 1, borderColor: colors.borderStrong }}
        />
      </Field>

      <View style={[styles.row, { gap: 10, marginBottom: space.lg }]}>
        <Box label="Peso atual">
          <Stepper name="Peso atual" value={weight} min={30} max={250} step={0.5} format={(v) => `${num(v, 1)} kg`} onChange={(v) => setWeight(Math.min(250, v))} compact />
        </Box>
        <Box label="Altura">
          <Stepper name="Altura" value={height} min={120} max={230} step={1} format={(v) => `${v} cm`} onChange={(v) => setHeight(Math.min(230, v))} compact />
        </Box>
      </View>

      <Field label="Seu objetivo principal">
        <View style={[styles.row, { flexWrap: 'wrap', gap: 8 }]}>
          {GOALS.map((g) => <Chip key={g} label={GOAL_LABEL[g]} active={goal === g} onPress={() => setGoal(g)} />)}
        </View>
      </Field>

      <Field label="Meta de peso (opcional)">
        <View style={[styles.rowBetween, { backgroundColor: colors.surface, borderRadius: radius.md, padding: 12 }]}>
          {target == null ? (
            <Pressable onPress={() => setTarget(weight)} style={[styles.row, { gap: 6 }]} accessibilityRole="button">
              <Icon name="flag-outline" size={18} color={colors.primary} />
              <T v="labelLg" color={colors.primary}>Definir meta</T>
            </Pressable>
          ) : (
            <>
              <Stepper name="Meta de peso" value={targetValue} min={30} max={250} step={0.5} format={(v) => `${num(v, 1)} kg`} onChange={(v) => setTarget(Math.min(250, v))} compact />
              <Pressable onPress={() => setTarget(null)} accessibilityRole="button" accessibilityLabel="Remover meta">
                <T v="labelMd" color={colors.textMuted}>Sem meta</T>
              </Pressable>
            </>
          )}
        </View>
      </Field>

      <Field label="Experiência">
        <View style={[styles.row, { flexWrap: 'wrap', gap: 8 }]}>
          {(Object.keys(LEVEL_LABEL) as Level[]).map((l) => <Chip key={l} label={LEVEL_LABEL[l]} active={level === l} onPress={() => setLevel(l)} />)}
        </View>
      </Field>

      <Field label="O que você quer treinar?">
        <View style={[styles.row, { flexWrap: 'wrap', gap: 8 }]}>
          {(['strength', 'martial', 'calisthenics'] as Modality[]).map((m) => (
            <Chip
              key={m}
              label={MODALITY_LABEL[m]}
              icon={mods.includes(m) ? 'check' : MODALITY_ICON[m]}
              active={mods.includes(m)}
              onPress={() => setMods(mods.includes(m) ? mods.filter((x) => x !== m) : [...mods, m])}
            />
          ))}
        </View>
      </Field>
    </Screen>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8, marginBottom: space.lg }}>
      <T v="labelLg" color={colors.textSubtle}>{label}</T>
      {children}
    </View>
  );
}

function Box({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ flex: 1, gap: 8, backgroundColor: colors.surface, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' }}>
      <T v="labelMd" color={colors.textMuted}>{label.toUpperCase()}</T>
      {children}
    </View>
  );
}
