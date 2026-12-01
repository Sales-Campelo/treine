import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { EXERCISES, STRENGTH, STRENGTH_FREE } from '../exercises';
import { STRENGTH_MEDIA, STRENGTH_MEDIA_SOURCE } from '../strengthMedia';

const ROOT = join(__dirname, '../../../..');
const ALL = [...STRENGTH, ...STRENGTH_FREE];

describe('animação dos exercícios de musculação (free-exercise-db)', () => {
  const db: { id: string; images: string[] }[] = JSON.parse(readFileSync(join(ROOT, 'exerciciosGifs/calisteniaGifs/free-exercise-db/dist/exercises.json'), 'utf8'));
  const byId = new Map(db.map((e) => [e.id, e]));

  it('os 203 exercícios continuam com os mesmos ids, únicos e numerados 1–203', () => {
    expect(ALL).toHaveLength(203);
    expect(new Set(ALL.map((e) => e.id)).size).toBe(203);
    expect(ALL.map((e) => e.catalogNo)).toEqual(Array.from({ length: 203 }, (_, i) => i + 1));
    expect(EXERCISES.filter((e) => e.modality === 'strength')).toHaveLength(203);
  });

  it.each(ALL.map((e) => [e.id, e]))('%s tem animação de 2 quadros', (_id, e) => {
    expect(e.media).toHaveLength(2);
    expect(e.media![0]).not.toBe(e.media![1]);
  });

  it('o mapa só tem ids do app e aponta para ids da base com o par 0/1', () => {
    const appIds = new Set(ALL.map((e) => e.id));
    expect(Object.keys(STRENGTH_MEDIA).sort()).toEqual([...appIds].sort());
    for (const [appId, src] of Object.entries(STRENGTH_MEDIA_SOURCE)) {
      expect(appIds.has(appId)).toBe(true);
      const d = byId.get(src.db);
      expect(d).toBeDefined();
      expect(d!.images.length).toBeGreaterThanOrEqual(2);
      if (src.match === 'fallback') expect(src.note).toBeTruthy();
    }
  });

  it('cada arquivo referenciado existe em assets/exercises/strength', () => {
    const generated = readFileSync(join(ROOT, 'src/core/catalog/strengthMedia.ts'), 'utf8');
    const files = [...new Set([...generated.matchAll(/assets\/exercises\/strength\/([\w-]+\.webp)/g)].map((m) => m[1]))];
    expect(files.length).toBeGreaterThan(100);
    for (const f of files) expect(existsSync(join(ROOT, 'assets/exercises/strength', f))).toBe(true);
  });

  it('cardio usa as fotos de cardio da base (esteira, bike, elíptico, remo, escada, corda)', () => {
    for (const e of ALL.filter((x) => x.catalogNo! >= 197)) expect(STRENGTH_MEDIA_SOURCE[e.id].match).toBe('exact');
  });
});
