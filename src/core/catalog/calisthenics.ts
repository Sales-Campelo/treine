/**
 * Catálogo de calistenia — exercícios de peso corporal da free-exercise-db (domínio público) + os exercícios
 * pedidos nos treinos de _Treino_Calistenia-001 (calisthenics/custom.ts, sem imagem).
 *  - calisthenics.generated.ts: nível, músculos e id de origem (gerado por scripts/cali/build-media.mjs)
 *  - calisthenicsMedia.ts:      frames da animação (posição inicial e final, WebP)
 *  - calisthenics/part*.ts:     conteúdo em português (nome, grupos, equipamento, dica e passo a passo)
 */
import { Exercise, Goal, Level } from '../domain/types';
import { CALI_SOURCE } from './calisthenics.generated';
import { CALI_MEDIA } from './calisthenicsMedia';
import { PART1 } from './calisthenics/part1';
import { PART2 } from './calisthenics/part2';
import { PART3 } from './calisthenics/part3';
import { PART4 } from './calisthenics/part4';
import { PART5 } from './calisthenics/part5';
import { PART6 } from './calisthenics/part6';
import { CUSTOM } from './calisthenics/custom';
import { CaliPt } from './calisthenics/types';
import { p, s } from './helpers';

const PT: Record<string, CaliPt> = Object.fromEntries([...PART1, ...PART2, ...PART3, ...PART4, ...PART5, ...PART6].map((x) => [x.id, x]));
const PROGRESSION: Record<Level, number> = { beginner: 1, intermediate: 3, advanced: 5 };

function goalsFor(pt: CaliPt): Goal[] {
  if (pt.groups.includes('plyo')) return ['conditioning', 'strength'];
  if (pt.groups.includes('mobility')) return ['endurance', 'skill'];
  if (pt.hold) return ['skill', 'endurance'];
  return ['strength', 'hypertrophy'];
}

const FROM_DB: Exercise[] = CALI_SOURCE.map((src, i) => {
  const pt = PT[src.id];
  if (!pt) throw new Error(`Calistenia sem conteúdo PT: ${src.id}`);
  return {
    id: src.id,
    name: pt.name,
    modality: 'calisthenics',
    tracking: pt.hold ? 'hold' : 'reps',
    level: src.level,
    goals: goalsFor(pt),
    equipment: pt.equipment,
    muscles: [...src.primary.map((m) => p(m)), ...src.secondary.map((m) => s(m, 0.5))],
    tip: pt.tip,
    steps: pt.steps,
    groups: pt.groups,
    catalogNo: i + 1,
    sourceId: src.sourceId,
    media: CALI_MEDIA[src.id],
    attributes: { progressionTree: src.id, progressionLevel: PROGRESSION[src.level], maxLevel: 5 },
  };
});

/** Exercícios dos treinos de _Treino_Calistenia-001 sem equivalente na base (sem imagem: só o nome). */
const FROM_COURSE: Exercise[] = CUSTOM.map((pt, i) => ({
  id: pt.id,
  name: pt.name,
  modality: 'calisthenics',
  tracking: pt.hold ? 'hold' : 'reps',
  level: pt.level,
  goals: goalsFor(pt),
  equipment: pt.equipment,
  muscles: [...pt.primary.map((m) => p(m)), ...pt.secondary.filter((m) => !pt.primary.includes(m)).map((m) => s(m, 0.5))],
  tip: pt.tip,
  steps: pt.steps,
  groups: pt.groups,
  catalogNo: CALI_SOURCE.length + i + 1,
  attributes: { progressionTree: pt.id, progressionLevel: PROGRESSION[pt.level], maxLevel: 5 },
}));

export const CALISTHENICS: Exercise[] = [...FROM_DB, ...FROM_COURSE];
