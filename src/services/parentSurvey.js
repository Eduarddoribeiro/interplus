import { supabase } from "../lib/supabase";

/**
 * Pesquisa dos pais. O público não lê a tabela de respostas:
 * só grava pela função public_survey_submit. Nome e WhatsApp só
 * chegam quando a família escolhe deixar o contato.
 */
export async function submitParentSurvey(payload) {
  const { error } = await supabase.rpc("public_survey_submit", { p: payload });

  if (error) {
    // Mensagens da função vêm em português
    if (error.code === "P0001" && error.message) throw new Error(error.message);
    throw error;
  }
}

/**
 * Painel: todas as respostas do ano (a equipe lê pelo is_staff()).
 */
export async function getSurveyResponses(season) {
  const { data, error } = await supabase
    .from("parent_survey_responses")
    .select("id, answered_on, rating, ratings, best, improve, suggestion, stay, category, contact_name, contact_phone")
    .eq("season", season)
    .order("answered_on", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

/**
 * Painel: apaga uma resposta (teste ou envio repetido). Não há desfazer.
 */
export async function deleteSurveyResponse(id) {
  const { error } = await supabase.from("parent_survey_responses").delete().eq("id", id);
  if (error) throw error;
}
