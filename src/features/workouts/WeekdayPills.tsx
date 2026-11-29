import React from 'react';
import { Pressable, StyleProp, View, ViewStyle } from 'react-native';
import { WEEKDAY_SHORT, Weekday } from '../../core/domain/types';
import { colors, radius } from '../../core/theme/tokens';
import { T, styles } from '../../shared/components/ui';

/** Ordem de exibição: Dom → Sáb (como no calendário brasileiro). */
export const WEEK_ORDER: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

/** Pills de múltipla escolha `Dom` … `Sáb`. Sem `onChange` vira só leitura (compacto). */
export function WeekdayPills({ value, onChange, size = 'lg', style }: {
  value: Weekday[];
  onChange?: (v: Weekday[]) => void;
  size?: 'sm' | 'lg';
  style?: StyleProp<ViewStyle>;
}) {
  const toggle = (d: Weekday) => onChange?.(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort((a, b) => a - b));
  const sm = size === 'sm';
  return (
    <View style={[styles.row, { gap: sm ? 4 : 6, flexWrap: 'wrap' }, style]}>
      {WEEK_ORDER.map((d) => {
        const on = value.includes(d);
        if (sm && !onChange && !on) return null;
        return (
          <Pressable
            key={d}
            disabled={!onChange}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            accessibilityLabel={WEEKDAY_SHORT[d]}
            onPress={() => toggle(d)}
            style={({ pressed }) => ({
              minWidth: sm ? 34 : 44,
              height: sm ? 24 : 44,
              paddingHorizontal: sm ? 8 : 0,
              flexGrow: sm ? 0 : 1,
              borderRadius: radius.full,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? colors.primary : colors.surfaceHigh,
              borderWidth: 1,
              borderColor: on ? colors.primary : colors.borderStrong,
              transform: [{ scale: pressed ? 0.94 : 1 }],
            })}
          >
            <T v={sm ? 'labelMd' : 'labelLg'} color={on ? colors.bg : colors.textSubtle} style={sm ? { fontSize: 11 } : undefined}>
              {WEEKDAY_SHORT[d]}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}
