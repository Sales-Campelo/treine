-- =====================================================================
-- Treine — 0004: Motor de Artes Marciais
-- Arquitetura modular por golpes atômicos + combos em JSONB + TTS nativo + Lottie.
-- Nada de vídeo/GIF: um treino de luta é uma lista de rounds com sequências de
-- códigos de golpe ("1","2","S1"), narradas por voz no aparelho (offline).
--
--  strikes            dicionário de golpes (`golpes_base` do catálogo JSON)
--  martial_workouts   treinos prontos (globais), personalizados e gerados (do usuário)
--  combos.codes       combos nomeados passam a referenciar os códigos do dicionário
--  session_entries    resultado do round guarda a sequência executada (`codes`)
--  muscle_stimuli     impacto muscular do round → mapa de fadiga (mesmo algoritmo do app)
--
-- Seed: supabase/seed/martial.sql (gerado a partir de artes_marciais_catalogo.json).
-- =====================================================================

create type strike_category as enum ('punch', 'kick', 'knee', 'elbow', 'defense');

-- ---------------------------------------------------------------------
-- Dicionário de golpes (global, só leitura para usuários)
-- ---------------------------------------------------------------------
create table strikes (
  code           text primary key check (code ~ '^[A-Z0-9]{1,4}$'),  -- '1', '2', 'S1', 'KN1'
  name_pt        text not null,                    -- 'Cruzado Esquerdo (Lead Hook)'
  short_pt       text not null,                    -- rótulo do visor: 'Cruzado'
  category       strike_category not null,
  styles         text[] not null check (
                   cardinality(styles) > 0
                   and styles <@ array['boxing', 'muay_thai', 'kickboxing']),
  tts_text       text not null,                    -- o que o TTS fala: 'Cruzado'
  animation_key  text not null check (animation_key ~ '\.json$'),  -- arquivo Lottie
  side           text not null check (side in ('lead', 'rear', 'none')),  -- guarda ortodoxa
  min_level      experience_lvl not null default 'beginner',          -- usado pelo gerador
  updated_at     timestamptz not null default now()
);
create trigger trg_strikes_updated before update on strikes
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- Validação dos rounds (JSONB) — função imutável usada em CHECK
--   [{"round":1,"work_s":180,"rest_s":60,"callout_every_s":6,
--     "title":"Jab, Direto, Esquiva","sequence":["1","2","S1"]}, ...]
-- ---------------------------------------------------------------------
create or replace function martial_rounds_valid(r jsonb)
returns boolean language sql immutable as $$
  select jsonb_typeof(r) = 'array'
     and jsonb_array_length(r) between 1 and 30
     and not exists (
       select 1 from jsonb_array_elements(r) e
       where not (
         jsonb_typeof(e) = 'object'
         and jsonb_typeof(e->'work_s') = 'number'          and (e->>'work_s')::int between 5 and 1800
         and jsonb_typeof(e->'rest_s') = 'number'          and (e->>'rest_s')::int between 0 and 600
         and jsonb_typeof(e->'callout_every_s') = 'number' and (e->>'callout_every_s')::int between 3 and 60
         and (e->>'callout_every_s')::int < (e->>'work_s')::int
         and jsonb_typeof(e->'sequence') = 'array'
         and jsonb_array_length(e->'sequence') between 1 and 12
         and not exists (select 1 from jsonb_array_elements(e->'sequence') c where jsonb_typeof(c) <> 'string')
       )
     );
$$;

-- Duração (min) = trabalho + descansos entre rounds (sem descanso após o último).
create or replace function martial_rounds_minutes(r jsonb)
returns numeric language sql immutable as $$
  select round((coalesce(sum((e->>'work_s')::int), 0)
              + coalesce(sum((e->>'rest_s')::int) filter (where ord < jsonb_array_length(r)), 0)) / 60.0, 1)
  from jsonb_array_elements(r) with ordinality as t(e, ord);
$$;

-- impacto_muscular: {"front_delts":0.85,"obliques":0.9} — pesos 0..1
create or replace function martial_impact_valid(m jsonb)
returns boolean language sql immutable as $$
  select jsonb_typeof(m) = 'object'
     and not exists (
       select 1 from jsonb_each(m) kv
       where jsonb_typeof(kv.value) <> 'number' or (kv.value)::numeric not between 0 and 1
     );
$$;

