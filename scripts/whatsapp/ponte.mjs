/*
 * Ponte das Conversas: liga o WhatsApp (Evolution, no Docker deste
 * computador) ao CRM. `npm run conversas` sobe tudo e fica rodando.
 *
 * Recebe avisos da Evolution em 127.0.0.1 e grava pelas funções
 * whatsapp_ponte_*, com a chave de .env.whatsapp. Nunca escreve no
 * terminal nome, telefone nem texto de mensagem (só o nome da unidade).
 */
import { spawnSync } from "node:child_process";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

import { caller, parseEnv } from "../esteira/conexao.mjs";
import { toFile, toMessage, toSend, toTick } from "./mensagens.mjs";

const root = (file) => fileURLToPath(new URL(`../../${file}`, import.meta.url));
const SECRETS = root(".env.whatsapp");
const EVOLUTION = "http://127.0.0.1:8085";
const PORT = 8086;
const BUCKET = "conversas";
const MAX_FILE = 45 * 1024 * 1024; // igual ao limite do bucket
const EVENTS = ["MESSAGES_UPSERT", "MESSAGES_UPDATE", "SEND_MESSAGE", "CONNECTION_UPDATE", "QRCODE_UPDATED"];

const log = (text) => console.log(`${new Date().toLocaleTimeString("pt-BR")} ${text}`);
const read = (file) => (existsSync(file) ? parseEnv(readFileSync(file, "utf8")) : {});

function loadSecrets() {
  const missing = ["EVOLUTION_CHAVE", "EVOLUTION_BANCO_SENHA", "PONTE_SEGREDO"].filter((name) => !read(SECRETS)[name]);
  if (missing.length) {
    appendFileSync(SECRETS, `\n${missing.map((name) => `${name}=${randomBytes(24).toString("hex")}`).join("\n")}\n`);
  }

  return { ...read(root(".env")), ...read(SECRETS) };
}

const env = loadSecrets();
if (!env.WHATSAPP_CHAVE) {
  console.error("Falta a chave: no CRM, abra Conversas, toque em Conectar e salve a linha em .env.whatsapp.");
  process.exit(1);
}

const db = caller({ url: env.VITE_SUPABASE_URL, apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY, key: env.WHATSAPP_CHAVE });

async function evolution(path, body, { method = body ? "POST" : "GET", timeout = 30_000 } = {}) {
  const response = await fetch(`${EVOLUTION}${path}`, {
    method,
    headers: { apikey: env.EVOLUTION_CHAVE, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) throw Object.assign(new Error(`Evolution respondeu ${response.status}`), { status: response.status });
  return response.json();
}

/* ---------- Números e situação ---------- */

// Um por unidade: id → { id, name, instance, state, qr }
const numbers = new Map();
const TEXT = { off: "WhatsApp desconectado.", qr: "QR Code pronto: abra Conversas no CRM.", open: "WhatsApp conectado." };

async function report(number, state, qr = null) {
  if (state !== number.state) log(`${number.name}: ${TEXT[state]}`);
  number.state = state;
  number.qr = qr;
  await db("whatsapp_ponte_situacao", { p_link: number.id, p_state: state, p_qr: qr });
}

const openNumbers = () => [...numbers.values()].filter((number) => number.state === "open").map((number) => number.id);

/* ---------- Avisos da Evolution ---------- */

const groups = new Map();

async function groupName(instance, jid) {
  if (!groups.has(jid)) {
    const info = await evolution(`/group/findGroupInfos/${instance}?groupJid=${encodeURIComponent(jid)}`).catch(() => null);
    if (!info?.subject) return null;
    groups.set(jid, info.subject);
  }
  return groups.get(jid);
}

async function handle({ event, instance, data }) {
  const number = [...numbers.values()].find((item) => item.instance === instance);
  if (!number) return;

  if (event === "messages.upsert" || event === "send.message") {
    for (const item of [data].flat()) {
      const jid = item?.key?.remoteJid;
      const message = toMessage(item, jid?.endsWith("@g.us") ? await groupName(instance, jid) : null);
      if (!message) continue;
      await db("whatsapp_ponte_receber", { p_link: number.id, p_message: message });

      const file = toFile(item);
      if (file) await db("whatsapp_ponte_detalhe", { p_link: number.id, p_wa_id: message.wa_id, p_file: file });
    }
  } else if (event === "messages.update") {
    for (const tick of [data].flat().map(toTick).filter(Boolean)) {
      await db("whatsapp_ponte_tique", { p_link: number.id, p_wa_id: tick.wa_id, p_status: tick.status });
    }
  } else if (event === "qrcode.updated") {
    if (data?.qrcode?.base64) await report(number, "qr", data.qrcode.base64);
  } else if (event === "connection.update") {
    if (data?.state === "open") await report(number, "open");
    else if (data?.state === "close") await report(number, "off");
  }
}

const secret = Buffer.from(env.PONTE_SEGREDO);
const allowed = (value) => {
  const given = Buffer.from(String(value ?? ""));
  return given.length === secret.length && timingSafeEqual(given, secret);
};

function listen() {
  const server = createServer(async (request, response) => {
    const reply = (code) => response.writeHead(code).end();
    if (request.method !== "POST" || !allowed(request.headers["x-ponte"])) return reply(403);

    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of request) {
        size += chunk.length;
        if (size > 10_000_000) return reply(413);
        chunks.push(chunk);
      }
      await handle(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      reply(200);
    } catch (error) {
      // 500: a Evolution tenta de novo, e a mensagem não se perde
      log(`Aviso não gravado: ${error.message}`);
      reply(500);
    }
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(PORT, "127.0.0.1", resolve);
  });
}

/* ---------- Início ---------- */

function startDocker() {
  const args = ["compose", "--env-file", SECRETS, "-f", root("scripts/whatsapp/docker-compose.yml"), "up", "-d"];
  const { status } = spawnSync("docker", args, { stdio: "inherit" });
  if (status !== 0) throw new Error("O Docker não subiu. Abra o Docker Desktop e tente de novo.");
}

async function waitEvolution() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (await fetch(EVOLUTION, { signal: AbortSignal.timeout(3000) }).then((r) => r.ok, () => false)) return;
    await sleep(2000);
  }
  throw new Error("A Evolution não respondeu em 2 minutos.");
}

