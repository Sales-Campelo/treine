-- =====================================================================
-- 0005 — Movimentação de pernas (footwork) no dicionário de golpes
-- Passo à frente/atrás, pivô, passo lateral, troca de base, salto pendular, corte de ringue.
-- Fica numa migração própria: um valor novo de enum não pode ser usado na mesma transação que o cria.
-- Os rounds com vários combos (`combos`) e a guarda (`stance`) vivem no JSON da prescrição,
-- então não exigem mudança de esquema.
-- =====================================================================
alter type strike_category add value if not exists 'footwork';
