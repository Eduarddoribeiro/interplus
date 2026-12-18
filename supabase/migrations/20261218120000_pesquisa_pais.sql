-- Pesquisa anônima dos pais (/pesquisa).
--
-- O link vai no grupo dos pais. A família responde sem login. A
-- resposta é anônima, a não ser que a própria pessoa escolha, no fim,
-- deixar nome e WhatsApp para a escola falar com ela (contact_*).
-- A tabela não tem ligação com contatos, alunos ou responsáveis, e
-- guarda só o dia da resposta (sem hora), para não dar para cruzar o
-- horário com quem estava online no grupo.
--
-- O público (anon) não lê a tabela: só grava pela função
-- public_survey_submit, que confere os valores. A equipe lê e pode
-- apagar (resposta de teste ou repetida).
--
-- Depende de public.form_text (criada em 20261102120000).
-- ADITIVO: cria 1 tabela e 1 função. Nada que já existe é alterado.
-- Tudo numa transação: se um comando falhar, nada é aplicado.
begin;

create table public.parent_survey_responses (
  id          uuid primary key default gen_random_uuid(),
  season      smallint not null check (season between 2020 and 2100),
  answered_on date not null default current_date,
  rating      smallint not null check (rating between 1 and 5),
  -- { "training": "great", "communication": "improve", ... }
  ratings     jsonb not null default '{}'::jsonb,
  best        text,
  improve     text,
  suggestion  text,
  stay        text check (stay in ('yes', 'maybe', 'no')),
  category    text check (category in ('sub09', 'sub11', 'other')),
  -- Só quando a pessoa escolhe se identificar; os dois juntos ou nenhum
  contact_name  text check (char_length(contact_name) between 2 and 120),
  contact_phone text check (contact_phone ~ '^\d{10,11}$'),
  constraint parent_survey_contact_pair check ((contact_name is null) = (contact_phone is null))
);

create index parent_survey_responses_season_idx on public.parent_survey_responses (season);

alter table public.parent_survey_responses enable row level security;

create policy staff_read   on public.parent_survey_responses for select to authenticated using (public.is_staff());
create policy staff_delete on public.parent_survey_responses for delete to authenticated using (public.is_staff());

revoke all on public.parent_survey_responses from anon, public;
grant select, delete on public.parent_survey_responses to authenticated;

/* ---------------------------------------------------------
 * public_survey_submit(p): grava uma resposta.
 * Só a nota é obrigatória. Códigos desconhecidos viram null,
 * textos são cortados em 2000 caracteres.
 * -------------------------------------------------------*/
create or replace function public.public_survey_submit(p jsonb)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_season  smallint;
  v_rating  smallint;
  v_ratings jsonb;
  v_name    text;
  v_phone   text;
begin
  if p is null or jsonb_typeof(p) <> 'object' then
    raise exception 'Resposta inválida.';
  end if;

  v_season := extract(year from current_date)::smallint;
  if (p->>'season') ~ '^\d{4}$' and (p->>'season')::int between v_season - 1 and v_season then
    v_season := (p->>'season')::smallint;
  end if;

  if coalesce(p->>'rating', '') !~ '^[1-5]$' then
    raise exception 'Escolha uma nota de 1 a 5.';
  end if;
  v_rating := (p->>'rating')::smallint;

  -- Proteção simples contra envio em massa do link público
  if (select count(*) from public.parent_survey_responses r where r.season = v_season) >= 1000 then
    raise exception 'A pesquisa já recebeu o máximo de respostas. Obrigado!';
  end if;

  -- Contato opcional: se veio, precisa estar completo
  if jsonb_typeof(p->'contact') = 'object' then
    v_name  := public.form_text(p->'contact'->>'name', 120);
    v_phone := regexp_replace(coalesce(p->'contact'->>'phone', ''), '\D', '', 'g');
    if v_name is null or char_length(v_name) < 2 or v_phone !~ '^\d{10,11}$' then
      raise exception 'Confira o nome e o WhatsApp com DDD.';
    end if;
  end if;

  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb)
    into v_ratings
    from jsonb_each(case when jsonb_typeof(p->'ratings') = 'object' then p->'ratings' else '{}'::jsonb end) e
   where e.key in ('training', 'coaches', 'communication', 'schedule', 'structure')
     and e.value in ('"improve"'::jsonb, '"good"'::jsonb, '"great"'::jsonb);

  insert into public.parent_survey_responses
    (season, rating, ratings, best, improve, suggestion, stay, category, contact_name, contact_phone)
  values (
    v_season,
    v_rating,
    v_ratings,
    public.form_text(p->>'best', 2000),
    public.form_text(p->>'improve', 2000),
    public.form_text(p->>'suggestion', 2000),
    case when p->>'stay' in ('yes', 'maybe', 'no') then p->>'stay' end,
    case when p->>'category' in ('sub09', 'sub11', 'other') then p->>'category' end,
    v_name,
    v_phone
  );
end;
$$;

revoke all on function public.public_survey_submit(jsonb) from public;
grant execute on function public.public_survey_submit(jsonb) to anon, authenticated;

commit;

-- VERIFICAÇÃO (rodar depois, só leitura, sem dados pessoais):
--
-- select
--   (select relrowsecurity from pg_class where oid = 'public.parent_survey_responses'::regclass) as rls_ligado,
--   (select count(*) from pg_policies where tablename = 'parent_survey_responses') as policies,          -- 2
--   has_table_privilege('anon', 'public.parent_survey_responses', 'select') as anon_le,                  -- false
--   has_table_privilege('anon', 'public.parent_survey_responses', 'insert') as anon_grava_direto,        -- false
--   has_function_privilege('anon', 'public.public_survey_submit(jsonb)', 'execute') as anon_envia,       -- true
--   (select prosecdef from pg_proc where proname = 'public_survey_submit') as security_definer;          -- true
--
-- REVERSÃO (apaga as respostas):
--
-- begin;
-- drop function if exists public.public_survey_submit(jsonb);
-- drop table if exists public.parent_survey_responses;
-- commit;
