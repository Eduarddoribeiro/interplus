import { useEffect, useMemo, useState } from "react";
import { Code2, Copy, Plus } from "lucide-react";

import SectionTitle from "../components/common/SectionTitle";
import BoardCard from "../components/tasks/BoardCard";
import BoardCardDialog from "../components/tasks/BoardCardDialog";
import PipelineDialog from "../components/tasks/PipelineDialog";
import TaskViews from "../components/tasks/TaskViews";
import { toast } from "../components/common/Toaster";
import { Button, Count, Panel, Tabs } from "../ui";

import { BOARD_COLUMNS, BOARD_COLUMN_LABEL } from "../../constants/myBoard";
import { boardSummary, columnCards, copyText, doneByWeek, dropPosition } from "../../helpers/myBoard";
import { toLocalISO } from "../../helpers/dashboardSummary";
import { errorMessage } from "../../helpers/errorMessage";
import { createCard, deleteCard, getMyCards, getPipelineStatus, moveCard, updateCard } from "../../services/myBoard";

// Concluído abre com as mais recentes; o resto em "Ver todas"
const DONE_PREVIEW = 10;

const canDrag = () => typeof window !== "undefined" && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;

/*
 * Meu quadro: as tarefas de quem está logado, em quatro colunas. No
 * computador arrasta para mudar de coluna ou de ordem; no celular, uma
 * coluna por aba, e a coluna muda ao abrir a tarefa. Dá para criar
 * direto em Concluído, com a data em que foi feita.
 */
