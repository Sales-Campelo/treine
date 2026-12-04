/**
 * Abertura do app (depois da splash nativa).
 *
 * A splash nativa (expo-splash-screen) só mostra o ícone centralizado em #0A0A0A — no Android 12+
 * é o limite da API do sistema. Assim que o JS sobe, este componente cobre a tela com o pôster
 * completo e uma barra de progresso REAL (fontes + dados locais carregando), e some com fade.
 *  - fica 3 s (tempo da marca na tela);
 *  - tocar na tela pula a abertura quando o app já está pronto;
 *  - a splash nativa só é escondida quando o pôster já foi desenhado (sem flash preto).
 */
import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../core/theme/tokens';

const POSTER = require('../../../assets/brand/splash-poster.jpg');
const POSTER_RATIO = 1600 / 941; // altura / largura do pôster
const MIN_MS = 3000; // abertura com 3 s (a barra real completa quando o app está pronto)

export function BrandSplash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [progress] = useState(() => new Animated.Value(0));
  const [fade] = useState(() => new Animated.Value(1));
  const [minElapsed, setMinElapsed] = useState(false);
  const leaving = useRef(false);

  // Mostra o pôster já desenhado antes de tirar a splash nativa (fallback se o onLoad não vier).
  const hideNative = () => SplashScreen.hideAsync().catch(() => undefined);
  useEffect(() => {
    const t = setTimeout(hideNative, 600);
    const m = setTimeout(() => setMinElapsed(true), MIN_MS);
    // Enquanto carrega: avança até 85% com desaceleração.
    Animated.timing(progress, { toValue: 0.85, duration: MIN_MS - 200, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => {
      clearTimeout(t);
      clearTimeout(m);
    };
  }, [progress]);

  const leave = () => {
    if (leaving.current) return;
    leaving.current = true;
    Animated.sequence([
      Animated.timing(progress, { toValue: 1, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: false }),
      Animated.timing(fade, { toValue: 0, duration: 320, useNativeDriver: false }),
    ]).start(() => onDone());
  };

  useEffect(() => {
    if (ready && minElapsed) leave();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `leave` usa só refs/valores animados estáveis
  }, [ready, minElapsed]);

  // Celular (tela mais alta que o pôster): pôster no topo e barra no espaço de baixo.
  // Telas mais largas (tablet/web): pôster cobrindo tudo e barra sobreposta.
  const posterH = width * POSTER_RATIO;
  const fits = posterH <= height;
  const barW = Math.min(width * 0.62, 360);

  return (
    <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.bg, opacity: fade }} accessibilityLabel="Carregando o Treine">
      <Pressable style={{ flex: 1 }} onPress={() => ready && leave()} accessible={false}>
        <Image
          source={POSTER}
          onLoad={hideNative}
          resizeMode="cover"
          style={fits ? { width, height: posterH } : { width, height }}
        />
        <LinearGradient
          colors={['rgba(10,10,10,0)', colors.bg]}
          style={{ position: 'absolute', left: 0, right: 0, top: (fits ? posterH : height) - 140, height: 140 }}
          pointerEvents="none"
        />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + Math.max(36, fits ? (height - posterH) / 2 - 10 : 48), alignItems: 'center' }} pointerEvents="none">
          <View
            accessibilityRole="progressbar"
            style={{ width: barW, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#ffffff', backgroundColor: 'rgba(0,0,0,0.55)', overflow: 'hidden', padding: 2 }}
          >
            <Animated.View
              style={{
                height: '100%',
                borderRadius: 4,
                backgroundColor: colors.primary,
                width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
              }}
            />
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}