-- ---------------------------------------------------------------------
-- Treinos de luta: prontos (owner null), personalizados e gerados (do usuário)
-- ---------------------------------------------------------------------
create table martial_workouts (
  id                uuid primary key default gen_random_uuid(),
  owner_id          uuid references auth.users(id) on delete cascade,  -- null = treino pronto global
  slug              text not null,                                     -- 'am_boxe_01'
  title             text not null,
  style             text not null check (style in ('boxing', 'muay_thai', 'kickboxing')),
  level             experience_lvl,                                    -- null = todos os níveis
  source            text not null default 'custom' check (source in ('ready', 'custom', 'generated')),
  -- Exercício do catálogo que representa o treino (exercise_muscles = impacto → fadiga).
  exercise_id       uuid references exercises(id) on delete set null,
  prepare_s         smallint not null default 10 check (prepare_s between 0 and 60),
  declared_min      smallint check (declared_min > 0),                 -- duração anunciada no catálogo
  total_min         numeric(5,1) generated always as (martial_rounds_minutes(rounds)) stored,
  muscle_impact     jsonb not null default '{}'::jsonb check (martial_impact_valid(muscle_impact)),
  rounds            jsonb not null check (martial_rounds_valid(rounds)),
  -- Gerados: parâmetros para reproduzir a sessão (o gerador é determinístico pela seed).
  generator_params  jsonb check (generator_params is null or jsonb_typeof(generator_params) = 'object'),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  deleted_at        timestamptz,
  constraint martial_workouts_owner_slug unique nulls not distinct (owner_id, slug),
  constraint martial_workouts_ready_is_global check ((source = 'ready') = (owner_id is null))
);
create index martial_workouts_style_idx on martial_workouts (style, level) where deleted_at is null;
create index martial_workouts_owner_updated_idx on martial_workouts (owner_id, updated_at);
create trigger trg_martial_workouts_updated before update on martial_workouts
  for each row execute function set_updated_at();

-- Integridade que CHECK não alcança (subconsultas): códigos existem e pertencem ao estilo;
-- músculos do impacto existem no mapa de fadiga.
create or replace function martial_workouts_validate()
returns trigger language plpgsql as $$
declare
  bad text[];
begin
  select array_agg(distinct c.code order by c.code) into bad
  from jsonb_array_elements(new.rounds) e,
       lateral jsonb_array_elements_text(e->'sequence') as c(code)
  left join strikes s on s.code = c.code
  where s.code is null or not (new.style = any (s.styles));
  if bad is not null then
    raise exception 'Golpes inválidos para o estilo %: %', new.style, array_to_string(bad, ', ')
      using errcode = 'check_violation';
  end if;

  select array_agg(k order by k) into bad
  from jsonb_object_keys(new.muscle_impact) k
  where not exists (select 1 from muscle_groups m where m.id = k);
  if bad is not null then
    raise exception 'Músculos desconhecidos no impacto: %', array_to_string(bad, ', ')
      using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger trg_martial_workouts_validate before insert or update of rounds, style, muscle_impact
  on martial_workouts for each row execute function martial_workouts_validate();

-- ---------------------------------------------------------------------
-- Combos nomeados referenciam o dicionário
-- ---------------------------------------------------------------------
alter table combos add column slug text;
alter table combos add column codes text[] check (codes is null or cardinality(codes) between 1 and 12);
create unique index combos_owner_slug_idx on combos (owner_id, slug) nulls not distinct where slug is not null;

create or replace function combos_validate_codes()
returns trigger language plpgsql as $$
begin
  if new.codes is not null and exists (
    select 1 from unnest(new.codes) c
    left join strikes s on s.code = c
    where s.code is null or not (new.style = any (s.styles))
  ) then
    raise exception 'Combo % tem golpes fora do dicionário/estilo', new.name_pt using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger trg_combos_validate before insert or update of codes, style on combos
  for each row execute function combos_validate_codes();

-- ---------------------------------------------------------------------
-- Execução: sessão sabe de qual treino de luta veio; o round guarda a sequência
--   session_entries.result (martial):
--   {"work_s":180,"combo_ids":[],"codes":["1","2","S1"],"freestyle":false,"intensity":0.8}
-- ---------------------------------------------------------------------
alter table sessions add column martial_workout_id uuid references martial_workouts(id) on delete set null;

alter table session_entries drop constraint session_entries_result_shape;
alter table session_entries add constraint session_entries_result_shape check (
  jsonb_typeof(result) = 'object' and
  case modality
    when 'strength' then
      (result->>'reps')::int >= 0 and (result->>'kg')::numeric >= 0
    when 'martial' then
      (result->>'work_s')::int > 0
      and (not result ? 'codes' or jsonb_typeof(result->'codes') = 'array')
      and (not result ? 'intensity' or (result->>'intensity')::numeric between 0 and 1)
    when 'calisthenics' then
      (result->>'mode') in ('reps','hold')
      and ((result->>'mode') <> 'hold' or (result->>'hold_s')::int >= 0)
      and ((result->>'mode') <> 'reps' or (result->>'reps')::int >= 0)
  end
);

-- ---------------------------------------------------------------------
-- Fadiga: impacto muscular dos rounds de luta (espelha src/features/fatigue/fatigue.ts)
--   E_round = work_s/60 · 4 · clamp(intensity, 0.2, 1)
--   E_m     = Σ E_round · w_role · activation      (primário 1 · secundário 0.5 · estab. 0.25)
--   L_m     = min(100, E_m / size_factor)
-- O app (offline-first) já calcula e sincroniza muscle_stimuli; estas funções servem a
-- clientes online/backoffice e para reprocessar sessões de luta.
-- ---------------------------------------------------------------------
create or replace function martial_entry_stimulus(result jsonb)
returns numeric language sql immutable as $$
  select round(((result->>'work_s')::numeric / 60) * 4
               * least(1, greatest(0.2, coalesce((result->>'intensity')::numeric, 0.8))), 2);
