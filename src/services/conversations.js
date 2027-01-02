import { supabase } from "../lib/supabase";

/*
 * Conversas (whatsapp_chats e whatsapp_messages). O banco só devolve as
 * de quem está logado. Enviar é pôr na fila: quem envia é a ponte
 * (scripts/whatsapp/ponte.mjs).
 */
const CHAT = "id, address, name, is_group, unread, pinned, archived, note, last_body, last_kind, last_from_me, last_status, last_message_at, created_at";
const MESSAGE = "id, wa_id, from_me, author, kind, body, reply_wa_id, status, sent_at";

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export async function getChats() {
  return unwrap(await supabase.from("whatsapp_chats").select(CHAT).order("last_message_at", { ascending: false, nullsFirst: false }).limit(500)) ?? [];
}

// As `limit` mais recentes, da mais antiga para a mais nova
export async function getMessages(chatId, limit = 100) {
  const rows = unwrap(
    await supabase.from("whatsapp_messages").select(MESSAGE).eq("chat_id", chatId).order("sent_at", { ascending: false }).limit(limit),
  );
  return (rows ?? []).reverse();
}

// unread, pinned, archived ou note
export async function updateChat(id, values) {
  unwrap(await supabase.from("whatsapp_chats").update(values).eq("id", id));
}

export async function deleteChat(id) {
  unwrap(await supabase.from("whatsapp_chats").delete().eq("id", id));
}

export async function sendMessage(chatId, body, replyWaId = null) {
  return unwrap(await supabase.rpc("whatsapp_send", { p_chat: chatId, p_body: body, p_reply_wa_id: replyWaId }));
}

export async function startChat(phone, name) {
  return unwrap(await supabase.rpc("whatsapp_start", { p_phone: phone, p_name: name ?? null }));
}

// null sem chave; senão { state, qr, seen_at, online }
export async function getLinkStatus() {
  return unwrap(await supabase.rpc("whatsapp_status"))?.[0] ?? null;
}

export async function createLinkKey() {
  return unwrap(await supabase.rpc("whatsapp_key_create"));
}

export async function revokeLinkKey() {
  unwrap(await supabase.rpc("whatsapp_key_revoke"));
}

// Para o contador do menu: conversas com mensagem não lida
export async function countUnreadChats() {
  const rows = unwrap(await supabase.from("whatsapp_chats").select("id, unread, archived").gte("unread", 1).limit(100)) ?? [];
  return rows.filter((chat) => !chat.archived).length;
}
