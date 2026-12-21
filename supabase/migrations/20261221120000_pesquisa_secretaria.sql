-- Pesquisa anônima da secretaria (/pesquisa/secretaria).
--
-- Segunda pesquisa, mandada depois que a dos pais (/pesquisa) fechou,
-- só sobre o atendimento da secretaria. Mesmas regras da primeira
-- (20261218120000_pesquisa_pais.sql): sem login, anônima a não ser que
-- a pessoa escolha deixar nome e WhatsApp, sem ligação com contatos,
-- alunos ou responsáveis, e só o dia da resposta (sem hora).
--
-- O público (anon) não lê a tabela: só grava pela função
-- public_office_survey_submit, que confere os valores. A equipe lê e
-- pode apagar (resposta de teste ou repetida).
--
-- Depende de public.form_text (20261102120000) e public.is_staff().
-- ADITIVO: cria 1 tabela e 1 função. Nada que já existe é alterado,
-- inclusive a pesquisa dos pais.
-- Tudo numa transação: se um comando falhar, nada é aplicado.
begin;

create table public.office_survey_responses (
  id          uuid primary key default gen_random_uuid(),
  season      smallint not null check (season between 2020 and 2100),
  answered_on date not null default current_date,
  rating      smallint not null check (rating between 1 and 5),
  -- { "speed": "improve", "courtesy": "great", ... }
  ratings     jsonb not null default '{}'::jsonb,
  improve     text,
  category    text check (category in ('sub09', 'sub11', 'other')),
  -- Só quando a pessoa escolhe se identificar; os dois juntos ou nenhum
  contact_name  text check (char_length(contact_name) between 2 and 120),
  contact_phone text check (contact_phone ~ '^\d{10,11}$'),
  constraint office_survey_contact_pair check ((contact_name is null) = (contact_phone is null))
);

create index office_survey_responses_season_idx on public.office_survey_responses (season);

alter table public.office_survey_responses enable row level security;

create policy staff_read   on public.office_survey_responses for select to authenticated using (public.is_staff());
create policy staff_delete on public.office_survey_responses for delete to authenticated using (public.is_staff());

revoke all on public.office_survey_responses from anon, public;
grant select, delete on public.office_survey_responses to authenticated;

/* ---------------------------------------------------------
 * public_office_survey_submit(p): grava uma resposta.
 * Só a nota é obrigatória. Códigos desconhecidos viram null,
 * o texto é cortado em 2000 caracteres.
 * -------------------------------------------------------*/
create or replace function public.public_office_survey_submit(p jsonb)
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

  -- Respondida em janeiro ainda vale para o ano anterior
  v_season := extract(year from current_date)::smallint;
  if (p->>'season') ~ '^\d{4}$' and (p->>'season')::int between v_season - 1 and v_season then
    v_season := (p->>'season')::smallint;
  end if;

  if coalesce(p->>'rating', '') !~ '^[1-5]$' then
    raise exception 'Escolha uma nota de 1 a 5.';
  end if;
  v_rating := (p->>'rating')::smallint;

  -- Proteção simples contra envio em massa do link público
  if (select count(*) from public.office_survey_responses r where r.season = v_season) >= 1000 then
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
   where e.key in ('speed', 'solving', 'enrollment', 'information', 'billing', 'courtesy')
     and e.value in ('"improve"'::jsonb, '"good"'::jsonb, '"great"'::jsonb);

  insert into public.office_survey_responses
    (season, rating, ratings, improve, category, contact_name, contact_phone)
  values (
    v_season,
    v_rating,
    v_ratings,
    public.form_text(p->>'improve', 2000),
    case when p->>'category' in ('sub09', 'sub11', 'other') then p->>'category' end,
    v_name,
    v_phone
  );
end;
$$;

revoke all on function public.public_office_survey_submit(jsonb) from public;
grant execute on function public.public_office_survey_submit(jsonb) to anon, authenticated;

commit;

-- VERIFICAÇÃO (rodar depois, só leitura, sem dados pessoais):
--
-- select
--   (select relrowsecurity from pg_class where oid = 'public.office_survey_responses'::regclass) as rls_ligado,  -- true
--   (select count(*) from pg_policies where tablename = 'office_survey_responses') as policies,                  -- 2
--   has_table_privilege('anon', 'public.office_survey_responses', 'select') as anon_le,                          -- false
--   has_table_privilege('anon', 'public.office_survey_responses', 'insert') as anon_grava_direto,                -- false
--   has_function_privilege('anon', 'public.public_office_survey_submit(jsonb)', 'execute') as anon_envia,        -- true
--   (select prosecdef from pg_proc where proname = 'public_office_survey_submit') as security_definer;           -- true
--
-- REVERSÃO (apaga as respostas da secretaria; não toca na pesquisa dos pais):
--
-- begin;
-- drop function if exists public.public_office_survey_submit(jsonb);
-- drop table if exists public.office_survey_responses;
-- commit;
