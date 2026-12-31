import { describe, expect, it } from "vitest";

import { boardSummary, columnCards, copyText, devStage, doneByWeek, dropPosition, nextDevStatus, weekStart } from "./myBoard";

const card = (id, fields) => ({ id, number: Number(id), title: `Card ${id}`, board_column: "todo", position: Number(id), due_date: null, done_on: null, ...fields });
const TODAY = "2026-12-31"; // quinta

describe("Meu quadro", () => {
  it("semana começa na segunda, inclusive no domingo", () => {
    expect(weekStart(TODAY)).toBe("2026-12-28");
    expect(weekStart("2027-01-03")).toBe("2026-12-28");
    expect(weekStart("2026-12-28")).toBe("2026-12-28");
  });

  it("posição ao soltar: começo, meio, fim e coluna vazia", () => {
    const list = [card("1"), card("2"), card("3")];
    expect(dropPosition(list, "9", "1")).toBe(0);
    expect(dropPosition(list, "9", "2")).toBe(1.5);
    expect(dropPosition(list, "9", null)).toBe(4);
    expect(dropPosition([], "9", null)).toBe(0);
  });

  it("descer um card na mesma coluna muda a ordem", () => {
    const list = [card("1"), card("2"), card("3")];
    const moved = list.map((item) => (item.id === "1" ? { ...item, position: dropPosition(list, "1", "3") } : item));
    expect(columnCards(moved, "todo").map((item) => item.id)).toEqual(["2", "1", "3"]);
  });

  it("concluído vem do mais recente e é separado por semana", () => {
    const cards = [
      card("1", { board_column: "done", done_on: "2026-12-22" }),
      card("2", { board_column: "done", done_on: "2026-12-30" }),
      card("3", { board_column: "done", done_on: "2026-12-29" }),
    ];
    const groups = doneByWeek(columnCards(cards, "done"), TODAY);
    expect(groups.map((group) => group.label)).toEqual(["Esta semana", "Semana de 21/12"]);
    expect(groups[0].cards.map((item) => item.id)).toEqual(["2", "3"]);
  });

  it("resumo: Backlog não conta em aberto e concluída não atrasa", () => {
    const cards = [
      card("1", { due_date: "2026-12-30" }),
      card("2", { board_column: "doing", due_date: TODAY }),
      card("3", { board_column: "backlog" }),
      card("4", { board_column: "done", due_date: "2026-12-01", done_on: "2026-12-29" }),
    ];
    expect(boardSummary(cards, TODAY)).toEqual({ open: 2, overdue: 1, doneThisWeek: 1 });
  });

  it("esteira: voltar para A fazer recomeça e responder a dúvida volta para a fila", () => {
    const doing = card("1", { is_dev: true, board_column: "doing", dev_status: "question", notes: "a", checklist: [] });
    expect(nextDevStatus(doing, { ...doing, board_column: "todo" })).toEqual({ dev_status: null, dev_note: null, dev_link: null });
    expect(nextDevStatus(doing, { ...doing, notes: "resposta" })).toEqual({ dev_status: null, dev_note: null });
    expect(nextDevStatus(doing, { ...doing, position: 9 })).toEqual({});
    // O próprio script muda a situação sem mexer no texto
    expect(nextDevStatus(doing, { ...doing, dev_status: "ready" })).toEqual({});
  });

  it("esteira: só entra na fila marcada e em andamento", () => {
    expect(devStage(card("1", { is_dev: true, board_column: "doing" }))).toBe("queued");
    expect(devStage(card("1", { is_dev: true }))).toBeNull();
    expect(devStage(card("1", { board_column: "doing" }))).toBeNull();
    expect(devStage(card("1", { is_dev: true, board_column: "done", dev_status: "ready" }))).toBe("ready");
  });

  it("texto para copiar", () => {
    expect(copyText("done", [card("1", { done_on: "2026-12-30" })])).toBe("Concluído (1)\n- Card 1 (30/12)");
    expect(copyText("todo", [card("1", { due_date: "2027-01-05" }), card("2")])).toBe("A fazer (2)\n- Card 1 (até 05/01)\n- Card 2");
  });
});
