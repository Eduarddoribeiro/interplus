/* =========================================================
 * CONVERSAS: o WhatsApp da escola dentro do CRM
 *
 * NÃO APLICADO. Só cria: 4 tabelas e 16 funções. Não mexe em
 * contatos, alunos nem em nada que já existe.
 *
 * Privacidade: cada um só vê as próprias conversas
 * (owner_id = auth.uid()) e precisa ser da equipe (is_staff()).
 * O público (anon) não lê tabela nenhuma.
 *
 * Vários números: cada unidade tem o seu (whatsapp_links). A chave é
 * uma por pessoa (whatsapp_bridges) e serve para todos os números dela.
 *
 * A ponte (scripts/whatsapp/ponte.mjs) roda no computador do dono
 * e usa uma chave que só alcança as funções whatsapp_ponte_*:
 * grava o que chegou, pega o que falta enviar e avisa a situação.
 * Ela não lê conversa. O banco guarda só o hash da chave.
 * =======================================================*/
begin;

-- A chave da ponte. Esta e a próxima: RLS ligado e sem policy, só pelas funções
create table public.whatsapp_bridges (
  owner_id   uuid primary key references auth.users(id) on delete cascade,
  key_hash   bytea not null unique,
  seen_at    timestamptz,
  created_at timestamptz not null default now()
);

-- Um número de WhatsApp, com o nome da unidade. Desligado guarda as conversas
create table public.whatsapp_links (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references auth.users(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40),
  active     boolean not null default true,
  state      text not null default 'off' check (state in ('off', 'qr', 'open')),
  qr         text check (char_length(qr) <= 50000),
  created_at timestamptz not null default now(),
  unique (owner_id, name)
);

create table public.whatsapp_chats (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references auth.users(id) on delete cascade,
  link_id         uuid not null references public.whatsapp_links(id) on delete cascade,
  -- número com ou sem o nono dígito é a mesma pessoa (whatsapp_chat_key)
  chat_key        text not null,
  address         text not null check (char_length(address) between 5 and 80),
  name            text check (char_length(name) <= 200),
  is_group        boolean not null default false,
  unread          integer not null default 0 check (unread >= 0),
  pinned          boolean not null default false,
  archived        boolean not null default false,
  note            text check (char_length(note) <= 2000),
  last_body       text,
  last_kind       text,
  last_from_me    boolean,
  last_status     text,
  last_message_at timestamptz,
  created_at      timestamptz not null default now(),
  unique (link_id, chat_key)
);

create table public.whatsapp_messages (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  link_id     uuid not null references public.whatsapp_links(id) on delete cascade,
  chat_id     uuid not null references public.whatsapp_chats(id) on delete cascade,
  wa_id       text check (char_length(wa_id) <= 200),
  from_me     boolean not null,
  author      text check (char_length(author) <= 200),
  kind        text not null default 'text'
              check (kind in ('text', 'audio', 'image', 'video', 'document', 'sticker', 'location', 'contact', 'other')),
  body        text check (char_length(body) <= 65536),
  reply_wa_id text check (char_length(reply_wa_id) <= 200),
  status      text not null default 'received'
              check (status in ('received', 'queued', 'sending', 'sent', 'delivered', 'read', 'failed')),
  sent_at     timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  -- os dois números podem estar no mesmo grupo: a mesma mensagem chega em cada um
  unique (link_id, wa_id)
);

create index whatsapp_messages_chat on public.whatsapp_messages (chat_id, sent_at desc);
create index whatsapp_chats_owner on public.whatsapp_chats (owner_id, last_message_at desc);
create index whatsapp_messages_queue on public.whatsapp_messages (owner_id, created_at) where status in ('queued', 'sending');

alter table public.whatsapp_bridges enable row level security;
alter table public.whatsapp_links enable row level security;
alter table public.whatsapp_chats enable row level security;
alter table public.whatsapp_messages enable row level security;

revoke all on public.whatsapp_bridges from anon, authenticated, public;
revoke all on public.whatsapp_links from anon, authenticated, public;
revoke all on public.whatsapp_chats from anon, authenticated, public;
revoke all on public.whatsapp_messages from anon, authenticated, public;

