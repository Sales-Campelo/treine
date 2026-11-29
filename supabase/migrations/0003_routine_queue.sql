-- =====================================================================
-- Treine — 0003: Rotina → Treinos/Divisões → Exercícios
--   • comentário da rotina e "rotina ativa" (uma por usuário)
--   • dias fixos da semana por divisão (Cenário A — agenda)
--   • fila de rotação por divisão sem dias fixos (Cenário B — FIFO A→B→C→D→A)
--
-- Mapeamento de nomes (o schema já existia em inglês desde a 0001):
--   rotinas                  = routines
--   rotina_treinos           = routine_days   (cada divisão: Treino A, B, C…)
--   rotina_treino_exercicios = routine_items  (exercícios de cada divisão)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Rotina: comentário + uma única rotina ativa por usuário
-- ---------------------------------------------------------------------
alter table routines
  add column comment text check (comment is null or char_length(comment) <= 240);

-- A 0001 criava toda rotina com is_active = true. Mantém ativa só a mais recente de cada usuário.
alter table routines alter column is_active set default false;
update routines r
   set is_active = (r.id = (
     select x.id from routines x
      where x.user_id = r.user_id and x.deleted_at is null
      order by x.updated_at desc, x.created_at desc
      limit 1));
create unique index routines_one_active_per_user
  on routines (user_id) where is_active and deleted_at is null;

-- ---------------------------------------------------------------------
-- Divisões: dias da semana + posição na fila
--   weekdays     : 0 = Dom … 6 = Sáb (igual a Date.getDay() no app). Vazio = vai para a fila.
--   queue_order  : posição na fila (0 = próximo). NULL para divisões com dias fixos.
--   last_completed_session_id : última sessão que girou a fila (idempotência do sync offline).
-- ---------------------------------------------------------------------
alter table routine_days
  add column weekdays smallint[] not null default '{}'
    check (weekdays <@ array[0,1,2,3,4,5,6]::smallint[]),
  add column queue_order integer check (queue_order is null or queue_order >= 0),
  add column last_completed_session_id uuid references sessions(id) on delete set null;

-- Divisões existentes entram na fila na ordem de criação.
update routine_days d
   set queue_order = q.rn
  from (select id, row_number() over (partition by routine_id order by position) - 1 as rn
          from routine_days where deleted_at is null) q
 where q.id = d.id;

-- Coerência: com dias fixos não tem posição na fila; sem dias fixos tem.
alter table routine_days add constraint routine_days_queue_xor_weekdays check (
  deleted_at is not null
  or (cardinality(weekdays) = 0) = (queue_order is not null)
);

create index routine_days_queue_idx
  on routine_days (routine_id, queue_order) where cardinality(weekdays) = 0 and deleted_at is null;
create index routine_days_weekdays_gin
  on routine_days using gin (weekdays) where deleted_at is null;

-- ---------------------------------------------------------------------
-- Rotação da fila (Cenário B)
-- Chamar ao concluir uma sessão de uma divisão SEM dias fixos.
-- A divisão concluída vai para o fim; as demais sobem uma posição; renumera 0..n-1.
-- Idempotente: a mesma sessão não gira a fila duas vezes (o app offline pode reenviar).
-- Divisões com dias fixos: no-op. Retorna a fila resultante em ordem.
-- ---------------------------------------------------------------------
create or replace function rotate_routine_queue(p_routine_day_id uuid, p_session_id uuid)
returns table (id uuid, name text, queue_order integer)
language plpgsql
security invoker            -- respeita o RLS "own days"
set search_path = public
as $$
#variable_conflict use_column
declare
  v_routine  uuid;
  v_weekdays smallint[];
  v_last     uuid;
begin
  select d.routine_id, d.weekdays, d.last_completed_session_id
    into v_routine, v_weekdays, v_last
    from routine_days d
   where d.id = p_routine_day_id and d.deleted_at is null;
  if not found then
    raise exception 'routine_day % não encontrado', p_routine_day_id using errcode = 'P0002';
  end if;

  -- Serializa rotações concorrentes da mesma rotina.
  perform 1 from routines r where r.id = v_routine for update;

  if cardinality(v_weekdays) = 0 and v_last is distinct from p_session_id then
    with ordered as (
      select d.id,
             row_number() over (
               order by (d.id = p_routine_day_id),   -- false primeiro → a concluída vai para o fim
                        d.queue_order nulls last,
                        d.position
             ) - 1 as rn
        from routine_days d
       where d.routine_id = v_routine
         and cardinality(d.weekdays) = 0
         and d.deleted_at is null
    )
    update routine_days d
       set queue_order = o.rn,
           last_completed_session_id = case when d.id = p_routine_day_id then p_session_id
                                            else d.last_completed_session_id end
      from ordered o
     where d.id = o.id;
  end if;

  return query
    select d.id, d.name, d.queue_order
      from routine_days d
     where d.routine_id = v_routine and cardinality(d.weekdays) = 0 and d.deleted_at is null
     order by d.queue_order;
end $$;

-- Próximo treino da fila de uma rotina (topo).
create or replace function next_in_queue(p_routine_id uuid)
returns setof routine_days
language sql stable security invoker set search_path = public as $$
  select * from routine_days
   where routine_id = p_routine_id and cardinality(weekdays) = 0 and deleted_at is null
   order by queue_order
   limit 1;
$$;

-- Treinos de dia fixo para uma data (agenda) — usa o mesmo 0..6 do app.
create or replace function fixed_workouts_on(p_date date)
returns table (routine_id uuid, routine_name text, routine_day_id uuid, day_name text)
language sql stable security invoker set search_path = public as $$
  select r.id, r.name, d.id, d.name
    from routine_days d
    join routines r on r.id = d.routine_id
   where r.user_id = auth.uid()
     and r.deleted_at is null and d.deleted_at is null
     and extract(dow from p_date)::smallint = any (d.weekdays)
   order by r.is_active desc, d.position;
$$;

grant execute on function rotate_routine_queue(uuid, uuid) to authenticated;
grant execute on function next_in_queue(uuid) to authenticated;
grant execute on function fixed_workouts_on(date) to authenticated;
