import { describe, expect, it } from "vitest";

import { formatAverage, summarizeSurvey, surveyComments } from "./parentSurvey";
import { OFFICE_SURVEY, OFFICE_SURVEY_PARTS, isSurveyClosed, surveyClosed } from "../constants/parentSurvey";

const row = (fields) => ({
  answered_on: "2026-12-18",
  rating: 4,
  ratings: {},
  best: null,
  improve: null,
  suggestion: null,
  stay: null,
  category: null,
  contact_name: null,
  contact_phone: null,
  ...fields,
});

describe("summarizeSurvey", () => {
  it("sem respostas não quebra", () => {
    const summary = summarizeSurvey([]);
    expect(summary.total).toBe(0);
    expect(summary.average).toBeNull();
    expect(summary.lastAnswer).toBeNull();
    expect(formatAverage(summary.average)).toBe("-");
  });

  it("calcula a média, as notas e quem continua", () => {
    const summary = summarizeSurvey([
      row({ rating: 5, stay: "yes" }),
      row({ rating: 4, stay: "yes", answered_on: "2026-12-20" }),
      row({ rating: 3, stay: "maybe" }),
      row({ rating: 5 }),
    ]);

    expect(summary.total).toBe(4);
    expect(formatAverage(summary.average)).toBe("4,3");
    expect(summary.ratings).toEqual({ 5: 2, 4: 1, 3: 1, 2: 0, 1: 0 });
    expect(summary.stay).toEqual({ yes: 2, maybe: 1, no: 0 });
    expect(summary.stayAnswered).toBe(3);
    expect(summary.lastAnswer).toBe("2026-12-20");
  });

  it("põe primeiro a parte com mais pedidos de melhora", () => {
    const summary = summarizeSurvey([
      row({ ratings: { training: "great", schedule: "improve" } }),
      row({ ratings: { training: "good", schedule: "improve", coaches: "great" } }),
    ]);

    expect(summary.parts[0].value).toBe("schedule");
    expect(summary.parts[0].counts).toEqual({ improve: 2, good: 0, great: 0 });
    expect(summary.parts.find((part) => part.value === "training").answered).toBe(2);
  });

  it("separa só quem deixou contato", () => {
    const summary = summarizeSurvey([row({}), row({ contact_name: "Ana", contact_phone: "00900000000" })]);
    expect(summary.contacts).toHaveLength(1);
    expect(summary.contacts[0].contact_name).toBe("Ana");
  });
});

describe("surveyComments", () => {
  const rows = [
    row({ best: "Os treinos de sábado", answered_on: "2026-12-18", category: "sub09" }),
    row({ improve: "Comunicação dos horários", answered_on: "2026-12-19", category: "sub11" }),
    row({ rating: 5 }),
  ];

  it("ignora quem não escreveu nada e mostra os mais recentes primeiro", () => {
    const list = surveyComments(rows);
    expect(list).toHaveLength(2);
    expect(list[0].row.answered_on).toBe("2026-12-19");
  });

  it("filtra por pergunta, categoria e busca sem acento", () => {
    expect(surveyComments(rows, { question: "best" })).toHaveLength(1);
    expect(surveyComments(rows, { category: "sub11" })).toHaveLength(1);
    expect(surveyComments(rows, { search: "COMUNICACAO" })[0].answers[0].key).toBe("improve");
    expect(surveyComments(rows, { search: "piscina" })).toHaveLength(0);
  });
});

describe("pesquisa da secretaria", () => {
  it("conta as partes do atendimento", () => {
    const summary = summarizeSurvey(
      [row({ ratings: { speed: "improve", courtesy: "great" } }), row({ ratings: { speed: "improve" } })],
      OFFICE_SURVEY_PARTS,
    );
    expect(summary.parts).toHaveLength(OFFICE_SURVEY_PARTS.length);
    expect(summary.parts[0].value).toBe("speed");
    expect(summary.parts[0].counts.improve).toBe(2);
  });

  it("comentários só da pergunta dela", () => {
    const rows = [row({ improve: "Responder mais rápido", best: "não existe nesta pesquisa" })];
    const list = surveyComments(rows, { questions: OFFICE_SURVEY.questions });
    expect(list[0].answers.map((item) => item.key)).toEqual(["improve"]);
  });

  it("fica aberta até 10/01/2027", () => {
    expect(isSurveyClosed(OFFICE_SURVEY, new Date("2026-12-24T09:00:00-03:00"))).toBe(false);
    expect(isSurveyClosed(OFFICE_SURVEY, new Date("2027-01-11T00:00:01-03:00"))).toBe(true);
  });
});

describe("surveyClosed", () => {
  it("fecha depois do último dia, no horário de Brasília", () => {
    expect(surveyClosed(new Date("2026-12-23T23:00:00-03:00"))).toBe(false);
    expect(surveyClosed(new Date("2026-12-24T00:00:01-03:00"))).toBe(true);
  });
});
