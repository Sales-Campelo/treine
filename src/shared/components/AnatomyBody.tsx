/**
 * Mapa anatômico (frente/costas) sobre a ilustração real do corpo (assets/anatomy, gerada de
 * assets/brand/anatomy-source.png por `npm run brand:anatomy`).
 *
 * A ilustração aparece em tons de cinza; cada grupo muscular é uma região tocável pintada por cima com a
 * cor de `colorFor` (fadiga, alvo do exercício…). Cor "idle" = sem pintura (só a anatomia). A região
 * selecionada ganha contorno branco e pintura mais forte.
 */
import React from 'react';
import { View } from 'react-native';
import Svg, { G, Image as SvgImage, Path } from 'react-native-svg';
import { BodyView, MuscleId } from '../../core/domain/types';
import { colors, fatigueColors } from '../../core/theme/tokens';
import { FIGURE, SHAPES, shapePath } from './anatomyShapes';

const IMAGE: Record<BodyView, number> = {
  front: require('../../../assets/anatomy/front.webp'),
  back: require('../../../assets/anatomy/back.webp'),
};

// Paths pré-calculados (a geometria é estática).
const PATHS: Record<BodyView, [MuscleId, string[]][]> = {
  front: SHAPES.front.map(([m, ss]) => [m, ss.map(shapePath)]),
  back: SHAPES.back.map(([m, ss]) => [m, ss.map(shapePath)]),
};

export function AnatomyBody({
  view, colorFor, selected, onSelect, width = 140,
}: {
  view: BodyView;
  colorFor: (m: MuscleId) => string;
  selected?: MuscleId | null;
  onSelect?: (m: MuscleId) => void;
  width?: number;
}) {
  const f = FIGURE[view];
  return (
    <View style={{ width, aspectRatio: f.w / f.h }}>
      <Svg viewBox={`${f.x} ${f.y} ${f.w} ${f.h}`} width="100%" height="100%">
        <SvgImage href={IMAGE[view]} x={0} y={0} width={768} height={1024} preserveAspectRatio="none" />
        {PATHS[view].map(([m, paths]) => {
          const c = colorFor(m);
          const painted = c !== fatigueColors.idle;
          const isSel = selected === m;
          return (
            <G key={m} onPress={onSelect ? () => onSelect(m) : undefined}>
              {paths.map((d, i) => (
                <Path
                  key={i}
                  d={d}
                  // Mesmo sem pintura a região continua tocável (preenchimento quase invisível).
                  fill={painted ? c : colors.white}
                  fillOpacity={painted ? (isSel ? 0.78 : 0.55) : 0.001}
                  stroke={isSel ? colors.white : 'none'}
                  strokeWidth={isSel ? 5 : 0}
                />
              ))}
            </G>
          );
        })}
      </Svg>
    </View>
  );
}
