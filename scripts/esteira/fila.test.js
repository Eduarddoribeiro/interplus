import { describe, expect, it } from "vitest";
import { parseEnv } from "./conexao.mjs";
import { describeCard, newInQueue } from "./fila.mjs";

describe("fila da esteira", () => {
  it("lê o arquivo de ambiente com ou sem aspas", () => {
    expect(parseEnv('# nota\nESTEIRA_CHAVE=abc\r\nVITE_SUPABASE_URL="https://x.co"\n')).toEqual({ ESTEIRA_CHAVE: "abc", VITE_SUPABASE_URL: "https://x.co" });
  });

  it("avisa cada card uma vez, e de novo se ele voltar para a fila", () => {
    const seen = new Set();
    const card = { number: 1, dev_status: null };
    expect(newInQueue([card], seen)).toEqual([card]);
    expect(newInQueue([card], seen)).toEqual([]);
    expect(newInQueue([{ number: 1, dev_status: "question" }], seen)).toEqual([]);
    expect(newInQueue([card], seen)).toEqual([card]);
  });

  it("descreve o card inteiro", () => {
    expect(describeCard({ number: 3, title: "Filtro", notes: "Por mês", checklist: [{ text: "Tela", done: true }], dev_status: null }))
      .toBe("#3 Filtro (na fila)\nPor mês\n- [x] Tela");
  });
});