$$;

create or replace function martial_session_stimuli(p_session_id uuid)
returns table (muscle_id text, load numeric)
language sql stable security invoker as $$
  with e as (
    select se.exercise_id, martial_entry_stimulus(se.result) as stim
    from session_entries se
    where se.session_id = p_session_id and se.modality = 'martial' and se.deleted_at is null
  ), raw as (
    select em.muscle_id,
           sum(e.stim * case em.role when 'primary' then 1 when 'secondary' then 0.5 else 0.25 end * em.activation) as v
    from e join exercise_muscles em on em.exercise_id = e.exercise_id
    group by em.muscle_id
  )
  select raw.muscle_id, round(least(100, raw.v / mg.size_factor), 2)
  from raw join muscle_groups mg on mg.id = raw.muscle_id
  order by 1;
$$;

-- Grava o estímulo de uma sessão de luta concluída (idempotente: recalcula e substitui).
-- Sessões híbridas são ignoradas: nelas o app envia a carga somada de todas as modalidades.
create or replace function apply_martial_stimuli(p_session_id uuid)
returns table (muscle_id text, load numeric)
language plpgsql security invoker as $$
#variable_conflict use_column
declare
  s sessions%rowtype;
begin
  select * into s from sessions where id = p_session_id;
  if not found then
    raise exception 'Sessão % não encontrada', p_session_id using errcode = 'no_data_found';
  end if;
  if s.status <> 'completed' or s.modality <> 'martial' or s.is_hybrid then
    return;
  end if;

  update session_entries se set stimulus = martial_entry_stimulus(se.result)
  where se.session_id = p_session_id and se.modality = 'martial';

  return query
  insert into muscle_stimuli (user_id, session_id, muscle_id, occurred_at, load)
  select s.user_id, s.id, m.muscle_id, coalesce(s.ended_at, s.started_at), m.load
  from martial_session_stimuli(p_session_id) m
  on conflict (session_id, muscle_id) do update set load = excluded.load, occurred_at = excluded.occurred_at
  returning muscle_stimuli.muscle_id, muscle_stimuli.load;
end $$;

-- ---------------------------------------------------------------------
-- Leitura: rounds expandidos com o texto do TTS (para clientes que não têm o dicionário local)
-- ---------------------------------------------------------------------
create or replace function martial_workout_rounds(p_workout_id uuid)
returns table (round int, work_s int, rest_s int, callout_every_s int, title text, sequence text[], callout text, animations text[])
language sql stable security invoker as $$
  select t.ord::int,
         (t.e->>'work_s')::int,
         (t.e->>'rest_s')::int,
         (t.e->>'callout_every_s')::int,
         t.e->>'title',
         array(select jsonb_array_elements_text(t.e->'sequence')),
         (select string_agg(s.tts_text, ', ' order by c.i)
            from jsonb_array_elements_text(t.e->'sequence') with ordinality c(code, i)
            join strikes s on s.code = c.code),
         (select array_agg(s.animation_key order by c.i)
            from jsonb_array_elements_text(t.e->'sequence') with ordinality c(code, i)
            join strikes s on s.code = c.code)
  from martial_workouts w,
       jsonb_array_elements(w.rounds) with ordinality t(e, ord)
  where w.id = p_workout_id
  order by t.ord;
$$;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table strikes          enable row level security;
alter table martial_workouts enable row level security;

create policy "read strikes" on strikes for select using (true);
create policy "read martial workouts" on martial_workouts for select
  using (owner_id is null or owner_id = auth.uid());
create policy "write own martial workouts" on martial_workouts for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid() and source <> 'ready');

grant select on strikes, martial_workouts to authenticated;
grant insert, update, delete on martial_workouts to authenticated;
grant execute on function martial_session_stimuli(uuid), apply_martial_stimuli(uuid), martial_workout_rounds(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Sync: pull incremental inclui os treinos de luta do usuário
-- ---------------------------------------------------------------------
create or replace function pull_changes(since timestamptz)
returns jsonb
language sql stable security invoker as $$
  select jsonb_build_object(
    'routines',           coalesce((select jsonb_agg(r) from routines r           where r.updated_at > since), '[]'),
    'routine_days',       coalesce((select jsonb_agg(d) from routine_days d       where d.updated_at > since), '[]'),
    'routine_items',      coalesce((select jsonb_agg(i) from routine_items i      where i.updated_at > since), '[]'),
    'sessions',           coalesce((select jsonb_agg(s) from sessions s           where s.updated_at > since), '[]'),
    'session_entries',    coalesce((select jsonb_agg(e) from session_entries e    where e.updated_at > since), '[]'),
    'body_measurements',  coalesce((select jsonb_agg(b) from body_measurements b  where b.updated_at > since), '[]'),
    'scheduled_workouts', coalesce((select jsonb_agg(w) from scheduled_workouts w where w.updated_at > since), '[]'),
    'martial_workouts',   coalesce((select jsonb_agg(m) from martial_workouts m   where m.updated_at > since and m.owner_id = auth.uid()), '[]'),
    'server_time',        to_jsonb(now())
  );
$$;
