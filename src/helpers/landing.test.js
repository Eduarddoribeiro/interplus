import { describe, expect, it } from "vitest";

import { activeBenefits, categoryForAge, formatSchedules, phaseForAge, subForAge } from "./landing";

const schedule = (weekday, start, end) => ({ weekday, start_time: `${start}:00`, end_time: `${end}:00` });

describe("idade na página inicial", () => {
  it("dá a categoria pela idade que completa no ano", () => {
    expect([4, 5, 8, 9, 12, 17].map(subForAge)).toEqual(["Sub-5", "Sub-5", "Sub-9", "Sub-9", "Sub-13", "Sub-17"]);
  });

  it("acha a categoria do banco e ignora a que está sem idade", () => {
    const categories = [
      { id: 1, min_age: null, max_age: null },
      { id: 2, min_age: 8, max_age: 9 },
    ];
    expect(categoryForAge(categories, 9).id).toBe(2);
    expect(categoryForAge(categories, 12)).toBeNull();
  });

  it("muda de fase nas idades certas", () => {
    expect([6, 7, 11, 13, 15].map((age) => phaseForAge(age).title)).toEqual([
      "Movimentos fundamentais",
      "Gestos com mais controle",
      "Habilidade e precisão",
      "Auge do desenvolvimento motor",
      "Especialização",
    ]);
  });
});

describe("horários", () => {
  it("junta os dias quando o horário é igual", () => {
    expect(formatSchedules([schedule(5, "19:00", "20:00"), schedule(2, "19:00", "20:00")])).toBe("Ter e sex, 19h às 20h");
  });

  it("separa quando o horário muda de um dia para o outro", () => {
    expect(formatSchedules([schedule(4, "19:00", "20:00"), schedule(5, "18:30", "19:30")])).toBe(
      "Qui, 19h às 20h, e sex, 18h30 às 19h30",
    );
  });
});

describe("benefícios da matrícula", () => {
  it("a matrícula grátis vale até o último dia e depois some", () => {
    const benefits = [{ text: "Seguro" }, { text: "Grátis", until: "2027-02-28" }];
    expect(activeBenefits(benefits, "2027-02-28")).toHaveLength(2);
    expect(activeBenefits(benefits, "2027-03-01")).toHaveLength(1);
  });
});
