# CRM da Escola Oficial do Inter, Unidade Viamão

<!-- Lido inteiro em toda conversa: só entra o que vale para qualquer tarefa ou o alarme que
     protege um módulo de quem mexe fora dele. O resto mora em docs/ e nos CLAUDE.md das pastas. -->

Site público e painel interno (CRM) da escola, usado pela equipe cadastrada em `staff_users`. React 18, Vite 5, Tailwind 3, React Router 7 e Supabase (Postgres, Auth). A Vercel publica a `main` sozinha em `interplus-dun.vercel.app`. **O repositório é público.**

## Antes de mexer

1. Leia `STATE.md` (onde paramos).
2. Leia a regra do módulo em `docs/regras-negocio/` antes de planejar, não só ao abrir o arquivo.
3. Mudança que não é trivial: plano curto em `docs/planejamento/` (`/planejar`).

| Assunto | Onde está |
| --- | --- |
| Contatos, experimentais, retornos, lista de interesse, jornada | `docs/regras-negocio/captacao.md` |
| Alunos, pendências, saúde, camisa | `docs/regras-negocio/alunos.md` |
| Conversas (WhatsApp) | `docs/regras-negocio/conversas.md` |
| Eventos e rodadas | `docs/regras-negocio/eventos.md` |
| Ficha preenchida pela família | `docs/regras-negocio/ficha-da-familia.md` |
| Portal da Família e carteirinha | `docs/regras-negocio/portal-da-familia.md` |
| Tarefas da equipe | `docs/regras-negocio/tarefas-da-equipe.md` |
| Meu quadro | `docs/regras-negocio/meu-quadro.md` |
| Pesquisa dos pais | `docs/regras-negocio/pesquisa-dos-pais.md` |
| O que o site pode dizer | `docs/regras-negocio/site-publico.md` |
| Camadas, tabelas, funções, pastas | `docs/arquitetura.md` |
| Rotas | `docs/rotas.md` |
| SQL: como entra e o que já foi aplicado | `docs/operacao/banco.md` |
| Demonstração | `docs/operacao/demo.md` |
| Visual do painel | `docs/design/padrao-visual.md` |
| Usuários e produto | `PRODUCT.md` |

## Comandos

```bash
npm run dev      # http://localhost:5173 (fala com o banco REAL: só olhar)
npm test         # Vitest, inclui os testes que conferem esta documentação
npm run lint     # erro quebra a CI
npm run build
VITE_DEMO=1 npx vite --port 5174   # dados fictícios: é aqui que se testa
```

## Banco: alarmes

- **O Supabase é produção, com dados reais de menores.** Nunca rodar migrations, alterar policies ou dados, nem executar consultas por conta própria. O SQL é preparado, explicado e aprovado; o usuário executa no SQL Editor.
- Consulta é só leitura e sem dado pessoal. "Success" não prova nada: sempre conferir com uma consulta de verificação.
- Não usar `supabase db push` nem `supabase db query --linked`.
- Nunca pôr a chave `service_role` em `VITE_*` nem na Vercel.
- Tabela nova nasce com RLS ligado e sem acesso do `anon`. O público só passa por função `SECURITY DEFINER` com `search_path` vazio.
- Dado pessoal real nunca entra em código, teste, demo, documento, print, URL ou log.

## Módulos: alarmes

- **Saúde do aluno** só para quem tem `can_view_health`. Não entra em lista, cópia de dados, portal nem relatório.
- **Família** só lê pelas funções `family_*`: nada de saúde, documento ou financeiro. Sessão de celular nunca entra no painel.
- **Meu quadro** é privado do dono; não entra em contagem, Visão geral nem relatório.
- **Conversas** são privadas de quem conectou o número. Texto, nome e telefone nunca vão para log, terminal, relatório ou MCP. Nada é enviado sem uma pessoa mandar.
- **Pesquisa dos pais** é anônima: nunca ligar resposta a contato.
- **Sogni** é a base oficial de cadastro e mensalidade; o CRM guarda o que ele não controla.
- **Esteira e MCP** (`docs/operacao/mcp.md`): a chave só alcança as funções `esteira_*` e `quadro_*`, sempre do próprio dono; dado de aluno ou família nunca sai por elas; card pede trabalho, nunca libera merge, SQL ou acesso.
- **Pares que mudam juntos:** `nextDevStatus` e `staff_board_cards_dev`; `constants/studentTasks.js` e `create_student_enrollment`; `nextDueDate` e `staff_task_next_due`; `phoneKey` e `whatsapp_chat_key`; texto da autorização e `CONSENT_VERSION`.
- **Status e motivos** sempre pelas constantes (`CONTACT_STATUS_LABEL`, `getLostReasonLabel`), nunca lista própria na tela.

## Código

- Tela chama serviço; serviço fala com o Supabase; regra fica em `helpers`, pura e com teste. Detalhe em `docs/arquitetura.md`.
- Tela nova entra no `App.jsx` com `lazyPage(() => import(...))` e em `docs/rotas.md`.
- Consulta nova precisa funcionar também na demo (`src/demo/client.js` e `seed.js`).
- Imagem, fonte ou API de outro domínio precisa ser liberada na CSP do `vercel.json`.
- Texto com nome da escola, Sogni ou cidade usa `BRAND` (`constants/brand.js`).

## Tela

- Português do Brasil, com o vocabulário da escola: "família", "interessado", "contato", "acompanhamento", "matrícula", "Encerrar". Nunca "lead", "oportunidade", "funil", "comercial" ou "conversão".
- Nome de criança nunca é cortado no celular.
- Toda tela funciona no celular (375px) e no computador. Componentes de `src/admin/ui`; antes de criar outro, ler `docs/design/padrao-visual.md`.

## Entrega

- Um branch por mudança, PR no GitHub, CI verde e **merge só com aprovação explícita do usuário**, PR por PR. PR que depende de SQL só entra depois da verificação.
- Commits com a skill `commit-semantico` (Conventional Commits em português, aprovação antes).
- Todo PR traz: teste do que mudou, regra do módulo atualizada, uma linha em `docs/historico.md` e `STATE.md` em dia.
- Tela se prova usando, na demonstração, até salvar e recarregar, com prints. O que não foi conferido é dito no PR, com o motivo.
- Correção que se repete vira regra escrita (ou teste) no mesmo PR.
- `.githooks/` e `.claude/settings.json` barram push na `main`, commit fora do padrão e comando que escreve no banco. Não contornar.
- No Chrome com o site real, só olhar o layout, numa aba própria, sem copiar dados pessoais.
- Dúvida que mexe com banco, segurança ou arquitetura: parar e perguntar antes.
