import { describe, expect, it } from "vitest";

import {
  birthLabel,
  discountLabel,
  discountValue,
  enrollmentNumber,
  featuredPartners,
  formatPhoneInput,
  initials,
  instagramLink,
  isBrMobile,
  isFamilySession,
  mapsLink,
  normalizeBrPhone,
  partnerCategories,
  partnerColors,
  PARTNER_PALETTE,
  scheduleLabel,
  searchPartners,
  shortTime,
  splitName,
  trainingWeek,
  whatsappLink,
} from "./familyPortal";

describe("normalizeBrPhone", () => {
  it("aceita celular com e sem máscara, com e sem DDI", () => {
    expect(normalizeBrPhone("(51) 9 9999-8888")).toBe("5551999998888");
    expect(normalizeBrPhone("51999998888")).toBe("5551999998888");
    expect(normalizeBrPhone("+55 51 99999-8888")).toBe("5551999998888");
  });

  it("aceita fixo, que depois é barrado por isBrMobile", () => {
    expect(normalizeBrPhone("(51) 3333-4444")).toBe("555133334444");
  });

  it("recusa número sem DDD ou incompleto", () => {
    expect(normalizeBrPhone("99999-8888")).toBeNull();
    expect(normalizeBrPhone("")).toBeNull();
    expect(normalizeBrPhone(null)).toBeNull();
    expect(normalizeBrPhone("519999988881234")).toBeNull();
  });
});

describe("isBrMobile", () => {
  it("só celular com 9 na frente", () => {
    expect(isBrMobile("5551999998888")).toBe(true);
    expect(isBrMobile("555133334444")).toBe(false);
    expect(isBrMobile(null)).toBe(false);
  });
});

describe("formatPhoneInput", () => {
  it("mascara aos poucos", () => {
    expect(formatPhoneInput("5")).toBe("(5");
    expect(formatPhoneInput("519")).toBe("(51) 9");
    expect(formatPhoneInput("5199998")).toBe("(51) 9 9998");
    expect(formatPhoneInput("51999998888")).toBe("(51) 9 9999-8888");
  });

  it("ignora o 55 colado na frente e o que passar de 11 dígitos", () => {
    expect(formatPhoneInput("5551999998888")).toBe("(51) 9 9999-8888");
    expect(formatPhoneInput("519999988889999")).toBe("(51) 9 9999-8888");
  });
});

describe("splitName e initials", () => {
  it("primeiro e último nome", () => {
    expect(splitName("Lucas da Silva Moreira")).toEqual({ first: "Lucas", last: "Moreira" });
    expect(splitName("Lucas")).toEqual({ first: "Lucas", last: "" });
    expect(splitName("  ")).toEqual({ first: "", last: "" });
  });

  it("iniciais", () => {
    expect(initials("Bella Pizza")).toBe("BP");
    expect(initials("Ótica")).toBe("ÓT");
    expect(initials("")).toBe("");
  });
});

describe("parceiros", () => {
  const list = [
    { name: "A", category: "Comer", discount: "10%", sort: 0 },
    { name: "B", category: "Saúde", discount: "20%", sort: 1 },
    { name: "C", category: "Comer", discount: "brinde", sort: 2 },
    { name: "D", category: "Casa", discount: "15% off", sort: 3 },
  ];

  it("tipos do mais cheio para o mais vazio, sem repetir", () => {
    expect(partnerCategories(list)).toEqual(["Comer", "Casa", "Saúde"]);
  });

  it("valor do desconto", () => {
    expect(discountValue("15% off")).toBe(15);
    expect(discountValue("brinde")).toBe(0);
  });

  it("destaques: maior desconto primeiro e só com 4 ou mais parceiros", () => {
    expect(featuredPartners(list).map((p) => p.name)).toEqual(["B", "D", "A", "C"]);
    expect(featuredPartners(list.slice(0, 3))).toEqual([]);
  });

  it("links", () => {
    expect(whatsappLink("(51) 9 9999-8888")).toBe("https://wa.me/5551999998888");
    expect(whatsappLink("abc")).toBeNull();
    expect(instagramLink("@loja")).toBe("https://instagram.com/loja");
    expect(instagramLink("https://instagram.com/x")).toBe("https://instagram.com/x");
    expect(instagramLink("")).toBeNull();
    expect(mapsLink({ maps_url: "https://maps.app.goo.gl/x" })).toBe("https://maps.app.goo.gl/x");
    expect(mapsLink({ name: "Loja", address: "Rua A, 1", city: "Viamão" })).toContain("query=Loja%2C%20Rua%20A%2C%201%2C%20Viam%C3%A3o");
    expect(mapsLink({ name: "Loja" })).toBeNull();
  });
});

