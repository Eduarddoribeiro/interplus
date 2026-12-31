// Meu quadro: colunas e prioridades (mesmos valores do banco)
export const BOARD_COLUMNS = [
  { value: "backlog", label: "Backlog", hint: "Ideias e o que ainda não começou a valer", accent: "bg-neutral-400" },
  { value: "todo", label: "A fazer", accent: "bg-attention" },
  { value: "doing", label: "Em andamento", accent: "bg-ink" },
  { value: "done", label: "Concluído", accent: "bg-ok" },
];

export const BOARD_COLUMN_LABEL = Object.fromEntries(BOARD_COLUMNS.map((column) => [column.value, column.label]));

// Situação do card na esteira (dev_status); sem situação e em andamento = na fila
export const DEV_STATUS = {
  queued: { label: "Na fila", tone: "text-muted" },
  working: { label: "Claude fazendo", tone: "text-ink" },
  question: { label: "Com dúvida", tone: "text-attention-text" },
  ready: { label: "Pronto para revisar", tone: "text-ok" },
};

// Baixa não ganha faixa: é o padrão silencioso
export const BOARD_PRIORITIES = [
  { value: "low", label: "Baixa", stripe: "bg-transparent" },
  { value: "medium", label: "Média", stripe: "bg-attention" },
  { value: "high", label: "Alta", stripe: "bg-orange-600" },
  { value: "critical", label: "Crítica", stripe: "bg-alert" },
];