create policy own_chats on public.whatsapp_chats
  for all to authenticated
  using (owner_id = (select auth.uid()) and public.is_staff())
  with check (owner_id = (select auth.uid()) and public.is_staff());

create policy own_messages on public.whatsapp_messages
  for select to authenticated
  using (owner_id = (select auth.uid()) and public.is_staff());

-- Apagar a conversa leva as mensagens junto. Mensagem só nasce pelas funções
grant select, delete on public.whatsapp_chats to authenticated;
grant update (unread, pinned, archived, note) on public.whatsapp_chats to authenticated;
grant select on public.whatsapp_messages to authenticated;

/* Igual a phoneKey em src/helpers/conversations.js: celular do Brasil
 * vira 55 + DDD + 8 últimos dígitos; grupo e o resto ficam como estão. */
create function public.whatsapp_chat_key(p_address text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_address ~ '^55[0-9]{10,11}$' then left(p_address, 4) || right(p_address, 8)
    else p_address
  end;
$$;

revoke all on function public.whatsapp_chat_key(text) from public, anon, authenticated;

/* ---------- Para a equipe, no painel ---------- */

-- Cria (ou troca) a chave da ponte e a devolve uma única vez
create function public.whatsapp_key_create()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if auth.uid() is null or not public.is_staff() then
    raise exception 'Só a equipe usa as conversas.';
  end if;

  insert into public.whatsapp_bridges (owner_id, key_hash)
  values (auth.uid(), sha256(convert_to(v_key, 'UTF8')))
  on conflict (owner_id) do update
    set key_hash = excluded.key_hash, seen_at = null, created_at = now();

  return v_key;
end;
$$;

-- null sem chave; senão a situação da ponte e de cada número
create function public.whatsapp_status()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'online', coalesce(b.seen_at > now() - interval '90 seconds', false),
    'numbers', coalesce((
      select jsonb_agg(jsonb_build_object('id', l.id, 'name', l.name, 'active', l.active, 'state', l.state, 'qr', l.qr) order by l.created_at)
      from public.whatsapp_links l
      where l.owner_id = b.owner_id
    ), '[]'::jsonb)
  )
  from public.whatsapp_bridges b
  where b.owner_id = auth.uid() and public.is_staff();
$$;

create function public.whatsapp_key_revoke()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.whatsapp_bridges where owner_id = auth.uid();
  update public.whatsapp_links set state = 'off', qr = null where owner_id = auth.uid();
$$;

