/**
 * Gera src/core/catalog/quotesHeroes.ts a partir de docs/fontes/360_frases_motivacionais_com_referencias.txt.
 *   node scripts/content/build-quotes.mjs
 * As frases são adaptações motivacionais ORIGINAIS (não são falas oficiais); a referência indica só a
 * inspiração temática e fica como metadado (a interface mostra apenas o texto).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const src = readFileSync(join(root, 'docs', 'fontes', '360_frases_motivacionais_com_referencias.txt'), 'utf8').replace(/\s+/g, ' ');
const re = /(\d{3})\. (.+?) \| Referência: (.+?) \| Categoria: (.+?)(?= \d{3}\. | [A-ZÁÉÍÓÚÂÊÔÃÕÇ]{3,}[A-ZÁÉÍÓÚÂÊÔÃÕÇ —-]* — | MARVEL| ANIME|$)/g;
const out = [];
for (let m; (m = re.exec(src)); ) {
  out.push({ n: +m[1], text: m[2].trim(), ref: m[3].trim().replace(/^Inspirada em /, ''), category: m[4].trim(), universe: /— Marvel$/.test(m[3].trim()) ? 'marvel' : 'anime' });
}
if (out.length !== 360 || !out.every((o, i) => o.n === i + 1)) throw new Error(`esperado 360 frases em sequência, veio ${out.length}`);
const body = out.map((o) => `  { text: ${JSON.stringify(o.text)}, ref: ${JSON.stringify(o.ref)}, category: ${JSON.stringify(o.category)}, universe: '${o.universe}' },`).join('\n');
writeFileSync(
  join(root, 'src', 'core', 'catalog', 'quotesHeroes.ts'),
  `// ARQUIVO GERADO por scripts/content/build-quotes.mjs — não editar à mão.
/**
 * 360 frases motivacionais originais inspiradas em personagens de animes e da Marvel.
 * Não são falas oficiais nem citações literais; \`ref\` indica apenas a inspiração temática.
 */
export interface HeroQuote {
  text: string;
  ref: string;
  category: string;
  universe: 'anime' | 'marvel';
}

export const HERO_QUOTES: HeroQuote[] = [
${body}
];
`,
);
console.log(`${out.length} frases → src/core/catalog/quotesHeroes.ts`);
