# Tarefas da equipe

Quadro do dia a dia, visto por toda a equipe (`/admin/tarefas`).

**Código:** `src/admin/pages/Tasks.jsx`, `src/services/tasks.js`, `src/helpers/taskBoard.js`, `src/constants/tasks.js`

## Regras

- `staff_tasks`: tarefas do dia a dia da equipe, sem ligação com contato ou aluno. Quadro A fazer / Fazendo / Feito (`status` todo / doing / done). A fazer vem separada por prazo (Atrasadas, Hoje, Próximos 7 dias, Mais adiante, Sem prazo; `taskGroups` em `helpers/taskBoard.js`, com testes). Feito mostra as 5 mais recentes dos últimos 14 dias (`DONE_VISIBLE_DAYS`), com "Ver todas". No computador arrasta entre colunas (só com mouse); no celular, uma coluna por aba.
- Criar rápido: escrever e Enter, com prazo Hoje, Amanhã ou Sem prazo; a tarefa fica com quem criou. Responsável, outra data, área, repetição e observação ficam em "Com detalhes" ou ao clicar na tarefa. "Em andamento" é uma caixa na edição.
- Concluir é o círculo da linha, com "Desfazer" no aviso; clicar no círculo de uma concluída reabre.
- Responsável escolhido entre a equipe pela RPC `staff_members()` (nome em `staff_users.name`; sem nome, a parte do e-mail antes do @).
- Repetir (diária, dias úteis, semanal, mensal). Dias úteis (`weekdays`) vai para o próximo dia de segunda a sexta; precisa do SQL `20261126120000_tarefas_dias_uteis.sql` aplicado (checagem da coluna e `staff_task_next_due`). Ao concluir, o gatilho `staff_tasks_before_update` cria a próxima com o prazo seguinte, uma vez só (`next_created`). Reabrir e concluir de novo não duplica. A conta do prazo é igual em `staff_task_next_due` (banco) e `nextDueDate` (`helpers/taskBoard.js`, com testes).
- Excluir pede confirmação.
- Visão geral: "Tarefas atrasadas" (vermelho, `?prazo=atrasadas`) e "Tarefas para hoje" (amarelo, `?prazo=hoje`). O menu mostra só as atrasadas.
