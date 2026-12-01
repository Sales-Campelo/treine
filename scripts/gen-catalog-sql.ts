/**
 * Gera supabase/seed/catalog.sql a partir do catálogo TypeScript (musculação + calistenia + lutas)
 * e supabase/seed/martial.sql a partir de artes_marciais_catalogo.json (golpes, treinos prontos, combos).
 * Ordem de aplicação: migrações → catalog.sql → martial.sql.
 *   npx tsx scripts/gen-catalog-sql.ts
 * Idempotente (upsert). UUIDs determinísticos (v5) a partir do slug do exercício.
 */
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import Module from 'node:module';

// Imagens são `require('...webp')` no app; aqui viram o caminho do asset.
(Module as unknown as { _extensions: Record<string, (m: { exports: unknown }, f: string) => void> })._extensions['.webp'] = (m, f) => {
  m.exports = f.split(sep).join('/').split('/assets/')[1];
};

const NS = '6f1c2b3e-9a4d-5e6f-8a7b-1c2d3e4f5a6b';
function uuidv5(name: string) {
  const ns = Buffer.from(NS.replace(/-/g, ''), 'hex');
  const h = createHash('sha1').update(Buffer.concat([ns, Buffer.from(name)])).digest();
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString('hex');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}
const q = (v: unknown) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const arr = (xs: string[]) => `array[${xs.map(q).join(',')}]::text[]`;

async function main() {
  const { EXERCISES } = await import('../src/core/catalog/exercises');
  const { MUSCLES } = await import('../src/core/catalog/muscles');
  const out: string[] = ['-- ARQUIVO GERADO por scripts/gen-catalog-sql.ts — não editar à mão.', 'begin;', ''];

  out.push('-- Grupos musculares (mapa de fadiga)');
  for (const m of Object.values(MUSCLES)) {
    const tau = (m.recoveryHours / Math.log(100 / 30)).toFixed(1);
    out.push(`insert into muscle_groups (id, name_pt, region, views, recovery_tau_h, size_factor) values (${q(m.id)}, ${q(m.name)}, ${q(m.region)}, array[${m.views.map(q).join(',')}]::body_view[], ${tau}, ${m.sizeFactor})
  on conflict (id) do update set name_pt = excluded.name_pt, region = excluded.region, views = excluded.views, recovery_tau_h = excluded.recovery_tau_h, size_factor = excluded.size_factor;`);
  }

  out.push('', `-- Exercícios (${EXERCISES.length})`);
  for (const e of EXERCISES) {
    const id = uuidv5(e.id);
    const media = (e.media ?? []) as unknown as string[];
    const attributes = {
      ...e.attributes,
      groups: e.groups ?? [],
      catalog_no: e.catalogNo ?? null,
      source_id: e.sourceId ?? null,
      steps: e.steps ?? [],
      tip: e.tip ?? null,
      media_keys: media,
      ...(e.modality === 'martial' ? { style: e.attributes.style ?? 'boxing' } : {}),
    };
    out.push(`insert into exercises (id, owner_id, slug, name_pt, modality, tracking, level, goals, equipment, media_url, instructions, attributes)
values ('${id}', null, ${q(e.id)}, ${q(e.name)}, '${e.modality}', '${e.tracking}', '${e.level}', array[${e.goals.map(q).join(',')}]::goal_kind[], ${arr(e.equipment)}, ${q(media[0] ?? null)}, ${q(e.steps?.join('\n') ?? e.tip ?? null)}, ${q(JSON.stringify(attributes))}::jsonb)
  on conflict (id) do update set slug = excluded.slug, name_pt = excluded.name_pt, tracking = excluded.tracking, level = excluded.level, goals = excluded.goals, equipment = excluded.equipment, media_url = excluded.media_url, instructions = excluded.instructions, attributes = excluded.attributes;`);
    out.push(`delete from exercise_muscles where exercise_id = '${id}';`);
    for (const m of e.muscles) {
      out.push(`insert into exercise_muscles (exercise_id, muscle_id, role, activation) values ('${id}', ${q(m.muscle)}, ${q(m.role)}, ${m.activation});`);
    }
  }
  out.push('', 'commit;', '');
  const file = join(__dirname, '..', 'supabase', 'seed', 'catalog.sql');
  writeFileSync(file, out.join('\n'));
  console.log(`${EXERCISES.length} exercícios → ${file}`);
  await martialSeed();
}

