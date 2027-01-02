# Rotas

Tela nova entra aqui no mesmo PR (`scripts/projeto/docs.test.js` confere com o `App.jsx`).

| Rota | Tela |
| --- | --- |
| `/` | Landing (`src/pages/Landing.jsx`) |
| `/experimental` | Formulário público de aula experimental (`src/components/public/*`) |
| `/aula/:token` | Lista de presença do professor (`CoachSession.jsx`, via RPCs `coach_*`) |
| `/matricula/:token` | Ficha de matrícula que a família preenche (`EnrollmentForm.jsx`, via RPCs `public_enrollment_*`) |
| `/pesquisa` | Pesquisa anônima dos pais sobre o ano (`ParentSurvey.jsx`, via RPC `public_survey_submit`); fecha sozinha em `SURVEY_CLOSES_AT` |
| `/beneficios` | Clube de benefícios (projeto original do repositório) |
| `/familia` | Portal da Família: login do responsável pelo celular, carteirinha de cada filho e parceiros (`FamilyPortal.jsx`, via RPCs `family_*`) |
| `/admin/login` | Login do painel (`/login` leva para cá) |
| `/admin` | Visão geral (pendências, agenda, retornos, resultado do mês) |
| `/admin/conversas` | Conversas do WhatsApp da escola, só de quem conectou (`?conversa=`) |
| `/admin/contacts`, `/admin/contacts/:id` | Contatos e detalhes do contato |
| `/admin/jornada` | Jornada das famílias: quadro com uma coluna por etapa (`helpers/journey.js`), só leitura |
| `/admin/experimentals` | Aulas experimentais (semana, confirmar, veio/faltou) |
| `/admin/follow-ups` | Retornos (atrasados, hoje, próximos) |
| `/admin/waiting-list` | Lista de interesse e quadro de demanda |
| `/admin/students`, `/admin/students/:id` | Alunos e ficha do aluno (pós-matrícula) |
| `/admin/students/import` | Importar a planilha de matrículas (CSV) |
| `/admin/students/camisas` | Números de camisa de todos os ativos numa tela só |
| `/admin/students/fichas` | Fichas da família: para conferir, link vencido, aguardando e conferidas (`?aba=`) |
| `/admin/tarefas` | Tarefas da equipe: quadro A fazer (por prazo) / Fazendo / Feito, com criação rápida (`?quem=minhas`, `?prazo=atrasadas\|hoje`) |
| `/admin/tarefas/meu-quadro` | Meu quadro: quadro pessoal de quem está logado (Backlog / A fazer / Em andamento / Concluído) |
| `/admin/events`, `/admin/events/:id` | Eventos (Taça Gaúcha e rodadas, passeios, copas) |
| `/admin/reports` | Relatórios |
| `/admin/pesquisa` | Resultado da pesquisa dos pais (nota, partes, se continua, comentários com busca, quem pediu contato) |
| `/admin/administration/*` | Unidades, locais, modalidades, categorias, turmas, horários e parceiros do Portal da Família |
