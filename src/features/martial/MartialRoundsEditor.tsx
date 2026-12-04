/**
 * Editor de treino de luta (rounds × combos × golpes). Controlado: recebe e devolve um `RoutineItem` martial.
 * Usado em "Montar meu treino" (Artes Marciais) e ao tocar num item de luta dentro de uma rotina.
 *
 *  - topo: modalidade, guarda (desenho do lutador) e tempos (rounds, min/round, descanso, narração);
 *  - cada round: lista de combos (a voz alterna entre eles), + combo, sortear, copiar e remover round;
 *  - tocar num combo abre o painel de edição logo abaixo: sequência atual (toque remove), paleta de
 *    golpes por grupo (toque adiciona e mostra a animação), Ouvir / Desfazer / Limpar / Concluir.
 */
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { LEGACY_STRIKES, STRIKES } from '../../core/catalog/martial/strikes';
import { sayHybrid } from '../../core/audio/voice';
import { roundCombos } from '../../core/domain/martialRx';
import { MARTIAL_STYLE_LABEL, MartialRx, MartialStyle, RoutineItem, STANCE_LABEL, Stance, StrikeCategory } from '../../core/domain/types';
import { useApp } from '../../core/store/appStore';
import { colors, radius, space } from '../../core/theme/tokens';
import { Chip, Icon, IconButton, Segmented, Stepper, T, styles } from '../../shared/components/ui';
import { comboViolations } from './generator';
import { addCombo, copyRound, MAX_COMBOS, MAX_STRIKES, randomCombo, removeCombo, removeRound, setCombo, setRoundCount, setStance, setStyle, setTiming, styleOf } from './martialEdit';
import { StrikeAnimation } from './StrikeAnimation';
import { StrikeVisor } from './StrikeVisor';

const GROUPS: { cat: StrikeCategory; label: string }[] = [
  { cat: 'punch', label: 'Socos' },
  { cat: 'defense', label: 'Defesas' },
  { cat: 'footwork', label: 'Movimentação' },
  { cat: 'kick', label: 'Chutes' },
  { cat: 'knee', label: 'Joelhadas' },
  { cat: 'elbow', label: 'Cotoveladas' },
];

