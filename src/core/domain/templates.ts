/**
 * Treinos prontos (modelos da aba Explorar) → rotina do usuário.
 * O modelo é conteúdo do app (imutável); "Usar esta rotina" cria uma CÓPIA independente,
 * com ids novos, que o usuário pode editar, agendar e girar na fila sem afetar o modelo.
 */
import { deriveRoutineMeta } from './routinePlan';
import { Prescription, Routine } from './types';

export function cloneTemplate(t: Routine, newId: () => string): Routine {
  const circuitIds = new Map<string, string>();
  let queue = 0;
  const days = t.days.map((d) => {
    const fixed = (d.weekdays?.length ?? 0) > 0;
    return {
      id: newId(),
      name: d.name,
      estMinutes: d.estMinutes,
      weekdays: fixed ? [...d.weekdays!] : undefined,
      queueOrder: fixed ? undefined : queue++,
      items: d.items.map((i) => {
        let circuit = i.circuit;
        if (circuit) {
          if (!circuitIds.has(circuit.id)) circuitIds.set(circuit.id, newId());
          circuit = { ...circuit, id: circuitIds.get(circuit.id)! };
        }
        return {
          ...i,
          id: newId(),
          prescription: JSON.parse(JSON.stringify(i.prescription)) as Prescription,
          ...(circuit ? { circuit } : {}),
        };
      }),
    };
  });
  return deriveRoutineMeta({ ...t, id: newId(), templateId: t.id, comment: undefined, days });
}

/** Rotina do usuário já criada a partir deste modelo (se houver). */
export const adoptedFrom = (routines: Routine[], templateId: string) => routines.find((r) => r.templateId === templateId);
