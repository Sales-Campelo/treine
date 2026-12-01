/**
 * Animação de 2 quadros dos exercícios de musculação (fonte: free-exercise-db, domínio público).
 *
 *   node scripts/strength/build-media.mjs
 *
 * Lê o mapeamento curado scripts/strength/media-map.txt (appId | id na base | exact/equivalent/fallback)
 *  1. converte só os pares vinculados em assets/exercises/strength/<slug>-0.webp / -1.webp (480 px, q72),
 *     sem duplicar quando dois exercícios do app usam a mesma foto;
 *  2. gera src/core/catalog/strengthMedia.ts → { appId: [require(frame0), require(frame1)] }
 *     e STRENGTH_MEDIA_SOURCE (id na base + tipo de correspondência) para testes e relatório.
 * Idempotente.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DB_DIR = join(ROOT, 'exerciciosGifs', 'calisteniaGifs', 'free-exercise-db');
const OUT_DIR = join(ROOT, 'assets', 'exercises', 'strength');
const db = JSON.parse(readFileSync(join(DB_DIR, 'dist', 'exercises.json'), 'utf8'));
const byId = Object.fromEntries(db.map((e) => [e.id, e]));
const slug = (id) => id.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

const rows = readFileSync(join(ROOT, 'scripts', 'strength', 'media-map.txt'), 'utf8')
  .split(/\r?\n/)
  .filter((l) => l.trim() && !l.startsWith('#'))
  .map((l) => {
    const [appId, dbId, match, note = ''] = l.split('|').map((s) => s.trim());
    if (!['exact', 'equivalent', 'fallback'].includes(match)) throw new Error(`tipo inválido em: ${l}`);
    const e = byId[dbId];
    if (!e) throw new Error(`id inexistente na base: ${dbId} (${appId})`);
    if (!e.images?.[0] || !e.images?.[1]) throw new Error(`${dbId} não tem o par 0/1`);
    return { appId, dbId, match, note };
  });
const dup = rows.map((r) => r.appId).filter((id, i, a) => a.indexOf(id) !== i);
if (dup.length) throw new Error(`appId repetido: ${dup.join(', ')}`);

mkdirSync(OUT_DIR, { recursive: true });
copyFileSync(join(DB_DIR, 'LICENSE.md'), join(OUT_DIR, 'LICENSE.txt'));

const unique = [...new Set(rows.map((r) => r.dbId))];
let bytes = 0;
for (const dbId of unique) {
  for (const f of [0, 1]) {
    const dst = join(OUT_DIR, `${slug(dbId)}-${f}.webp`);
    if (!existsSync(dst)) await sharp(join(DB_DIR, 'exercises', byId[dbId].images[f])).resize({ width: 480 }).webp({ quality: 72 }).toFile(dst);
    bytes += readFileSync(dst).length;
  }
}

const req = (dbId, f) => `require('../../../assets/exercises/strength/${slug(dbId)}-${f}.webp')`;
const media = rows.map((r) => `  ${r.appId}: [${req(r.dbId, 0)}, ${req(r.dbId, 1)}],`);
const source = rows.map((r) => `  ${r.appId}: { db: '${r.dbId}', match: '${r.match}'${r.note ? `, note: '${r.note.replace(/'/g, "\\'")}'` : ''} },`);
writeFileSync(
  join(ROOT, 'src', 'core', 'catalog', 'strengthMedia.ts'),
  `// ARQUIVO GERADO por scripts/strength/build-media.mjs — não editar à mão.\n` +
    `/** Frames (posição inicial/final) de cada exercício de musculação, para a animação. */\n` +
    `export const STRENGTH_MEDIA: Record<string, number[]> = {\n${media.join('\n')}\n};\n\n` +
    `/** Origem de cada animação no free-exercise-db e quão fiel ela é ao exercício do app. */\n` +
    `export const STRENGTH_MEDIA_SOURCE: Record<string, { db: string; match: 'exact' | 'equivalent' | 'fallback'; note?: string }> = {\n${source.join('\n')}\n};\n`,
);

const fb = rows.filter((r) => r.match === 'fallback');
console.log(`${rows.length} exercícios • ${unique.length} pares únicos • ${unique.length * 2} imagens • ${(bytes / 1024 / 1024).toFixed(2)} MB`);
console.log(`exact ${rows.filter((r) => r.match === 'exact').length} • equivalent ${rows.filter((r) => r.match === 'equivalent').length} • fallback ${fb.length}`);
for (const r of fb) console.log(`  fallback: ${r.appId} → ${r.dbId} (${r.note})`);
