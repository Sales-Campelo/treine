import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useApp } from '../core/store/appStore';
import { colors } from '../core/theme/tokens';
import { BrandSplash } from '../shared/components/BrandSplash';
import { installWorkoutService } from '../features/player/background/workoutService';
import { installOverlayBridge } from '../features/player/background/overlayBridge';
import { MiniPlayer } from '../features/player/views/MiniPlayer';

SplashScreen.preventAutoHideAsync().catch(() => undefined);
// Contador na barra de notificação + sons com a tela bloqueada (Android: foreground service).
installWorkoutService();
// Bolha do treino sobre outros apps (Android, com a permissão "Exibir sobre outros apps").
installOverlayBridge();

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bg, primary: colors.primary, text: colors.onSurface, border: colors.border },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const hydrated = useApp((s) => s.hydrated);
  const ready = (fontsLoaded || !!fontError) && hydrated;

  // Abertura com o pôster + barra de progresso (a splash nativa é escondida por ela).
  const [introDone, setIntroDone] = useState(false);

  return (
    <SafeAreaProvider>
      {/* Edge-to-edge: o keyboard-controller entrega a altura real do teclado (o adjustResize não age mais). */}
      <KeyboardProvider>
      {ready && (
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="boas-vindas" options={{ gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="player/[sessionId]" options={{ gestureEnabled: false, animation: 'slide_from_bottom' }} />
          <Stack.Screen name="relatorio/[sessionId]" options={{ gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="compartilhar/[sessionId]" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="calendario"options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="avisos" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="rotina/nova" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="rotina/[routineId]/divisao" options={{ animation: 'slide_from_bottom' }} />
        </Stack>
        {/* Treino minimizado: card flutuante (PiP) acima da tab bar. */}
        <MiniPlayer />
      </ThemeProvider>
      )}
      {!introDone && <BrandSplash ready={ready} onDone={() => setIntroDone(true)} />}
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