describe("isFamilySession", () => {
  it("responsável entra pelo celular; equipe, por e-mail", () => {
    expect(isFamilySession({ user: { phone: "5551999998888" } })).toBe(true);
    expect(isFamilySession({ user: { email: "a@b.com", phone: "" } })).toBe(false);
    expect(isFamilySession({ user: { email: "a@b.com", phone: "5551999998888" } })).toBe(false);
    expect(isFamilySession(null)).toBe(false);
  });
});

describe("cores e desconto dos parceiros", () => {
  it("mesma cor para o mesmo nome, sempre da paleta", () => {
    expect(partnerColors("Ótica Boa Vista")).toEqual(partnerColors("Ótica Boa Vista"));
    expect(PARTNER_PALETTE).toContainEqual(partnerColors("Qualquer"));
    expect(PARTNER_PALETTE).toContainEqual(partnerColors(""));
  });

  it("separa percentual de texto livre", () => {
    expect(discountLabel("15%")).toEqual({ value: "15%", off: true });
    expect(discountLabel("20 % off")).toEqual({ value: "20%", off: true });
    expect(discountLabel("Avaliação grátis")).toEqual({ value: "Avaliação grátis", off: false });
  });
});

describe("turma e nascimento na carteirinha", () => {
  it("hora curta", () => {
    expect(shortTime("18:00:00")).toBe("18h");
    expect(shortTime("18:30")).toBe("18h30");
    expect(shortTime(null)).toBe("");
  });

  it("mesmo horário junta os dias; horários diferentes vão por dia", () => {
    expect(scheduleLabel("Futsal", [{ weekday: 4, start_time: "18:00:00" }, { weekday: 2, start_time: "18:00:00" }])).toBe("Futsal, ter e qui 18h");
    expect(scheduleLabel("Futsal", [{ weekday: 2, start_time: "18:00" }, { weekday: 5, start_time: "19:30" }])).toBe("Futsal, ter 18h e sex 19h30");
    expect(scheduleLabel("Society", [{ weekday: 1, start_time: "9:00" }, { weekday: 3, start_time: "9:00" }, { weekday: 5, start_time: "9:00" }])).toBe("Society, seg, qua e sex 9h");
  });

  it("sem horário ou sem modalidade", () => {
    expect(scheduleLabel("Futsal", [])).toBe("Futsal");
    expect(scheduleLabel(null, [{ weekday: 6, start_time: "10:00" }])).toBe("sáb 10h");
    expect(scheduleLabel(null, [])).toBe("");
  });

  it("nascimento", () => {
    expect(birthLabel("2017-05-12")).toBe("12/05/2017");
    expect(birthLabel(null)).toBe("");
  });
});

describe("número de matrícula", () => {
  it("ano de entrada + camisa com 4 dígitos", () => {
    expect(enrollmentNumber(2026, 10)).toBe("2026-0010");
    expect(enrollmentNumber(2025, 142)).toBe("2025-0142");
  });

  it("sem ano ou sem camisa, sem número", () => {
    expect(enrollmentNumber(null, 10)).toBe("");
    expect(enrollmentNumber(2026, null)).toBe("");
  });
});

describe("semana de treinos e busca de parceiros", () => {
  it("marca só os dias de treino, de segunda a domingo", () => {
    const week = trainingWeek([{ weekday: 3 }, { weekday: 5 }]);
    expect(week).toHaveLength(7);
    expect(week.filter((day) => day.on).map((day) => day.label)).toEqual(["qua", "sex"]);
  });

  it("acha por nome ou tipo, sem acento; vazio devolve todos", () => {
    const list = [{ name: "Ótica Visão", category: "Ótica" }, { name: "Bella Pizza", category: "Comer" }];
    expect(searchPartners(list, "otica")).toEqual([list[0]]);
    expect(searchPartners(list, "COMER")).toEqual([list[1]]);
    expect(searchPartners(list, " ")).toEqual(list);
  });
});
