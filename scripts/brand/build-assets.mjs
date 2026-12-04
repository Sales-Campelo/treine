/**
 * Gera ícones e splash a partir das artes originais em assets/brand/:
 *   - icon-source.png    (1254×1254, arte do ícone com moldura azul e cantos pretos)
 *   - splash-source.png  (941×1672, pôster de abertura com barra de progresso desenhada)
 *
 *   npm run brand:assets
 *
 * Saídas:
 *   assets/icon.png                     1024² sem transparência (iOS aplica a máscara arredondada)
 *   assets/android-icon-foreground.png  1024² transparente: arte a 64% (cabe no círculo/squircle do adaptive icon)
 *   assets/splash-icon.png              1024² arte com cantos arredondados (splash nativa: ícone centralizado)
 *   assets/favicon.png                  48² (web)
 *   assets/brand/splash-poster.jpg      pôster sem a barra desenhada (a barra real é animada no app)
 */
import sharp from 'sharp';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const A = (p) => join(root, 'assets', p);
const BG = '#0A0A0A';

/** Corta a moldura externa (azul, ~24 px) e deixa a arte ocupar o quadro. */
const INSET = 26;
/** Altura útil do pôster (acima da barra de progresso desenhada). Manter igual ao POSTER_RATIO do BrandSplash. */
const POSTER_H = 1572;
const roundedMask = (size, r) =>
  Buffer.from(`<svg width="${size}" height="${size}"><rect x="0" y="0" width="${size}" height="${size}" rx="${r}" ry="${r}" fill="#fff"/></svg>`);

async function art(size) {
  const meta = await sharp(A('brand/icon-source.png')).metadata();
  const side = meta.width - INSET * 2;
  return sharp(A('brand/icon-source.png')).extract({ left: INSET, top: INSET, width: side, height: side }).resize(size, size).png().toBuffer();
}

async function roundedArt(size, radiusPct = 0.12) {
  return sharp(await art(size))
    .composite([{ input: roundedMask(size, Math.round(size * radiusPct)), blend: 'dest-in' }])
    .png()
    .toBuffer();
}

async function main() {
  // iOS / ícone legado: quadrado cheio, sem alfa
  await sharp(await art(1024)).flatten({ background: BG }).png().toFile(A('icon.png'));

  // Android adaptive icon: primeiro plano transparente com a arte a 64% (zona segura do círculo)
  const fg = 656;
  await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: await roundedArt(fg), left: (1024 - fg) / 2, top: (1024 - fg) / 2 }])
    .png()
    .toFile(A('android-icon-foreground.png'));

  // Splash nativa (Android 12+ só aceita ícone central): arte arredondada com fundo transparente
  await sharp(await roundedArt(1024)).png().toFile(A('splash-icon.png'));

  await sharp(await art(48)).flatten({ background: BG }).png().toFile(A('favicon.png'));

  // Pôster de abertura: remove a barra desenhada e o "Carregando..." (linhas ~1576–1645); a real é animada no app
  const p = await sharp(A('brand/splash-source.png')).metadata();
  await sharp(A('brand/splash-source.png'))
    .extract({ left: 0, top: 0, width: p.width, height: POSTER_H })
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(A('brand/splash-poster.jpg'));

  for (const f of ['icon.png', 'android-icon-foreground.png', 'splash-icon.png', 'favicon.png', 'brand/splash-poster.jpg']) {
    const m = await sharp(A(f)).metadata();
    console.log(`${f}: ${m.width}×${m.height} ${m.hasAlpha ? 'alpha' : 'opaco'} ${(m.size ?? 0) ? '' : ''}`);
  }
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