export default function MyBoard() {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [dragging, setDragging] = useState(null);
  const [target, setTarget] = useState(null); // { column, before }
  const [showDone, setShowDone] = useState(false);
  const [mobileColumn, setMobileColumn] = useState("todo");
  const [pipeline, setPipeline] = useState(null);
  const [pipelineOpen, setPipelineOpen] = useState(false);
  const draggable = useMemo(canDrag, []);
  const today = toLocalISO();

  async function load() {
    try {
      const [list, status] = await Promise.all([getMyCards(), getPipelineStatus()]);
      setCards(list);
      setPipeline(status);
      setError("");
    } catch (err) {
      console.error("Erro ao carregar o quadro:", err);
      // Erro tem de parecer erro: quadro vazio diria que está tudo em dia
      setError(errorMessage(err, "Não foi possível carregar o seu quadro."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    function onVisible() {
      if (document.visibilityState === "visible") load();
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const columns = useMemo(
    () => Object.fromEntries(BOARD_COLUMNS.map(({ value }) => [value, columnCards(cards, value)])),
    [cards],
  );
  const summary = useMemo(() => boardSummary(cards, today), [cards, today]);

  const replace = (saved) => setCards((current) => current.map((card) => (card.id === saved.id ? saved : card)));

  // Muda já na tela; se o banco recusar, volta como estava
  async function move(card, place, { undo = true } = {}) {
    const before = { board_column: card.board_column, position: card.position, done_on: card.done_on };
    setBusyId(card.id);
    replace({ ...card, ...place, done_on: place.board_column === "done" ? place.done_on ?? today : null });

    try {
      const saved = await moveCard(card.id, place);
      replace(saved);
      if (undo && before.board_column !== place.board_column) {
        toast(`Foi para ${BOARD_COLUMN_LABEL[place.board_column]}.`, {
          type: "success",
          action: { label: "Desfazer", onClick: () => move(saved, before, { undo: false }) },
        });
      }
    } catch (err) {
      console.error("Erro ao mover o card:", err);
      replace(card);
      toast(errorMessage(err, "Não foi possível mover. Tente de novo."));
    } finally {
      setBusyId(null);
    }
  }

  function endDrag() {
    setDragging(null);
    setTarget(null);
  }

  function drop(event, column, beforeId = null) {
    event.preventDefault();
    event.stopPropagation();
    const card = dragging;
    endDrag();
    if (!card || card.id === beforeId) return;
    // Concluído é ordenado pela data: soltar ali dentro não muda nada
    if (column === "done" && card.board_column === "done") return;

    move(card, {
      board_column: column,
      position: dropPosition(columns[column], card.id, beforeId),
      done_on: null,
    });
  }

  async function save(values) {
    if (open.id) {
      replace(await updateCard(open.id, values));
      toast("Tarefa salva.", { type: "success" });
    } else {
      const saved = await createCard(values, dropPosition(columns[values.board_column], null, null));
      setCards((current) => [...current, saved]);
      setMobileColumn(saved.board_column);
      toast("Tarefa criada.", { type: "success" });
    }
    setOpen(null);
  }

  async function remove(card) {
    await deleteCard(card.id);
    setCards((current) => current.filter((item) => item.id !== card.id));
    setOpen(null);
    toast("Tarefa excluída.", { type: "success" });
  }

  async function copy(column) {
    try {
      await navigator.clipboard.writeText(copyText(column, columns[column]));
      toast("Lista copiada.", { type: "success" });
    } catch {
      toast("Não foi possível copiar.");
    }
  }

  const item = (card) => (
    <BoardCard
      key={card.id}
      card={card}
      today={today}
      busy={busyId === card.id}
      draggable={draggable && busyId !== card.id}
      dropBefore={card.board_column !== "done" && dragging && dragging.id !== card.id && target?.before === card.id}
      onOpen={setOpen}
      onDragStart={setDragging}
      onDragEnd={endDrag}
      onDragOver={(event) => {
        if (!dragging) return;
        event.preventDefault();
        event.stopPropagation();
        setTarget({ column: card.board_column, before: card.id });
      }}
      onDrop={(event) => drop(event, card.board_column, card.id)}
    />
  );

  const doneList = showDone ? columns.done : columns.done.slice(0, DONE_PREVIEW);

  return (
    <div className="space-y-5">
      <SectionTitle
        title="Meu quadro"
        summary={
          loading || error
            ? ""
            : `${summary.open} em aberto, ${summary.overdue} ${summary.overdue === 1 ? "atrasada" : "atrasadas"}, ${summary.doneThisWeek} ${summary.doneThisWeek === 1 ? "concluída" : "concluídas"} nesta semana.`
        }
        actions={
          <>
            <Button onClick={() => setPipelineOpen(true)} disabled={loading || Boolean(error)}>
              <Code2 size={18} aria-hidden="true" />
              Esteira
            </Button>
            <Button variant="primary" onClick={() => setOpen({ board_column: "todo" })} disabled={loading || Boolean(error)}>
              <Plus size={18} aria-hidden="true" />
              Nova tarefa
            </Button>
          </>
        }
      />
      <TaskViews />

      {loading ? (
        <p role="status" className="py-12 text-center text-muted">Carregando o quadro…</p>
      ) : error ? (
        <Panel className="p-5">
          <p role="alert" className="font-medium text-alert-text">{error}</p>
          <Button className="mt-3" onClick={load}>Tentar de novo</Button>
        </Panel>
      ) : (
        <>
          <div className="lg:hidden">
            <Tabs
              label="Colunas do quadro"
              value={mobileColumn}
              onChange={setMobileColumn}
              items={BOARD_COLUMNS.map(({ value, label }) => ({ value, label, count: columns[value].length }))}
            />
          </div>

          <div className="grid items-start gap-3 lg:grid-cols-4">
            {BOARD_COLUMNS.map((column) => {
              const list = columns[column.value];
              return (
                <section
                  key={column.value}
                  aria-labelledby={`quadro-${column.value}`}
                  onDragOver={(event) => {
                    if (!dragging) return;
                    event.preventDefault();
                    setTarget({ column: column.value, before: null });
                  }}
                  onDrop={(event) => drop(event, column.value)}
                  className={`${column.value === mobileColumn ? "" : "hidden"} min-h-[11rem] min-w-0 overflow-hidden rounded-xl border bg-canvas transition-colors lg:block ${dragging && target?.column === column.value ? "border-ink" : "border-line"}`}
                >
                  <div aria-hidden="true" className={`h-1 ${column.accent}`} />
                  <header className="px-3 pt-2.5">
                    <div className="flex items-center gap-2">
                      <h2 id={`quadro-${column.value}`} className="font-semibold text-ink">{column.label}</h2>
                      <Count value={list.length} />
                      {list.length ? (
                        <button
                          type="button"
                          onClick={() => copy(column.value)}
                          aria-label={`Copiar a lista de ${column.label}`}
                          title="Copiar a lista"
                          className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-white hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink touch:h-11 touch:w-11"
                        >
                          <Copy size={15} aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                    {column.hint ? <p className="mt-0.5 text-xs text-muted">{column.hint}</p> : null}
                  </header>

                  <div className="space-y-2 p-2">
                    <button
                      type="button"
                      onClick={() => setOpen({ board_column: column.value })}
                      className="flex h-9 w-full items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted hover:bg-white hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink touch:h-11"
                    >
                      <Plus size={16} aria-hidden="true" />
                      {column.value === "done" ? "Adicionar tarefa feita" : "Adicionar tarefa"}
                    </button>

                    {!list.length ? (
                      <p className="rounded-lg border border-dashed border-line px-3 py-6 text-center text-sm text-muted">Nada aqui.</p>
                    ) : column.value === "done" ? (
                      <>
                        {doneByWeek(doneList, today).map((group) => (
                          <div key={group.week}>
                            <p className="px-1 pb-1.5 pt-1 text-sm font-medium text-muted">{group.label}</p>
                            <ul className="space-y-2">{group.cards.map(item)}</ul>
                          </div>
                        ))}
                        {list.length > DONE_PREVIEW ? (
                          <Button variant="quiet" size="sm" className="w-full" aria-expanded={showDone} onClick={() => setShowDone(!showDone)}>
                            {showDone ? "Mostrar menos" : `Ver todas (${list.length})`}
                          </Button>
                        ) : null}
                      </>
                    ) : (
                      <ul className="space-y-2">{list.map(item)}</ul>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}

      <PipelineDialog
        open={pipelineOpen}
        status={pipeline}
        onClose={() => setPipelineOpen(false)}
        onChanged={async () => setPipeline(await getPipelineStatus())}
      />
      <BoardCardDialog card={open} today={today} pipelineOn={Boolean(pipeline)} onClose={() => setOpen(null)} onSave={save} onDelete={remove} />
    </div>
  );
}
