# CRM — Escola Oficial do Inter, Unidade Viamão

Site público e painel interno (CRM) da Escola Oficial do Inter em Viamão/RS.
O painel é usado pela equipe cadastrada em `staff_users`.

> **Manter este arquivo atualizado.** Toda mudança que altere o comportamento, a estrutura, as regras ou o estado do projeto deve atualizar a seção correspondente e ganhar uma linha no **Histórico** no fim, no mesmo PR.

## Stack

- React 18, Vite 5, Tailwind 3, React Router 7, Framer Motion, Lucide.
- Supabase (Postgres + Auth). O cliente fica em `src/lib/supabase.js`.
- Deploy na Vercel (`interplus-dun.vercel.app`). Todo merge na `main` publica sozinho. Antes disso, a CI do GitHub (`.github/workflows/ci.yml`) roda lint, testes e build em todo PR; só mesclar com a CI verde. `vercel.json` reescreve todas as rotas para `index.html` (SPA) e define os cabeçalhos de segurança; imagem, fonte ou API de outro domínio precisa ser liberada na CSP de lá, senão o navegador bloqueia.
- Toda tela nova entra no `App.jsx` com `lazyPage(() => import(...))` (de `helpers/lazyPage.js`), nunca com `import` direto nem com o `lazy` puro. Assim ela não pesa no site público, e a página recarrega sozinha se a tela sumir depois de um deploy.
- Repositório: `Eduarddoribeiro/interplus`.
- Variáveis em `.env` (fora do git): `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. **Nunca** colocar a chave `service_role` em `VITE_*` nem na Vercel.

## Comandos

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # verificação obrigatória antes de commitar
npm run lint     # ESLint mínimo (nome indefinido, import faltando, hooks); erro quebra a CI
npm test         # testes (Vitest), ex.: leitura da planilha de matrículas
VITE_DEMO=1 npx vite --port 5174   # demonstração com dados fictícios, sem Supabase
```

Mudanças no `tailwind.config.js` exigem reiniciar o servidor de desenvolvimento.

## Rotas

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

## Modo demonstração (portfólio)

- Com `VITE_DEMO=1`, `src/lib/supabase.js` troca o cliente real por `createDemoClient()` (`src/demo/client.js`). Ele imita o que o painel usa do supabase-js (select com relações, filtros, insert/update/delete, rpc e auth) sobre tabelas na memória.
- Os dados vêm de `src/demo/seed.js`: inventados, determinísticos e com datas calculadas a partir de hoje. Os telefones usam o DDD 00, que não existe.
- O que o visitante muda fica na `sessionStorage` da aba. A faixa "Demonstração" no topo tem o botão "Restaurar dados".
- O login já vem preenchido, e qualquer senha entra. No menu aparece "Visitante", nunca o nome de alguém real.
- O build normal não inclui a demo: o módulo só é carregado quando `VITE_DEMO=1`.
- Na demo, a raiz `/` abre direto o painel (`App.jsx`), e o `vite.config.js` troca o título, a descrição e as tags `og:` do `index.html` por textos do CRM, para o cartão do link no LinkedIn. A imagem do cartão é `public/og-demo.png` (1200×630); se o endereço da demo mudar, atualizar `DEMO_URL` no `vite.config.js`.
- Deploy da demo: um projeto **separado** na Vercel, a partir do mesmo repositório, com só `VITE_DEMO=1` nas variáveis (sem as do Supabase).
- Se o painel passar a usar uma consulta nova (filtro, relação ou rpc), conferir se `src/demo/client.js` a cobre e se `seed.js` tem os campos.
- Demo sem a marca do Inter, para apresentar o CRM a outras escolas: outro projeto na Vercel com `VITE_DEMO=1` e `VITE_BRAND=exemplo`. Vira "Escola de Futebol Exemplo", com logo e favicon próprios (`public/exemplo/`), azul no lugar do vermelho (`tailwind.config.js`), sem o WhatsApp da escola, "sistema financeiro" no lugar do Sogni, cidade e campeonato fictícios e título do cartão "CRM para escolas de futebol" (sem imagem). Sem `VITE_BRAND`, tudo continua com a marca do Inter (site real e demo do LinkedIn). Textos da marca em `src/constants/brand.js`: texto novo com o nome da escola, Sogni ou cidade deve usar `BRAND`, nunca o nome fixo.
- Rodar a demo neutra: `VITE_DEMO=1 VITE_BRAND=exemplo npx vite --port 5174` (a variável precisa estar no terminal, não no `.env`, porque o Tailwind lê a cor dela).

## Dados (Supabase)

Tabelas principais: `students`, `guardians`, `student_guardians`, `enrollments`, `enrollment_tasks`, `student_health`, `events`, `event_participants` (pós-matrícula, ver abaixo), `contacts`, `experimental_sessions`, `training_groups`, `training_group_schedules`, `training_group_categories`, `training_group_schedule_coaches`, `categories`, `locations`, `units`, `modalities`, `coaches`, `coach_links`, `staff_users`, `staff_tasks` (tarefas da equipe, ver abaixo).

RPCs da equipe (`SECURITY DEFINER`): `staff_members`, `my_staff_access`, `can_view_health`.

RPCs públicas (`SECURITY DEFINER`): `public_trial_options`, `public_category_locations`, `public_register`, `coach_session_list`, `coach_mark_attendance`, `public_enrollment_form`, `public_enrollment_submit`.

RLS: a equipe acessa tudo via `is_staff()`; o público (anon) só lê o catálogo ativo e cadastra pela RPC. O anon não tem acesso a contatos nem a sessões.

### Funil atual

