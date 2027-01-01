import { describe, expect, it } from "vitest";

import { isContentCard, newContent, waitsForClaude } from "./fila.mjs";

const card = (values = {}) => ({ number: 1, title: "Arte: volta às aulas", notes: "Carrossel para os pais", board_column: "doing", checklist: [], ...values });

describe("fila de arte", () => {
  it("só entra card de arte em andamento", () => {
    expect(isContentCard(card())).toBe(true);
    expect(isContentCard(card({ title: "story: horário novo" }))).toBe(true);
    expect(isContentCard(card({ board_column: "todo" }))).toBe(false);
    expect(isContentCard(card({ title: "Comprar cones" }))).toBe(false);
    expect(isContentCard(card({ title: "Arrumar o post: tela quebrada" }))).toBe(false);
  });

  it("a última linha diz de quem é a vez", () => {
    expect(waitsForClaude(card({ notes: null }))).toBe(true);
    expect(waitsForClaude(card({ notes: "Pedido\n\nClaude: pronto para aprovar\n" }))).toBe(false);
    expect(waitsForClaude(card({ notes: "Pedido\nClaude: pronto\nTroca a foto da capa" }))).toBe(true);
  });

  it("avisa uma vez, e de novo quando o dono pede ajuste", () => {
    const seen = new Map();
    expect(newContent([card()], seen)).toHaveLength(1);
    expect(newContent([card()], seen)).toHaveLength(0);
    expect(newContent([card({ notes: "Carrossel para os pais\nClaude: pronto" })], seen)).toHaveLength(0);
    expect(newContent([card({ notes: "Carrossel para os pais\nClaude: pronto\nMuda o título" })], seen)).toHaveLength(1);
  });
});
