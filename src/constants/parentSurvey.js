/*
 * Pesquisa anônima dos pais (/pesquisa).
 *
 * Os códigos (value) são os que o banco aceita em
 * public_survey_submit; mudar um código exige mudar o SQL também.
 */

// Ano avaliado. Para a pesquisa do ano seguinte, trocar aqui.
export const SURVEY_SEASON = 2026;

export const SURVEY_PARTS = [
  { value: "training", label: "Treinos e metodologia" },
  { value: "coaches", label: "Professores" },
  { value: "communication", label: "Comunicação com a família" },
  { value: "schedule", label: "Horários e locais" },
  { value: "structure", label: "Estrutura e material" },
];

export const SURVEY_SCALE = [
  { value: "improve", label: "Melhorar" },
  { value: "good", label: "Bom" },
  { value: "great", label: "Ótimo" },
];

export const SURVEY_STAY = [
  { value: "yes", label: "Sim" },
  { value: "maybe", label: "Talvez" },
  { value: "no", label: "Não" },
];

export const SURVEY_CATEGORY = [
  { value: "sub09", label: "Sub-09" },
  { value: "sub11", label: "Sub-11" },
  { value: "other", label: "Outra" },
];

// Limite das respostas abertas (o banco corta no mesmo tamanho)
export const SURVEY_TEXT_MAX = 2000;
