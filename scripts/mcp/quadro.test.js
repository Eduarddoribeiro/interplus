import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it, vi } from "vitest";

import { createServer, toValues } from "./quadro.mjs";

const CARD = {
  number: 3, title: "Trocar texto", notes: "No login", board_column: "todo", priority: "high", due_date: "2027-01-05",
  checklist: [{ text: "Tela", done: true }, { text: "Teste", done: false }], done_on: null, is_dev: true, dev_status: null, dev_note: null, dev_link: null,
};

async function connect(rpc) {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "teste", version: "1" });
  await Promise.all([createServer(rpc).connect(serverSide), client.connect(clientSide)]);
  return async (name, args = {}) => {
    const result = await client.callTool({ name, arguments: args });
    return { text: result.content[0].text, isError: Boolean(result.isError) };
  };
}

describe("MCP do Meu quadro", () => {
  it("mostra o quadro por coluna e o card inteiro", async () => {
    const call = await connect(async () => [CARD]);
    expect((await call("quadro_ver", { coluna: "todo" })).text)
      .toBe("A fazer (1)\n#3 Trocar texto (prioridade alta, prazo 2027-01-05, checklist 1/2, programação)");
    expect((await call("quadro_ver", { numero: 3 })).text).toContain("No login\n- [x] Tela\n- [ ] Teste");
    expect((await call("quadro_ver", { numero: 9 })).isError).toBe(true);
  });

  it("cria com os nomes do banco", async () => {
    const rpc = vi.fn(async () => 12);
    const call = await connect(rpc);
    expect((await call("quadro_criar", { titulo: " Nova ", coluna: "done", concluida_em: "2026-12-30" })).text).toBe("Card #12 criado em Concluído.");
    expect(rpc).toHaveBeenCalledWith("quadro_salvar", { p_number: null, p_values: { title: "Nova", board_column: "done", done_on: "2026-12-30" } });
  });

  it("edita só o que veio, e null tira o prazo", () => {
    expect(toValues({ prazo: null, checklist: [{ texto: "A", feito: false }] })).toEqual({ due_date: null, checklist: [{ text: "A", done: false }] });
  });

  it("recusa pedido inválido sem chegar ao banco e devolve o motivo do banco", async () => {
    const rpc = vi.fn(async () => {
      throw new Error("Chave da esteira inválida.");
    });
    const call = await connect(rpc);
    expect((await call("quadro_editar", { numero: 3 })).isError).toBe(true);
    expect((await call("quadro_criar", { titulo: "x", coluna: "lixo" })).isError).toBe(true);
    expect(rpc).not.toHaveBeenCalled();
    expect(await call("quadro_ver")).toEqual({ text: "Chave da esteira inválida.", isError: true });
  });
});
