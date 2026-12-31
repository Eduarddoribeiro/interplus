/* =========================================================
 * ESTEIRA: card de programação do Meu quadro vira PR
 *
 * NÃO APLICADO. Depende de 20261231130000_meu_quadro.sql.
 * Cria: 4 colunas opcionais em staff_board_cards, 1 tabela
 * (staff_board_keys), 1 gatilho e 6 funções. Não mexe em
 * alunos, contatos, tarefas da equipe nem no que já existe.
 *
 * O Claude não ganha acesso ao banco. Ganha uma chave que só:
 * - lê os cards marcados como programação e em andamento, do dono;
 * - grava a situação, um texto curto e o link do PR nesses cards.
 * O banco guarda só o hash da chave. Desligar apaga a chave.
 * =======================================================*/
begin;

alter table public.staff_board_cards
  add column is_dev boolean not null default false,
  add column dev_status text check (dev_status in ('working', 'question', 'ready')),
  add column dev_note text check (char_length(dev_note) <= 1000),
  add column dev_link text check (dev_link ~ '^https://github\.com/' and char_length(dev_link) <= 300);

create table public.staff_board_keys (
  owner_id     uuid primary key references auth.users(id) on delete cascade,
  key_hash     bytea not null unique,
  created_at   timestamptz not null default now(),
  last_used_at timestamptz
);

-- RLS ligado e sem policy: ninguém lê direto, só pelas funções
alter table public.staff_board_keys enable row level security;
revoke all on public.staff_board_keys from anon, authenticated, public;

/* Situação do card, igual a nextDevStatus em src/helpers/myBoard.js:
 * - sem a marca, ou de volta a Backlog/A fazer: zera (arrastar de
 *   novo para Em andamento recomeça);
 * - tinha dúvida e o texto mudou: volta para a fila. */
create function public.staff_board_cards_dev()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not new.is_dev or new.board_column in ('backlog', 'todo') then
    new.dev_status := null;
    new.dev_note := null;
    new.dev_link := null;
  elsif old.dev_status = 'question' and new.dev_status = 'question'
    and (new.title, new.notes, new.checklist) is distinct from (old.title, old.notes, old.checklist) then
    new.dev_status := null;
    new.dev_note := null;
  end if;

  return new;
end;
$$;

revoke all on function public.staff_board_cards_dev() from public, anon, authenticated;

create trigger staff_board_cards_dev
  before update on public.staff_board_cards
  for each row execute function public.staff_board_cards_dev();

/* ---------- Para a equipe, no painel ---------- */

-- Cria (ou troca) a chave e a devolve uma única vez
create function public.staff_board_key_create()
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
    set key_hash = excluded.key_hash, created_at = now(), last_used_at = null;

  return v_key;
end;
$$;

create function public.staff_board_key_status()
returns table (created_at timestamptz, last_used_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select k.created_at, k.last_used_at
  from public.staff_board_keys k
  where k.owner_id = auth.uid() and public.is_staff();
$$;

create function public.staff_board_key_revoke()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.staff_board_keys where owner_id = auth.uid();
$$;

revoke all on function public.staff_board_key_create() from public, anon;
revoke all on function public.staff_board_key_status() from public, anon;
revoke all on function public.staff_board_key_revoke() from public, anon;
grant execute on function public.staff_board_key_create() to authenticated;
grant execute on function public.staff_board_key_status() to authenticated;
grant execute on function public.staff_board_key_revoke() to authenticated;

/* ---------- Para o script, com a chave ---------- */

-- Dono da chave, se ela vale e a pessoa ainda é da equipe
create function public.esteira_owner(p_key text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  update public.staff_board_keys k
  set last_used_at = now()
  where k.key_hash = sha256(convert_to(coalesce(p_key, ''), 'UTF8'))
    and exists (select 1 from public.staff_users s where s.user_id = k.owner_id)
  returning k.owner_id into v_owner;

  if v_owner is null then
    raise exception 'Chave da esteira inválida.';
  end if;

  return v_owner;
end;
$$;

revoke all on function public.esteira_owner(text) from public, anon, authenticated;

create function public.esteira_fila(p_key text)
returns table (number integer, title text, notes text, checklist jsonb, priority text, dev_status text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := public.esteira_owner(p_key);
begin
  return query
    select c.number, c.title, c.notes, c.checklist, c.priority, c.dev_status
    from public.staff_board_cards c
    where c.owner_id = v_owner and c.is_dev and c.board_column = 'doing'
    order by c.position, c.number
    limit 20;
end;
$$;

create function public.esteira_situacao(p_key text, p_number integer, p_status text, p_note text default null, p_link text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := public.esteira_owner(p_key);
begin
  if p_status is null or p_status not in ('working', 'question', 'ready') then
    raise exception 'Situação inválida.';
  end if;

  update public.staff_board_cards c
  set dev_status = p_status, dev_note = p_note, dev_link = coalesce(p_link, c.dev_link)
  where c.owner_id = v_owner and c.number = p_number and c.is_dev and c.board_column = 'doing';

  if not found then
    raise exception 'O card % não está na esteira.', p_number;
  end if;
end;
$$;

revoke all on function public.esteira_fila(text) from public;
revoke all on function public.esteira_situacao(text, integer, text, text, text) from public;
grant execute on function public.esteira_fila(text) to anon, authenticated;
grant execute on function public.esteira_situacao(text, integer, text, text, text) to anon, authenticated;

commit;
