import { supabase } from "../../lib/supabase";

// Parceiros do Portal da Família (todos, inclusive os inativos)
export async function getPartners() {
  const { data, error } = await supabase
    .from("partners")
    .select("*")
    .order("sort")
    .order("name");

  if (error) throw error;

  return data ?? [];
}

export async function savePartner(id, partner) {
  const row = { ...partner, updated_at: new Date().toISOString() };
  const query = id
    ? supabase.from("partners").update(row).eq("id", id)
    : supabase.from("partners").insert(row);

  const { data, error } = await query.select().single();

  if (error) throw error;

  return data;
}
