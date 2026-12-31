/* =========================================================
 * MCP DO MEU QUADRO: o Claude vê, cria e edita os cards do
 * dono da chave, pela conversa
 *
 * NÃO APLICADO. Depende de 20261231140000_esteira.sql.
 * Cria: 1 coluna em staff_board_keys e 5 funções. Troca:
 * staff_board_key_status (devolve mais uma coluna) e o gatilho
 * staff_board_cards_insert (aceita o dono vindo da chave). Não
 * mexe em alunos, contatos, tarefas da equipe nem nos cards.
 *
 * Permissão separada: a chave da esteira continua lendo só os
 * cards de programação. O quadro inteiro (full_board) nasce
 * desligado e só o dono liga, na tela. Trocar a chave desliga.
 * Nenhuma função daqui apaga card.
 * =======================================================*/
begin;

alter table public.staff_board_keys add column full_board boolean not null default false;

-- Mesma função de antes, com o dono da chave quando não há login.
-- anon não tem insert na tabela: sem login, só quadro_criar chega aqui
create or replace function public.staff_board_cards_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    if not public.is_staff() then
      raise exception 'Só a equipe usa o quadro.';
    end if;
    new.owner_id := auth.uid();
  elsif new.owner_id is null
    or not exists (select 1 from public.staff_users s where s.user_id = new.owner_id) then
    raise exception 'Só a equipe usa o quadro.';
  end if;

  insert into public.staff_board_counters as c (owner_id, last)
  values (new.owner_id, 1)
  on conflict (owner_id) do update set last = c.last + 1
  returning c.last into new.number;

  if new.board_column = 'done' then
    new.done_on := coalesce(new.done_on, (now() at time zone 'America/Sao_Paulo')::date);
  else
    new.done_on := null;
  end if;

  return new;
end;
$$;

/* ---------- Para a equipe, no painel ---------- */

drop function public.staff_board_key_status();

