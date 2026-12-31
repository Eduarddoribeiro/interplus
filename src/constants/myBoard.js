// Meu quadro: colunas e prioridades (mesmos valores do banco)
export const BOARD_COLUMNS = [
  { value: "backlog", label: "Backlog", hint: "Ideias e o que ainda não começou a valer", accent: "bg-neutral-400" },
  { value: "todo", label: "A fazer", accent: "bg-attention" },
  { value: "doing", label: "Em andamento", accent: "bg-ink" },
  { value: "done", label: "Concluído", accent: "bg-ok" },
];

export const BOARD_COLUMN_LABEL = Object.fromEntries(BOARD_COLUMNS.map((column) => [column.value, column.label]));

// Baixa não ganha faixa: é o padrão silencioso
export const BOARD_PRIORITIES = [
  { value: "low", label: "Baixa", stripe: "bg-transparent" },
  { value: "medium", label: "Média", stripe: "bg-attention" },
  { value: "high", label: "Alta", stripe: "bg-orange-600" },
  { value: "critical", label: "Crítica", stripe: "bg-alert" },
];
