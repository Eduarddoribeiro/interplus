import { supabase } from "../lib/supabase";

/*
 * Meu quadro (staff_board_cards). O banco só devolve os cards de quem
 * está logado, dá o número e cuida da data de conclusão.
 */
const SELECT = "id, number, title, notes, board_column, priority, due_date, checklist, position, done_on, created_at, is_dev, dev_status, dev_note, dev_link";

const clean = (values) => ({
  title: values.title.trim(),
  notes: values.notes?.trim() || null,
  board_column: values.board_column,
  priority: values.priority,
  due_date: values.due_date || null,
  done_on: values.board_column === "done" ? values.done_on || null : null,
  is_dev: Boolean(values.is_dev),
  checklist: values.checklist.filter((item) => item.text.trim()).map((item) => ({ text: item.text.trim(), done: Boolean(item.done) })),
});

export async function getMyCards() {
  const { data, error } = await supabase.from("staff_board_cards").select(SELECT).order("position");
  if (error) throw error;

  return data ?? [];
}

export async function createCard(values, position) {
  const { data, error } = await supabase.from("staff_board_cards").insert({ ...clean(values), position }).select(SELECT).single();
  if (error) throw error;

  return data;
}

export async function updateCard(id, values) {
  const { data, error } = await supabase.from("staff_board_cards").update(clean(values)).eq("id", id).select(SELECT).single();
  if (error) throw error;

  return data;
}

// Muda de coluna ou de lugar. done_on: null deixa o banco pôr a data de hoje
export async function moveCard(id, { board_column, position, done_on = null }) {
  const { data, error } = await supabase
    .from("staff_board_cards")
    .update({ board_column, position, done_on })
    .eq("id", id)
    .select(SELECT)
    .single();
  if (error) throw error;

  return data;
}

export async function deleteCard(id) {
  const { error } = await supabase.from("staff_board_cards").delete().eq("id", id);
  if (error) throw error;
}

/* Esteira: chave que deixa o script ler a fila de programação */

// null quando está desligada; senão { created_at, last_used_at, full_board }
export async function getPipelineStatus() {
  const { data, error } = await supabase.rpc("staff_board_key_status");
  if (error) throw error;

  return data?.[0] ?? null;
}

export async function createPipelineKey() {
  const { data, error } = await supabase.rpc("staff_board_key_create");
  if (error) throw error;

  return data;
}

export async function revokePipelineKey() {
  const { error } = await supabase.rpc("staff_board_key_revoke");
  if (error) throw error;
}

// Deixa (ou não) o Claude ver e mudar o quadro inteiro, pelo MCP
export async function setPipelineFullBoard(full) {
  const { error } = await supabase.rpc("staff_board_key_set_full", { p_full: full });
  if (error) throw error;
}