- Status do contato (`src/constants/contactStatus.js`): `new_contact`, `pending_confirmation`, `confirmed`, `attended`, `no_show`, `cancelled`, `follow_up`, `waiting_list`, `enrolled`, `lost`.
- Status da experimental: `pending_confirmation`, `confirmed`, `attended`, `no_show`, `cancelled`.
- Retornos: no máximo 3 tentativas em 14 dias (`followUpRules.js`). Cada "Reagendar retorno" conta como uma tentativa. No menu Registrar, "Tentar de novo" tem os atalhos Em 2 dias, Em 3 dias e Em 1 semana (um toque, com Desfazer, que volta data e tentativas por `restoreFollowUp`); "Retorno em outra data" abre a janela com calendário.
- Nomes dos status: sempre `CONTACT_STATUS_LABEL` (ex.: `follow_up` = "Em retorno", `lost` = "Encerrado"), nunca uma lista própria na tela.
- Motivos de encerramento: sempre `LOST_REASON_OPTIONS` e `getLostReasonLabel()` de `constants/lostReasons.js`. Na tela, o motivo é escolhido em botões (`common/LostReasonPicker`), nunca em lista suspensa, e nada vem marcado de antemão. Os códigos antigos que já estão no banco (`financial`, `location`, `no_interest`, `chose_competitor`) só são traduzidos na exibição.
- Irmãos ficam como contatos separados. O aviso de duplicado só aparece quando o telefone e o primeiro nome da criança são iguais.

### Pós-matrícula (alunos)

- SQL: `supabase/migrations/20261030120000_pos_matricula.sql`. Só cria tabelas e a função `create_student_enrollment`; não altera nada que já existe. Acesso só da equipe (`is_staff()`), nada para o público.
- Matricular um contato (ficha do contato, resultado da experimental ou Retornos) cria a ficha do aluno pela função `create_student_enrollment`, numa transação: aluno, responsáveis, matrícula da temporada e as pendências. O painel mostra 5 (Sogni, comunidade, contrato assinado, taxa de matrícula, uniforme), de `STUDENT_TASKS`; a 1ª mensalidade, paga direto no Sogni, ainda é criada pela função, mas o painel a ignora em tudo, inclusive nos atrasados. Se falhar, a matrícula do contato vale e a página do contato mostra "Criar ficha do aluno".
- Pendências e prazos (dias depois do início): `constants/studentTasks.js`, iguais aos da função no banco. Mudar um exige mudar o outro.
- Responsável é tabela própria, ligada ao aluno por `student_guardians` (irmãos dividem o responsável; o parentesco fica na ligação).
- Uma matrícula por aluno e temporada (`enrollments`); rematrícula = linha nova.
- Saúde em `student_health`. Na ficha só carrega ao clicar em "Mostrar". Ler, editar e apagar só para quem tem `staff_users.can_view_health` (RLS com `can_view_health()`); gravar continua para toda a equipe, porque a matrícula e a importação gravam a saúde junto. O painel pergunta a `my_staff_access()` e, para quem não foi liberado, troca o botão por "Só quem a coordenação liberou vê os dados de saúde." Se a função não existir no banco, o botão aparece e o RLS decide. Liberar alguém: `update staff_users set can_view_health = true` (SQL `20261107120000_saude_coordenacao.sql`).
- Eventos: rodada = evento filho (`parent_id`) do campeonato. A situação de cada aluno (`event_participants.status`): interessado, confirmado, pagamento pendente, pago, isento, não participou, devolver.
- Tela do evento: abre só na rodada atual (a última com alguém marcado), com "Todas as rodadas" para o histórico. Busca por nome, filtros de categoria e de situação ("Vão jogar" = confirmado, pagamento pendente, pago ou isento), ordem por categoria, nome ou situação. "Copiar lista da Rodada N" copia quem vai jogar, por categoria, para colar no WhatsApp. Quem saiu da escola fica escondido (botão "Mostrar quem saiu da escola", `?saiu=1`) e não conta em "vão jogar", na lista copiada, no total de alunos nem em "para cobrar ou devolver" (também na lista de Eventos).
- Copiar dados: botão no topo da ficha do aluno abre `SogniCopyDialog` ("Copiar dados da ficha") com aluno, responsáveis e matrícula campo a campo (endereço separado em rua, complemento, bairro, cidade e UF), só leitura; um toque na linha copia o valor. Saúde fica de fora. Com a pendência "Cadastrado no Sogni" aberta, o rodapé guarda o código (`sogni_id`, opcional) e dá baixa na pendência.
- Dono de cada dado: o Sogni é a base oficial de cadastro e mensalidade. O CRM guarda o que o Sogni não controla: contrato, taxas, rodadas, uniforme, comunidade. O CPF e os documentos ficam nos dois, porque são passados ao Sogni.
- Ficha pela família (no lugar do Google Forms, mesmas perguntas): na ficha do aluno, "Enviar formulário" cria um link individual (`enrollment_invites`, 7 dias, uso único; o banco guarda só o hash) e mostra a mensagem pronta para o WhatsApp do responsável. Enviar de novo invalida o link anterior. A família preenche em 4 etapas (aluno, responsáveis, saúde, autorização) e `public_enrollment_submit` grava na ficha que já existe: campo vazio não apaga o que a escola tinha, as perguntas de saúde são obrigatórias ("Não" se não houver) e a autorização cobre também a saúde, e o aceite fica em `enrollment_consents` (texto, versão e data, não se edita). A "Próxima ação" da matrícula vira "Conferir o formulário preenchido pela família" se estiver vazia. Textos da autorização e opções em `constants/enrollmentForm.js` (mudou o texto, troque `CONSENT_VERSION`); regras em `helpers/enrollmentForm.js` (com testes). Depois que a família envia, a coordenação confere na ficha e clica em "Marcar como conferida" (`enrollment_invites.reviewed_at` e `reviewed_by`). A tela Fichas da família e a Visão geral contam pelo link mais recente de cada aluno ativo (`helpers/familyForms.js`, com testes): "Fichas para conferir" e "Fichas com link vencido" são pendências (amarelo); "aguardando a família" fica na linha discreta.
- Tamanho do uniforme: tabela de medidas em `UNIFORM_SIZES` (`constants/enrollmentForm.js`), de 4 a 12 e de P a GG, com largura e altura da camiseta. A família escolhe numa lista com as medidas e pode abrir a tabela; na edição da matrícula também é lista, e um tamanho antigo fora da tabela (ex.: "Tamanho 14") continua aparecendo. A edição da matrícula não tem mais "Forma de pagamento" nem "Próxima ação" (as colunas continuam no banco).
- Importação da planilha (`helpers/studentImport.js`, com testes): lê o CSV no navegador, reconhece as colunas pelo cabeçalho e avisa quem já existe como contato (mesmo telefone e primeiro nome, ou mesmo nome e nascimento) ou já foi importado. Pagamento com "—" vira "Não se aplica"; "Ativo: Não" entra como aluno que saiu.
- Número da camisa (`students.shirt_number`, único na escola toda, inclusive com quem saiu) e goleiro (`students.goalkeeper`). Linha recebe o próximo número depois do maior da linha; goleiro usa 1, 12, 23, 34... (de 11 em 11), e esses números nunca vão para a linha. A regra fica em `helpers/shirtNumbers.js` (com testes). O número aparece na ficha, na lista de alunos, na tabela do evento (com ordem por número) e na lista copiada.
- Visão geral e menu: "Matrículas atrasadas" = alunos ativos com alguma pendência vencida (aba "Atrasadas" em Alunos).
- Na aba Atrasadas, as 5 pendências viram uma grade com uma coluna fixa para cada uma (cabeçalho no computador, nome curto embaixo da caixa no celular; `short` em `STUDENT_TASKS`): vermelha = vencida, cinza = no prazo, verde = feita, traço = não se aplica. Tocar dá baixa (com Desfazer); a feita só desmarca se foi marcada nesta visita. A ordem da aba é fixada ao carregar, e o aluno que ficou em dia continua na lista até recarregar, para nada pular debaixo do dedo.

