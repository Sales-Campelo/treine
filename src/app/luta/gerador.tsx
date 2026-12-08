import { FixedFooter } from '../../shared/components/insets';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { LEVEL_LABEL, Level, MARTIAL_STYLE_LABEL, MartialStyle } from '../../core/domain/types';
import { colors, radius, space } from '../../core/theme/tokens';
import { programMinutes } from '../../core/catalog/martial/programs';
import { generateSession } from '../../features/martial/generator';
import { StrikeVisor } from '../../features/martial/StrikeVisor';
import { useStartWorkout } from '../../features/workouts/useStartWorkout';
import { Screen, StackHeader } from '../../shared/components/Screen';
import { Badge, Icon, PillButton, SectionTitle, Segmented, Stepper, T, styles } from '../../shared/components/ui';

/**
 * Gerador infinito (freestyle): modalidade + nível + rounds + tempos → sessão com um combo coerente
 * por round, sorteado do dicionário de golpes. A seed fixa a sessão; "Sortear de novo" troca a seed.
 */
export default function MartialGenerator() {
  const start = useStartWorkout();
  const [style, setStyle] = useState<MartialStyle>('boxing');
  const [level, setLevel] = useState<Level>('beginner');
  const [rounds, setRounds] = useState(6);
  const [workMin, setWorkMin] = useState(3);
  const [restS, setRestS] = useState(60);
  const [seed, setSeed] = useState(() => Date.now() % 2_147_483_647);

  const g = useMemo(
    () => generateSession({ style, level, rounds, workS: Math.round(workMin * 60), restS, seed }),
    [style, level, rounds, workMin, restS, seed],
  );
  // Inclui os 10 s de instrução de cada combo (fora do tempo do round).
  const totalMin = Math.round(programMinutes(g.rounds));

  return (
    <Screen
      tabBar={false}
      header={<StackHeader title="Gerador de treino" kicker="FREESTYLE" />}
      footer={
        <FixedFooter style={{ gap: 10 }}>
          <PillButton label="Sortear de novo" icon="dice-multiple" variant="secondary" onPress={() => setSeed((s) => (s * 48271) % 2_147_483_647)} />
          <PillButton label={`Iniciar • ~${totalMin} min`} icon="play" onPress={() => start({ custom: { items: [g.item], title: g.title, modality: 'martial' } })} />
        </FixedFooter>
      }
    >
      <T v="bodyMd" color={colors.textSubtle} style={{ marginVertical: space.md }}>
        Combos montados na hora, respeitando a alternância das mãos, o alcance dos golpes e o seu nível. Eles ficam maiores a cada round.
      </T>

      <T v="labelLg" color={colors.textSubtle} style={{ marginBottom: 8 }}>MODALIDADE</T>
      <Segmented<MartialStyle>
        value={style}
        onChange={setStyle}
        options={(Object.keys(MARTIAL_STYLE_LABEL) as MartialStyle[]).map((k) => ({ key: k, label: MARTIAL_STYLE_LABEL[k] }))}
        style={{ marginBottom: space.md }}
      />
      <T v="labelLg" color={colors.textSubtle} style={{ marginBottom: 8 }}>NÍVEL</T>
      <Segmented<Level>
        value={level}
        onChange={setLevel}
        options={(Object.keys(LEVEL_LABEL) as Level[]).map((k) => ({ key: k, label: LEVEL_LABEL[k] }))}
        style={{ marginBottom: space.md }}
      />
      <View style={[styles.row, { justifyContent: 'space-around', backgroundColor: colors.surface, borderRadius: radius.lg, paddingVertical: space.md, marginBottom: space.lg }]}>
        <Stepper compact label="Rounds" value={rounds} min={1} onChange={(n) => setRounds(Math.min(15, n))} />
        <Stepper compact label="Min/round" value={workMin} min={0.5} step={0.5} onChange={(m) => setWorkMin(Math.min(5, m))} />
        <Stepper compact label="Descanso" value={restS} min={0} step={15} format={(v) => `${v}s`} onChange={(r) => setRestS(Math.min(180, r))} />
      </View>

      <SectionTitle title="Prévia da sessão" right={<Badge label={`${rounds} rounds`} tone="muted" />} />
      <View style={{ gap: 10 }}>
        {g.rounds.map((r, i) => (
          <View key={i} style={{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, gap: 10 }}>
            <View style={styles.rowBetween}>
              <T v="labelLg" color={colors.primary}>ROUND {i + 1}</T>
              <View style={[styles.row, { gap: 6 }]}>
                <Icon name="account-voice" size={14} color={colors.textMuted} />
                <T v="bodySm" color={colors.textMuted}>a cada {r.calloutEveryS}s</T>
              </View>
            </View>
            <StrikeVisor codes={r.codes} size="sm" />
            <T v="bodySm" color={colors.textSubtle} style={{ textAlign: 'center' }}>{r.title}</T>
          </View>
        ))}
      </View>
    </Screen>
  );
}
