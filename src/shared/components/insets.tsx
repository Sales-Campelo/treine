/**
 * Edge-to-edge (obrigatório no Android 16 / Expo SDK 54+): o app desenha atrás das barras do sistema,
 * então o `adjustResize` não sobe mais o conteúdo sozinho e a barra de navegação (3 botões ≈ 48 dp,
 * gestos ≈ 16–24 dp) cobre o que estiver colado no rodapé. Estas peças centralizam o tratamento:
 *
 *  - `useBottomInset(extra)`  → altura da barra de navegação + um respiro do design;
 *  - `FixedFooter`            → botão/rodapé fixo sempre acima da barra de navegação;
 *  - `SheetModal`             → Modal do RN desenhado por baixo das barras (translúcido) que sobe com o
 *                               teclado (KeyboardAvoidingView do react-native-keyboard-controller);
 *  - `useSheetBottomPadding`  → padding inferior de um sheet (conteúdo acima da barra de navegação).
 */
import React, { ReactNode } from 'react';
import { Modal, StyleProp, View, ViewStyle } from 'react-native';
import { KeyboardAvoidingView, useKeyboardState } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { space } from '../../core/theme/tokens';

/** Altura da barra de navegação do sistema + `extra` (o respiro que o design já tinha). */
export function useBottomInset(extra = 0) {
  return useSafeAreaInsets().bottom + extra;
}

/**
 * Padding inferior de um bottom sheet: o padding do design + a barra de navegação.
 * Com o teclado aberto, ele já cobre a barra de navegação → só o padding do design (sem vão sobre o teclado).
 */
export function useSheetBottomPadding(base: number = space.lg) {
  const insets = useSafeAreaInsets();
  const keyboardOpen = useKeyboardState((s) => s.isVisible);
  return base + (keyboardOpen ? 0 : insets.bottom);
}

/** Rodapé fixo (botões de ação) posicionado acima da barra de navegação. `offset` = distância do design. */
export function FixedFooter({ children, offset = 24, style }: { children: ReactNode; offset?: number; style?: StyleProp<ViewStyle> }) {
  const bottom = useBottomInset(offset);
  return (
    <View pointerEvents="box-none" style={[{ position: 'absolute', left: space.margin, right: space.margin, bottom }, style]}>
      {children}
    </View>
  );
}

/**
 * Modal do React Native para sheets e diálogos:
 *  - `statusBarTranslucent` + `navigationBarTranslucent`: o fundo escurecido cobre a tela inteira, como no
 *    resto do app edge-to-edge (o conteúdo aplica o inset inferior com `useSheetBottomPadding`);
 *  - `KeyboardAvoidingView` (behavior="padding") do keyboard-controller: o sheet sobe junto com o teclado.
 */
export function SheetModal({
  visible = true,
  onRequestClose,
  animationType = 'fade',
  children,
}: {
  visible?: boolean;
  onRequestClose: () => void;
  animationType?: 'none' | 'slide' | 'fade';
  children: ReactNode;
}) {
  return (
    <Modal transparent visible={visible} animationType={animationType} onRequestClose={onRequestClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        {children}
      </KeyboardAvoidingView>
    </Modal>
  );
}
