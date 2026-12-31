import { AlignLeft, Check, CheckSquare, Code2 } from "lucide-react";

import { BOARD_PRIORITIES, DEV_STATUS } from "../../../constants/myBoard";
import { devStage, isOverdue } from "../../../helpers/myBoard";

const shortDay = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/*
 * Card do Meu quadro: faixa da prioridade na lateral, título, número e,
 * embaixo, prazo, descrição e checklist. Clicar abre; arrastar move.
 */
export default function BoardCard({ card, today, busy, draggable, dropBefore, onOpen, onDragStart, onDragEnd, onDragOver, onDrop }) {
  const done = card.board_column === "done";
  const overdue = isOverdue(card, today);
  const priority = BOARD_PRIORITIES.find((item) => item.value === card.priority) ?? BOARD_PRIORITIES[1];
  const checked = card.checklist.filter((item) => item.done).length;
  const stage = DEV_STATUS[devStage(card)];
  const hasMeta = done || card.is_dev || card.due_date || card.notes || card.checklist.length > 0;

  return (
    <li
      draggable={draggable}
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", card.id);
        event.dataTransfer.effectAllowed = "move";
        onDragStart(card);
      }}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`relative ${dropBefore ? "before:absolute before:inset-x-0 before:-top-[5px] before:h-0.5 before:rounded before:bg-ink" : ""} ${busy ? "opacity-60" : ""}`}
    >
      <button
        type="button"
        onClick={() => onOpen(card)}
        className={`relative block w-full overflow-hidden rounded-lg border border-line bg-white py-2.5 pl-3.5 pr-3 text-left transition-colors hover:border-neutral-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink ${draggable ? "cursor-grab active:cursor-grabbing" : ""}`}
      >
        {/* Feito, a prioridade não muda mais nada: sem faixa */}
        {done ? null : <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${priority.stripe}`} />}

        <span className="flex items-start gap-2">
          <span className="min-w-0 flex-1 break-words text-sm font-medium leading-snug text-ink">{card.title}</span>
          <span className="shrink-0 text-xs tabular-nums text-muted">#{card.number}</span>
        </span>
        {done ? null : <span className="sr-only">Prioridade {priority.label.toLowerCase()}</span>}

        {hasMeta ? (
          <span className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
            {done ? (
              <span className="inline-flex items-center gap-1 font-medium text-ok">
                <Check size={14} strokeWidth={3} aria-hidden="true" />
                {card.done_on ? shortDay(card.done_on) : "Feito"}
              </span>
            ) : card.due_date ? (
              <span className={`rounded px-1.5 py-0.5 font-semibold tabular-nums ${overdue ? "bg-alert-soft text-alert-text" : card.due_date === today ? "bg-attention-soft text-attention-text" : "bg-canvas"}`}>
                {overdue ? "Venceu " : card.due_date === today ? "Hoje, " : ""}
                {shortDay(card.due_date)}
              </span>
            ) : null}
            {card.is_dev ? (
              <span className={`inline-flex items-center gap-1 font-semibold ${stage?.tone ?? ""}`}>
                <Code2 size={14} aria-hidden="true" />
                {stage?.label ?? "Programação"}
              </span>
            ) : null}
            {card.notes ? <AlignLeft size={14} aria-label="Tem descrição" /> : null}
            {card.checklist.length ? (
              <span className={`inline-flex items-center gap-1 font-semibold tabular-nums ${checked === card.checklist.length ? "text-ok" : ""}`}>
                <CheckSquare size={14} aria-hidden="true" />
                {checked}/{card.checklist.length}
              </span>
            ) : null}
          </span>
        ) : null}
      </button>
    </li>
  );
}
