/* Regras da tela Conversas. Funções puras, com teste ao lado. */

/* Igual a whatsapp_chat_key no banco: com ou sem o nono dígito, com ou
 * sem o 55, é a mesma pessoa. */
export function phoneKey(input) {
  const text = String(input ?? "");
  if (text.includes("@")) return text;

  const digits = text.replace(/\D/g, "");
  const full = digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;

  return /^55\d{10,11}$/.test(full) ? full.slice(0, 4) + full.slice(-8) : full;
}

export const KIND_LABEL = {
  audio: "Áudio",
  image: "Foto",
  video: "Vídeo",
  document: "Documento",
  sticker: "Figurinha",
  location: "Localização",
  contact: "Contato",
  other: "Mensagem",
};

export function messageText(kind, body) {
  if (!kind || kind === "text") return body ?? "";

  return body ? `${KIND_LABEL[kind]}: ${body}` : KIND_LABEL[kind] ?? KIND_LABEL.other;
}

// "(51) 99999-8888"; grupo e número oculto não têm telefone para mostrar
export function chatPhone(chat) {
  if (chat.is_group || chat.address.includes("@")) return "";

  const digits = chat.address.replace(/^55(?=\d{10,11}$)/, "");
  return digits.length < 10 ? chat.address : `(${digits.slice(0, 2)}) ${digits.slice(2, -4)}-${digits.slice(-4)}`;
}

const guardianPhones = (student) => (student.student_guardians ?? []).map((link) => link.guardians?.phone).filter(Boolean);

/* Contatos e alunos de cada telefone. Irmãos dividem o número, então um
 * telefone pode ter mais de uma criança. */
export function familyIndex(contacts = [], students = []) {
  const index = new Map();
  const at = (phone) => {
    const key = phoneKey(phone);
    if (!/^55\d{10}$/.test(key)) return null;
    if (!index.has(key)) index.set(key, { contacts: [], students: [] });
    return index.get(key);
  };

  contacts.forEach((contact) => at(contact.phone)?.contacts.push(contact));
  students.forEach((student) => {
    new Set(guardianPhones(student).map(phoneKey)).forEach((phone) => at(phone)?.students.push(student));
  });

  return index;
}

export const familyOf = (chat, index) => index.get(phoneKey(chat.address)) ?? { contacts: [], students: [] };

// Nome do cadastro vale mais que o nome que a pessoa pôs no WhatsApp
export function chatName(chat, family) {
  if (chat.is_group) return chat.name || "Grupo";

  return family?.contacts.find((contact) => contact.responsible_name)?.responsible_name || chat.name || chatPhone(chat) || "Número oculto";
}

export function childrenNames(family) {
  const names = [...family.students.map((s) => s.name), ...family.contacts.map((c) => c.child_name)].filter(Boolean);
  return [...new Map(names.map((name) => [name.trim().toLowerCase(), name.trim()])).values()];
}

const plain = (text) => String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const CHAT_FILTERS = [
  { value: "all", label: "Todas" },
  { value: "unread", label: "Não lidas" },
  { value: "new", label: "Sem cadastro" },
  { value: "groups", label: "Grupos" },
  { value: "archived", label: "Arquivadas" },
];

