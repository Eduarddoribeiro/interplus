import { supabase } from "../lib/supabase";

import { getTrialOptions, groupTrialOptions } from "./publicRegistration";

/** Locais ativos, para "Onde são os treinos?". */
export async function getSiteLocations() {
  const { data, error } = await supabase
    .from("locations")
    .select("id, name, address")
    .eq("active", true)
    .order("name");

  if (error) throw error;

  return data ?? [];
}

/**
 * Categorias ativas, cada uma com as turmas ABERTAS (mesma regra do
 * formulário público: sem turma aberta, a família vai para a lista
 * de interesse).
 */
export async function getSiteCategories() {
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, min_age, max_age")
    .eq("active", true)
    .order("order_index");

  if (error) throw error;

  return Promise.all(
    (data ?? [])
      .filter((category) => category.min_age != null)
      .map(async (category) => ({ ...category, groups: groupTrialOptions(await getTrialOptions(category.id)) })),
  );
}