### Portal da Família (fase 1)

- `/familia`: o responsável entra com o celular e um código de 6 dígitos no WhatsApp (Supabase Auth, phone OTP). Ninguém cria conta antes: o acesso nasce no primeiro login, e ele vê só os alunos ligados a um responsável com aquele celular (`guardians.phone`, comparado por `normalize_br_phone`). Pai e mãe entram cada um com o seu número, desde que os dois estejam na ficha.
- O código só é enviado se o número estiver em alguma ficha, e a tela diz a mesma coisa nos dois casos (não revela quem existe). Quem envia é a Edge Function `supabase/functions/family-otp-whatsapp` (Send SMS hook do Supabase → Evolution API), com os segredos só no Supabase.
- O responsável não lê nenhuma tabela: só `family_home()` (nome, categoria da última matrícula, camisa, goleiro, situação e foto) e `family_set_photo()`. Nada de saúde, documento ou financeiro.
- Telas: Início, Carteirinha, Parceiros e Perfil (barra embaixo). A entrada mostra um cartão de exemplo. O Início tem a carteirinha em cima (como o cartão no app do banco), "Mostrar carteirinha", tipos de parceiro, "Maiores descontos", "Treinos da semana" (`TrainingWeek`, dias da turma acesos) e "Para conhecer". Parceiros tem busca sem acento (`searchPartners`) e filtro por tipo. Perfil tem os alunos, como usar o desconto, WhatsApp da secretaria e Sair.
- Carteirinha (`StudentCard`): horizontal, inteira em vermelho, com tudo dentro do cartão: temporada, matrícula, foto, nome completo, categoria, modalidade, goleiro, camisa, treinos (dias e hora), local, nascimento, responsável principal, situação e "Válida até dez/AAAA". Na tela de mostrar entram também "Aluno desde" e a validade no corpo. Linha sem dado não aparece; o nome nunca é cortado no cartão pequeno. Inativa: o cartão inteiro em preto e branco (`students.status`). Treinos, local, responsável e ano de entrada vêm de `family_home()` a partir do SQL `20261231120000_portal_familia_carteirinha.sql`.
- Número de matrícula: ano de entrada (início da primeira matrícula) + camisa com 4 dígitos, ex.: 2026-0010 (`enrollmentNumber`). É único porque a camisa é única na escola toda; aluno sem camisa fica sem número.
- Sem QR: "Mostrar" abre o cartão deitado, cobrindo a tela de ponta a ponta (sem borda nem cantos arredondados, `fill` no `StudentCard`), e o rodapé dele troca a validade pela data de hoje e o relógio andando (com um brilho passando), para o parceiro ver que não é print. Fechar é o X no alto, no meio. No Android pede tela cheia e trava na horizontal (Fullscreen + `screen.orientation.lock`); no iPhone, que não permite, a tela é desenhada girada 90° e a pessoa vira o celular. O cartão é desenhado na proporção da tela, com no mínimo 480 × 248px, e ampliado por inteiro (`transform: scale`). No computador (mouse) não pede tela cheia. O fundo da página fica da cor do cartão enquanto a tela está aberta, para o iPhone não pintar de branco a faixa do entalhe. Site não consegue bloquear print (é o sistema do celular); por isso a carteirinha some quando o app sai da frente (troca de apps, outra aba) e volta com um toque, e não deixa salvar a imagem, arrastar nem selecionar o texto.
- Foto da carteirinha: a família envia (reduzida no navegador para 640px), vai para o bucket privado `student-photos/<id do aluno>/` e o caminho fica em `students.card_photo_path`. `photo_url` continua sendo o link do Drive que veio do formulário.
- Parceiros: tabela `partners`, cadastrados em Administração > Parceiros; os ativos são públicos. "Maiores descontos" só aparece com 4 ou mais parceiros.
- Responsável logado não entra no painel: `ProtectedRoute` e o login do painel ignoram sessão de celular (`isFamilySession`).
- Quem entra com um celular que não está em nenhuma ficha do CRM (ex.: o número certo só está no sistema financeiro) vê "Esse número ainda não está na ficha", com a mensagem pronta para a secretaria já com o número, e "Entrar com outro número". A correção é pôr o celular no responsável, na ficha do aluno.
- Regras em `helpers/familyPortal.js` (com testes). Na demo, as fotos são retratos desenhados (`src/demo/portraits.js`), nunca de criança real, o código aparece na tela, e o login mostra o número de uma família fictícia com dois filhos.
- Estado em produção (2026-12-30): SQL aplicado e conferido (161 responsáveis de alunos ativos podem entrar; 5 alunos ativos sem celular válido). Phone ligado no Supabase Auth com o Send SMS hook de TESTE (`family_sms_hook_teste`, não envia nada): só entram os "Test phone numbers", com código fixo e data de validade.

