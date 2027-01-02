import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { toAddress, toFile, toMessage, toSend, toTick } from "./mensagens.mjs";

const person = { remoteJid: "550090000001@s.whatsapp.net", id: "A1", fromMe: false };
const data = (fields) => ({ key: person, pushName: "Ana", messageType: "conversation", message: { conversation: "oi" }, messageTimestamp: 1798800000, ...fields });

describe("ponte das Conversas", () => {
  it("endereço: pessoa, aparelho, número oculto e grupo", () => {
    expect(toAddress(person)).toBe("550090000001");
    expect(toAddress({ remoteJid: "550090000001:12@s.whatsapp.net" })).toBe("550090000001");
    expect(toAddress({ remoteJid: "99@lid", remoteJidAlt: "550090000001@s.whatsapp.net" })).toBe("550090000001");
    expect(toAddress({ remoteJid: "99@lid" })).toBe("99@lid");
    expect(toAddress({ remoteJid: "12036@g.us" })).toBe("12036@g.us");
  });

  it("status, canal e lista de transmissão ficam de fora", () => {
    ["status@broadcast", "123@newsletter", "123@broadcast", undefined].forEach((remoteJid) => {
      expect(toMessage(data({ key: { ...person, remoteJid } }))).toBeNull();
    });
  });

  it("texto recebido", () => {
    expect(toMessage(data())).toEqual({
      wa_id: "A1", address: "550090000001", is_group: false, name: "Ana", author: null, from_me: false, kind: "text", body: "oi", reply_wa_id: null, sent_at: 1798800000,
    });
  });

  it("mensagem do próprio celular não troca o nome da família", () => {
    expect(toMessage(data({ key: { ...person, fromMe: true }, pushName: "Você" }))).toMatchObject({ from_me: true, name: null });
  });

  it("no grupo, o nome é do grupo e a pessoa é o autor", () => {
    expect(toMessage(data({ key: { ...person, remoteJid: "12036@g.us" } }), "Sub-09")).toMatchObject({ is_group: true, name: "Sub-09", author: "Ana" });
  });

  it("foto com legenda, áudio e resposta", () => {
    expect(toMessage(data({ messageType: "imageMessage", message: { imageMessage: { caption: "treino" } } }))).toMatchObject({ kind: "image", body: "treino" });
    expect(toMessage(data({ messageType: "audioMessage", message: { audioMessage: {} } }))).toMatchObject({ kind: "audio", body: null });
    expect(toMessage(data({ contextInfo: { stanzaId: "Z9" } })).reply_wa_id).toBe("Z9");
    expect(toMessage(data({ messageType: "extendedTextMessage", message: { extendedTextMessage: { text: "sim", contextInfo: { stanzaId: "Z8" } } } }))).toMatchObject({ body: "sim", reply_wa_id: "Z8" });
  });

  it("detalhe do arquivo, sem o arquivo", () => {
    const audio = { mimetype: "audio/ogg; codecs=opus", seconds: 12, fileLength: { low: 4000, high: 0 }, url: "x", mediaKey: "segredo" };
    expect(toFile(data({ messageType: "audioMessage", message: { audioMessage: audio } }))).toEqual({ mime: "audio/ogg; codecs=opus", name: null, size: 4000, seconds: 12 });
    expect(toFile(data())).toBeNull();
    expect(toFile(data({ messageType: "locationMessage", message: { locationMessage: { degreesLatitude: -30, degreesLongitude: -51 } } }))).toEqual({ lat: -30, lng: -51 });
  });

  it("documento com legenda e conversa temporária vêm embrulhados", () => {
    const wrapped = data({ messageType: "documentWithCaptionMessage", message: { documentWithCaptionMessage: { message: { documentMessage: { fileName: "a.pdf", mimetype: "application/pdf" } } } } });
    expect(toMessage(wrapped)).toMatchObject({ kind: "document", body: "a.pdf" });
    expect(toFile(wrapped)).toMatchObject({ name: "a.pdf", mime: "application/pdf" });
    expect(toMessage(data({ messageType: "ephemeralMessage", message: { ephemeralMessage: { message: { conversation: "oi" } } } }))).toMatchObject({ kind: "text", body: "oi" });
  });

  it("contato enviado: nome e número", () => {
    const vcard = "BEGIN:VCARD\nTEL;type=CELL;waid=5500900005555:+55 00 90000-5555\nEND:VCARD";
    expect(toFile(data({ messageType: "contactMessage", message: { contactMessage: { displayName: "Carla", vcard } } }))).toEqual({ contacts: [{ name: "Carla", phone: "5500900005555" }] });
  });

  it("reação, edição e apagar não viram mensagem", () => {
    ["reactionMessage", "protocolMessage", "pollUpdateMessage"].forEach((messageType) => {
      expect(toMessage(data({ messageType, message: { [messageType]: {} } }))).toBeNull();
    });
  });

  it("tiques só das enviadas", () => {
    expect(toTick({ keyId: "A", fromMe: true, status: "READ" })).toEqual({ wa_id: "A", status: "read" });
    expect(toTick({ keyId: "A", fromMe: true, status: "DELIVERY_ACK" }).status).toBe("delivered");
    expect(toTick({ keyId: "A", fromMe: true, status: "SERVER_ACK" })).toBeNull();
    expect(toTick({ keyId: "A", fromMe: false, status: "READ" })).toBeNull();
  });

  it("envio simples e com citação", () => {
    const item = { address: "550090000001", body: "oi", reply_wa_id: null };
    expect(toSend(item)).toEqual({ number: "550090000001", text: "oi" });
    expect(toSend({ ...item, reply_wa_id: "Z", reply_body: "antes", reply_from_me: false }).quoted).toEqual({
      key: { id: "Z", remoteJid: "550090000001@s.whatsapp.net", fromMe: false }, message: { conversation: "antes" },
    });
  });

  it("a Evolution só atende este computador e fica na versão sem licença", () => {
    const compose = readFileSync("scripts/whatsapp/docker-compose.yml", "utf8");
    expect(compose).toContain('ports: ["127.0.0.1:8085:8080"]');
    expect(compose).toContain("evolution-api:v2.3.8");
  });
});
