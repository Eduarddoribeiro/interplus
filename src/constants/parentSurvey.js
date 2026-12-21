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

// Último dia para responder (horário de Brasília). Depois disso o link
// mostra "Pesquisa encerrada". Para reabrir, trocar a data aqui.
export const SURVEY_CLOSES_AT = "2026-12-23T23:59:59-03:00";

export const surveyClosed = (now = new Date()) => now > new Date(SURVEY_CLOSES_AT);

// Perguntas abertas, na ordem em que aparecem na pesquisa
export const SURVEY_QUESTIONS = [
  { value: "best", label: "O que mais funcionou" },
  { value: "improve", label: "O que mudaria" },
  { value: "suggestion", label: "Sugestão ou recado" },
];

/*
 * Pesquisa da secretaria (/pesquisa/secretaria). Separada da dos pais
 * porque a primeira já tinha sido mandada: tabela e função próprias
 * (office_survey_responses, public_office_survey_submit), mesma
 * escala de nota (1 a 5) e mesmo formato Melhorar / Bom / Ótimo.
 */
export const OFFICE_SURVEY_PARTS = [
  { value: "speed", label: "Rapidez para responder no WhatsApp" },
  { value: "solving", label: "Resolver o que você precisou" },
  { value: "enrollment", label: "Matrícula e aula experimental" },
  { value: "information", label: "Informações sobre treinos, jogos e eventos" },
  { value: "billing", label: "Mensalidade e cobrança" },
  { value: "courtesy", label: "Educação e cordialidade" },
];

export const OFFICE_SURVEY_QUESTIONS = [{ value: "improve", label: "O que a secretaria pode fazer melhor" }];

export const OFFICE_SURVEY_CLOSES_AT = "2027-01-10T23:59:59-03:00";

/*
 * As duas pesquisas como configuração das mesmas telas
 * (pages/ParentSurvey.jsx e admin/pages/ParentSurveyResults.jsx).
 */
export const SCHOOL_SURVEY = {
  key: "escola",
  name: "Escola",
  path: "/pesquisa",
  table: "parent_survey_responses",
  rpc: "public_survey_submit",
  columns: "id, answered_on, rating, ratings, best, improve, suggestion, stay, category, contact_name, contact_phone",
  sentKey: `pesquisa-pais-${SURVEY_SEASON}-enviada`,
  season: SURVEY_SEASON,
  closesAt: SURVEY_CLOSES_AT,
  parts: SURVEY_PARTS,
  questions: SURVEY_QUESTIONS,
  hasStay: true,
  pageTitle: `Pesquisa dos pais ${SURVEY_SEASON}`,
  heading: `Como foi ${SURVEY_SEASON} para a sua família?`,
  intro: "Leva uns 2 minutos e é anônima.",
  ratingTitle: `De 1 a 5, que nota você dá para a escola em ${SURVEY_SEASON}?`,
  partsTitle: "Como você avalia cada parte?",
  partsHeading: "Cada parte da escola",
  textQuestions: [
    {
      value: "best",
      label: `O que mais funcionou em ${SURVEY_SEASON}?`,
      placeholder: "Ex.: os treinos, o cuidado dos professores, os jogos",
    },
    {
      value: "improve",
      label: `O que você mudaria para ${SURVEY_SEASON + 1}?`,
      placeholder: "Horários, comunicação, uniforme, jogos, o que vier à cabeça",
    },
    { value: "suggestion", label: "Quer deixar uma sugestão ou recado?", placeholder: "Opcional" },
  ],
  closedText: `A pesquisa de ${SURVEY_SEASON} foi encerrada.`,
  searchPlaceholder: "Buscar: horário, uniforme…",
};

export const OFFICE_SURVEY = {
  key: "secretaria",
  name: "Secretaria",
  path: "/pesquisa/secretaria",
  table: "office_survey_responses",
  rpc: "public_office_survey_submit",
  columns: "id, answered_on, rating, ratings, improve, category, contact_name, contact_phone",
  sentKey: `pesquisa-secretaria-${SURVEY_SEASON}-enviada`,
  season: SURVEY_SEASON,
  closesAt: OFFICE_SURVEY_CLOSES_AT,
  parts: OFFICE_SURVEY_PARTS,
  questions: OFFICE_SURVEY_QUESTIONS,
  hasStay: false,
  pageTitle: `Pesquisa da secretaria ${SURVEY_SEASON}`,
  heading: "Como foi o atendimento da secretaria?",
  intro: "Leva menos de 1 minuto e é anônima.",
  ratingTitle: `De 1 a 5, que nota você dá para a secretaria em ${SURVEY_SEASON}?`,
  partsTitle: "Como foi cada parte do atendimento?",
  partsHeading: "Cada parte do atendimento",
  textQuestions: [
    {
      value: "improve",
      label: "O que a secretaria pode fazer melhor?",
      placeholder: "Opcional. Ex.: responder mais rápido, avisar antes, explicar melhor a cobrança",
    },
  ],
  closedText: `A pesquisa da secretaria de ${SURVEY_SEASON} foi encerrada.`,
  searchPlaceholder: "Buscar: WhatsApp, cobrança…",
};

export const SURVEYS = [SCHOOL_SURVEY, OFFICE_SURVEY];

export const isSurveyClosed = (survey, now = new Date()) => now > new Date(survey.closesAt);