export function visibleChats(chats, { filter = "all", linkId = "", search = "", index = new Map() } = {}) {
  const term = plain(search.trim());
  const digits = search.replace(/\D/g, "");

  return chats
    .filter((chat) => {
      if (chat.archived !== (filter === "archived")) return false;
      if (linkId && chat.link_id !== linkId) return false;
      const family = familyOf(chat, index);
      if (filter === "unread" && !chat.unread) return false;
      if (filter === "groups" && !chat.is_group) return false;
      if (filter === "new" && (chat.is_group || family.contacts.length || family.students.length)) return false;
      if (!term) return true;

      const text = plain([chatName(chat, family), chat.name, ...childrenNames(family), chat.last_body].join(" "));
      return text.includes(term) || (digits.length >= 4 && chat.address.includes(digits));
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || String(b.last_message_at ?? b.created_at).localeCompare(String(a.last_message_at ?? a.created_at)));
}

const dayOf = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export function dayLabel(iso, now = new Date()) {
  const date = new Date(iso);
  const days = Math.round((dayOf(now) - dayOf(date)) / 86400000);

  if (days <= 0) return "Hoje";
  if (days === 1) return "Ontem";
  if (days < 7) return date.toLocaleDateString("pt-BR", { weekday: "long" });
  return date.toLocaleDateString("pt-BR");
}

export const hourLabel = (iso) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

// Na lista: hora se for de hoje, senão o dia
export function listTime(iso, now = new Date()) {
  if (!iso) return "";
  const label = dayLabel(iso, now);

  return label === "Hoje" ? hourLabel(iso) : label;
}

/* Mensagens prontas para desenhar: `day` no primeiro balão do dia,
 * `first` no primeiro de uma sequência da mesma pessoa, `reply` com a
 * mensagem citada. */
export function threadRows(messages, now = new Date()) {
  const byWaId = new Map(messages.filter((m) => m.wa_id).map((m) => [m.wa_id, m]));
  let lastDay = null;
  let lastWho = null;

  return messages.map((message) => {
    const label = dayLabel(message.sent_at, now);
    const day = label === lastDay ? null : label;
    const who = message.from_me ? "me" : message.author ?? "other";
    const first = Boolean(day) || who !== lastWho;
    lastDay = label;
    lastWho = who;

    return { ...message, day, first, reply: message.reply_wa_id ? byWaId.get(message.reply_wa_id) ?? null : null };
  });
}

// "/" no começo abre as respostas prontas; o resto filtra pelo título
export function matchReplies(text, replies) {
  if (!text.startsWith("/")) return [];
  const term = plain(text.slice(1).trim());

  return replies.filter((reply) => plain(reply.title).includes(term));
}

/* Situação da ligação de um número.
 * status: o que whatsapp_status devolve, ou null sem chave. */
export function numberStage(status, linkId) {
  const number = status?.numbers.find((item) => item.id === linkId);
  if (!status) return "none";
  if (!number?.active) return "inactive";
  return status.online ? number.state : "offline";
}

// Faixa no topo da tela: o primeiro problema a resolver, ou null
export function linkNotice(status) {
  if (!status) return "O WhatsApp da escola ainda não está conectado.";
  const active = status.numbers.filter((number) => number.active);
  if (!active.length) return "Falta adicionar o número da escola.";
  if (!status.online) return "Computador desligado ou ponte parada. O que você enviar fica na fila por 30 minutos.";

  const names = (state) => active.filter((number) => number.state === state).map((number) => number.name).join(" e ");
  if (names("qr")) return `Falta ler o QR Code: ${names("qr")}.`;
  return names("off") ? `WhatsApp desconectado: ${names("off")}.` : null;
}

/* ---------- Áudio, foto, vídeo e documento ---------- */

const FILE_KINDS = ["audio", "image", "video", "document", "sticker"];
// Programa disfarçado de documento: o painel não abre
const RISKY = /\.(exe|msi|bat|cmd|com|scr|pif|js|jse|vbs|vbe|wsf|ps1|jar|apk|lnk|reg|hta|iso|dll|html?|svg)$/i;

/* Situação do arquivo de uma mensagem:
 * none (não é arquivo), risky, ready, loading, failed ou idle. */
export function fileStage(message) {
  if (!FILE_KINDS.includes(message.kind)) return "none";
  if (message.kind === "document" && RISKY.test(message.file?.name ?? message.body ?? "")) return "risky";
  if (message.file_status === "ready") return "ready";
  if (message.file_status === "failed") return "failed";
  // Computador desligou no meio: depois de 5 minutos dá para pedir de novo
  const stuck = message.file_at && Date.now() - new Date(message.file_at) > 5 * 60_000;
  return message.file_status && !stuck ? "loading" : "idle";
}

// Como no WhatsApp, foto, figurinha e áudio abrem sozinhos; em grupo, só ao tocar
export function opensAlone(message, isGroup) {
  return !isGroup && ["image", "sticker", "audio"].includes(message.kind) && fileStage(message) === "idle" && Boolean(message.wa_id);
}

export function clockLabel(seconds) {
  const total = Math.max(0, Math.round(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function sizeLabel(bytes) {
  if (!bytes) return "";
  return bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} kB` : `${(bytes / 1_000_000).toFixed(1).replace(".", ",")} MB`;
}

// PDF abre no navegador; o resto baixa com o nome certo
export function documentLink(url, message) {
  const name = message.file?.name ?? message.body ?? "documento";
  if (message.file?.mime === "application/pdf") return url;
  return `${url}${url.includes("?") ? "&" : "?"}download=${encodeURIComponent(name)}`;
}

export function mapLink(file) {
  const valid = Number.isFinite(file?.lat) && Number.isFinite(file?.lng);
  return valid ? `https://www.google.com/maps/search/?api=1&query=${file.lat},${file.lng}` : null;
}
