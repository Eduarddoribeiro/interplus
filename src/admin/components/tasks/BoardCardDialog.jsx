import { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";

import { Button, Dialog, DialogActions, inputClass } from "../../ui";
import ConfirmDialog from "../../pages/administration/components/ConfirmDialog";

import { BOARD_COLUMNS, BOARD_PRIORITIES, DEV_STATUS } from "../../../constants/myBoard";
import { devStage } from "../../../helpers/myBoard";
import { errorMessage } from "../../../helpers/errorMessage";

const labelClass = "mb-1.5 block text-sm font-medium text-ink";

/*
 * Criar ou abrir um card do Meu quadro. À esquerda o conteúdo (título,
 * descrição, checklist), à direita coluna, prazo e prioridade.
 * card: { id, ... } abre; { board_column } cria naquela coluna.
 */
export default function BoardCardDialog({ card, today, pipelineOn, onClose, onSave, onDelete }) {
  const [values, setValues] = useState(null);
  const [newItem, setNewItem] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    setSaving(false);
    setError("");
    setNewItem("");
    setConfirming(false);
    setValues(
      card
        ? {
            title: card.title ?? "",
            notes: card.notes ?? "",
            board_column: card.board_column,
            priority: card.priority ?? "medium",
            due_date: card.due_date ?? "",
            done_on: card.done_on ?? today,
            checklist: card.checklist ?? [],
            is_dev: card.is_dev ?? false,
          }
        : null,
    );
    // today só serve de valor inicial: virar o dia não pode apagar o que foi digitado
  }, [card]);

  if (!card || !values) return null;

  const editing = Boolean(card.id);
  const stage = DEV_STATUS[devStage(card)];
  const patch = (fields) => setValues((current) => ({ ...current, ...fields }));
  const setItem = (index, fields) =>
    patch({ checklist: values.checklist.map((item, i) => (i === index ? { ...item, ...fields } : item)) });

  function addItem() {
    if (!newItem.trim()) return;
    patch({ checklist: [...values.checklist, { text: newItem.trim(), done: false }] });
    setNewItem("");
  }

  async function submit(event) {
    event.preventDefault();
    if (!values.title.trim()) return setError("Escreva o título da tarefa.");

    try {
      setSaving(true);
      setError("");
      // Item digitado sem apertar Enter também entra
      const checklist = newItem.trim() ? [...values.checklist, { text: newItem.trim(), done: false }] : values.checklist;
      await onSave({ ...values, checklist });
    } catch (err) {
      console.error("Erro ao salvar o card:", err);
      setError(errorMessage(err, "Não foi possível salvar. Tente de novo."));
      setSaving(false);
    }
  }

  async function remove() {
    try {
      setSaving(true);
      await onDelete(card);
    } catch (err) {
      console.error("Erro ao excluir o card:", err);
      setConfirming(false);
      setSaving(false);
      setError(errorMessage(err, "Não foi possível excluir. Tente de novo."));
    }
  }

  return (
    <>
      <Dialog
        open={!confirming}
        onClose={onClose}
        busy={saving}
        size="lg"
        title={editing ? `Tarefa #${card.number}` : "Nova tarefa"}
        description="Só você vê o seu quadro."
        footer={
          <DialogActions className={editing ? "sm:justify-between" : ""}>
            {editing ? (
              <Button variant="quiet" onClick={() => setConfirming(true)} disabled={saving}>
                <Trash2 size={16} aria-hidden="true" />
                Excluir
              </Button>
            ) : null}
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button onClick={onClose} disabled={saving}>Cancelar</Button>
              <Button variant="primary" type="submit" form="board-card-form" disabled={saving}>
                {saving ? "Salvando…" : editing ? "Salvar" : "Criar tarefa"}
              </Button>
            </div>
          </DialogActions>
        }
      >
        <form id="board-card-form" onSubmit={submit} noValidate className="grid gap-6 sm:grid-cols-[1fr_13rem]">
          <div className="min-w-0 space-y-5">
            {stage ? (
              <div className="rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm">
                <p className={`font-semibold ${stage.tone}`}>{stage.label}</p>
                {card.dev_note ? <p className="mt-1 whitespace-pre-wrap break-words text-ink">{card.dev_note}</p> : null}
                {card.dev_status === "question" ? <p className="mt-1 text-muted">Responda na descrição e salve: a tarefa volta para a fila.</p> : null}
                {card.dev_link ? (
                  <a href={card.dev_link} target="_blank" rel="noreferrer" className="mt-1 inline-block font-semibold text-ink underline">
                    Abrir no GitHub
                  </a>
                ) : null}
              </div>
            ) : null}

            <div>
              <label htmlFor="card-title" className={labelClass}>Título</label>
              <input
                id="card-title"
                data-autofocus={editing ? undefined : true}
                value={values.title}
                onChange={(event) => patch({ title: event.target.value })}
                maxLength={200}
                aria-invalid={Boolean(error && !values.title.trim())}
                aria-describedby={error ? "card-error" : undefined}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="card-notes" className={labelClass}>Descrição</label>
              <textarea
                id="card-notes"
                rows={5}
                maxLength={5000}
                value={values.notes}
                onChange={(event) => patch({ notes: event.target.value })}
                placeholder="O que é e como saber que terminou"
                className={inputClass}
              />
            </div>

            <fieldset>
              <legend className={labelClass}>
                Checklist
                {values.checklist.length ? (
                  <span className="ml-2 font-normal tabular-nums text-muted">
                    {values.checklist.filter((item) => item.done).length}/{values.checklist.length}
                  </span>
                ) : null}
              </legend>
              <ul className="space-y-1.5">
                {values.checklist.map((item, index) => (
                  <li key={index} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={(event) => setItem(index, { done: event.target.checked })}
                      aria-label={`Feito: ${item.text}`}
                      className="h-5 w-5 shrink-0 accent-ink"
                    />
                    <input
                      value={item.text}
                      maxLength={200}
                      onChange={(event) => setItem(index, { text: event.target.value })}
                      onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
                      aria-label={`Item ${index + 1}`}
                      className={`${inputClass} !py-1.5 ${item.done ? "text-muted" : ""}`}
                    />
                    <button
                      type="button"
                      onClick={() => patch({ checklist: values.checklist.filter((_, i) => i !== index) })}
                      aria-label={`Tirar "${item.text}"`}
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-canvas hover:text-ink touch:h-11 touch:w-11"
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
              {values.checklist.length < 50 ? (
                <div className="mt-2 flex gap-2">
                  <input
                    value={newItem}
                    maxLength={200}
                    onChange={(event) => setNewItem(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter") return;
                      event.preventDefault();
                      addItem();
                    }}
                    placeholder="Novo item"
                    aria-label="Novo item da checklist"
                    className={inputClass}
                  />
                  <Button onClick={addItem} disabled={!newItem.trim()}>
                    <Plus size={16} aria-hidden="true" />
                    Incluir
                  </Button>
                </div>
              ) : null}
            </fieldset>
          </div>

          <div className="space-y-5">
            <div>
              <label htmlFor="card-column" className={labelClass}>Coluna</label>
              <select id="card-column" value={values.board_column} onChange={(event) => patch({ board_column: event.target.value })} className={inputClass}>
                {BOARD_COLUMNS.map((column) => (
                  <option key={column.value} value={column.value}>{column.label}</option>
                ))}
              </select>
            </div>

            {values.board_column === "done" ? (
              <div>
                <label htmlFor="card-done" className={labelClass}>Concluída em</label>
                <input id="card-done" type="date" max={today} value={values.done_on} onChange={(event) => patch({ done_on: event.target.value })} className={inputClass} />
              </div>
            ) : (
              <div>
                <label htmlFor="card-due" className={labelClass}>Prazo</label>
                <input id="card-due" type="date" value={values.due_date} onChange={(event) => patch({ due_date: event.target.value })} className={inputClass} />
              </div>
            )}

            {pipelineOn || values.is_dev ? (
              <label className="flex items-start gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={values.is_dev}
                  onChange={(event) => patch({ is_dev: event.target.checked })}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-ink"
                />
                <span>
                  <span className="font-medium">Programação do CRM</span>
                  <span className="block text-muted">Em andamento, o Claude faz. Sem nome de aluno nem telefone.</span>
                </span>
              </label>
            ) : null}

            <div role="group" aria-labelledby="card-priority">
              <p id="card-priority" className={labelClass}>Prioridade</p>
              <div className="grid grid-cols-2 gap-1.5">
                {BOARD_PRIORITIES.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={values.priority === option.value}
                    onClick={() => patch({ priority: option.value })}
                    className={`h-9 rounded-lg border text-sm font-medium touch:h-11 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${values.priority === option.value ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-neutral-400"}`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error ? <p id="card-error" role="alert" className="text-sm font-medium text-alert-text sm:col-span-2">{error}</p> : null}
        </form>
      </Dialog>

      <ConfirmDialog
        open={confirming}
        title="Excluir tarefa"
        description={`"${card.title ?? ""}" será apagada de vez, com a checklist.`}
        onCancel={() => setConfirming(false)}
        onConfirm={remove}
      />
    </>
  );
}
