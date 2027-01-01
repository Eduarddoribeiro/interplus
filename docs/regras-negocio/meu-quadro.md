# Meu quadro

Quadro pessoal de cada pessoa da equipe (`/admin/tarefas/meu-quadro`).

**Código:** `src/admin/pages/MyBoard.jsx`, `src/services/myBoard.js`, `src/helpers/myBoard.js`, `src/constants/myBoard.js`

## Regras

- `staff_board_cards`: quadro pessoal, no modelo do "Meu Quadro" do ERP Bioinfood. Cada pessoa da equipe só lê e muda os próprios cards (RLS com `owner_id = auth.uid()` e `is_staff()`). É separado de `staff_tasks`: não aparece para os outros, não conta na Visão geral nem no menu.
- Quatro colunas (`constants/myBoard.js`), prioridade na faixa lateral, prazo, descrição e checklist (jsonb). O número (#1, #2...) vem do banco (`staff_board_counters`), não muda e não é reaproveitado.
- "Adicionar tarefa feita" cria direto em Concluído, com a data em que foi feita (`done_on`, vale data passada). Concluído é ordenado pela data e separado por semana; mostra 10, com "Ver todas". Reabrir limpa a data.
- No computador arrasta entre colunas e para mudar a ordem (`position`); no celular, uma coluna por aba, e a coluna muda ao abrir a tarefa. O botão de copiar leva a coluna em texto.
- **Esteira:** card com a marca "Programação do CRM" (`is_dev`) em Em andamento entra na fila do Claude (`/esteira`). A marca só aparece para quem ligou a esteira.
- Situação (`dev_status`): sem valor = na fila, `working`, `question`, `ready`. Voltar para Backlog ou A fazer zera e recomeça; mudar o texto de um card com dúvida o devolve à fila. A regra é igual em `nextDevStatus` e no gatilho `staff_board_cards_dev`.
- **Arte e marketing:** card com título "Arte:", "Marketing:", "Post:", "Story:" ou "Reels:" em Em andamento entra na fila do `/conteudo` (`scripts/conteudo/fila.mjs`, com testes). A última linha da descrição diz de quem é a vez: começou com "Claude:", espera o dono; texto novo embaixo devolve à fila. Não usa `dev_status` nem precisa de SQL novo.
- A chave (`staff_board_keys`, só o hash) dá acesso a `esteira_fila` e `esteira_situacao`: ler os cards marcados e em andamento do dono e gravar a situação.
- **Quadro inteiro** (`full_board`): permissão à parte, desligada ao criar ou trocar a chave. Só com ela o MCP (`docs/operacao/mcp.md`) usa `quadro_listar` e `quadro_salvar`. Não apaga card e nunca alcança outra tabela.
- Regras em `helpers/myBoard.js` (com testes). A faixa de prioridade é a exceção à regra da faixa só para urgência.
