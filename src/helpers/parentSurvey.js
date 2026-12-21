import { SURVEY_PARTS, SURVEY_QUESTIONS, SURVEY_SCALE, SURVEY_STAY } from "../constants/parentSurvey";

const countBy = (rows, read, values) =>
  Object.fromEntries(values.map((value) => [value, rows.filter((row) => read(row) === value).length]));

/*
 * Resumo das respostas da pesquisa dos pais para a tela do painel.
 * Só conta; quem deixou contato aparece em `contacts`, o resto
 * continua sem nome.
 */
export function summarizeSurvey(rows, surveyParts = SURVEY_PARTS) {
  const total = rows.length;
  const ratingSum = rows.reduce((sum, row) => sum + row.rating, 0);
  const scale = SURVEY_SCALE.map((item) => item.value);

  // Cada parte: quantos deram cada conceito; a com mais "melhorar" primeiro
  const parts = surveyParts.map((part) => {
    const counts = countBy(rows, (row) => row.ratings?.[part.value], scale);
    const answered = scale.reduce((sum, value) => sum + counts[value], 0);
    return { ...part, counts, answered };
  }).sort((a, b) => share(b, "improve") - share(a, "improve") || b.answered - a.answered);

  return {
    total,
    average: total ? ratingSum / total : null,
    ratings: countBy(rows, (row) => row.rating, [5, 4, 3, 2, 1]),
    parts,
    stay: countBy(rows, (row) => row.stay, SURVEY_STAY.map((item) => item.value)),
    stayAnswered: rows.filter((row) => row.stay).length,
    contacts: rows.filter((row) => row.contact_phone),
    lastAnswer: rows.reduce((last, row) => (!last || row.answered_on > last ? row.answered_on : last), null),
  };
}

function share(part, value) {
  return part.answered ? part.counts[value] / part.answered : 0;
}

const normalize = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/*
 * Respostas com algum texto, das mais recentes para as mais antigas.
 * `question` limita a uma pergunta; `search` procura sem acento e
 * sem diferenciar maiúsculas.
 */
export function surveyComments(
  rows,
  { question = "", search = "", category = "", questions = SURVEY_QUESTIONS } = {},
) {
  const keys = question ? [question] : questions.map((item) => item.value);
  const term = normalize(search.trim());

  return rows
    .filter((row) => !category || row.category === category)
    .map((row) => ({ row, answers: keys.filter((key) => row[key]).map((key) => ({ key, text: row[key] })) }))
    .filter(({ answers }) => answers.length)
    .filter(({ answers }) => !term || answers.some(({ text }) => normalize(text).includes(term)))
    .sort((a, b) => b.row.answered_on.localeCompare(a.row.answered_on));
}

// "4,3" com vírgula, como se escreve aqui
export const formatAverage = (value) => (value == null ? "-" : value.toFixed(1).replace(".", ","));
