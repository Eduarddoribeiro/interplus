import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { QUICK_REPLIES } from "../constants/quickReplies";
import {
  chatName, chatPhone, childrenNames, clockLabel, dayLabel, documentLink, familyIndex, familyOf, fileStage, linkNotice, listTime, mapLink, matchReplies,
  messageText, numberStage, opensAlone, phoneKey, sizeLabel, threadRows, visibleChats,
} from "./conversations";

const NOW = new Date(2027, 0, 2, 15, 0);
const at = (day, hour) => new Date(2027, 0, day, hour).toISOString();
const chat = (id, fields) => ({ id, address: `550090000000${id}`, name: `Pessoa ${id}`, is_group: false, unread: 0, pinned: false, archived: false, last_message_at: at(1, id), ...fields });

describe("Conversas", () => {
  it("nono dígito, 55 e pontuação não mudam a pessoa", () => {
    const keys = ["(51) 91234-5678", "51 1234-5678", "5551912345678", "+55 51 1234-5678"].map(phoneKey);
    expect(new Set(keys)).toEqual(new Set(["555112345678"]));
    expect(phoneKey("5111122223333@g.us")).toBe("5111122223333@g.us");
    expect(phoneKey("")).toBe("");
  });

  it("a mesma conta do telefone existe no banco", () => {
    const sql = readFileSync("supabase/migrations/20270102120000_conversas.sql", "utf8");
    expect(sql).toContain("left(p_address, 4) || right(p_address, 8)");
  });

  it("acha irmãos e alunos pelo telefone, e não junta quem está sem telefone", () => {
    const contacts = [
      { id: 1, phone: "(00) 90000-0001", child_name: "Theo", responsible_name: "Ana" },
      { id: 2, phone: "00900000001", child_name: "Alice" },
      { id: 3, phone: null, child_name: "Sem telefone" },
    ];
    const students = [{ id: 9, name: "theo", student_guardians: [{ guardians: { phone: "0000000001" } }, { guardians: { phone: "(00) 90000-0001" } }] }];
    const index = familyIndex(contacts, students);
    const family = familyOf(chat(1), index);

    expect(index.size).toBe(1);
    expect(family.contacts).toHaveLength(2);
    expect(family.students).toHaveLength(1);
    expect(childrenNames(family)).toEqual(["Theo", "Alice"]);
    expect(chatName(chat(1), family)).toBe("Ana");
  });

  it("sem cadastro, usa o nome do WhatsApp e depois o telefone", () => {
    const family = { contacts: [], students: [] };
    expect(chatName(chat(1), family)).toBe("Pessoa 1");
    expect(chatName(chat(1, { name: null }), family)).toBe("(00) 90000-0001");
    expect(chatName(chat(1, { name: null, address: "123456@lid" }), family)).toBe("Número oculto");
    expect(chatPhone({ address: "555112345678" })).toBe("(51) 1234-5678");
  });

  it("fixadas primeiro, depois as mais recentes; arquivada só no filtro dela", () => {
    const chats = [chat(1), chat(2, { pinned: true }), chat(3, { unread: 1 }), chat(4, { archived: true }), chat(5, { is_group: true })];
    const ids = (options) => visibleChats(chats, options).map((item) => item.id);

    expect(ids()).toEqual([2, 5, 3, 1]);
    expect(ids({ filter: "unread" })).toEqual([3]);
    expect(ids({ filter: "groups" })).toEqual([5]);
    expect(ids({ filter: "archived" })).toEqual([4]);
    expect(ids({ filter: "new" })).toEqual([2, 3, 1]);
  });

  it("filtra por unidade", () => {
    const chats = [chat(1, { link_id: "a" }), chat(2, { link_id: "b" })];
    expect(visibleChats(chats, { linkId: "b" }).map((item) => item.id)).toEqual([2]);
    expect(visibleChats(chats)).toHaveLength(2);
  });

  it("busca sem acento, pelo nome da criança e pelo telefone", () => {
    const index = familyIndex([{ id: 1, phone: "00900000002", child_name: "João Otávio" }]);
    const ids = (search) => visibleChats([chat(1), chat(2)], { search, index }).map((item) => item.id);

    expect(ids("joao")).toEqual([2]);
    expect(ids("0000-0001")).toEqual([1]);
    expect(ids("ninguém")).toEqual([]);
  });

  it("dia e hora como no WhatsApp", () => {
    expect(dayLabel(at(2, 1), NOW)).toBe("Hoje");
    expect(dayLabel(at(1, 23), NOW)).toBe("Ontem");
    expect(dayLabel(new Date(2026, 11, 30, 9).toISOString(), NOW)).toBe("quarta-feira");
    expect(dayLabel(new Date(2026, 10, 5, 9).toISOString(), NOW)).toBe("05/11/2026");
    expect(listTime(at(2, 9), NOW)).toBe("09:00");
    expect(listTime(null, NOW)).toBe("");
  });

  it("separa por dia, junta a sequência da mesma pessoa e acha a citada", () => {
    const rows = threadRows(
      [
        { id: 1, wa_id: "a", from_me: false, sent_at: at(1, 9), body: "oi" },
        { id: 2, wa_id: "b", from_me: false, sent_at: at(1, 10) },
        { id: 3, wa_id: "c", from_me: true, sent_at: at(1, 11), reply_wa_id: "a" },
        { id: 4, wa_id: "d", from_me: true, sent_at: at(2, 9), reply_wa_id: "sumiu" },
      ],
      NOW,
    );
    expect(rows.map((row) => row.day)).toEqual(["Ontem", null, null, "Hoje"]);
    expect(rows.map((row) => row.first)).toEqual([true, false, true, true]);
    expect(rows[2].reply.body).toBe("oi");
    expect(rows[3].reply).toBeNull();
  });

  it("áudio e foto aparecem pelo nome", () => {
    expect(messageText("audio", null)).toBe("Áudio");
    expect(messageText("image", "no treino")).toBe("Foto: no treino");
    expect(messageText("text", "oi")).toBe("oi");
  });

  it("a barra só vale no começo, e as respostas prontas não têm preço", () => {
    expect(matchReplies("oi /", QUICK_REPLIES)).toEqual([]);
    expect(matchReplies("/", QUICK_REPLIES)).toHaveLength(QUICK_REPLIES.length);
    expect(matchReplies("/matri", QUICK_REPLIES).map((reply) => reply.title)).toEqual(["Quero matricular"]);
    expect(QUICK_REPLIES.filter((reply) => /R\$|\d+%/.test(reply.text))).toEqual([]);
  });

  it("foto e áudio abrem sozinhos; vídeo, documento e grupo só ao tocar", () => {
    const message = (kind, fields) => ({ kind, wa_id: "A", file_status: null, ...fields });
    expect(["image", "sticker", "audio", "video", "document", "text"].filter((kind) => opensAlone(message(kind), false))).toEqual(["image", "sticker", "audio"]);
    expect(opensAlone(message("image"), true)).toBe(false);
    expect(opensAlone(message("image", { file_status: "failed" }), false)).toBe(false);
  });

  it("situação do arquivo, e pedido parado há 5 minutos pode ser refeito", () => {
    const ago = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString();
    expect(fileStage({ kind: "text" })).toBe("none");
    expect(fileStage({ kind: "audio", file_status: "wanted", file_at: ago(1) })).toBe("loading");
    expect(fileStage({ kind: "audio", file_status: "fetching", file_at: ago(6) })).toBe("idle");
    expect(fileStage({ kind: "audio", file_status: "ready", file_at: ago(60) })).toBe("ready");
  });

  it("programa disfarçado de documento não abre", () => {
    const stage = (name) => fileStage({ kind: "document", file: { name }, file_status: "ready" });
    expect(["boleto.pdf.exe", "foto.APK", "pagina.html"].map(stage)).toEqual(["risky", "risky", "risky"]);
    expect(stage("comprovante.pdf")).toBe("ready");
  });

  it("PDF abre, o resto baixa; lugar sem coordenada não vira link", () => {
    expect(documentLink("https://x/a?token=1", { file: { mime: "application/pdf", name: "a.pdf" } })).toBe("https://x/a?token=1");
    expect(documentLink("https://x/a?token=1", { file: { mime: "text/html", name: "a.pdf" } })).toBe("https://x/a?token=1&download=a.pdf");
    expect(mapLink({ lat: -30, lng: -51 })).toContain("query=-30,-51");
    expect(mapLink({ lat: null, lng: "x" })).toBeNull();
    expect([clockLabel(65), clockLabel(NaN), sizeLabel(900), sizeLabel(2_400_000)]).toEqual(["1:05", "0:00", "1 kB", "2,4 MB"]);
  });

  it("situação da ligação", () => {
    const number = (id, state, active = true) => ({ id, name: `Unidade ${id}`, state, active });
    const status = (online, ...numbers) => ({ online, numbers });

    expect(numberStage(null, 1)).toBe("none");
    expect(numberStage(status(false, number(1, "open")), 1)).toBe("offline");
    expect(numberStage(status(true, number(1, "open", false)), 1)).toBe("inactive");
    expect(numberStage(status(true, number(1, "open"), number(2, "qr")), 2)).toBe("qr");

    expect(linkNotice(null)).toContain("ainda não está conectado");
    expect(linkNotice(status(true))).toContain("adicionar o número");
    expect(linkNotice(status(true, number(1, "open"), number(2, "qr")))).toBe("Falta ler o QR Code: Unidade 2.");
    expect(linkNotice(status(true, number(1, "open"), number(2, "off", false)))).toBeNull();
  });
});