export function MartialRoundsEditor({ item, onChange }: { item: RoutineItem; onChange: (item: RoutineItem) => void }) {
  const rx = item.prescription as MartialRx;
  const plan = rx.roundPlan ?? [];
  const style = styleOf(item);
  const stance: Stance = rx.stance ?? 'orthodox';
  const ttsRate = useApp((s) => s.profile.prefs.ttsRate);
  const [open, setOpen] = useState<{ round: number; idx: number } | null>(null);
  const r0 = plan[0];
  const allowed = (code: string) => !!STRIKES[code]?.styles.includes(style);

  return (
    <View style={{ gap: space.md }}>
      <T v="labelLg" color={colors.textSubtle}>MODALIDADE</T>
      <Segmented<MartialStyle>
        value={style}
        onChange={(s) => {
          setOpen(null);
          onChange(setStyle(item, s, (c) => !!STRIKES[c]?.styles.includes(s)));
        }}
        options={(Object.keys(MARTIAL_STYLE_LABEL) as MartialStyle[]).map((k) => ({ key: k, label: MARTIAL_STYLE_LABEL[k] }))}
      />
      <T v="labelLg" color={colors.textSubtle}>GUARDA</T>
      <View style={[styles.row, { flexWrap: 'wrap', gap: 8 }]}>
        {(Object.keys(STANCE_LABEL) as Stance[]).map((s) => (
          <Chip key={s} label={STANCE_LABEL[s]} active={stance === s} onPress={() => onChange(setStance(item, s))} />
        ))}
      </View>
      <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 12, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md }]}>
        <Stepper compact label="Rounds" value={plan.length} min={1} max={30} onChange={(n) => onChange(setRoundCount(item, n))} />
        <Stepper compact label="Min/round" value={(r0?.workS ?? 180) / 60} min={0.5} max={10} step={0.5} onChange={(m) => onChange(setTiming(item, { workS: Math.round(m * 60) }))} />
        <Stepper compact label="Descanso" value={r0?.restS ?? 60} min={0} max={300} step={15} format={(v) => `${v}s`} onChange={(v) => onChange(setTiming(item, { restS: v }))} />
        <Stepper compact label="Narração" value={r0?.calloutEveryS ?? 6} min={3} max={30} format={(v) => `${v}s`} onChange={(v) => onChange(setTiming(item, { calloutEveryS: v }))} />
      </View>

      {plan.map((round, ri) => {
        const combos = roundCombos(round);
        return (
          <View key={ri} style={{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, gap: 10 }}>
            <View style={styles.rowBetween}>
              <View>
                <T v="labelLg" color={colors.primary}>ROUND {ri + 1}</T>
                <T v="bodySm" color={colors.textMuted}>{combos.length === 1 ? `1 combo • narrado a cada ${round.calloutEveryS}s` : `${combos.length} combos • a voz alterna a cada ${round.calloutEveryS}s`}</T>
              </View>
              <View style={[styles.row, { gap: 6 }]}>
                <IconButton icon="content-copy" size={34} bg={colors.surfaceHigh} label={`Copiar round ${ri + 1}`} onPress={() => onChange(copyRound(item, ri))} />
                {plan.length > 1 && <IconButton icon="delete-outline" size={34} bg={colors.surfaceHigh} color={colors.danger} label={`Remover round ${ri + 1}`} onPress={() => { setOpen(null); onChange(removeRound(item, ri)); }} />}
              </View>
            </View>

            {combos.map((codes, ci) => {
              const editing = open?.round === ri && open.idx === ci;
              return (
                <View key={ci} style={{ gap: 8 }}>
                  <Pressable
                    onPress={() => setOpen(editing ? null : { round: ri, idx: ci })}
                    accessibilityRole="button"
                    accessibilityLabel={`Editar combo ${ci + 1} do round ${ri + 1}`}
                    style={[styles.row, { gap: 8, backgroundColor: editing ? colors.surfaceHigh : colors.bgDeep, borderRadius: radius.md, padding: 10, borderWidth: 1, borderColor: editing ? colors.primary : colors.border }]}
                  >
                    <T v="labelMd" color={colors.textMuted} style={{ width: 18 }}>{ci + 1}</T>
                    <View style={{ flex: 1, alignItems: 'flex-start' }}>
                      <StrikeVisor codes={codes} size="sm" />
                    </View>
                    <Icon name={editing ? 'chevron-up' : 'pencil-outline'} size={18} color={colors.textMuted} />
                    {combos.length > 1 && (
                      <IconButton icon="close" size={28} bg="transparent" color={colors.textMuted} label={`Remover combo ${ci + 1}`} onPress={() => { setOpen(null); onChange(removeCombo(item, ri, ci)); }} />
                    )}
                  </Pressable>
                  {editing && (
                    <ComboPanel
                      codes={codes}
                      style={style}
                      stance={stance}
                      allowed={allowed}
                      onChange={(next) => onChange(setCombo(item, ri, ci, next))}
                      onListen={(c) => sayHybrid('', c, ttsRate)}
                      onDone={() => setOpen(null)}
                    />
                  )}
                </View>
              );
            })}

            <View style={[styles.row, { gap: 8 }]}>
              <Chip
                label="Combo"
                icon="plus"
                onPress={() => {
                  if (combos.length >= MAX_COMBOS) return;
                  onChange(addCombo(item, ri, ['1', '2']));
                  setOpen({ round: ri, idx: combos.length });
                }}
              />
              <Chip label="Sortear combo" icon="dice-multiple" onPress={() => combos.length < MAX_COMBOS && onChange(addCombo(item, ri, randomCombo(style, Date.now() + ri * 97)))} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

function ComboPanel({ codes, style, stance, allowed, onChange, onListen, onDone }: {
  codes: string[];
  style: MartialStyle;
  stance: Stance;
  allowed: (code: string) => boolean;
  onChange: (codes: string[]) => void;
  onListen: (codes: string[]) => void;
  onDone: () => void;
}) {
  const [last, setLast] = useState<{ code: string; n: number } | null>(null);
  // Rascunho local: o combo pode ficar vazio enquanto é remontado; só vai para o treino com ≥ 1 golpe.
  const [draft, setDraft] = useState<string[]>(codes);
  const update = (next: string[]) => {
    setDraft(next);
    if (next.length) onChange(next);
  };
  const warnings = comboViolations(draft, style, 'advanced').filter((w) => !w.startsWith('tamanho') && !w.includes('fora do estilo') && !(draft.length === 0 && w.includes('poucos')));
  const add = (code: string) => {
    if (draft.length >= MAX_STRIKES) return;
    update([...draft, code]);
    setLast((l) => ({ code, n: (l?.n ?? 0) + 1 }));
  };
  return (
    <View style={{ gap: 10, backgroundColor: colors.bgDeep, borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.borderStrong }}>
      <T v="labelMd" color={colors.textMuted}>SEQUÊNCIA • toque num golpe para remover</T>
      <View style={[styles.row, { flexWrap: 'wrap', gap: 6 }]}>
        {draft.length === 0 && <T v="bodySm" color={colors.textMuted}>Toque nos golpes abaixo para montar o combo.</T>}
        {draft.map((c, i) => (
          <Pressable
            key={`${c}-${i}`}
            onPress={() => update(draft.filter((_, k) => k !== i))}
            accessibilityRole="button"
            accessibilityLabel={`Remover ${STRIKES[c]?.short ?? c}`}
            style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.md, backgroundColor: colors.primaryTint, borderWidth: 1, borderColor: colors.primary }}
          >
            <T v="labelLg" color={colors.primarySoft}>{c}</T>
            <T v="bodySm" color={colors.textSubtle} style={{ fontSize: 10 }}>{STRIKES[c]?.short ?? c}</T>
          </Pressable>
        ))}
      </View>
      {warnings.length > 0 && (
        <View style={[styles.row, { gap: 6 }]}>
          <Icon name="alert-circle-outline" size={16} color={colors.warning} />
          <T v="bodySm" color={colors.warning} style={{ flex: 1 }}>Atenção: {warnings.slice(0, 2).join(' • ')}</T>
        </View>
      )}
      <StrikeAnimation code={last?.code ?? draft.at(-1)} stance={stance} trigger={`${last?.code}:${last?.n ?? 0}`} playing={!!last} height={150} />

      {GROUPS.map((g) => {
        const list = Object.values(STRIKES).filter((s) => s.category === g.cat && !LEGACY_STRIKES.has(s.code) && allowed(s.code));
        if (!list.length) return null;
        return (
          <View key={g.cat} style={{ gap: 6 }}>
            <T v="labelMd" color={colors.textSubtle}>{g.label.toUpperCase()}</T>
            <View style={[styles.row, { flexWrap: 'wrap', gap: 6 }]}>
              {list.map((s) => (
                <Pressable
                  key={s.code}
                  onPress={() => add(s.code)}
                  accessibilityRole="button"
                  accessibilityLabel={`Adicionar ${s.name}`}
                  style={({ pressed }) => ({ minWidth: 58, alignItems: 'center', paddingHorizontal: 8, paddingVertical: 6, borderRadius: radius.md, backgroundColor: pressed ? colors.primaryTint : colors.surfaceHigh })}
                >
                  <T v="labelLg">{s.code}</T>
                  <T v="bodySm" color={colors.textMuted} style={{ fontSize: 10 }} numberOfLines={1}>{s.short}</T>
                </Pressable>
              ))}
            </View>
          </View>
        );
      })}

      <View style={[styles.row, { gap: 8, flexWrap: 'wrap' }]}>
        <Chip label="Ouvir" icon="volume-high" onPress={() => draft.length && onListen(draft)} />
        <Chip label="Desfazer" icon="undo" onPress={() => update(draft.slice(0, -1))} />
        <Chip label="Limpar" icon="eraser" onPress={() => update([])} />
        <Chip label="Concluir" icon="check" active onPress={onDone} />
      </View>
      {draft.length === 0 && <T v="bodySm" color={colors.danger}>O combo precisa de pelo menos 1 golpe — enquanto estiver vazio, vale a versão anterior.</T>}
    </View>
  );
}
