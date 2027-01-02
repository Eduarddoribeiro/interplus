import { supabase } from "../lib/supabase";

/*
 * Conversas (whatsapp_chats e whatsapp_messages). O banco só devolve as
 * de quem está logado. Enviar é pôr na fila: quem envia é a ponte
 * (scripts/whatsapp/ponte.mjs).
 */
const CHAT = "id, link_id, address, name, is_group, unread, pinned, archived, note, last_body, last_kind, last_from_me, last_status, last_message_at, created_at";
const MESSAGE = "id, wa_id, from_me, author, kind, body, reply_wa_id, status, sent_at, file, file_status, file_path, file_at";
const BUCKET = "conversas";
const KEEP_DAYS = 30;

const unwrap = ({ data, error }) => {
  // P0001: aviso escrito por nós no banco, em português; a tela mostra como está
  if (error?.code === "P0001") throw new Error(error.message);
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
  // Os arquivos saem antes: sem a mensagem, ninguém mais saberia o caminho
  const rows = unwrap(await supabase.from("whatsapp_messages").select("id, file_path").eq("chat_id", id).eq("file_status", "ready"));
  await removeFiles(rows ?? []);
  unwrap(await supabase.from("whatsapp_chats").delete().eq("id", id));
}

async function removeFiles(rows) {
  // O Storage apaga até 1000 por vez
  for (let start = 0; start < rows.length; start += 500) {
    unwrap(await supabase.storage.from(BUCKET).remove(rows.slice(start, start + 500).map((row) => row.file_path)));
  }
}

// Pede à ponte para trazer o arquivo; ele aparece na próxima leitura
export async function requestFile(messageId) {
  unwrap(await supabase.rpc("whatsapp_file_request", { p_message: messageId }));
}

// Links que valem 1 hora: Map caminho → endereço
export async function getFileUrls(paths) {
  const rows = unwrap(await supabase.storage.from(BUCKET).createSignedUrls(paths, 60 * 60)) ?? [];
  return new Map(rows.filter((row) => row.signedUrl).map((row) => [row.path, row.signedUrl]));
}

// Arquivo aberto há mais de 30 dias sai do CRM; a mensagem fica
export async function removeOldFiles() {
  const limit = new Date(Date.now() - KEEP_DAYS * 86_400_000).toISOString();
  const rows = unwrap(await supabase.from("whatsapp_messages").select("id, file_path").eq("file_status", "ready").lte("file_at", limit).limit(500)) ?? [];
  if (!rows.length) return;
  await removeFiles(rows);
  unwrap(await supabase.rpc("whatsapp_files_forget", { p_ids: rows.map((row) => row.id) }));
}

export async function sendMessage(chatId, body, replyWaId = null) {
  return unwrap(await supabase.rpc("whatsapp_send", { p_chat: chatId, p_body: body, p_reply_wa_id: replyWaId }));
}

// linkId: de qual número da escola sai a conversa
export async function startChat(linkId, phone, name) {
  return unwrap(await supabase.rpc("whatsapp_start", { p_link: linkId, p_phone: phone, p_name: name ?? null }));
}

// null sem chave; senão { online, numbers: [{ id, name, active, state, qr }] }
export async function getLinkStatus() {
  return unwrap(await supabase.rpc("whatsapp_status")) ?? null;
}

export async function createLinkKey() {
  return unwrap(await supabase.rpc("whatsapp_key_create"));
}

export async function revokeLinkKey() {
  unwrap(await supabase.rpc("whatsapp_key_revoke"));
}

// Cria um número, ou muda o nome e religa o que já existe
export async function saveNumber(name, id = null) {
  return unwrap(await supabase.rpc("whatsapp_number_save", { p_name: name, p_id: id }));
}

export async function turnOffNumber(id) {
  unwrap(await supabase.rpc("whatsapp_number_off", { p_id: id }));
}

// Para o contador do menu: conversas com mensagem não lida
export async function countUnreadChats() {
  const rows = unwrap(await supabase.from("whatsapp_chats").select("id, unread, archived").gte("unread", 1).limit(100)) ?? [];
  return rows.filter((chat) => !chat.archived).length;
}
