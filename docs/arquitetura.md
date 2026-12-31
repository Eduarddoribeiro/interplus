# Arquitetura

React no navegador, Supabase como banco, login e regras de acesso. Não há servidor próprio: **o que protege o dado é o banco** (RLS e funções), nunca a tela.

## Camadas

A dependência vai sempre para baixo. É a mesma separação do ERP (regra, caso de uso, acesso a dados), com o que existe aqui:

| Camada | Pasta | Faz | Não faz |
| --- | --- | --- | --- |
| Tela | `src/pages`, `src/admin/pages`, `src/**/components` | mostra e recebe o toque | regra de negócio, chamada direta ao Supabase |
| Serviço | `src/services` | único lugar que fala com o Supabase | decidir regra |
| Regra | `src/helpers`, `src/constants` | contas, prazos, situações, textos; funções puras, com teste ao lado | rede, React |
| Banco | `supabase/migrations`, `supabase/functions` | acesso (RLS), o que precisa ser atômico, o que o público pode fazer | confiar no que o navegador mandou |

- Regra que vale para segurança ou para dado que não pode ficar pela metade mora no banco. A tela pode repetir para avisar antes, e então as duas mudam juntas (o arquivo da regra diz qual é o par).
- Quem acessa: equipe (`is_staff()`), família (só RPCs `family_*`), professor (só RPCs `coach_*`, com o link), público (catálogo ativo e RPCs `public_*`).
- Dono do registro (`owner_id`, `created_by`) sai de `auth.uid()` no banco, nunca do navegador.

## Dados

Tabelas principais: `students`, `guardians`, `student_guardians`, `enrollments`, `enrollment_tasks`, `student_health`, `events`, `event_participants` (pós-matrícula, ver abaixo), `contacts`, `experimental_sessions`, `training_groups`, `training_group_schedules`, `training_group_categories`, `training_group_schedule_coaches`, `categories`, `locations`, `units`, `modalities`, `coaches`, `coach_links`, `staff_users`, `staff_tasks` (tarefas da equipe, ver abaixo).

RPCs da equipe (`SECURITY DEFINER`): `staff_members`, `my_staff_access`, `can_view_health`.

RPCs públicas (`SECURITY DEFINER`): `public_trial_options`, `public_category_locations`, `public_register`, `coach_session_list`, `coach_mark_attendance`, `public_enrollment_form`, `public_enrollment_submit`.

RLS: a equipe acessa tudo via `is_staff()`; o público (anon) só lê o catálogo ativo e cadastra pela RPC. O anon não tem acesso a contatos nem a sessões.

## Estrutura

```
src/
  pages/                 # telas públicas
  components/public/     # formulário de experimental
  admin/
    layout/              # Layout, Sidebar (com contadores), Topbar (só mobile), usePendingCounts
    ui/index.jsx         # componentes do painel: Button, Tabs, Count, Panel, urgencyRail
    pages/               # telas do painel; administration/ = cadastros (CrudPage)
    components/          # contacts, experimentals, followUps, waitingList, students, common
  services/              # todo acesso ao Supabase (contacts, students, events, dashboard, reports...)
  constants/             # status, rótulos e regras (contactStatus, followUpRules...)
supabase/migrations/     # histórico parcial; o banco remoto NÃO está alinhado com ele
src/demo/                # modo demonstração: cliente falso do Supabase + dados fictícios
```

Exceções conhecidas às camadas são dívida: `scripts/projeto/arquitetura.test.js` lista as que existem e barra novas.
