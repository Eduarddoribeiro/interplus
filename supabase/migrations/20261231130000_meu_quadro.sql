/* =========================================================
 * MEU QUADRO: quadro pessoal de cada pessoa da equipe
 * (Backlog / A fazer / Em andamento / Concluído)
 *
 * NÃO APLICADO. Só cria: 2 tabelas e 2 funções. Não mexe em
 * staff_tasks (tarefas da equipe) nem em nada que já existe.
 *
 * Privacidade: cada um só vê e muda os próprios cards
 * (owner_id = auth.uid()) e precisa ser da equipe (is_staff()).
 * O público (anon) não tem acesso.
 *
 * Número (#1, #2...): um contador por pessoa. Não muda ao mover
 * e não é reaproveitado quando um card é excluído.
 * =======================================================*/
begin;

create table public.staff_board_cards (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  number       integer not null,
  title        text not null check (char_length(btrim(title)) between 1 and 200),
  notes        text check (char_length(notes) <= 5000),
  board_column text not null default 'todo' check (board_column in ('backlog', 'todo', 'doing', 'done')),
  priority     text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  due_date     date,
  -- [{ "text": "...", "done": false }]
  checklist    jsonb not null default '[]'::jsonb
               check (jsonb_typeof(checklist) = 'array' and pg_column_size(checklist) < 20000),
  position     double precision not null default 0,
  done_on      date,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (owner_id, number)
);

alter table public.staff_board_cards enable row level security;

create policy own_cards on public.staff_board_cards
  for all to authenticated
  using (owner_id = (select auth.uid()) and public.is_staff())
  with check (owner_id = (select auth.uid()) and public.is_staff());

revoke all on public.staff_board_cards from anon, public;
grant select, insert, update, delete on public.staff_board_cards to authenticated;

-- Último número entregue a cada pessoa. RLS ligado e sem policy:
-- ninguém lê nem grava direto, só o gatilho abaixo
create table public.staff_board_counters (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  last     integer not null
);

alter table public.staff_board_counters enable row level security;
revoke all on public.staff_board_counters from anon, authenticated, public;

-- Dono e número saem do banco, nunca do que o navegador mandou
create function public.staff_board_cards_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_staff() then
    raise exception 'Só a equipe usa o quadro.';
  end if;

  new.owner_id := auth.uid();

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

create function public.staff_board_cards_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.owner_id := old.owner_id;
  new.number := old.number;
  new.created_at := old.created_at;
  new.updated_at := now();

  if new.board_column = 'done' then
    new.done_on := coalesce(new.done_on, (now() at time zone 'America/Sao_Paulo')::date);
  else
    new.done_on := null;
  end if;

  return new;
end;
$$;

revoke all on function public.staff_board_cards_insert() from public, anon, authenticated;
revoke all on function public.staff_board_cards_update() from public, anon, authenticated;

create trigger staff_board_cards_insert
  before insert on public.staff_board_cards
  for each row execute function public.staff_board_cards_insert();

create trigger staff_board_cards_update
  before update on public.staff_board_cards
  for each row execute function public.staff_board_cards_update();

commit;
