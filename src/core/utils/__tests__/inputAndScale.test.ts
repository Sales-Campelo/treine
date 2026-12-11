import { decimalsOf, editableText, liveValue, parseNumberInput } from '../numberInput';
import { FIT_ONE_LINE_FROM, scaleFont, scaleTextStyle, type } from '../../theme/tokens';

describe('digitação direta nos seletores numéricos', () => {
  it('aceita vírgula ou ponto e arredonda às casas do campo', () => {
    expect(parseNumberInput('72,5', { decimals: 1 })).toBe(72.5);
    expect(parseNumberInput('72.55', { decimals: 1 })).toBe(72.6);
    expect(parseNumberInput(' 180 ', { decimals: 0 })).toBe(180);
    expect(parseNumberInput('12,7', { decimals: 0 })).toBe(13);
    expect(parseNumberInput(',5', { decimals: 1 })).toBe(0.5);
  });

  it('vazio, texto ou NaN → null (mantém o valor anterior)', () => {
    for (const t of ['', '   ', 'abc', '1,2,3', '--5', '7kg', 'NaN', 'Infinity', '.', '-']) expect(parseNumberInput(t, { decimals: 1 })).toBeNull();
  });

  it('negativo vira o mínimo (0 por padrão); só passa se o campo permitir', () => {
    expect(parseNumberInput('-5')).toBe(0);
    expect(parseNumberInput('-5', { min: 30 })).toBe(30);
    expect(parseNumberInput('-10', { min: -60, decimals: 1 })).toBe(-10);
  });

  it('limita à faixa do campo', () => {
    expect(parseNumberInput('999', { min: 30, max: 250 })).toBe(250);
    expect(parseNumberInput('5', { min: 30, max: 250 })).toBe(30);
  });

  it('casas decimais pelo passo e texto inicial em pt-BR', () => {
    expect(decimalsOf(2.5)).toBe(1);
    expect(decimalsOf(0.1)).toBe(1);
    expect(decimalsOf(15)).toBe(0);
    expect(editableText(72.5, 1)).toBe('72,5');
    expect(editableText(80, 1)).toBe('80');
    expect(editableText(NaN, 1)).toBe('');
  });
});

describe('carga digitada aplica ao digitar (sem OK/blur)', () => {
  const kg = { min: 0, max: 500, decimals: 1 };
  it('número válido e diferente vira o novo valor; vazio/igual/inválido mantém', () => {
    expect(liveValue('82,5', 80, kg)).toBe(82.5);
    expect(liveValue('8,', 80, kg)).toBe(8);
    expect(liveValue('', 80, kg)).toBeNull();
    expect(liveValue('abc', 80, kg)).toBeNull();
    expect(liveValue('80', 80, kg)).toBeNull();
    expect(liveValue('900', 80, kg)).toBe(500);
  });
});

describe('escala global de fonte (−5 px em títulos/números)', () => {
  it('títulos e números de destaque perdem ~5 px; legendas ficam iguais', () => {
    expect(scaleFont(type.headlineXl.fontSize!)).toBe(23); // 28
    expect(scaleFont(type.metric.fontSize!)).toBe(39); // 44
    expect(scaleFont(64)).toBe(59); // anel do cronômetro
    expect(scaleFont(type.headlineLg.fontSize!)).toBe(20); // 24
    expect(scaleFont(type.headlineMd.fontSize!)).toBe(16); // 20
    expect(scaleFont(16)).toBe(14);
    expect(scaleFont(14)).toBe(13);
    for (const s of [13, 12, 11, 10]) expect(scaleFont(s)).toBe(s);
  });

  it('mantém a hierarquia (a ordem dos tamanhos não muda)', () => {
    const sizes = [10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 26, 28, 30, 44, 64, 96];
    const scaled = sizes.map(scaleFont);
    for (let i = 1; i < scaled.length; i++) expect(scaled[i]).toBeGreaterThanOrEqual(scaled[i - 1]);
  });

  it('altura de linha acompanha a proporção; estilos sem fontSize passam intactos', () => {
    const s = scaleTextStyle({ fontSize: 28, lineHeight: 34 });
    expect(s).toEqual({ fontSize: 23, lineHeight: 28 });
    const plain = { color: 'red' };
    expect(scaleTextStyle(plain)).toBe(plain);
  });

  it('números grandes (cronômetro, peso) ficam numa linha só', () => {
    expect(scaleFont(type.metric.fontSize!)).toBeGreaterThanOrEqual(FIT_ONE_LINE_FROM);
    expect(scaleFont(type.headlineLg.fontSize!)).toBeLessThan(FIT_ONE_LINE_FROM);
  });
});
