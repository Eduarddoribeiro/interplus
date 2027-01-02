/* =========================================================
 * CONVERSAS: abrir áudio, foto, vídeo, figurinha e documento
 *
 * NÃO APLICADO. Depende de 20270102120000_conversas.sql.
 * Cria 4 colunas em whatsapp_messages, 6 funções, 1 bucket
 * privado e 3 policies nele. Não mexe em mais nada.
 *
 * O arquivo só sobe quando o dono abre a mensagem no painel:
 * 1. o painel pede (whatsapp_file_request);
 * 2. a ponte recebe um caminho sorteado, que aceita UM envio e
 *    vale 5 minutos (whatsapp_ponte_arquivos + policy de insert);
 * 3. só o dono lê e apaga. Depois de 30 dias o painel apaga.
 * =======================================================*/
begin;

alter table public.whatsapp_messages
  -- mime, name, size, seconds; lat e lng; contacts
  add column file        jsonb check (pg_column_size(file) <= 16000),
  add column file_status text check (file_status in ('wanted', 'fetching', 'ready', 'failed')),
  add column file_path   text unique,
  add column file_at     timestamptz;

create index whatsapp_messages_files on public.whatsapp_messages (owner_id, file_at) where file_status is not null;

insert into storage.buckets (id, name, public, file_size_limit)
values ('conversas', 'conversas', false, 47185920);

/* ---------- Para a equipe, no painel ---------- */

-- Pede o arquivo de uma mensagem. Pedir de novo não repete o trabalho
create function public.whatsapp_file_request(p_message uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_staff() then
    raise exception 'Só a equipe usa as conversas.';
  end if;

  update public.whatsapp_messages m
  set file_status = 'wanted', file_path = null, file_at = now()
  where m.id = p_message and m.owner_id = auth.uid() and m.wa_id is not null
    and m.kind in ('audio', 'image', 'video', 'document', 'sticker')
    and (m.file_status is null
      or m.file_status in ('wanted', 'failed')
      or (m.file_status = 'fetching' and m.file_at < now() - interval '5 minutes'));
end;
$$;

-- Depois de apagar os arquivos do bucket, a mensagem volta a "não aberta"
create function public.whatsapp_files_forget(p_ids uuid[])
returns void
language sql
security definer
set search_path = ''
as $$
  update public.whatsapp_messages m
  set file_status = null, file_path = null, file_at = null
  where m.id = any (p_ids) and m.owner_id = auth.uid() and public.is_staff() and m.file_status = 'ready';
$$;

revoke all on function public.whatsapp_file_request(uuid) from public, anon;
revoke all on function public.whatsapp_files_forget(uuid[]) from public, anon;
grant execute on function public.whatsapp_file_request(uuid) to authenticated;
grant execute on function public.whatsapp_files_forget(uuid[]) to authenticated;

/* ---------- Para a ponte, com a chave ---------- */

-- Tipo, nome, tamanho e duração, sem o arquivo
create function public.whatsapp_ponte_detalhe(p_key text, p_link uuid, p_wa_id text, p_file jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := public.whatsapp_ponte_link(p_key, p_link);
begin
  update public.whatsapp_messages m
  set file = p_file
  where m.owner_id = v_owner and m.link_id = p_link and m.wa_id = p_wa_id and m.file is null;
end;
$$;

-- O que o dono pediu para abrir. Pedido com mais de 10 minutos perdeu o sentido
create function public.whatsapp_ponte_arquivos(p_key text, p_links uuid[])
returns table (id uuid, link_id uuid, wa_id text, path text, mime text, size bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := public.whatsapp_ponte_owner(p_key);
begin
  return query
    with next as (
      select m.id
      from public.whatsapp_messages m
      where m.owner_id = v_owner and m.link_id = any (p_links) and m.file_status = 'wanted' and m.file_at > now() - interval '10 minutes'
      order by m.file_at
      limit 4
      for update skip locked
    )
    update public.whatsapp_messages m
    set file_status = 'fetching', file_at = now(), file_path = v_owner || '/' || gen_random_uuid()
    from next
    where m.id = next.id
    returning m.id, m.link_id, m.wa_id, m.file_path, m.file->>'mime',
      case when m.file->>'size' ~ '^[0-9]{1,15}$' then (m.file->>'size')::bigint end;
end;
$$;

create function public.whatsapp_ponte_arquivo_pronto(p_key text, p_id uuid, p_ok boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := public.whatsapp_ponte_owner(p_key);
begin
  update public.whatsapp_messages m
  set file_status = case when p_ok then 'ready' else 'failed' end,
      file_path = case when p_ok then m.file_path end,
      file_at = now()
  where m.id = p_id and m.owner_id = v_owner and m.file_status = 'fetching';
end;
$$;

revoke all on function public.whatsapp_ponte_detalhe(text, uuid, text, jsonb) from public;
revoke all on function public.whatsapp_ponte_arquivos(text, uuid[]) from public;
revoke all on function public.whatsapp_ponte_arquivo_pronto(text, uuid, boolean) from public;
grant execute on function public.whatsapp_ponte_detalhe(text, uuid, text, jsonb) to anon, authenticated;
grant execute on function public.whatsapp_ponte_arquivos(text, uuid[]) to anon, authenticated;
grant execute on function public.whatsapp_ponte_arquivo_pronto(text, uuid, boolean) to anon, authenticated;

/* ---------- Bucket ---------- */

-- A ponte não tem login: o que libera o envio é o caminho sorteado e recente
create function public.whatsapp_upload_open(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.whatsapp_messages m
    where m.file_path = p_name and m.file_status = 'fetching' and m.file_at > now() - interval '5 minutes'
  );
$$;

revoke all on function public.whatsapp_upload_open(text) from public, authenticated;
grant execute on function public.whatsapp_upload_open(text) to anon;

create policy conversas_insert on storage.objects
  for insert to anon
  with check (bucket_id = 'conversas' and public.whatsapp_upload_open(name));

create policy conversas_read on storage.objects
  for select to authenticated
  using (bucket_id = 'conversas' and (storage.foldername(name))[1] = (select auth.uid())::text and public.is_staff());

create policy conversas_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'conversas' and (storage.foldername(name))[1] = (select auth.uid())::text and public.is_staff());

commit;
