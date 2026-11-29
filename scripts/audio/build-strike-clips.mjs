/**
 * Gera src/core/audio/strikeClips.generated.ts a partir dos MP3 em assets/audio/golpes/.
 *   npm run audio:clips
 *
 * O React Native só aceita `require` estático, então não dá para testar "se o arquivo existe" em tempo
 * de execução: este script faz isso no build e registra cada clipe encontrado.
 *
 * Nome do arquivo = chave de animação do golpe (golpes_base[].animacao sem ".json") ou o próprio código:
 *   jab.mp3 | 1.mp3 → "1"     cross.mp3 | 2.mp3 → "2"     slip.mp3 | S1.mp3 → "S1"     low_kick.mp3 → "K1" …
 * Arquivos que não correspondem a nenhum golpe são ignorados (com aviso).
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = join(root, 'assets', 'audio', 'golpes');
const catalog = JSON.parse(readFileSync(join(root, 'src', 'core', 'catalog', 'martial', 'artes_marciais_catalogo.json'), 'utf8'));

const byKey = new Map();
for (const g of Object.values(catalog.golpes_base)) {
  byKey.set(g.codigo.toLowerCase(), g.codigo);
  byKey.set(g.animacao.replace(/\.json$/, '').toLowerCase(), g.codigo);
}

const files = existsSync(dir) ? readdirSync(dir).filter((f) => /\.mp3$/i.test(f)).sort() : [];
const entries = [];
for (const f of files) {
  const code = byKey.get(f.replace(/\.mp3$/i, '').toLowerCase());
  if (!code) {
    console.warn(`ignorado (não corresponde a nenhum golpe): ${f}`);
    continue;
  }
  if (entries.some((e) => e.code === code)) {
    console.warn(`duplicado para o golpe ${code}: ${f} (mantido o primeiro)`);
    continue;
  }
  entries.push({ code, file: f });
}

const body = entries.map((e) => `  ${JSON.stringify(e.code)}: require('../../../assets/audio/golpes/${e.file}'),`).join('\n');
const out = `// ARQUIVO GERADO por scripts/audio/build-strike-clips.mjs — não editar à mão (npm run audio:clips).
/** Clipes pré-gravados por código de golpe. Golpe sem clipe → voz neural pt-BR (TTS). */
export const STRIKE_CLIPS: Partial<Record<string, number>> = {${body ? `\n${body}\n` : ''}};
`;
writeFileSync(join(root, 'src', 'core', 'audio', 'strikeClips.generated.ts'), out);
console.log(`${entries.length} clipe(s) registrados${entries.length ? ': ' + entries.map((e) => `${e.code}=${e.file}`).join(', ') : ''}`);
