import { supabase } from "../lib/supabase";

/*
 * Pesquisas dos pais (escola e secretaria). `survey` é uma das
 * configurações de constants/parentSurvey.js. O público não lê as
 * tabelas de respostas: só grava pela função de cada pesquisa. Nome e
 * WhatsApp só chegam quando a família escolhe deixar o contato.
 */
export async function submitSurvey(survey, payload) {
  const { error } = await supabase.rpc(survey.rpc, { p: payload });

  if (error) {
    // Mensagens da função vêm em português
    if (error.code === "P0001" && error.message) throw new Error(error.message);
    throw error;
  }
}

/**
 * Painel: todas as respostas do ano (a equipe lê pelo is_staff()).
 */
export async function getSurveyResponses(survey) {
  const { data, error } = await supabase
    .from(survey.table)
    .select(survey.columns)
    .eq("season", survey.season)
    .order("answered_on", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

/**
 * Painel: apaga uma resposta (teste ou envio repetido). Não há desfazer.
 */
export async function deleteSurveyResponse(survey, id) {
  const { error } = await supabase.from(survey.table).delete().eq("id", id);
  if (error) throw error;
}
