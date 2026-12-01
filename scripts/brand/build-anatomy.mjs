/**
 * Prepara a ilustração anatômica (assets/brand/anatomy-source.png, 1536×1024: frente | costas) para o mapa
 * de fadiga:
 *   - separa as duas metades (768×1024 cada);
 *   - remove o fundo branco por preenchimento a partir das bordas (tendões/cabeça brancos DENTRO do corpo
 *     ficam intactos) com borda suavizada;
 *   - converte para tons de cinza: as cores de fadiga (verde/amarelo/laranja/vermelho) são pintadas por cima
 *     e não se confundem com o vermelho dos músculos;
 *   - exporta WebP com transparência em 75% (576×768) — as coordenadas do componente continuam em 768×1024.
 *
 *   npm run brand:anatomy
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = join(root, 'assets', 'brand', 'anatomy-source.png');
const OUT = join(root, 'assets', 'anatomy');
mkdirSync(OUT, { recursive: true });

const BG_MIN = 244; // canal mínimo para contar como "branco de fundo"

async function half(name, left) {
  const { data, info } = await sharp(SRC).extract({ left, top: 0, width: 768, height: 1024 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const isBg = (i) => {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    return Math.min(r, g, b) >= BG_MIN && Math.max(r, g, b) - Math.min(r, g, b) <= 14;
  };
  // Flood fill a partir das bordas
  const bg = new Uint8Array(W * H);
  const stack = [];
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
  while (stack.length) {
    const i = stack.pop();
    if (bg[i] || !isBg(i)) continue;
    bg[i] = 1;
    const x = i % W, y = (i - x) / W;
    if (x > 0) stack.push(i - 1);
    if (x < W - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - W);
    if (y < H - 1) stack.push(i + W);
  }
  for (let i = 0; i < W * H; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    // Cinza com contraste suave (realça fibras e contornos) e um pouco mais escuro para o tema dark.
    const v = Math.max(0, Math.min(255, (lum - 128) * 1.2 + 104));
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v;
    if (bg[i]) data[i * 4 + 3] = 0;
    else {
      // Borda suavizada: pixel claro encostado no fundo fica semitransparente.
      const x = i % W;
      const nearBg = (x > 0 && bg[i - 1]) || (x < W - 1 && bg[i + 1]) || bg[i - W] || bg[i + W];
      if (nearBg) data[i * 4 + 3] = Math.round(Math.max(0, Math.min(255, (255 - Math.min(r, g, b)) * 4 + 60)));
    }
  }
  await sharp(data, { raw: { width: W, height: H, channels: 4 } })
    .resize(576, 768)
    .webp({ quality: 82, alphaQuality: 90 })
    .toFile(join(OUT, `${name}.webp`));
  console.log(`assets/anatomy/${name}.webp`);
}

await half('front', 0);
await half('back', 768);
