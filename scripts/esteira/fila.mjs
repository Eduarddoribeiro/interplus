/*
 * Fila da esteira: cards de programação em andamento no Meu quadro.
 *
 *   node scripts/esteira/fila.mjs listar
 *   node scripts/esteira/fila.mjs vigiar              uma linha por card novo na fila
 *   node scripts/esteira/fila.mjs situacao 12 working
 *   node scripts/esteira/fila.mjs situacao 12 question "Qual cor usar?"
 *   node scripts/esteira/fila.mjs situacao 12 ready "Pronto para revisar" https://github.com/...
 *
 * A chave fica em .env.esteira (fora do git) e nunca é mostrada.
 */
import { pathToFileURL } from "node:url";

import { connect } from "./conexao.mjs";

const POLL_MS = 60_000;

export function describeCard(card) {
  const checklist = (card.checklist ?? []).map((item) => `- [${item.done ? "x" : " "}] ${item.text}`);
  return [`#${card.number} ${card.title} (${card.dev_status ?? "na fila"})`, card.notes, ...checklist].filter(Boolean).join("\n");
}

// Cards à espera que ainda não foram avisados; quem sai da fila pode voltar a avisar
export function newInQueue(cards, seen) {
  const waiting = cards.filter((card) => !card.dev_status);
  const fresh = waiting.filter((card) => !seen.has(card.number));
  seen.clear();
  waiting.forEach((card) => seen.add(card.number));
  return fresh;
}

async function watch(rpc) {
  const seen = new Set();
  let failures = 0;
  for (;;) {
    try {
      newInQueue(await rpc("esteira_fila"), seen).forEach((card) => console.log(`CARD NOVO #${card.number}: ${card.title}`));
      failures = 0;
    } catch (error) {
      failures += 1;
      // Silêncio não é sucesso: avisa quando a falha se repete
      if (failures === 3) console.log(`FALHA na esteira: ${error.message}`);
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
}

async function main([command, number, status, note, link]) {
  const rpc = connect();
  if (command === "listar") {
    const cards = await rpc("esteira_fila");
    return console.log(cards.length ? cards.map(describeCard).join("\n\n") : "Nenhum card na esteira.");
  }
  if (command === "vigiar") return watch(rpc);
  if (command === "situacao" && Number(number) && status) {
    await rpc("esteira_situacao", { p_number: Number(number), p_status: status, p_note: note || null, p_link: link || null });
    return console.log(`Card #${number}: ${status}.`);
  }
  throw new Error("Use: listar | vigiar | situacao <número> <working|question|ready> [texto] [link]");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`Esteira: ${error.message}`);
    process.exitCode = 1;
  });
}
