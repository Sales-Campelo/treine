import { martialRounds, roundCombos } from '../../core/domain/martialRx';
import { RoutineItem } from '../../core/domain/types';

/** Descanso legível: "45s", "1:30", "2 min". */
export const restLabel = (s: number) => (s < 60 ? `${s}s` : s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s / 60} min`);

/** Resumo textual de uma prescrição ("4 séries • 6 reps • 60 kg"). */
export function describeRx(item: RoutineItem): string {
  const rx = item.prescription;
  if (rx.kind === 'strength' && rx.sets[0]?.durationS != null) {
    const min = Math.round(rx.sets.reduce((a, s) => a + (s.durationS ?? 0), 0) / 60);
    return `${rx.sets.length > 1 ? `${rx.sets.length} × ` : ''}${Math.round((rx.sets[0].durationS ?? 0) / 60)} min de cardio${rx.sets.length > 1 ? ` • ${min} min no total` : ''}`;
  }
  if (rx.kind === 'strength') {
    const reps = [...new Set(rx.sets.map((s) => s.reps))];
    const kgs = [...new Set(rx.sets.map((s) => s.kg))];
    const rest = rx.sets.length > 1 ? ` • ${restLabel(rx.sets[0].restS)} desc.` : '';
    return `${rx.sets.length} séries • ${reps.length > 1 ? `${Math.min(...reps)}–${Math.max(...reps)}` : reps[0]} reps • ${kgs.length > 1 ? `${Math.min(...kgs)}–${Math.max(...kgs)}` : kgs[0]} kg${rest}`;
  }
  if (rx.kind === 'martial') {
    const rs = martialRounds(rx);
    const works = [...new Set(rs.map((r) => r.workS))];
    const min = works.length > 1 ? `${Math.min(...works) / 60}–${Math.max(...works) / 60}` : `${works[0] / 60}`;
    const nCombos = rx.roundPlan?.reduce((a, r) => a + roundCombos(r).length, 0) ?? 0;
    return `${rs.length} rounds • ${min} min / ${rs[0].restS}s descanso${rx.roundPlan ? ` • ${nCombos} combo${nCombos === 1 ? '' : 's'}` : rx.randomize ? ' • combos aleatórios' : ''}`;
  }
  if (rx.timed) return `${rx.timed.kind.toUpperCase()} ${rx.timed.minutes} min • ${rx.sets[0].reps} reps/min`;
  const s = rx.sets[0];
  return `${rx.sets.length} séries • ${s.mode === 'hold' ? `${s.targetS}s hold` : `${s.reps} reps`} • nível ${s.level}${s.loadKg ? ` • ${s.loadKg > 0 ? '+' : ''}${s.loadKg} kg` : ''}`;
}
