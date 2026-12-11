import { CUSTOM } from '../../../core/catalog/calisthenics/custom';
import { EXERCISES } from '../../../core/catalog/exercises';
import { BODY_PATTERNS, bodyPoseAt, CALI_MOTION, keyPose, SEG } from '../bodyMotions';
import type { Pose, Pt } from '../../martial/strikePoses';

const d = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const shoulders = (p: Pose) => ({ lead: [p.neck[0] + 3, p.neck[1] + 4] as Pt, rear: [p.neck[0] - 3, p.neck[1] + 5] as Pt });
const hips = (p: Pose) => ({ lead: [p.hip[0] + 3, p.hip[1]] as Pt, rear: [p.hip[0] - 3, p.hip[1]] as Pt });

describe('demonstração vetorial dos exercícios sem foto (calistenia)', () => {
  it('todo exercício de calistenia sem foto tem um padrão de movimento', () => {
    const noMedia = EXERCISES.filter((e) => e.modality === 'calisthenics' && !e.media?.length).map((e) => e.id);
    expect(noMedia.length).toBeGreaterThan(70);
    for (const id of noMedia) expect([id, CALI_MOTION[id]]).toEqual([id, expect.any(String)]);
    for (const c of CUSTOM) expect(CALI_MOTION[c.id]).toBeDefined();
  });

  it('todo padrão citado no mapa existe', () => {
    for (const p of Object.values(CALI_MOTION)) expect(BODY_PATTERNS[p]).toBeDefined();
  });

  it('comprimentos dos segmentos fixos em todas as poses (inclusive intermediárias)', () => {
    for (const pat of Object.values(BODY_PATTERNS)) {
      for (let ph = 0; ph < 1; ph += 0.07) {
        const { pose: p } = bodyPoseAt(pat, ph);
        const sh = shoulders(p);
        const hp = hips(p);
        expect(d(p.hip, p.neck)).toBeCloseTo(SEG.torso, 6);
        expect(d(p.neck, p.head)).toBeCloseTo(SEG.head, 6);
        expect(d(sh.lead, p.leadElbow)).toBeCloseTo(SEG.upper, 6);
        expect(d(p.leadElbow, p.leadHand)).toBeCloseTo(SEG.fore, 6);
        expect(d(sh.rear, p.rearElbow)).toBeCloseTo(SEG.upper, 6);
        expect(d(hp.lead, p.leadKnee)).toBeCloseTo(SEG.thigh, 6);
        expect(d(p.leadKnee, p.leadFoot)).toBeCloseTo(SEG.shin, 6);
        expect(d(hp.rear, p.rearKnee)).toBeCloseTo(SEG.thigh, 6);
      }
    }
  });

  it('todas as poses ficam dentro do quadro 200×200 e nada atravessa o chão', () => {
    for (const [id, pat] of Object.entries(BODY_PATTERNS)) {
      for (let ph = 0; ph < 1; ph += 0.05) {
        for (const [j, [x, y]] of Object.entries(bodyPoseAt(pat, ph).pose)) {
          const where = `${id} ${ph.toFixed(2)} ${j}`;
          expect([where, x > 2 && x < 198]).toEqual([where, true]);
          expect([where, y > 2 && y <= 186]).toEqual([where, true]);
        }
      }
    }
  });

  it('âncoras: pé fixo no agachamento, mão fixa na barra, apoio no chão', () => {
    const squat = BODY_PATTERNS.squat.keys.map(keyPose);
    expect(squat[0].leadFoot[0]).toBeCloseTo(squat[1].leadFoot[0], 6);
    const pull = BODY_PATTERNS.pullup.keys.map(keyPose);
    expect(pull[0].leadHand[0]).toBeCloseTo(pull[1].leadHand[0], 6);
    expect(pull[0].leadHand[1]).toBeCloseTo(pull[1].leadHand[1], 6);
    // apoiado no chão: o ponto mais baixo encosta em y ≈ 186 (com a espessura do desenho)
    const plank = keyPose(BODY_PATTERNS.plankHold.keys[0]);
    expect(Math.max(plank.rearHand[1] + 4, plank.leadFoot[1] + 3)).toBeCloseTo(186, 6);
    // salto: sai do chão
    const air = keyPose(BODY_PATTERNS.jump.keys[1]);
    expect(Math.max(air.leadFoot[1], air.rearFoot[1]) + 3).toBeLessThan(186 - 10);
  });

  it('o ciclo volta à pose inicial', () => {
    const pat = BODY_PATTERNS.pushup;
    const a = bodyPoseAt(pat, 0).pose;
    const b = bodyPoseAt(pat, 1).pose;
    for (const j of Object.keys(a) as (keyof Pose)[]) expect(d(a[j], b[j])).toBeCloseTo(0, 6);
  });
});
