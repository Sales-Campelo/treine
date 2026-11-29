/**
 * Visor sequencial do combo: cada golpe vira um "chip" com o código (1, 2, S1) e o rótulo.
 * O golpe que está sendo narrado acende em laranja; os já falados ficam em brasa; os próximos, apagados.
 */
import React from 'react';
import { View } from 'react-native';
import { STRIKES } from '../../core/catalog/martial/strikes';
import { colors, radius } from '../../core/theme/tokens';
import { T } from '../../shared/components/ui';

export function StrikeVisor({ codes, active = -1, size = 'lg' }: { codes: string[]; active?: number; size?: 'lg' | 'sm' }) {
  const big = size === 'lg';
  return (
    <View
      style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: big ? 8 : 6 }}
      accessibilityRole="text"
      accessibilityLabel={`Combo: ${codes.map((c) => STRIKES[c]?.short ?? c).join(', ')}`}
    >
      {codes.map((c, i) => {
        const on = i === active;
        const done = active >= 0 && i < active;
        return (
          <React.Fragment key={`${c}-${i}`}>
            {i > 0 && <T v="labelLg" color={colors.outlineVariant}>–</T>}
            <View
              style={{
                minWidth: big ? 64 : 44,
                paddingHorizontal: big ? 10 : 8,
                paddingVertical: big ? 10 : 6,
                borderRadius: radius.md,
                alignItems: 'center',
                backgroundColor: on ? colors.primary : done ? colors.primaryTint : colors.surfaceHigh,
                borderWidth: 1.5,
                borderColor: on ? colors.primarySoft : done ? 'rgba(242,133,34,0.35)' : colors.borderStrong,
                transform: [{ scale: on ? 1.08 : 1 }],
              }}
            >
              <T style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: big ? 26 : 16, lineHeight: big ? 30 : 20, color: on ? colors.bg : done ? colors.primarySoft : colors.onSurface }}>
                {c}
              </T>
              <T v="bodySm" numberOfLines={1} color={on ? colors.onPrimary : colors.textMuted} style={{ fontSize: big ? 11 : 10 }}>
                {STRIKES[c]?.short ?? c}
              </T>
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );
}
