/**
 * Validação da digitação direta nos seletores numéricos (peso, altura, carga, reps, descanso…).
 * Aceita vírgula ou ponto ("72,5" / "72.5"). Vazio, texto inválido ou NaN → `null` (o campo
 * volta ao valor anterior). Negativos só passam se o campo permitir (`min < 0`); o resto é
 * limitado a [min, max] e arredondado às casas decimais do campo.
 */
export interface NumberInputRules {
  min?: number;
  max?: number;
  decimals?: number;
}

export function parseNumberInput(text: string, { min = 0, max = Infinity, decimals = 0 }: NumberInputRules = {}): number | null {
  const clean = text.trim().replace(/\s+/g, '').replace(',', '.');
  if (!clean || !/^-?(\d+\.?\d*|\.\d+)$/.test(clean)) return null;
  const n = Number(clean);
  if (!Number.isFinite(n)) return null;
  const f = 10 ** Math.max(0, decimals);
  const rounded = Math.round(n * f) / f;
  return Math.min(max, Math.max(min, rounded));
}

/**
 * Valor a aplicar enquanto o usuário digita (sem esperar OK/sair do campo): o número digitado, se
 * for válido e diferente do atual; senão `null` (mantém o valor). Teclados numéricos do iOS não têm
 * tecla de confirmar, e um "Salvar" logo após digitar precisa já ver o número novo.
 */
export function liveValue(text: string, value: number, rules: NumberInputRules = {}): number | null {
  const n = parseNumberInput(text, rules);
  return n != null && n !== value ? n : null;
}

/** Casas decimais implícitas no passo do seletor (2.5 → 1; 0.1 → 1; 15 → 0). */
export const decimalsOf = (step: number) => (String(step).split('.')[1] ?? '').length;

/** Texto inicial do campo ao começar a editar: sem zeros à toa, vírgula decimal (pt-BR). */
export const editableText = (value: number, decimals: number) =>
  Number.isFinite(value) ? String(+value.toFixed(Math.max(0, decimals))).replace('.', ',') : '';
