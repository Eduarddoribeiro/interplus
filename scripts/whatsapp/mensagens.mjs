/* Traduz os avisos da Evolution para o formato do banco. Funções puras. */

const KINDS = {
  conversation: "text",
  extendedTextMessage: "text",
  audioMessage: "audio",
  imageMessage: "image",
  videoMessage: "video",
  ptvMessage: "video",
  documentMessage: "document",
  stickerMessage: "sticker",
  locationMessage: "location",
  liveLocationMessage: "location",
  contactMessage: "contact",
  contactsArrayMessage: "contact",
};

// Não são mensagens de conversa: reação, edição, apagar, votos, chaves
const IGNORED = /^(reactionMessage|encReactionMessage|protocolMessage|editedMessage|pollUpdateMessage|senderKeyDistributionMessage|messageContextInfo)$/;

/* Endereço da conversa: só dígitos para pessoa; grupo e número oculto
 * (@lid) ficam inteiros. Status, canal e lista de transmissão: null. */
export function toAddress(key = {}) {
  const jids = [key.remoteJid, key.remoteJidAlt].filter(Boolean).map((jid) => String(jid).replace(/:\d+(?=@)/, ""));
  const group = jids.find((jid) => jid.endsWith("@g.us"));
  if (group) return group;

  const person = jids.find((jid) => /^\d+@(s\.whatsapp\.net|c\.us)$/.test(jid));
  if (person) return person.split("@")[0];

  return jids.find((jid) => /^\d+@lid$/.test(jid)) ?? null;
}

export function toMessage(data, groupName = null) {
  const key = data?.key ?? {};
  const address = toAddress(key);
  const content = data?.message ?? {};
  const type = KINDS[data?.messageType] ? data.messageType : Object.keys(content).find((name) => KINDS[name]) ?? data?.messageType;
  if (!address || !key.id || !type || IGNORED.test(type)) return null;

  const part = content[type];
  const body = typeof part === "string" ? part : part?.text ?? part?.caption ?? part?.fileName ?? part?.displayName ?? part?.name ?? null;
  const isGroup = address.endsWith("@g.us");
  const fromMe = key.fromMe === true;
  const person = fromMe ? null : data.pushName || null;
  const context = data.contextInfo?.stanzaId ? data.contextInfo : part?.contextInfo;

  return {
    wa_id: key.id,
    address,
    is_group: isGroup,
    name: isGroup ? groupName : person,
    author: isGroup ? person : null,
    from_me: fromMe,
    kind: KINDS[type] ?? "other",
    body,
    reply_wa_id: context?.stanzaId ?? null,
    sent_at: Number(data.messageTimestamp) || Math.floor(Date.now() / 1000),
  };
}

export function toTick(data) {
  const status = { DELIVERY_ACK: "delivered", READ: "read", PLAYED: "read" }[data?.status];
  const waId = data?.keyId ?? data?.key?.id;
  return status && waId && data.fromMe !== false ? { wa_id: waId, status } : null;
}

// O que mandar à Evolution para cada mensagem da fila
export function toSend(item) {
  const jid = item.address.includes("@") ? item.address : `${item.address}@s.whatsapp.net`;
  return {
    number: item.address,
    text: item.body,
    ...(item.reply_wa_id && item.reply_from_me != null
      ? { quoted: { key: { id: item.reply_wa_id, remoteJid: jid, fromMe: item.reply_from_me }, message: { conversation: item.reply_body ?? "" } } }
      : {}),
  };
}
