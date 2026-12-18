import { supabase } from "../lib/supabase";

/**
 * Pesquisa anônima dos pais. O público não lê a tabela de respostas:
 * só grava pela função public_survey_submit, que não recebe nem
 * guarda nome, telefone ou qualquer ligação com os contatos.
 */
export async function submitParentSurvey(payload) {
  const { error } = await supabase.rpc("public_survey_submit", { p: payload });

  if (error) {
    // Mensagens da função vêm em português
    if (error.code === "P0001" && error.message) throw new Error(error.message);
    throw error;
  }
}
