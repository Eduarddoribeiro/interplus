import { supabase } from "../lib/supabase";

/*
 * Meu quadro (staff_board_cards). O banco só devolve os cards de quem
 * está logado, dá o número e cuida da data de conclusão.
 */
const SELECT = "id, number, title, notes, board_column, priority, due_date, checklist, position, done_on, created_at";

const clean = (values) => ({
  title: values.title.trim(),
  notes: values.notes?.trim() || null,
  board_column: values.board_column,
  priority: values.priority,
  due_date: values.due_date || null,
  done_on: values.board_column === "done" ? values.done_on || null : null,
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