async function prepareInstance(instance) {
  const webhook = {
    enabled: true,
    url: `http://host.docker.internal:${PORT}`,
    headers: { "x-ponte": env.PONTE_SEGREDO },
    byEvents: false,
    base64: false,
    events: EVENTS,
  };
  const current = await evolution(`/instance/connectionState/${instance}`).catch((error) => {
    if (error.status === 404) return null;
    throw error;
  });

  if (!current) {
    await evolution("/instance/create", {
      instanceName: instance,
      integration: "WHATSAPP-BAILEYS",
      qrcode: false,
      groupsIgnore: false,
      readMessages: false,
      alwaysOnline: false,
      syncFullHistory: false,
    });
  }
  await evolution(`/webhook/set/${instance}`, { webhook });
}

async function checkConnection(number) {
  const { instance } = await evolution(`/instance/connectionState/${number.instance}`);
  if (instance.state === "open") return report(number, "open");
  if (number.state === "qr" && instance.state === "connecting") return report(number, "qr", number.qr);

  const result = await evolution(`/instance/connect/${number.instance}`);
  return result.base64 ? report(number, "qr", result.base64) : report(number, "off");
}

// Número criado no CRM entra sozinho; desligado no CRM sai deste computador
async function syncNumbers() {
  const wanted = (await db("whatsapp_ponte_numeros")) ?? [];

  for (const number of [...numbers.values()]) {
    if (wanted.some((item) => item.id === number.id)) continue;
    numbers.delete(number.id);
    await evolution(`/instance/logout/${number.instance}`, undefined, { method: "DELETE" }).catch(() => null);
    await evolution(`/instance/delete/${number.instance}`, undefined, { method: "DELETE" });
    log(`${number.name}: desligado.`);
  }

  for (const item of wanted) {
    const known = numbers.get(item.id);
    if (known) {
      known.name = item.name;
      continue;
    }
    const number = { ...item, instance: `escola-${item.id}`, state: null, qr: null };
    await prepareInstance(number.instance);
    numbers.set(number.id, number);
    await checkConnection(number);
  }
}

// Um número com problema não para os outros
async function checkAll() {
  for (const number of numbers.values()) {
    await checkConnection(number).catch((error) => log(`${number.name}: ${error.message}`));
  }
}

async function sendQueue() {
  const open = openNumbers();
  if (!open.length) return;
  for (const item of (await db("whatsapp_ponte_fila", { p_links: open })) ?? []) {
    const instance = numbers.get(item.link_id)?.instance;
    const sent = instance
      ? await evolution(`/message/sendText/${instance}`, toSend(item)).catch((error) => {
          log(`Uma mensagem não foi enviada: ${error.message}`);
          return null;
        })
      : null;
    await db("whatsapp_ponte_enviada", { p_id: item.id, p_wa_id: sent?.key?.id ?? null });
    await sleep(1200);
  }
}

/* ---------- Arquivos pedidos no painel ---------- */

async function uploadFile({ link_id: linkId, wa_id: waId, path, mime, size }) {
  if (size > MAX_FILE) throw new Error("maior que 45 MB");

  const file = await evolution(`/chat/getBase64FromMediaMessage/${numbers.get(linkId)?.instance}`, { message: { key: { id: waId } } }, { timeout: 120_000 });
  if (!file?.base64) throw new Error("o WhatsApp não tem mais o arquivo");

  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const response = await fetch(`${env.VITE_SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: {
      apikey: key,
      // Chave antiga (JWT) também vai no Authorization
      ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}),
      "Content-Type": mime || file.mimetype || "application/octet-stream",
    },
    body: Buffer.from(file.base64, "base64"),
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) throw new Error(`envio recusado (${response.status})`);
}

async function sendFiles() {
  const open = openNumbers();
  if (!open.length) return;
  const wanted = (await db("whatsapp_ponte_arquivos", { p_links: open })) ?? [];
  await Promise.all(
    wanted.map(async (item) => {
      const ok = await uploadFile(item).then(
        () => true,
        (error) => log(`Um arquivo não abriu: ${error.message}`),
      );
      await db("whatsapp_ponte_arquivo_pronto", { p_id: item.id, p_ok: ok === true });
    }),
  );
}

async function every(ms, action, label) {
  for (;;) {
    await action().catch((error) => log(`${label}: ${error.message}`));
    await sleep(ms);
  }
}

try {
  // Confere a chave antes de subir qualquer coisa
  const found = await db("whatsapp_ponte_numeros");
  startDocker();
  await waitEvolution();
  await listen();
  log("Ponte ligada. Deixe esta janela aberta.");
  if (!found?.length) log("Nenhum número ainda: no CRM, abra Conversas e adicione um.");
  every(5000, syncNumbers, "Números");
  every(30_000, checkAll, "Conexão");
  every(2000, sendQueue, "Envio");
  every(2000, sendFiles, "Arquivos");
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