### Tarefas da equipe

- `staff_tasks`: tarefas do dia a dia da equipe, sem ligação com contato ou aluno. Quadro A fazer / Fazendo / Feito (`status` todo / doing / done). A fazer vem separada por prazo (Atrasadas, Hoje, Próximos 7 dias, Mais adiante, Sem prazo; `taskGroups` em `helpers/taskBoard.js`, com testes). Feito mostra as 5 mais recentes dos últimos 14 dias (`DONE_VISIBLE_DAYS`), com "Ver todas". No computador arrasta entre colunas (só com mouse); no celular, uma coluna por aba.
- Criar rápido: escrever e Enter, com prazo Hoje, Amanhã ou Sem prazo; a tarefa fica com quem criou. Responsável, outra data, área, repetição e observação ficam em "Com detalhes" ou ao clicar na tarefa. "Em andamento" é uma caixa na edição.
- Concluir é o círculo da linha, com "Desfazer" no aviso; clicar no círculo de uma concluída reabre.
- Responsável escolhido entre a equipe pela RPC `staff_members()` (nome em `staff_users.name`; sem nome, a parte do e-mail antes do @).
- Repetir (diária, dias úteis, semanal, mensal). Dias úteis (`weekdays`) vai para o próximo dia de segunda a sexta; precisa do SQL `20261126120000_tarefas_dias_uteis.sql` aplicado (checagem da coluna e `staff_task_next_due`). Ao concluir, o gatilho `staff_tasks_before_update` cria a próxima com o prazo seguinte, uma vez só (`next_created`). Reabrir e concluir de novo não duplica. A conta do prazo é igual em `staff_task_next_due` (banco) e `nextDueDate` (`helpers/taskBoard.js`, com testes).
- Excluir pede confirmação.
- Visão geral: "Tarefas atrasadas" (vermelho, `?prazo=atrasadas`) e "Tarefas para hoje" (amarelo, `?prazo=hoje`). O menu mostra só as atrasadas.

### Meu quadro

