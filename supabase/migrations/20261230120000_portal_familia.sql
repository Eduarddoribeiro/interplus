/* =========================================================
 * PORTAL DA FAMÍLIA, FASE 1: carteirinha e parceiros
 *
 * NÃO APLICADO. Revisar e rodar no SQL Editor, depois conferir
 * com as consultas de verificação (scratchpad).
 *
 * Só cria coisas novas. Não muda nenhuma policy existente.
 *
 * Como o responsável entra:
 *   - pelo celular, com código no WhatsApp (Supabase Auth, phone OTP
 *     + "Send SMS hook" que manda pela Evolution);
 *   - o acesso nasce no primeiro login; ninguém cria conta antes;
 *   - ele só vê os alunos ligados a um responsável com aquele
 *     celular (guardians.phone), pelas funções family_*.
 *     Nenhuma tabela é aberta para ele.
 * =======================================================*/

/* ---------------------------------------------------------
 * Telefone normalizado: "(51) 9 9999-8888" -> "5551999998888".
 * Igual a normalizeBrPhone() em src/helpers/familyPortal.js.
 * -------------------------------------------------------*/
create or replace function public.normalize_br_phone(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when d ~ '^55\d{10,11}$' then d
    when d ~ '^\d{10,11}$' then '55' || d
    else null
  end
  from (select regexp_replace(coalesce(p, ''), '\D', '', 'g') as d) x;
$$;

create index if not exists guardians_phone_norm_idx
  on public.guardians (public.normalize_br_phone(phone));

-- Celular de quem está logado ("" para quem entrou por e-mail, como a equipe)
create or replace function public.family_phone()
returns text
language sql
stable
set search_path = ''
as $$
  select public.normalize_br_phone(auth.jwt() ->> 'phone');
$$;

-- O aluno é de um responsável com o celular de quem está logado?
create or replace function public.is_family_of(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.student_guardians sg
    join public.guardians g on g.id = sg.guardian_id
    where sg.student_id = p_student_id
      and public.family_phone() is not null
      and public.normalize_br_phone(g.phone) = public.family_phone()
  );
$$;

/* ---------------------------------------------------------
 * Foto da carteirinha: coluna nova. photo_url continua sendo o
 * link da foto 3x4 que veio do formulário (Drive), sem mudança.
 * -------------------------------------------------------*/
alter table public.students
  add column if not exists card_photo_path text;

/* ---------------------------------------------------------
 * family_home(): o que o responsável logado vê.
 * Nome do responsável e, para cada aluno, só o que vai na
 * carteirinha. Nada de saúde, documento ou financeiro.
 * -------------------------------------------------------*/
create or replace function public.family_home()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select g.id, g.name
    from public.guardians g
    where public.family_phone() is not null
      and public.normalize_br_phone(g.phone) = public.family_phone()
  ),
  kids as (
    select distinct on (s.id)
      s.id,
      s.name,
      s.birth_date,
      s.shirt_number,
      s.goalkeeper,
      s.status,
      s.card_photo_path,
      c.name as category,
      e.season
    from me
    join public.student_guardians sg on sg.guardian_id = me.id
    join public.students s on s.id = sg.student_id
    left join public.enrollments e on e.student_id = s.id
    left join public.categories c on c.id = e.category_id
    order by s.id, e.season desc nulls last
  )
  select jsonb_build_object(
    'guardian_name', (select name from me order by name limit 1),
    'students', coalesce(
      (select jsonb_agg(to_jsonb(k) order by k.status, k.birth_date) from kids k),
      '[]'::jsonb
    )
  );
$$;

/* ---------------------------------------------------------
 * family_set_photo(): grava o caminho da foto enviada pelo
 * responsável. O arquivo vai antes para o storage, na pasta do
 * aluno (student-photos/<id do aluno>/...).
 * -------------------------------------------------------*/
create or replace function public.family_set_photo(p_student_id uuid, p_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_family_of(p_student_id) then
    raise exception 'Aluno não encontrado.';
  end if;

  if p_path is null or split_part(p_path, '/', 1) <> p_student_id::text then
    raise exception 'Foto inválida.';
  end if;

  update public.students
     set card_photo_path = p_path, updated_at = now()
   where id = p_student_id;
end;
$$;

revoke all on function public.family_home() from public, anon;
revoke all on function public.family_set_photo(uuid, text) from public, anon;
revoke all on function public.is_family_of(uuid) from public, anon;
grant execute on function public.family_home() to authenticated;
grant execute on function public.family_set_photo(uuid, text) to authenticated;
grant execute on function public.is_family_of(uuid) to authenticated;

/* ---------------------------------------------------------
 * family_phone_exists(): usada só pelo envio do código
 * (Edge Function, com a chave service_role). Se o número não
 * está em nenhuma ficha, o código não é enviado, e a tela
 * mostra a mesma mensagem: ninguém descobre quais números
 * existem.
 * -------------------------------------------------------*/
create or replace function public.family_phone_exists(p_phone text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.guardians g
    join public.student_guardians sg on sg.guardian_id = g.id
    where public.normalize_br_phone(g.phone) = public.normalize_br_phone(p_phone)
  );
$$;

revoke all on function public.family_phone_exists(text) from public, anon, authenticated;
grant execute on function public.family_phone_exists(text) to service_role;

/* ---------------------------------------------------------
 * Storage: fotos da carteirinha, bucket privado.
 * A família vê e troca a foto dos próprios filhos; a equipe vê
 * todas. Até 2 MB, só imagem (o app reduz antes de enviar).
 * -------------------------------------------------------*/
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-photos', 'student-photos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy student_photos_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'student-photos'
    and (public.is_staff() or public.is_family_of(((storage.foldername(name))[1])::uuid))
  );

create policy student_photos_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'student-photos'
    and public.is_family_of(((storage.foldername(name))[1])::uuid)
  );

create policy student_photos_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'student-photos'
    and public.is_family_of(((storage.foldername(name))[1])::uuid)
  );

/* ---------------------------------------------------------
 * PARCEIROS: a equipe cadastra; ativos são públicos (as mesmas
 * informações que a loja divulga).
 * -------------------------------------------------------*/
create table if not exists public.partners (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  category    text,
  discount    text,
  description text,
  address     text,
  city        text,
  maps_url    text,
  whatsapp    text,
  instagram   text,
  site        text,
  logo_url    text,
  sort        integer not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.partners enable row level security;

create policy staff_all on public.partners
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy read_active on public.partners
  for select to anon, authenticated using (active);

revoke all on public.partners from anon, public;
grant select on public.partners to anon;
grant select, insert, update, delete on public.partners to authenticated;
