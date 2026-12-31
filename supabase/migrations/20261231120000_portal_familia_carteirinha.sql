/* =========================================================
 * PORTAL DA FAMÍLIA: mais informações na carteirinha
 *
 * NÃO APLICADO. Só troca a função family_home() (create or
 * replace); não mexe em tabela, regra nem dado.
 *
 * Passa a devolver também, por aluno:
 *   - modality, schedules [{weekday, start_time}], location:
 *     da turma da última matrícula (só horários ativos);
 *   - entry_year: o ano em que o aluno entrou (início da primeira
 *     matrícula). A carteirinha mostra a matrícula como
 *     ano de entrada + número da camisa (ex.: 2026-0010), que é
 *     único porque a camisa é única na escola toda;
 *   - guardian: o nome do responsável principal (menor position).
 * Continua sem saúde, documento, endereço ou financeiro.
 * =======================================================*/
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
      e.season,
      e.training_group_id
    from me
    join public.student_guardians sg on sg.guardian_id = me.id
    join public.students s on s.id = sg.student_id
    left join public.enrollments e on e.student_id = s.id
    left join public.categories c on c.id = e.category_id
    order by s.id, e.season desc nulls last
  ),
  full_kids as (
    select
      k.id, k.name, k.birth_date, k.shirt_number, k.goalkeeper, k.status,
      k.card_photo_path, k.category, k.season,
      (
        select extract(year from min(e2.start_date))::int
        from public.enrollments e2
        where e2.student_id = k.id
      ) as entry_year,
      m.name as modality,
      l.name as location,
      coalesce((
        select jsonb_agg(jsonb_build_object('weekday', ts.weekday, 'start_time', ts.start_time)
                         order by ts.weekday, ts.start_time)
        from public.training_group_schedules ts
        where ts.training_group_id = k.training_group_id and ts.active
      ), '[]'::jsonb) as schedules,
      (
        select g2.name
        from public.student_guardians sg2
        join public.guardians g2 on g2.id = sg2.guardian_id
        where sg2.student_id = k.id
        order by sg2.position, g2.name
        limit 1
      ) as guardian
    from kids k
    left join public.training_groups tg on tg.id = k.training_group_id
    left join public.modalities m on m.id = tg.modality_id
    left join public.locations l on l.id = tg.location_id
  )
  select jsonb_build_object(
    'guardian_name', (select name from me order by name limit 1),
    'students', coalesce(
      (select jsonb_agg(to_jsonb(k) order by k.status, k.birth_date) from full_kids k),
      '[]'::jsonb
    )
  );
$$;

-- create or replace mantém as permissões, mas deixa explícito
revoke all on function public.family_home() from public, anon;
grant execute on function public.family_home() to authenticated;