/** Seed do motor de artes marciais (requer a migração 0004 e o catalog.sql já aplicado). */
async function martialSeed() {
  const { STRIKES } = await import('../src/core/catalog/martial/strikes');
  const { MARTIAL_PROGRAMS } = await import('../src/core/catalog/martial/programs');
  const { COMBOS } = await import('../src/core/catalog/martial');
  const out: string[] = [
    '-- ARQUIVO GERADO por scripts/gen-catalog-sql.ts a partir de src/core/catalog/martial/artes_marciais_catalogo.json — não editar à mão.',
    '-- Requer: migrações 0001–0005 e supabase/seed/catalog.sql (exercícios dos treinos prontos).',
    'begin;',
    '',
    `-- Dicionário de golpes (${Object.keys(STRIKES).length})`,
  ];
  for (const g of Object.values(STRIKES)) {
    out.push(`insert into strikes (code, name_pt, short_pt, category, styles, tts_text, animation_key, side, min_level) values (${q(g.code)}, ${q(g.name)}, ${q(g.short)}, '${g.category}', ${arr(g.styles)}, ${q(g.tts)}, ${q(g.animation)}, '${g.side}', '${g.minLevel}')
  on conflict (code) do update set name_pt = excluded.name_pt, short_pt = excluded.short_pt, category = excluded.category, styles = excluded.styles, tts_text = excluded.tts_text, animation_key = excluded.animation_key, side = excluded.side, min_level = excluded.min_level;`);
  }

  out.push('', `-- Treinos prontos (${MARTIAL_PROGRAMS.length})`);
  for (const p of MARTIAL_PROGRAMS) {
    const rounds = p.rounds.map((r, i) => ({ round: i + 1, work_s: r.workS, rest_s: r.restS, callout_every_s: r.calloutEveryS, title: r.title, sequence: r.codes }));
    out.push(`insert into martial_workouts (id, owner_id, slug, title, style, level, source, exercise_id, prepare_s, declared_min, muscle_impact, rounds)
values ('${uuidv5('martial_workout:' + p.id)}', null, ${q(p.id)}, ${q(p.title)}, '${p.style}', ${p.level ? `'${p.level}'` : 'null'}, 'ready', '${uuidv5(p.id)}', ${p.prepareS}, ${p.totalMin}, ${q(JSON.stringify(p.impact))}::jsonb, ${q(JSON.stringify(rounds))}::jsonb)
  on conflict (id) do update set slug = excluded.slug, title = excluded.title, style = excluded.style, level = excluded.level, exercise_id = excluded.exercise_id, prepare_s = excluded.prepare_s, declared_min = excluded.declared_min, muscle_impact = excluded.muscle_impact, rounds = excluded.rounds;`);
  }

  out.push('', `-- Combos nomeados (${COMBOS.length})`);
  for (const c of COMBOS) {
    out.push(`insert into combos (id, owner_id, slug, style, name_pt, strikes, codes, callout, difficulty) values ('${uuidv5('combo:' + c.id)}', null, ${q(c.id)}, '${c.style}', ${q(c.name)}, ${arr(c.strikes)}, ${arr(c.codes)}, ${q(c.callout)}, ${c.difficulty})
  on conflict (id) do update set slug = excluded.slug, style = excluded.style, name_pt = excluded.name_pt, strikes = excluded.strikes, codes = excluded.codes, callout = excluded.callout, difficulty = excluded.difficulty;`);
  }
  out.push('', 'commit;', '');
  const file = join(__dirname, '..', 'supabase', 'seed', 'martial.sql');
  writeFileSync(file, out.join('\n'));
  console.log(`${Object.keys(STRIKES).length} golpes, ${MARTIAL_PROGRAMS.length} treinos, ${COMBOS.length} combos → ${file}`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
