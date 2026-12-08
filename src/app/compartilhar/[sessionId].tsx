/** Compartilhar Treino: card 9:16 com a foto do usuário → Stories, WhatsApp, galeria ou texto. */
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import React, { useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MuscleId } from '../../core/domain/types';
import { latestWeight, useApp } from '../../core/store/appStore';
import { colors, glow, radius, space } from '../../core/theme/tokens';
import { duration, kg, num } from '../../core/utils/format';
import { sessionMuscleLoad } from '../../features/fatigue/fatigue';
import { choosePhoto } from '../../features/report/pickPhoto';
import { ShareCard, ShareLayers } from '../../features/report/ShareCard';
import { entriesByBlock } from '../../features/report/summary';
import { Icon, IconName, T, styles } from '../../shared/components/ui';

export default function ShareWorkout() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const session = useApp((s) => s.sessions.find((x) => x.id === sessionId));
  const sessions = useApp((s) => s.sessions);
  const profile = useApp((s) => s.profile);
  const measurements = useApp((s) => s.measurements);
  const cardRef = useRef<React.ComponentRef<typeof View>>(null);
  const [layers, setLayers] = useState<ShareLayers>({ photo: true, body: true, metrics: true });
  const [busy, setBusy] = useState(false);

  const load = useMemo(() => (session ? sessionMuscleLoad(session.entries, latestWeight(measurements)) : {}), [session, measurements]);
  const prev = useMemo(
    () => sessions.find((s) => s.id !== session?.id && s.routineDayId && s.routineDayId === session?.routineDayId && s.startedAt < (session?.startedAt ?? 0)),
    [sessions, session],
  );

  if (!session) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <T color={colors.textMuted}>Sessão não encontrada.</T>
      </View>
    );
  }

  const topMuscles = (Object.entries(load) as [MuscleId, number][]).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([m]) => m);
  const volumeGain = session.modality === 'strength' && prev ? (session.summary.tonnageKg ?? 0) - (prev.summary.tonnageKg ?? 0) : 0;
  const exercises = entriesByBlock(session.entries).length;
  const cardW = Math.min(width - space.lg * 2, 420);

  const capture = () => captureRef(cardRef, { format: 'png', quality: 1, result: 'tmpfile' });

  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch {
      Alert.alert('Ops', 'Não foi possível concluir. Se estiver no Expo Go, use um development build atualizado.');
    } finally {
      setBusy(false);
    }
  };

  const share = (dialogTitle: string) =>
    run(async () => {
      const uri = await capture();
      if (!(await Sharing.isAvailableAsync())) throw new Error('sharing indisponível');
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle });
    });

  const save = () =>
    run(async () => {
      const perm = await MediaLibrary.requestPermissionsAsync(true);
      if (!perm.granted) {
        Alert.alert('Galeria bloqueada', 'Permita o acesso às fotos nas configurações para salvar a imagem.');
        return;
      }
      await MediaLibrary.Asset.create(await capture());
      Alert.alert('Imagem salva', 'O card do treino foi salvo na sua galeria.');
    });

  const copyText = () =>
    run(async () => {
      const s = session.summary;
      const parts = [`Duração: ${duration(session.activeSeconds)}`];
      if ((s.tonnageKg ?? 0) > 0) parts.push(`Volume: ${kg(s.tonnageKg ?? 0)}`);
      if ((s.calories ?? 0) > 0) parts.push(`Calorias: ${num(s.calories ?? 0)} kcal`);
      await Clipboard.setStringAsync(`🔥 ${session.title}\n${parts.join(' • ')}\n— registrado no Treine`);
      Alert.alert('Copiado', 'O resumo do treino foi copiado.');
    });

  const changePhoto = async () => {
    const uri = await choosePhoto(session.id);
    if (!uri) return;
    useApp.getState().updateSession(session.id, { photoUri: uri });
    setLayers((l) => ({ ...l, photo: true }));
  };

  const toggle = (k: keyof ShareLayers) => setLayers((l) => ({ ...l, [k]: !l[k] }));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <View style={[styles.rowBetween, { paddingHorizontal: space.md, height: 56 }]}>
        <Pressable accessibilityLabel="Fechar" onPress={() => router.back()} hitSlop={12}>
          <Icon name="close" size={26} color={colors.onSurface} />
        </Pressable>
        <T v="headlineMd">Compartilhar Treino</T>
        <Pressable accessibilityLabel="Salvar imagem" onPress={save} hitSlop={12}>
          <Icon name="tray-arrow-down" size={26} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ alignItems: 'center', paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: insets.bottom + space.lg, gap: space.md }}>
        <ShareCard
          ref={cardRef}
          session={session}
          profile={profile}
          photoUri={session.photoUri}
          layers={layers}
          exercises={exercises}
          topMuscles={topMuscles}
          muscleLoad={load}
          volumeGain={volumeGain}
          width={cardW}
        />

        <View style={[styles.rowBetween, { width: cardW, gap: 8, flexWrap: 'wrap' }]}>
          <Pressable onPress={changePhoto} style={[styles.row, { gap: 8, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surfaceLow, borderRadius: radius.full, paddingHorizontal: 16, paddingVertical: 10 }]}>
            <Icon name="image-outline" size={20} color={colors.onSurface} />
            <T v="labelLg">{session.photoUri ? 'Trocar Foto' : 'Adicionar Foto'}</T>
          </Pressable>
          <View style={[styles.row, { gap: 6 }]}>
            {([['photo', 'Foto'], ['body', 'Manequim'], ['metrics', 'Tempo']] as [keyof ShareLayers, string][]).map(([k, label]) => (
              <Pressable
                key={k}
                onPress={() => toggle(k)}
                style={{ borderWidth: 1, borderColor: layers[k] ? colors.primary : colors.borderStrong, backgroundColor: layers[k] ? colors.primaryTint : 'transparent', borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 8 }}
              >
                <T v="labelMd" color={layers[k] ? colors.primary : colors.textMuted}>{label}</T>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable
          disabled={busy}
          onPress={() => share('Compartilhar nos Stories')}
          style={[styles.row, glow, { width: cardW, justifyContent: 'center', gap: 10, backgroundColor: colors.primary, borderRadius: radius.full, paddingVertical: 18, marginTop: space.sm, opacity: busy ? 0.6 : 1 }]}
        >
          <Icon name="export-variant" size={22} color={colors.onPrimary} />
          <T v="labelLg" color={colors.onPrimary} style={{ fontSize: 16 }}>Compartilhar nos Stories</T>
        </Pressable>

        <View style={[styles.row, { width: cardW, gap: 10 }]}>
          <ActionTile icon="message-text-outline" label="WhatsApp" disabled={busy} onPress={() => share('Enviar no WhatsApp')} />
          <ActionTile icon="tray-arrow-down" label="Salvar Imagem" disabled={busy} onPress={() => save()} />
          <ActionTile icon="content-copy" label="Copiar Texto" disabled={busy} onPress={() => copyText()} />
        </View>
      </ScrollView>
    </View>
  );
}

function ActionTile({ icon, label, disabled, onPress }: { icon: IconName; label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={{ flex: 1, alignItems: 'center', gap: 8, paddingVertical: 16, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surfaceLow }}
    >
      <Icon name={icon} size={22} color={colors.primarySoft} />
      <T v="labelMd" color={colors.onSurface}>{label}</T>
    </Pressable>
  );
}
