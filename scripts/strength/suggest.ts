/**
 * Sugere, para cada exercício de musculação do app, os candidatos mais próximos no free-exercise-db
 * (movimento + equipamento + músculo primário). Ferramenta de apoio para curar scripts/strength/media-map.txt.
 *   npx tsx scripts/strength/suggest.ts [saida.tsv]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { STRENGTH } from '../../src/core/catalog/strength';
import { STRENGTH_FREE } from '../../src/core/catalog/strengthFree';

type Db = { id: string; name: string; equipment: string | null; category: string; primaryMuscles: string[]; mechanic: string | null };
const db: Db[] = JSON.parse(readFileSync(join(__dirname, '..', '..', 'exerciciosGifs', 'calisteniaGifs', 'free-exercise-db', 'dist', 'exercises.json'), 'utf8'));

/** Termos PT (nome do app) → termos EN (nome no free-exercise-db). */
const TERMS: [RegExp, string[]][] = [
  [/supino.*inclinad/i, ['incline', 'press']], [/supino.*declinad/i, ['decline', 'press']], [/supino fechado/i, ['close-grip', 'press']],
  [/supino|chest press|pressão de peito/i, ['press', 'bench']], [/crucifixo inverso|peck deck invertido/i, ['reverse', 'fly', 'rear delt']],
  [/crucifixo|voador|peck deck/i, ['fly', 'flye', 'butterfly']], [/crossover/i, ['crossover']], [/pullover/i, ['pullover']],
  [/puxada.*supinad|barra fixa.*supinad/i, ['underhand', 'pulldown']], [/puxada|pulldown/i, ['pulldown']], [/barra fixa|graviton/i, ['pull-up', 'chin-up', 'assisted']],
  [/remada alta/i, ['upright row']], [/remada cavalinho|t-bar/i, ['t-bar']], [/remada/i, ['row']], [/face pull/i, ['face pull']],
  [/hiperextens/i, ['hyperextension']], [/desenvolvimento arnold/i, ['arnold']], [/desenvolvimento|militar/i, ['shoulder press', 'military press']],
  [/elevação lateral/i, ['lateral raise']], [/elevação frontal/i, ['front raise']], [/encolhimento/i, ['shrug']],
  [/agachamento sumô/i, ['sumo', 'squat']], [/agachamento frontal/i, ['front squat']], [/agachamento búlgaro|búlgaro/i, ['split squat']], [/hack/i, ['hack squat']],
  [/agachamento|squat/i, ['squat']], [/leg press/i, ['leg press']], [/extensora/i, ['leg extension']], [/mesa flexora|lying leg curl/i, ['lying leg curl']],
  [/flexora/i, ['leg curl']], [/abdutora|abdução/i, ['abductor', 'abduction']], [/adutora|adução/i, ['adductor']], [/elevação pélvica|hip thrust/i, ['hip thrust', 'glute bridge']],
  [/glúteo coice|kickback/i, ['glute kickback', 'kickback']], [/stiff/i, ['stiff-legged', 'stiff leg']], [/terra romeno/i, ['romanian']], [/terra sumô/i, ['sumo deadlift']],
  [/levantamento terra/i, ['deadlift']], [/avanço|passada|afundo/i, ['lunge']], [/step-up|subida no banco/i, ['step-up', 'step up']], [/panturrilha/i, ['calf raise']],
  [/rosca martelo/i, ['hammer curl']], [/rosca scott/i, ['preacher curl']], [/rosca concentrada/i, ['concentration curl']], [/rosca inversa/i, ['reverse', 'curl']],
  [/rosca punho inversa|extensão de punho/i, ['reverse wrist curl']], [/rosca punho|rosca de punho/i, ['wrist curl']], [/zottman/i, ['zottman']], [/rosca/i, ['curl']],
  [/tríceps pulley|pulley/i, ['pushdown']], [/tríceps francês/i, ['overhead', 'triceps extension']], [/tríceps testa/i, ['lying triceps', 'skull']], [/tríceps coice/i, ['kickback']],
  [/tríceps/i, ['triceps']], [/mergulho|paralelas/i, ['dip']], [/abdominal infra|elevação de pernas/i, ['leg raise', 'reverse crunch']], [/abdominal/i, ['crunch']],
  [/rotação de tronco|rotação russa/i, ['twist', 'rotation']], [/woodchopper|lenhador/i, ['woodchop']], [/pallof/i, ['pallof']], [/flexão lateral/i, ['side bend']],
  [/esteira.*corrida/i, ['running, treadmill', 'jogging']], [/esteira/i, ['walking, treadmill']], [/pular corda/i, ['rope jumping']], [/escada/i, ['stairmaster', 'step mill']],
  [/bicicleta/i, ['bicycling, stationary', 'recumbent']], [/elíptico/i, ['elliptical']], [/remo ergômetro/i, ['rowing, stationary']],
];

