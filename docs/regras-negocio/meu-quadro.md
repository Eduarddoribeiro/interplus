# Meu quadro

Quadro pessoal de cada pessoa da equipe (`/admin/tarefas/meu-quadro`).

**Código:** `src/admin/pages/MyBoard.jsx`, `src/services/myBoard.js`, `src/helpers/myBoard.js`, `src/constants/myBoard.js`

## Regras

- `staff_board_cards`: quadro pessoal, no modelo do "Meu Quadro" do ERP Bioinfood. Cada pessoa da equipe só lê e muda os próprios cards (RLS com `owner_id = auth.uid()` e `is_staff()`). É separado de `staff_tasks`: não aparece para os outros, não conta na Visão geral nem no menu.
- Quatro colunas (`constants/myBoard.js`), prioridade na faixa lateral, prazo, descrição e checklist (jsonb). O número (#1, #2...) vem do banco (`staff_board_counters`), não muda e não é reaproveitado.
- "Adicionar tarefa feita" cria direto em Concluído, com a data em que foi feita (`done_on`, vale data passada). Concluído é ordenado pela data e separado por semana; mostra 10, com "Ver todas". Reabrir limpa a data.
- No computador arrasta entre colunas e para mudar a ordem (`position`); no celular, uma coluna por aba, e a coluna muda ao abrir a tarefa. O botão de copiar leva a coluna em texto.
- Card de programação deste CRM vai para o Claude pelo `/esteira` (cards colados; a leitura automática é proposta em `docs/planejamento/esteira.md`).
- Regras em `helpers/myBoard.js` (com testes). A faixa de prioridade é a exceção à regra da faixa só para urgência.