-- Cria um número, ou muda o nome e religa um que já existe
create function public.whatsapp_number_save(p_name text, p_id uuid default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_id uuid;
begin
  if auth.uid() is null or not public.is_staff() then
    raise exception 'Só a equipe usa as conversas.';
  end if;
  if char_length(v_name) not between 1 and 40 then
    raise exception 'O nome da unidade precisa ter de 1 a 40 letras.';
  end if;
  if exists (select 1 from public.whatsapp_links l where l.owner_id = auth.uid() and l.name = v_name and l.id is distinct from p_id) then
    raise exception 'Já existe um número com este nome.';
  end if;

  if p_id is null then
    if (select count(*) from public.whatsapp_links l where l.owner_id = auth.uid()) >= 10 then
      raise exception 'O limite é de 10 números.';
    end if;
    insert into public.whatsapp_links (owner_id, name) values (auth.uid(), v_name) returning id into v_id;
  else
    update public.whatsapp_links l set name = v_name, active = true
    where l.id = p_id and l.owner_id = auth.uid()
    returning l.id into v_id;
  end if;

  if v_id is null then
    raise exception 'Número não encontrado.';
  end if;
  return v_id;
end;
$$;

-- Desliga o número; as conversas ficam para consulta
create function public.whatsapp_number_off(p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.whatsapp_links set active = false, state = 'off', qr = null
  where id = p_id and owner_id = auth.uid() and public.is_staff();
$$;

-- Põe a mensagem na fila; quem envia é a ponte
create function public.whatsapp_send(p_chat uuid, p_body text, p_reply_wa_id text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_body text := btrim(coalesce(p_body, ''));
  v_link uuid;
  v_id uuid;
begin
  if auth.uid() is null or not public.is_staff() then
    raise exception 'Só a equipe usa as conversas.';
  end if;
  if char_length(v_body) not between 1 and 4096 then
    raise exception 'A mensagem precisa ter de 1 a 4096 letras.';
  end if;

  update public.whatsapp_chats c
  set last_body = left(v_body, 300), last_kind = 'text', last_from_me = true, last_status = 'queued',
      last_message_at = now(), unread = 0
  where c.id = p_chat and c.owner_id = auth.uid()
    and exists (select 1 from public.whatsapp_links l where l.id = c.link_id and l.active)
  returning c.link_id into v_link;

  if v_link is null then
    raise exception 'Este número está desligado. Ligue de novo para enviar.';
  end if;

  insert into public.whatsapp_messages (owner_id, link_id, chat_id, from_me, body, reply_wa_id, status)
  values (auth.uid(), v_link, p_chat, true, v_body, p_reply_wa_id, 'queued')
  returning id into v_id;

  return v_id;
end;
$$;

-- Abre a conversa com um telefone do Brasil (ou devolve a que já existe)
create function public.whatsapp_start(p_link uuid, p_phone text, p_name text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_id uuid;
begin
  if auth.uid() is null or not public.is_staff() then
    raise exception 'Só a equipe usa as conversas.';
  end if;
  if char_length(v_phone) in (10, 11) then
    v_phone := '55' || v_phone;
  end if;
  if v_phone !~ '^55[0-9]{10,11}$' then
    raise exception 'Informe o telefone com DDD.';
  end if;
  if not exists (select 1 from public.whatsapp_links l where l.id = p_link and l.owner_id = auth.uid() and l.active) then
    raise exception 'Escolha de qual número enviar.';
  end if;

  insert into public.whatsapp_chats as c (owner_id, link_id, chat_key, address, name)
  values (auth.uid(), p_link, public.whatsapp_chat_key(v_phone), v_phone, left(nullif(btrim(p_name), ''), 200))
  on conflict (link_id, chat_key) do update
    set name = coalesce(c.name, excluded.name), archived = false
  returning c.id into v_id;

  return v_id;
end;
$$;

revoke all on function public.whatsapp_key_create() from public, anon;
revoke all on function public.whatsapp_status() from public, anon;
revoke all on function public.whatsapp_key_revoke() from public, anon;
revoke all on function public.whatsapp_number_save(text, uuid) from public, anon;
revoke all on function public.whatsapp_number_off(uuid) from public, anon;
revoke all on function public.whatsapp_send(uuid, text, text) from public, anon;
revoke all on function public.whatsapp_start(uuid, text, text) from public, anon;
grant execute on function public.whatsapp_key_create() to authenticated;
grant execute on function public.whatsapp_status() to authenticated;
grant execute on function public.whatsapp_key_revoke() to authenticated;
grant execute on function public.whatsapp_number_save(text, uuid) to authenticated;
grant execute on function public.whatsapp_number_off(uuid) to authenticated;
grant execute on function public.whatsapp_send(uuid, text, text) to authenticated;
grant execute on function public.whatsapp_start(uuid, text, text) to authenticated;

/* ---------- Para a ponte, com a chave ---------- */

-- Dono da chave, se ela vale e a pessoa ainda é da equipe
create function public.whatsapp_ponte_owner(p_key text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  update public.whatsapp_bridges b
  set seen_at = now()
  where b.key_hash = sha256(convert_to(coalesce(p_key, ''), 'UTF8'))
    and exists (select 1 from public.staff_users s where s.user_id = b.owner_id)
  returning b.owner_id into v_owner;

  if v_owner is null then
    raise exception 'Chave das conversas inválida.';
  end if;

  return v_owner;
end;
$$;

-- Dono da chave, se o número é dele e está ligado
create function public.whatsapp_ponte_link(p_key text, p_link uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := public.whatsapp_ponte_owner(p_key);
begin
  if not exists (select 1 from public.whatsapp_links l where l.id = p_link and l.owner_id = v_owner and l.active) then
    raise exception 'Número desligado ou de outra pessoa.';
  end if;
  return v_owner;
end;
$$;

-- Os números que a ponte precisa manter ligados
create function public.whatsapp_ponte_numeros(p_key text)
returns table (id uuid, name text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := public.whatsapp_ponte_owner(p_key);
begin
  return query select l.id, l.name from public.whatsapp_links l where l.owner_id = v_owner and l.active order by l.created_at;
end;
$$;

create function public.whatsapp_ponte_situacao(p_key text, p_link uuid, p_state text, p_qr text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := public.whatsapp_ponte_link(p_key, p_link);
begin
  update public.whatsapp_links l
  set state = p_state, qr = case when p_state = 'qr' then p_qr end
  where l.id = p_link and l.owner_id = v_owner;
end;
$$;

-- Uma mensagem que chegou (ou que o dono mandou pelo celular)
create function public.whatsapp_ponte_receber(p_key text, p_link uuid, p_message jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := public.whatsapp_ponte_link(p_key, p_link);
  v_address text := p_message->>'address';
  v_group boolean := coalesce((p_message->>'is_group')::boolean, false);
  v_from_me boolean := coalesce((p_message->>'from_me')::boolean, false);
  v_kind text := coalesce(p_message->>'kind', 'other');
  v_body text := left(p_message->>'body', 65536);
  v_sent timestamptz := least(to_timestamp((p_message->>'sent_at')::double precision), now());
  v_chat uuid;
  v_new uuid;
begin
  if v_address is null or p_message->>'wa_id' is null then
    raise exception 'Mensagem incompleta.';
  end if;

  insert into public.whatsapp_chats as c (owner_id, link_id, chat_key, address, name, is_group)
  values (v_owner, p_link, public.whatsapp_chat_key(v_address), v_address, left(p_message->>'name', 200), v_group)
  on conflict (link_id, chat_key) do update
    set address = excluded.address, name = coalesce(excluded.name, c.name)
  returning c.id into v_chat;

  insert into public.whatsapp_messages (owner_id, link_id, chat_id, wa_id, from_me, author, kind, body, reply_wa_id, status, sent_at)
  values (v_owner, p_link, v_chat, p_message->>'wa_id', v_from_me, left(p_message->>'author', 200), v_kind, v_body,
          p_message->>'reply_wa_id', case when v_from_me then 'sent' else 'received' end, v_sent)
  on conflict (link_id, wa_id) do nothing
  returning id into v_new;

  -- Repetida: a ponte pode mandar a mesma duas vezes sem contar de novo
  if v_new is null then
    return;
  end if;

  update public.whatsapp_chats c
  set unread = case when v_from_me then 0 else c.unread + 1 end,
      archived = false
  where c.id = v_chat;

  update public.whatsapp_chats c
  set last_body = left(v_body, 300), last_kind = v_kind, last_from_me = v_from_me,
      last_status = case when v_from_me then 'sent' else 'received' end, last_message_at = v_sent
  where c.id = v_chat and (c.last_message_at is null or c.last_message_at <= v_sent);
end;
$$;

/* O que falta enviar. Cada mensagem sai daqui uma vez só.
 * - Ponte que caiu no meio do envio: vira falha, nunca reenvio sozinho
 *   (a família poderia receber duas vezes).
 * - Parada há mais de 30 minutos (computador desligado): vira falha,
 *   para não chegar fora de hora. */
create function public.whatsapp_ponte_fila(p_key text, p_links uuid[])
returns table (id uuid, link_id uuid, address text, body text, reply_wa_id text, reply_body text, reply_from_me boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := public.whatsapp_ponte_owner(p_key);
begin
  with lost as (
    update public.whatsapp_messages m
    set status = 'failed'
    where m.owner_id = v_owner
      and ((m.status = 'sending' and m.sent_at < now() - interval '2 minutes')
        or (m.status = 'queued' and m.created_at < now() - interval '30 minutes'))
    returning m.chat_id, m.body
  )
  update public.whatsapp_chats c
  set last_status = 'failed'
  from lost
  where c.id = lost.chat_id and c.last_from_me and c.last_body = left(lost.body, 300);

  return query
    with next as (
      select m.id
      from public.whatsapp_messages m
      where m.owner_id = v_owner and m.status = 'queued' and m.link_id = any (p_links)
      order by m.created_at
      limit 5
      for update skip locked
    ), taken as (
      update public.whatsapp_messages m
      set status = 'sending', sent_at = now()
      from next
      where m.id = next.id
      returning m.id, m.link_id, m.chat_id, m.body, m.reply_wa_id, m.created_at
    )
    select t.id, t.link_id, c.address, t.body, t.reply_wa_id, left(r.body, 300), r.from_me
    from taken t
    join public.whatsapp_chats c on c.id = t.chat_id
    left join public.whatsapp_messages r on r.link_id = t.link_id and r.wa_id = t.reply_wa_id
    order by t.created_at;
end;
$$;

-- Resultado do envio. p_wa_id nulo = falhou
create function public.whatsapp_ponte_enviada(p_key text, p_id uuid, p_wa_id text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := public.whatsapp_ponte_owner(p_key);
  v_status text := case when p_wa_id is null then 'failed' else 'sent' end;
  v_chat uuid;
  v_sent timestamptz;
begin
  -- O aviso do próprio WhatsApp pode ter chegado antes: fica uma só
  delete from public.whatsapp_messages m
  where m.wa_id = p_wa_id and m.id <> p_id
    and m.link_id = (select o.link_id from public.whatsapp_messages o where o.id = p_id and o.owner_id = v_owner);

  update public.whatsapp_messages m
  set status = v_status, wa_id = p_wa_id
  where m.id = p_id and m.owner_id = v_owner and m.status in ('sending', 'failed')
  returning m.chat_id, m.sent_at into v_chat, v_sent;

  update public.whatsapp_chats c
  set last_status = v_status
  where c.id = v_chat and c.last_from_me
    and not exists (select 1 from public.whatsapp_messages n where n.chat_id = v_chat and n.sent_at > v_sent);
end;
$$;

-- Tiques: entregue e lida. Nunca voltam para trás
create function public.whatsapp_ponte_tique(p_key text, p_link uuid, p_wa_id text, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := public.whatsapp_ponte_link(p_key, p_link);
  v_chat uuid;
  v_sent timestamptz;
begin
  if p_status is null or p_status not in ('delivered', 'read') then
    return;
  end if;

  update public.whatsapp_messages m
  set status = p_status
  where m.owner_id = v_owner and m.link_id = p_link and m.wa_id = p_wa_id and m.from_me
    and (m.status = 'sent' or (m.status = 'delivered' and p_status = 'read'))
  returning m.chat_id, m.sent_at into v_chat, v_sent;

  update public.whatsapp_chats c
  set last_status = p_status
  where c.id = v_chat and c.last_from_me
    and not exists (select 1 from public.whatsapp_messages n where n.chat_id = v_chat and n.sent_at > v_sent);
end;
$$;

revoke all on function public.whatsapp_ponte_owner(text) from public, anon, authenticated;
revoke all on function public.whatsapp_ponte_link(text, uuid) from public, anon, authenticated;
revoke all on function public.whatsapp_ponte_numeros(text) from public;
revoke all on function public.whatsapp_ponte_situacao(text, uuid, text, text) from public;
revoke all on function public.whatsapp_ponte_receber(text, uuid, jsonb) from public;
revoke all on function public.whatsapp_ponte_fila(text, uuid[]) from public;
revoke all on function public.whatsapp_ponte_enviada(text, uuid, text) from public;
revoke all on function public.whatsapp_ponte_tique(text, uuid, text, text) from public;
grant execute on function public.whatsapp_ponte_numeros(text) to anon, authenticated;
grant execute on function public.whatsapp_ponte_situacao(text, uuid, text, text) to anon, authenticated;
grant execute on function public.whatsapp_ponte_receber(text, uuid, jsonb) to anon, authenticated;
grant execute on function public.whatsapp_ponte_fila(text, uuid[]) to anon, authenticated;
grant execute on function public.whatsapp_ponte_enviada(text, uuid, text) to anon, authenticated;
grant execute on function public.whatsapp_ponte_tique(text, uuid, text, text) to anon, authenticated;

commit;