function equipmentOf(eq: string[], name: string): string[] {
  const s = `${eq.join(' ')} ${name}`.toLowerCase();
  if (s.includes('smith')) return ['smith'];
  if (/barra w|barra ez/.test(s)) return ['e-z curl bar'];
  if (s.includes('halter')) return ['dumbbell'];
  if (s.includes('barra livre') || s.includes('com barra')) return ['barbell'];
  if (/polia|cabo|crossover/.test(s)) return ['cable'];
  if (s.includes('articulada')) return ['leverage', 'machine'];
  if (/esteira|bicicleta|elíptico|remo ergômetro|escada|corda/.test(s)) return ['cardio'];
  return ['machine', 'leverage'];
}

const MUSCLE: Record<string, string[]> = {
  chest: ['chest'], lats: ['lats'], upper_back: ['middle back', 'lats'], lower_back: ['lower back'], front_delts: ['shoulders'], side_delts: ['shoulders'], rear_delts: ['shoulders'],
  traps: ['traps'], biceps: ['biceps'], triceps: ['triceps'], forearms: ['forearms'], abs: ['abdominals'], obliques: ['abdominals'], quads: ['quadriceps'],
  hamstrings: ['hamstrings'], glutes: ['glutes'], adductors: ['adductors'], calves: ['calves'],
};

const out: string[] = [];
for (const e of [...STRENGTH, ...STRENGTH_FREE]) {
  const terms = TERMS.filter(([re]) => re.test(e.name)).flatMap(([, t]) => t);
  const eqs = equipmentOf(e.equipment, e.name);
  const prim = e.muscles.filter((m) => m.role === 'primary').flatMap((m) => MUSCLE[m.muscle] ?? []);
  const scored = db
    .filter((d) => (eqs.includes('cardio') ? d.category === 'cardio' : d.category !== 'stretching'))
    .map((d) => {
      const n = d.name.toLowerCase();
      let s = 0;
      for (const t of terms) if (n.includes(t)) s += 3;
      const deq = (d.equipment ?? '').toLowerCase();
      if (eqs.includes('smith') ? n.includes('smith') : eqs.includes('leverage') ? n.includes('leverage') || deq === 'machine' : eqs.includes(deq)) s += 2;
      if (d.primaryMuscles.some((m) => prim.includes(m))) s += 2;
      if (/unilateral/i.test(e.name) && /one[- ]arm|one[- ]leg|single/i.test(n)) s += 1;
      return { d, s };
    })
    .sort((a, b) => b.s - a.s)
    .slice(0, 3);
  out.push([e.catalogNo, e.id, e.name, ...scored.map((x) => `${x.d.id} (${x.s})`)].join('\t'));
}
const file = process.argv[2] ?? join(__dirname, 'suggestions.tsv');
writeFileSync(file, out.join('\n'));
console.log(`${out.length} exercícios → ${file}`);
