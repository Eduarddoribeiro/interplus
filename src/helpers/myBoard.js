/*
 * Regras do Meu quadro: ordem dentro da coluna, semanas do Concluído,
 * números do topo e texto para copiar. Datas em "AAAA-MM-DD".
 */
import { BOARD_COLUMN_LABEL } from "../constants/myBoard.js";

const toDate = (iso) => new Date(`${iso}T12:00:00Z`);
const shortDay = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

// Segunda-feira da semana da data
export function weekStart(iso) {
  const date = toDate(iso);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

// Concluído: o mais recente primeiro. As outras: a ordem em que a pessoa deixou
export function columnCards(cards, column) {
  const list = cards.filter((card) => card.board_column === column);

  return column === "done"
    ? list.sort((a, b) => (b.done_on ?? "").localeCompare(a.done_on ?? "") || b.number - a.number)
    : list.sort((a, b) => a.position - b.position || a.number - b.number);
}

// Posição ao soltar antes de outro card (beforeId) ou no fim (null).
// list: a coluna de destino já em ordem
export function dropPosition(list, movedId, beforeId) {
  const others = list.filter((card) => card.id !== movedId);
  const found = others.findIndex((card) => card.id === beforeId);
  const index = found < 0 ? others.length : found;
  const previous = others[index - 1]?.position;
  const next = others[index]?.position;

  if (previous == null && next == null) return 0;
  if (previous == null) return next - 1;
  if (next == null) return previous + 1;
  return (previous + next) / 2;
}

export function isOverdue(card, today) {
  return Boolean(card.due_date) && card.board_column !== "done" && card.due_date < today;
}

// Números do topo. O Backlog não conta como em aberto
export function boardSummary(cards, today) {
  const week = weekStart(today);

  return {
    open: cards.filter((card) => card.board_column === "todo" || card.board_column === "doing").length,
    overdue: cards.filter((card) => isOverdue(card, today)).length,
    doneThisWeek: cards.filter((card) => card.board_column === "done" && card.done_on && weekStart(card.done_on) === week).length,
  };
}

// Concluídas separadas por semana; recebe a coluna já em ordem
export function doneByWeek(cards, today) {
  const current = weekStart(today);
  const groups = [];

  cards.forEach((card) => {
    const week = weekStart(card.done_on ?? today);
    let group = groups.find((item) => item.week === week);
    if (!group) {
      group = { week, label: week === current ? "Esta semana" : `Semana de ${shortDay(week)}`, cards: [] };
      groups.push(group);
    }
    group.cards.push(card);
  });

  return groups;
}

// Coluna em texto, para colar no WhatsApp ou num relatório
export function copyText(column, cards) {
  const lines = cards.map((card) => {
    const date = column === "done" ? card.done_on : card.due_date;
    return `- ${card.title}${date ? ` (${column === "done" ? "" : "até "}${shortDay(date)})` : ""}`;
  });

  return [`${BOARD_COLUMN_LABEL[column]} (${cards.length})`, ...lines].join("\n");
}
