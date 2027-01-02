import { describe, expect, it } from "vitest";

import { buildFunnel, chatsByPhone, contactInFocus, nextSteps, stageOf } from "./funnel";

const today = "2027-01-10";
const contact = (fields) => ({ id: "c1", child_name: "Bento", responsible_name: "Diego", phone: "(00) 90000-1111", status: "new_contact", updated_at: new Date().toISOString(), ...fields });
const chat = (fields) => ({ id: "k1", link_id: "a", address: "5500900001111", is_group: false, last_from_me: false, last_message_at: "2027-01-09T10:00:00Z", ...fields });
const keys = (fields) => nextSteps(contact(fields), today).map((step) => step.key);
const main = (fields) => nextSteps(contact(fields), today).find((step) => step.main)?.key;
const column = (columns, key) => columns.find((item) => item.key === key).items;

describe("Funil em Conversas", () => {
  it("o cartão leva a conversa da família, com ou sem o nono dígito", () => {
    const columns = buildFunnel([contact()], [chat({ address: "550000001111" })], { today });
    expect(column(columns, "new")[0]).toMatchObject({ chat: { id: "k1" }, awaiting: true });
  });

  it("grupo nunca vira a conversa de uma família", () => {
    expect(chatsByPhone([chat({ is_group: true, address: "120@g.us" })]).size).toBe(0);
  });

  it("com dois números, vale a conversa mais recente ou a da unidade escolhida", () => {
    const chats = [chat({ id: "nova", link_id: "b" }), chat({ id: "antiga" })];
    expect(column(buildFunnel([contact()], chats, { today }), "new")[0].chat.id).toBe("nova");
    expect(column(buildFunnel([contact()], chats, { today, linkId: "a" }), "new")[0].chat.id).toBe("antiga");
  });

  it("com unidade escolhida, sai quem não conversa por ela", () => {
    const people = [contact(), contact({ id: "c2", phone: "(00) 90000-2222" })];
    expect(column(buildFunnel(people, [chat()], { today }), "new")).toHaveLength(2);
    expect(column(buildFunnel(people, [chat()], { today, linkId: "a" }), "new")).toHaveLength(1);
  });

  it("quem espera resposta vem primeiro", () => {
    const people = [contact({ id: "c2", phone: "(00) 90000-2222", updated_at: "2026-01-01T00:00:00Z" }), contact()];
    expect(column(buildFunnel(people, [chat()], { today }), "new").map((item) => item.contact.id)).toEqual(["c1", "c2"]);
  });

  it("arquivado e triagem ficam fora", () => {
    const people = [contact({ archived_at: "2027-01-01" }), contact({ child_name: "" }), contact({ status: "new" })];
    expect(buildFunnel(people, [], { today }).flatMap((stage) => stage.items)).toEqual([]);
  });

  it("busca por nome sem acento, responsável ou telefone", () => {
    const find = (search) => column(buildFunnel([contact({ child_name: "Conceição" })], [], { today, search }), "new").length;
    expect([find("conceicao"), find("diego"), find("1111"), find("outro")]).toEqual([1, 1, 1, 0]);
  });

  it("presença só a partir do dia da aula", () => {
    expect(keys({ status: "confirmed", experimental_date: "2027-01-12" })).toEqual(["schedule", "close"]);
    expect(main({ status: "confirmed", experimental_date: today })).toBe("attended");
    expect(keys({ status: "confirmed", experimental_date: today })).toContain("no_show");
  });

  it("aula a confirmar: confirma antes, marca presença depois", () => {
    expect(main({ status: "pending_confirmation", experimental_date: "2027-01-12" })).toBe("confirm");
    expect(main({ status: "pending_confirmation", experimental_date: "2027-01-08" })).toBe("attended");
    expect(keys({ status: "pending_confirmation", experimental_date: "2027-01-08" })).not.toContain("confirm");
  });

  it("no máximo um botão de destaque por etapa", () => {
    ["new_contact", "pending_confirmation", "confirmed", "attended", "no_show", "follow_up", "waiting_list", "lost", "enrolled"].forEach((status) => {
      ["2027-01-08", today, "2027-01-12"].forEach((experimental_date) => {
        expect(nextSteps(contact({ status, experimental_date }), today).filter((step) => step.main).length).toBeLessThanOrEqual(1);
      });
    });
  });

  it("matriculado não muda de etapa por aqui", () => {
    expect(keys({ status: "enrolled" })).toEqual([]);
  });

  it("irmãos: vale o escolhido, senão quem está em andamento", () => {
    const people = [contact({ id: "a", status: "enrolled" }), contact({ id: "b", status: "attended" })];
    expect(contactInFocus(people).id).toBe("b");
    expect(contactInFocus(people, "a").id).toBe("a");
    expect(contactInFocus([])).toBeNull();
    expect(stageOf(people[1]).label).toBe("Fez a aula");
  });
});