- `staff_board_cards`: quadro pessoal, no modelo do "Meu Quadro" do ERP Bioinfood. Cada pessoa da equipe só lê e muda os próprios cards (RLS com `owner_id = auth.uid()` e `is_staff()`). É separado de `staff_tasks`: não aparece para os outros, não conta na Visão geral nem no menu.
- Quatro colunas (`constants/myBoard.js`), prioridade na faixa lateral, prazo, descrição e checklist (jsonb). O número (#1, #2...) vem do banco (`staff_board_counters`), não muda e não é reaproveitado.
- "Adicionar tarefa feita" cria direto em Concluído, com a data em que foi feita (`done_on`, vale data passada). Concluído é ordenado pela data e separado por semana; mostra 10, com "Ver todas". Reabrir limpa a data.
- No computador arrasta entre colunas e para mudar a ordem (`position`); no celular, uma coluna por aba, e a coluna muda ao abrir a tarefa. O botão de copiar leva a coluna em texto.
- Regras em `helpers/myBoard.js` (com testes). A faixa de prioridade é a exceção à regra da faixa só para urgência.

### Migração planejada do funil (não aplicada)

- 7 etapas: `new_contact`, `trial_scheduled`, `trial_done`, `follow_up`, `waiting_list`, `enrolled`, `lost`. O status da aula passa a existir só em `experimental_sessions`.
- Decisões D1–D11 já tomadas; D2 e D3 continuam abertas.
- Só começa quando "Presenças sem baixa" estiver em zero.
- Ao migrar, `public_register` precisa passar a gravar `trial_scheduled`.

## Regras de trabalho

- **O Supabase é produção, com dados reais de menores.** Nunca rodar migrations, alterar policies ou dados, nem executar consultas por conta própria.
  - Todo SQL é preparado no scratchpad, explicado, revisado e aprovado pelo usuário.
  - O próprio usuário executa no SQL Editor.
  - Consultas devem ser só leitura e sem dados pessoais.
  - "Success" no SQL Editor não prova nada: sempre conferir com uma consulta de verificação.
- Não usar `supabase db push` nem `supabase db query --linked`.
- Git: um branch por mudança, PR no GitHub e merge só com aprovação explícita do usuário.
- Commits: usar a skill `commit-semantico` (Conventional Commits em português, aprovação antes do commit).
- No Chrome, só olhar o layout, numa aba própria, sem copiar dados pessoais.
- Interface em português do Brasil.
- Vocabulário da escola, não de vendas: "família", "interessado", "contato", "acompanhamento", "matrícula". Nunca "lead", "oportunidade", "funil", "comercial" ou "conversão" na tela (nos nomes internos do código pode). Fechar um contato é sempre "Encerrar": item do menu, título da janela e botão.

## Padrão visual do painel

- Tokens no `tailwind.config.js`:
  - `ink #1C1F24`, `muted #5B616B`, `line #E3E6EA`, `canvas #F6F7F8`;
  - `alert` (vermelho), `attention` (amarelo), `ok` (verde `#17713E`, AA também sobre `ok-soft`), `whatsapp #1F9D55`.
- Vermelho Inter só na ação principal da tela. Seleção usa `ink`.
- Exceção: no computador, o login tem o painel da marca em vermelho, com o logo branco, e ali o botão Entrar fica em tinta (`lg:bg-ink`) para não competir com o painel. No celular não há painel, e o botão volta ao vermelho. Para pôr uma foto no painel da marca, preencher `BRAND_PHOTO` em `Login.jsx` (de treino visto de longe ou de costas, sem rosto de criança reconhecível sem autorização).
- Logos no painel: `logo-recorte-vermelho.svg` e `logo-recorte-branco.svg`, já recortados (sem margem) e com o texto em contorno. Usar com `w-*` + `h-auto`, sem `object-cover`. Os arquivos quadrados antigos (`logo-vermelho.png`, `logo.svg`) ficam só nas telas públicas.
- Favicon: `public/favicon.svg` é só o escudo, recortado de `logo-recorte-vermelho.svg` pelo `viewBox` (sem o texto, que some em 16–32px). Há também `favicon-32.png` e `apple-touch-icon.png` (180px, fundo branco), ligados no `index.html`.
- Em telas de toque, todo campo (`input`, `select`, `textarea`) com `text-sm` ou `text-xs` sobe para 16px por uma regra em `src/index.css`; abaixo disso o iPhone dá zoom ao tocar. Não é preciso tratar campo por campo; no computador continua 14px.
- Urgência é indicada por uma faixa lateral de 3px (`urgencyRail`), em vermelho ou amarelo, **só onde há algo a fazer hoje** (atrasado, a confirmar, possível duplicado). Estado que não pede ação ("parado", tempo na lista de interesse) vai em texto cinza, sem faixa.
- Menu lateral recolhível no computador (botão ao lado do logo): fica só com os ícones (64px), o contador vira um ponto colorido no ícone e o nome aparece ao passar o mouse. A escolha fica no `localStorage` (`admin-sidebar-collapsed`). No celular a gaveta abre sempre inteira.
- O menu só mostra contadores vermelhos ou amarelos. Na Visão geral, o número grande é só para o que a captação faz hoje (presenças sem baixa, retornos, aulas para confirmar, resultado da aula). Matrícula, fichas e tarefas ficam na seção "Escola", abaixo da agenda, em lista compacta. Os números informativos (lista de interesse com vaga, triagem) ficam numa linha discreta.
- Em Alunos, faixa e texto vermelhos só na aba Atrasadas; em Ativos o atraso aparece em texto, sem faixa. A pendência diz o que falta ("Atrasado: falta contrato e uniforme", de `missingTasksText`), não o nome do passo. Alunos tem páginas de 20, como Contatos.
- No celular, nome de criança nunca é cortado (`break-words`, `sm:truncate`): duas crianças com o mesmo primeiro nome na mesma aula são comuns.
- Teko só no título da página (`h1`); títulos de painel e de seção em Inter `text-lg font-semibold`.
- Alunos no menu pode ter dois contadores: vermelho (matrículas atrasadas) e amarelo (fichas da família para conferir). O botão "Fichas da família" em Alunos repete o número. No celular, o botão do menu ganha um ponto (vermelho ou amarelo) quando algum item tem contador.
- Queda em relação ao mês anterior aparece em cinza, não em vermelho.
- Títulos em Teko, em formato de frase. Números com `tabular-nums`.
- Sem rótulos em CAIXA ALTA e sem separadores "·".
- Bordas arredondadas de 8px nos controles e 12px nos painéis. Sem sombra nos cards.
- Sem botão "Atualizar": as telas recarregam ao voltar para a aba (`visibilitychange`).
- `SectionTitle` recebe `title`, `summary` e `actions`.
- Janelas: sempre `Dialog` de `src/admin/ui`. O título diz a ação ("Agendar experimental") e a descrição diz de quem. A janela fecha com Esc, prende o foco, devolve o foco ao fechar e não fecha enquanto salva (`busy`). No celular abre de baixo, como uma folha. Botões com `DialogActions` + `Button`, nunca botões feitos à mão.
- Telas de toque: a variante `touch:` do Tailwind (`(hover: none) and (pointer: coarse)`) deixa botões, abas e ícones de WhatsApp com 44px no celular e no tablet, sem mudar o computador. Use `touch:h-11` em alvos pequenos novos.
- Campos de formulário: `inputClass`. Seleção (chips, cartões de opção) em tinta, nunca em vermelho, com `aria-pressed`.
- Avisos: `toast(mensagem, { type, action })` de `common/Toaster`. Sucesso usa `role="status"`; com `action` (ex.: "Desfazer") o aviso fica 10 s e para enquanto o mouse está em cima.
- Desfazer: depois de Confirmar/Veio/Faltou (também no "Confirmar as N" do dia em Experimentais, que aparece com 2 ou mais aulas a confirmar), depois de arquivar (um ou em lote), dos atalhos de retorno e da baixa de pendência em Alunos. Encerrar e Mover para lista em lote não têm desfazer exato, então pedem confirmação com a quantidade ("Encerrar 23 contatos?").
- Erros na tela: `errorMessage(err, "texto de reserva")` de `helpers/errorMessage.js`. Mensagens nossas (em português) aparecem; erros técnicos do Supabase viram o texto de reserva.
- Estado das listas na URL: Contatos guarda `aba`, `busca`, `categoria`, `origem`, `parados` e `pagina`; Experimentais e Retornos guardam `filtro`; Alunos guarda `aba`, `busca` e `categoria`; o evento guarda `rodada`, `busca`, `categoria`, `situacao`, `ordem` e `saiu`. A busca de Alunos, de Números de camisa e do evento também acha pelo número da camisa. Cada card da Visão geral abre uma aba com exatamente o número que mostra (ex.: "Retornos atrasados" → `?filtro=overdue`, "Aulas para confirmar" → aba "A confirmar", mesma regra de 48h via `CONFIRM_DAYS`). Ao voltar de um contato, a lista reabre no mesmo lugar.
- Cadastros (Administração): `CrudPage`, `CrudTable` (rola para o lado no celular), `CrudModal`, `ConfirmDialog` (o botão repete o verbo do título). Situação é texto colorido, sem pílula. As ações de cada linha são `Button` `quiet` `sm`.

## Landing

- O PR #21 (branch `redesign/landing-confianca`, worktree `../inter-club-lp`) está pronto, mas espera fotos e vídeo reais.
- Público: pais de crianças de 8 a 11 anos (Sub-09 e Sub-11). Diferenciais: metodologia Celeiro de Ases e seguro atleta.
- Restrições:
  - não citar nomes de professores;
  - não mostrar preços (só pelo WhatsApp);
  - não inventar números nem depoimentos.

## Pendências

- Pós-matrícula: aplicar `20261030120000_pos_matricula.sql` no SQL Editor (verificação e reversão no scratchpad), publicar e importar a planilha.
- Pós-matrícula, próximas fases: envio ao Sogni (depende das respostas do fornecedor). Saúde só para a coordenação: aplicar `20261107120000_saude_coordenacao.sql` com os e-mails certos.
- Tarefas: aplicar `20261126120000_tarefas_dias_uteis.sql` antes de publicar a opção "Dias úteis".
- Meu quadro: aplicar `20261231130000_meu_quadro.sql` antes do merge; sem ele a tela mostra erro ao carregar.
- Pesquisa dos pais 2026: SQL aplicado e conferido em 2026-12-18. Fecha em 23/12; para a de 2027, trocar `SURVEY_SEASON` e `SURVEY_CLOSES_AT` em `constants/parentSurvey.js`. O encerramento é só na tela: o banco ainda aceita envio direto pela função.
- Portal da Família: aplicar `20261231120000_portal_familia_carteirinha.sql` (só troca `family_home()`; sem ele a carteirinha aparece sem turma, local, matrícula e responsável); cadastrar os parceiros; corrigir os 5 alunos ativos sem celular válido e conferir os celulares com o Sogni; trocar o hook de teste pela Edge Function `family-otp-whatsapp` (deploy, segredos da Evolution, número próprio para códigos) e apagar `family_sms_hook_teste`.
- Migração do funil (ver acima).
- Limpeza técnica:
  - remover da Vercel as variáveis antigas da integração de WhatsApp;
  - SQL para remover os contatos de TESTE.

## Histórico

- 2026-10-16: removida a integração de WhatsApp/Evolution (mantidos os links wa.me). RLS fechado (etapas 2A, 2B e 2C).
- 2026-10-19: formulário público revisado (acessibilidade e validação, PR #20). Painel redesenhado (PRs #22–#26). Aviso de duplicado não marca mais irmãos (#27).
- 2026-10-22: horários das turmas sem os segundos (#28). Criado este CLAUDE.md (#29). Crítica Impeccable do painel: 26/40. Item 1: janela única (`Dialog`) em todas as janelas e Administração no padrão novo; a tela Modalidades, que quebrava ao abrir, foi refeita; o botão de salvar da qualificação, que estava invisível, foi corrigido (#30). Item 2: Desfazer na presença e no arquivamento, confirmação com quantidade nas ações em lote, erros sem texto técnico. Turmas inativas saem da lista principal e ficam na aba Inativas; turmas não são excluídas, para não perder o histórico das experimentais (#31). Lista de turmas sem a coluna Modalidade, e a unidade só aparece quando houver mais de uma (#32). Item 3, menos amarelo: sem faixa em "parado" e na lista de interesse, menu só com contadores de ação, informativos da Visão geral em linha discreta, nota dos Relatórios neutra, contraste do texto de exemplo dos campos e do zero nos dias de Experimentais (#33).
- 2026-10-23: Contatos com 20 por página (antes 30), troca de página também no topo ("1–20 de 119") e a tela volta ao começo da lista ao trocar (#34). Item 4: nomes de status e motivos de encerramento unificados (três telas gravavam códigos diferentes), coluna "Categoria" em Contatos, estado das listas na URL, sem "·", sem "Comparecimento 0%" em semana sem aulas, código morto removido (StatCard, Categories.jsx, SchedulesPage, sombras do Tailwind) (#35, #36). Tela de Administração em duas colunas no computador, com os itens "em breve" numa célula só e descrições mais claras.
- 2026-10-24: limpeza: removidos a pasta `server/` (backend antigo da Evolution API), `chat_files.txt`, `contexto_inbox.txt` e as fontes sem uso (Bebas Neue, Manrope). README reescrito e pacote renomeado para `crm-inter-viamao`. Telas carregadas sob demanda (`React.lazy` em `App.jsx`, `Suspense` no `Layout`): o formulário público baixa 558 kB em vez de 980 kB e não leva mais o código do painel. Login refeito: painel da marca em vermelho com o logo no computador, logo em cima no celular, título em Teko, campos no padrão do painel, mostrar senha, erro que distingue senha errada de falha de conexão, e quem já está logado vai direto ao painel. Depois de um deploy, quem estava com o site aberto não vê mais a tela quebrar ao trocar de página: a página recarrega uma vez e pega a versão nova (`lazyPage`). Crítica Impeccable do login: 25/40. Contexto do produto em `PRODUCT.md`. Login no celular refeito: logo recortado e centralizado, "Painel da equipe" no topo, botão vermelho, campos de 16px sem zoom, teclado com "Próximo" e "Ir", sem foco automático, "Esqueceu a senha? Fale com a coordenação." Entrar mostra carregamento com a marca e já baixa o painel antes; erro ligado aos campos. Logos recortados no menu e na barra do topo; Inter carregada só pelo `@fontsource`. Em telas de toque, todos os campos do site e do painel passam a ter 16px, sem o zoom do iPhone.
- 2026-10-27: modo demonstração para o portfólio (`VITE_DEMO=1`), com cliente falso do Supabase e dados fictícios. Na demo, a raiz abre o painel e o cartão do link descreve o CRM.
- 2026-10-27: menu lateral recolhível no computador. Segunda crítica Impeccable: 27/40.
- 2026-10-27: imagem do cartão do link da demo (`og:image`).
- 2026-10-27: README de portfólio (problema, funcionalidades, decisões técnicas, como rodar a demo) com prints da demo em `docs/screenshots/`.
- 2026-10-27: item 5, celular: botões e abas com 44px em telas de toque, "Próxima ação" no topo da página do contato abaixo do xl e ações da triagem numa linha própria no celular. Stack do README descrita por camada, com PostgreSQL em destaque.
- 2026-10-27: números da Visão geral batem com a lista que abrem (retornos atrasados, aba "A confirmar" em Experimentais, Retornos com filtro na URL); faixa de urgência corrigida em "Retornos para fazer" (`divide-y` pintava de cinza); verde `ok` escurecido para contraste AA; placeholder da busca da Lista de interesse; título h2 nos Relatórios.
- 2026-10-27: vocabulário da escola em todo o painel ("É interessado" no lugar de "É lead", "Encerrar" no menu, título e botão, Relatórios sem "funil comercial"); "É interessado" da triagem passa a ser botão secundário.
- 2026-10-28: lista do professor (`/aula/:token`) refeita no padrão do painel: logo recortado, data e local no topo com progresso ("1 de 3 marcadas"), crianças agrupadas por horário, Veio/Faltou de 48px (Veio verde, Faltou tinta), recado da coordenação sem emoji, avaliação com "Avaliação salva" e erros em português. A demo passou a devolver os mesmos campos de `coach_session_list`.
- 2026-10-29: favicon com o escudo da escola (SVG, PNG 32px e ícone da tela inicial do iPhone).
- 2026-10-30: pós-matrícula no painel: telas Alunos (pendências da matrícula, responsáveis, dados, saúde só ao abrir, saída) e Eventos (Taça Gaúcha com tabela aluno x rodada), importação da planilha de matrículas com aviso de quem já passou pelo CRM, card "Matrículas atrasadas" na Visão geral. Matricular um contato cria a ficha do aluno. SQL aplicado e planilha importada.
- 2026-10-30: tela do evento com a rodada atual em destaque, busca, filtros, ordem e "Copiar lista" da rodada para o WhatsApp. A 1ª mensalidade deixa de aparecer como pendência (é paga direto no Sogni).
- 2026-10-30: quem saiu da escola fica escondido nos eventos e não conta em "vão jogar" nem nas cobranças.
- 2026-10-31: número da camisa e goleiro na ficha do aluno, com a tela "Números de camisa" para preencher todos e a sugestão do próximo número (linha em ordem, goleiro de 11 em 11). SQL aplicado e numeração atual (88 alunos) gravada a partir da lista da escola.
- 2026-11-02: ficha de matrícula pela família por link individual (fase 3): link de 7 dias e uso único enviado pelo WhatsApp a partir da ficha do aluno, formulário com as perguntas do Google Forms em 4 etapas, saúde obrigatória, autorização de uso dos dados (inclusive saúde) registrada com texto, versão e data. SQL aplicado e conferido.
- 2026-11-03: fichas da família na Visão geral (para conferir, link vencido, aguardando) e na tela Fichas da família, com "Marcar como conferida" na ficha do aluno. SQL aplicado e conferido.
- 2026-11-03: tarefas da equipe (`/admin/tarefas`): quadro A fazer / Fazendo / Feito com responsável, prazo, área e repetição, item "Tarefas" no menu com as atrasadas e cartões na Visão geral. SQL `20261104120000_tarefas_equipe.sql`.
- 2026-11-03: tabela de medidas do uniforme no formulário da família (tamanhos 4 a GG, lista com largura × altura e "Ver tabela de medidas") e lista de tamanhos na edição da matrícula, que perdeu "Forma de pagamento" e "Próxima ação". Fichas para conferir com contador amarelo em Alunos no menu e no botão "Fichas da família", e ponto no botão do menu no celular. Sem SQL.
- 2026-11-05: demo sem a marca do Inter (`VITE_BRAND=exemplo`), para apresentar o CRM a outras escolas. A marca do Inter continua igual no site e na demo do LinkedIn (index.html da demo conferido igual ao de antes).
- 2026-11-05: lista do professor (`/aula/:token`) passa a mostrar o nome completo da criança (antes "Miguel E."). Na demo já vale; em produção depende do SQL que muda o `child_label` de `coach_session_list` (o corpo da função não está no repositório).
- 2026-11-07: `Experimentals.jsx` dividido (de 3.381 para cerca de 1.180 linhas): cartão, ações, janelas e campos foram para `admin/components/experimentals/`, e datas e texto da lista do professor para `helpers/experimentalDates.js` e `helpers/coachListText.js`. Só mudança de lugar, sem mudar o comportamento.
- 2026-11-07: CI no GitHub (lint, testes e build em todo PR e na `main`) e ESLint mínimo no projeto (`npm run lint`).
- 2026-11-07: terceira crítica Impeccable do painel inteiro: 27/40 (`.impeccable/critique/`). Correções: nomes inteiros no celular (Experimentais e agenda, com as ações numa linha própria), Visão geral com só a captação no topo e a seção "Escola" embaixo, Alunos com vermelho só em Atrasadas, texto "falta ..." e páginas de 20, evento no celular em cartões com filtros recolhidos, local de Experimentais numa lista, "Reagendar" no botão e na janela, caixas de tentativa anterior neutras, títulos dos painéis da ficha em Inter, métrica repetida dos Relatórios renomeada e texto do login atualizado.
- 2026-11-07: cabeçalhos de segurança na Vercel (CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy), react-router 7.18.1 sem o alerta do `npm audit` e `.env.*` no `.gitignore`. Uma imagem ou serviço externo novo precisa entrar na CSP do `vercel.json`.
- 2026-11-07: saúde só para quem a coordenação liberar (`staff_users.can_view_health`, RLS separado por leitura e gravação, `my_staff_access()` para o painel esconder o botão). Sem o SQL aplicado, nada muda.
- 2026-11-10: reagendamento de experimental. A falta já remarcada mostra "Remarcada para dd/mm às hh:mm" e não oferece mais Reagendar, Programar retorno nem Encerrar (antes parecia pendente, e remarcar de novo deixava a criança duas vezes no mesmo dia). Experimentais canceladas (só existem por remarcação) saem da agenda e ficam no histórico do contato. Reagendar cancela todas as aulas ativas da criança, não só a mais recente. Programar retorno é recusado quando já há experimental marcada, o que tirava a família de Retornos.
- 2026-11-10: Retornos ganham "Reagendar experimental" (ou "Agendar", se a criança nunca fez aula) no menu Registrar: a família volta para a agenda e sai de Retornos. Ao marcar "Faltou", abre "Qual o próximo passo?" (reagendar, programar retorno, encerrar ou decidir depois). A falta já remarcada não mostra mais a mensagem pronta "Remarcar (faltou)".
- 2026-11-10: Jornada das famílias (`/admin/jornada`, "Jornada" no menu): quadro com Novo contato, Aula marcada, Fez a aula, Faltou, Em retorno, Lista de interesse, Matriculado e Encerrado (esses dois só dos últimos 30 dias), montado dos status atuais, sem mudar o banco. Faixa amarela só quando há algo a fazer (marcar ou confirmar a aula, resultado, falta sem decisão, retorno vencido). Não tem arrastar: o cartão abre o contato, onde ficam as ações.
- 2026-11-10: linha do tempo na página do contato (`helpers/contactTimeline.js`): primeiro contato, experimentais marcadas, veio/faltou, entrada em Retornos e na lista de interesse, matrícula, encerramento e as linhas datadas das observações internas, com o próximo passo em cima. Montada do que já está salvo (não há tabela de eventos); o encerramento usa a última atualização do contato.
- 2026-11-10: filtro de local dos Relatórios passa a usar o local da experimental mais recente (horário → turma → local) quando o contato não tem `location_id` (`helpers/reportLocation.js`). Sai das pendências.
- 2026-11-10: contato aberto pela Jornada volta para a Jornada (e não para Contatos), com a busca e a categoria mantidas na URL (`busca`, `categoria`). A página do contato aceita `state.back` ({ to, label }) para isso.
- 2026-11-17: revisão visual do painel com prints de antes e depois. Demo: os dados iniciais são gravados na hora, e a ficha do aluno e o evento não quebram mais ao recarregar ou abrir por link. Cabeçalho de Contatos alinhado às colunas, colunas de Experimentais fixas qualquer que seja o botão, nome inteiro em Retornos no celular (ações numa linha própria), cartões da Visão geral com o número em cima, Jornada com a ação em amarelo e o tempo parado em cinza, e data das pendências da matrícula embaixo do nome no celular.
- 2026-11-17: Tarefas viram lista por prazo no lugar do quadro de três colunas: criação rápida com Enter (prazo Hoje, Amanhã ou Sem prazo), concluir num toque com Desfazer, "Em andamento" marcado na edição e concluídas recolhidas. Sem arrastar e sem SQL.
- 2026-11-17: menos cliques: atalhos "Tentar de novo" em Retornos (2 dias, 3 dias, 1 semana, com Desfazer), "Confirmar as N" por dia em Experimentais, motivo de encerramento em botões nas três janelas de Encerrar (sem motivo pré-marcado) e baixa das pendências direto na aba Atrasadas de Alunos. Sem SQL.
- 2026-11-24: pendências da aba Atrasadas em grade de colunas fixas (Sogni, Comunidade, Contrato, Taxa, Uniforme) no lugar dos botões que quebravam linha. Sem SQL.
- 2026-11-25: "Copiar dados" na ficha do aluno, para passar ao Sogni (copiar campo a campo, sem abrir Editar, e dar baixa na pendência no mesmo lugar). Novo contato sem as caixas amarela e vermelha: categoria numa linha embaixo da data e o que falta em texto cinza no rodapé. Sem SQL.
- 2026-11-26: repetição "Dias úteis" nas Tarefas (segunda a sexta), para a rotina diária da secretaria sem cair no fim de semana. SQL `20261126120000_tarefas_dias_uteis.sql`.
- 2026-11-26: Tarefas voltam a ser quadro (A fazer / Fazendo / Feito), mantendo a criação rápida, o concluir num toque e a coluna A fazer separada por prazo. Feito mostra as 5 mais recentes. Sem SQL.
- 2026-12-18: pesquisa anônima dos pais (`/pesquisa`): nota de 1 a 5 (única obrigatória), avaliação de cinco partes da escola, três respostas abertas, se continua no ano seguinte e categoria opcional. Anônima por padrão: no fim, quem quiser deixa nome e WhatsApp para a escola falar com ela (aviso claro na tela de que a resposta deixa de ser anônima; nunca gravar dado que identifique sem essa escolha). Sem ligação com contatos; o banco guarda só o dia, sem hora. O público grava só pela função `public_survey_submit`; a equipe lê e apaga. O ano fica em `constants/parentSurvey.js`. SQL `20261218120000_pesquisa_pais.sql`.
- 2026-12-18: tela "Pesquisa dos pais" no painel (`/admin/pesquisa`, item no menu): nota média e por nota, cada parte da escola (a com mais "melhorar" primeiro), quem continua no ano seguinte, comentários com filtro por pergunta, categoria e busca sem acento, aba "Pediram contato" com WhatsApp, e apagar resposta (teste ou repetida) com confirmação. A pesquisa pública mostra "encerrada" depois de `SURVEY_CLOSES_AT`. A demo tem 18 respostas fictícias. Sem SQL.
- 2026-12-30: Portal da Família, fase 1 (`/familia`): login do responsável pelo celular com código no WhatsApp, carteirinha de cada filho (vermelha ativa, preto e branco inativa, foto enviada pela família, tela cheia com data e relógio ao vivo) e parceiros com desconto (início no estilo "onde gastar", tipos, maiores descontos, folha com mapa, WhatsApp e Instagram). Parceiros cadastrados em Administração. Responsável logado não entra no painel (o login do painel entrava em loop). SQL `20261230120000_portal_familia.sql` e Edge Function `family-otp-whatsapp`, não aplicados.
- 2026-12-30: Portal da Família em produção para teste: SQL aplicado e conferido, login por celular ligado com hook de teste (só números de teste entram). Quem entra com um número fora das fichas vê como pedir à secretaria para pôr o número na ficha.
- 2026-12-31: `/login` leva ao login do painel (antes abria uma página em branco). Sem SQL.
- 2026-12-31: carteirinha completa (turma, local, nascimento, matrícula = ano de entrada + camisa, responsável, validade), no visual de documento; some quando o app sai da frente e não deixa salvar a imagem. SQL `20261231120000_portal_familia_carteirinha.sql`.
- 2026-12-30: Portal da Família mais visual: treinos, local, nascimento e responsável dentro da carteirinha, entrada com cartão de exemplo, Início com a carteirinha em cima e a semana de treinos, busca em Parceiros e aba Perfil (alunos, como usar, secretaria e sair). Sem SQL novo.
- 2026-12-31: Meu quadro (`/admin/tarefas/meu-quadro`): quadro pessoal com Backlog, A fazer, Em andamento e Concluído, checklist, prioridade e registro de tarefas já feitas com a data. SQL `20261231130000_meu_quadro.sql`.
