/*
 * Fila de arte e marketing: cards do Meu quadro com título "Arte: ..."
 * em Em andamento. Usa a chave da esteira com o quadro inteiro liberado
 * (docs/operacao/mcp.md). Só lê: quem responde no card é o MCP.
 *
 *   node scripts/conteudo/fila.mjs listar
 *   node scripts/conteudo/fila.mjs vigiar     uma linha por card que espera o Claude
 */
import { pathToFileURL } from "node:url";

import { connect } from "../esteira/conexao.mjs";

const POLL_MS = 60_000;
const TITLE = /^\s*(arte|marketing|post|story|reels)\s*:/i;
const CLAUDE_LINE = /^claude:/i;

export const isContentCard = (card) => card.board_column === "doing" && TITLE.test(card.title);

/*
 * De quem é a vez. A última linha da descrição decide: se começa com
 * "Claude:", o trabalho foi entregue e a vez é do dono. Se ele escrever
 * embaixo (um ajuste, a resposta de uma dúvida), o card volta para a fila.
 */
export function waitsForClaude(card) {
  if (!isContentCard(card)) return false;
  const last = (card.notes ?? "").split("\n").map((line) => line.trim()).filter(Boolean).at(-1);
  return !last || !CLAUDE_LINE.test(last);
}

// Avisa uma vez por versão do texto; quem sai da fila pode voltar a avisar
export function newContent(cards, seen) {
  const waiting = cards.filter(waitsForClaude);
  const version = (card) => JSON.stringify([card.title, card.notes, card.checklist]);
  const fresh = waiting.filter((card) => seen.get(card.number) !== version(card));
  seen.clear();
  waiting.forEach((card) => seen.set(card.number, version(card)));
  return fresh;
}

async function watch(rpc) {
  const seen = new Map();
  let failures = 0;
  for (;;) {
    try {
      newContent(await rpc("quadro_listar"), seen).forEach((card) => console.log(`ARTE NOVA #${card.number}: ${card.title}`));
      failures = 0;
    } catch (error) {
      failures += 1;
      // Silêncio não é sucesso: avisa quando a falha se repete
      if (failures === 3) console.log(`FALHA na fila de arte: ${error.message}`);
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
}

async function main([command]) {
  const rpc = connect();
  if (command === "listar") {
    const cards = (await rpc("quadro_listar")).filter(waitsForClaude);
    return console.log(cards.length ? cards.map((card) => `#${card.number} ${card.title}`).join("\n") : "Nenhuma arte na fila.");
  }
  if (command === "vigiar") return watch(rpc);
  throw new Error("Use: listar | vigiar");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`Fila de arte: ${error.message}`);
    process.exitCode = 1;
  });
}