create function public.staff_board_key_status()
returns table (created_at timestamptz, last_used_at timestamptz, full_board boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select k.created_at, k.last_used_at, k.full_board
  from public.staff_board_keys k
  where k.owner_id = auth.uid() and public.is_staff();
$$;

create function public.staff_board_key_set_full(p_full boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_staff() then
    raise exception 'Só a equipe usa a esteira.';
  end if;

  update public.staff_board_keys set full_board = coalesce(p_full, false) where owner_id = auth.uid();
  if not found then
    raise exception 'Ligue a esteira antes.';
  end if;
end;
$$;

-- Chave nova começa sem o quadro inteiro
create or replace function public.staff_board_key_create()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if auth.uid() is null or not public.is_staff() then
    raise exception 'Só a equipe usa a esteira.';
  end if;

  insert into public.staff_board_keys (owner_id, key_hash)
  values (auth.uid(), sha256(convert_to(v_key, 'UTF8')))
  on conflict (owner_id) do update
    set key_hash = excluded.key_hash, created_at = now(), last_used_at = null, full_board = false;

  return v_key;
end;
$$;

revoke all on function public.staff_board_key_status() from public, anon;
revoke all on function public.staff_board_key_set_full(boolean) from public, anon;
grant execute on function public.staff_board_key_status() to authenticated;
grant execute on function public.staff_board_key_set_full(boolean) to authenticated;

/* ---------- Para o MCP, com a chave ---------- */

create function public.quadro_owner(p_key text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := public.esteira_owner(p_key);
begin
  if not exists (select 1 from public.staff_board_keys k where k.owner_id = v_owner and k.full_board) then
    raise exception 'O Claude não tem permissão para o quadro inteiro. Ligue em Meu quadro, no botão Esteira.';
  end if;

  return v_owner;
end;
$$;

revoke all on function public.quadro_owner(text) from public, anon, authenticated;

-- Os cards do dono; concluídos, só os dos últimos 60 dias
create function public.quadro_listar(p_key text)
returns table (
  number integer, title text, notes text, board_column text, priority text, due_date date,
  checklist jsonb, done_on date, is_dev boolean, dev_status text, dev_note text, dev_link text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := public.quadro_owner(p_key);
begin
  return query
    select c.number, c.title, c.notes, c.board_column, c.priority, c.due_date,
           c.checklist, c.done_on, c.is_dev, c.dev_status, c.dev_note, c.dev_link
    from public.staff_board_cards c
    where c.owner_id = v_owner
      and (c.board_column <> 'done' or c.done_on >= (now() at time zone 'America/Sao_Paulo')::date - 60)
    order by c.board_column, c.position, c.number
    limit 300;
end;
$$;

/* Cria (p_number nulo) ou edita um card. p_values só com o que
 * muda: title, notes, board_column, priority, due_date, done_on,
 * checklist, is_dev. Campo fora da lista é recusado. */
create function public.quadro_salvar(p_key text, p_number integer, p_values jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner  uuid := public.quadro_owner(p_key);
  v_card   public.staff_board_cards;
  v_extra  text;
  v_column text;
begin
  if p_values is null or jsonb_typeof(p_values) <> 'object' then
    raise exception 'Nada para salvar.';
  end if;

  select k into v_extra from jsonb_object_keys(p_values) k
  where k not in ('title', 'notes', 'board_column', 'priority', 'due_date', 'done_on', 'checklist', 'is_dev')
  limit 1;
  if v_extra is not null then
    raise exception 'Campo desconhecido: %.', v_extra;
  end if;

  if p_number is null then
    v_column := coalesce(p_values ->> 'board_column', 'todo');

    insert into public.staff_board_cards
      (owner_id, title, notes, board_column, priority, due_date, done_on, checklist, is_dev, position)
    values (
      v_owner, p_values ->> 'title', p_values ->> 'notes', v_column,
      coalesce(p_values ->> 'priority', 'medium'),
      (p_values ->> 'due_date')::date, (p_values ->> 'done_on')::date,
      coalesce(p_values -> 'checklist', '[]'::jsonb),
      coalesce((p_values ->> 'is_dev')::boolean, false),
      (select coalesce(max(c.position), 0) + 1 from public.staff_board_cards c
        where c.owner_id = v_owner and c.board_column = v_column)
    )
    returning * into v_card;

    return v_card.number;
  end if;

  select * into v_card from public.staff_board_cards c
  where c.owner_id = v_owner and c.number = p_number
  for update;
  if not found then
    raise exception 'O card % não existe no seu quadro.', p_number;
  end if;

  v_column := coalesce(p_values ->> 'board_column', v_card.board_column);

  update public.staff_board_cards c
  set title        = case when p_values ? 'title' then p_values ->> 'title' else c.title end,
      notes        = case when p_values ? 'notes' then p_values ->> 'notes' else c.notes end,
      priority     = coalesce(p_values ->> 'priority', c.priority),
      due_date     = case when p_values ? 'due_date' then (p_values ->> 'due_date')::date else c.due_date end,
      done_on      = case when p_values ? 'done_on' then (p_values ->> 'done_on')::date else c.done_on end,
      checklist    = coalesce(p_values -> 'checklist', c.checklist),
      is_dev       = coalesce((p_values ->> 'is_dev')::boolean, c.is_dev),
      board_column = v_column,
      position     = case when v_column = c.board_column then c.position
                     else (select coalesce(max(o.position), 0) + 1 from public.staff_board_cards o
                            where o.owner_id = v_owner and o.board_column = v_column) end
  where c.id = v_card.id;

  return p_number;
end;
$$;

revoke all on function public.quadro_listar(text) from public, authenticated;
revoke all on function public.quadro_salvar(text, integer, jsonb) from public, authenticated;
grant execute on function public.quadro_listar(text) to anon;
grant execute on function public.quadro_salvar(text, integer, jsonb) to anon;

commit;
