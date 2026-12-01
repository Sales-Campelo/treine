import { MUSCLE_IDS } from '../muscles';
import { FIGURE, SHAPES, shapePath } from '../../../shared/components/anatomyShapes';

describe('mapa anatômico sobre a ilustração', () => {
  it('todo músculo do mapa de fadiga tem região tocável em pelo menos uma vista', () => {
    const covered = new Set([...SHAPES.front, ...SHAPES.back].map(([m]) => m));
    for (const m of MUSCLE_IDS) expect(covered).toContain(m);
  });

  it('regiões ficam dentro do recorte da figura e são simétricas (esq./dir.)', () => {
    for (const view of ['front', 'back'] as const) {
      const f = FIGURE[view];
      for (const [m, shapes] of SHAPES[view]) {
        for (const s of shapes) {
          const nums = [...shapePath(s).matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((x) => [Number(x[1]), Number(x[2])]);
          expect(nums.length).toBeGreaterThan(2);
          for (const [x, y] of nums) {
            expect(x).toBeGreaterThanOrEqual(f.x);
            expect(x).toBeLessThanOrEqual(f.x + f.w);
            expect(y).toBeGreaterThanOrEqual(f.y);
            expect(y).toBeLessThanOrEqual(f.y + f.h);
          }
        }
        // Músculos pares têm 2 formas espelhadas no eixo do corpo; os centrais (abdômen, trapézio de costas, lombar) 1.
        expect([1, 2, 6]).toContain(shapes.length);
        if (shapes.length === 2 && shapes[0].kind === 'ellipse' && shapes[1].kind === 'ellipse') {
          expect(shapes[0].cx + shapes[1].cx).toBeCloseTo(2 * f.axis);
        }
        void m;
      }
    }
  });
});
