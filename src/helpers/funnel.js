import { CONTACT_STATUS } from "../constants/contactStatus";
import { isTriage } from "./contactTabs";
import { phoneKey } from "./conversations";
import { toLocalISO } from "./dashboardSummary";
import { buildJourney, JOURNEY_STAGES } from "./journey";

/* Funil dentro de Conversas: as etapas de journey.js com a conversa de
 * cada família. Funções puras, com teste ao lado. */

const plain = (text) => String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const stageOf = (contact) => JOURNEY_STAGES.find((stage) => stage.statuses.includes(contact?.status)) ?? null;

/* Conversa de cada telefone. `chats` vem da mais recente para a mais
 * antiga: com dois números da escola, vale a última conversa. */
export function chatsByPhone(chats, linkId = "") {
  const index = new Map();
  chats.forEach((chat) => {
    const key = phoneKey(chat.address);
    if (chat.is_group || (linkId && chat.link_id !== linkId) || index.has(key)) return;
    index.set(key, chat);
  });
  return index;
}

const awaitsReply = (chat) => Boolean(chat?.last_message_at) && !chat.last_from_me;

/* Colunas do quadro. Com uma unidade escolhida, só entra quem conversa
 * por aquele número (o contato ainda não guarda a unidade). */
export function buildFunnel(contacts, chats, { linkId = "", search = "", category = "", today = toLocalISO() } = {}) {
  const index = chatsByPhone(chats, linkId);
  const chatOf = (contact) => (contact.phone ? index.get(phoneKey(contact.phone)) ?? null : null);
  const term = plain(search.trim());
  const digits = search.replace(/\D/g, "");

  const visible = contacts.filter((contact) => {
    if (contact.archived_at || isTriage(contact)) return false;
    if (linkId && !chatOf(contact)) return false;
    if (category && contact.category?.name !== category) return false;
    if (!term) return true;
    return (
      plain(`${contact.child_name} ${contact.responsible_name}`).includes(term) ||
      (digits.length >= 4 && String(contact.phone ?? "").replace(/\D/g, "").includes(digits))
    );
  });

  return buildJourney(visible, today).map((stage) => {
    const items = stage.items.map((item) => {
      const chat = chatOf(item.contact);
      return { ...item, chat, awaiting: awaitsReply(chat) };
    });
    // Família esperando resposta vem antes; o resto fica na ordem da etapa
    return { ...stage, items: stage.recentOnly ? items : items.sort((a, b) => Number(b.awaiting) - Number(a.awaiting)) };
  });
}

/* Passos possíveis a partir da etapa. O primeiro, se `main`, é o botão
 * de destaque; os outros ficam em "Mudar". */
export function nextSteps(contact, today = toLocalISO()) {
  const step = (key, label, main = false) => ({ key, label, main });
  const date = contact.experimental_date;
  const later = [step("follow_up", "Programar retorno"), step("waiting", "Lista de interesse")];
  const close = step("close", "Encerrar");

  switch (contact.status) {
    case CONTACT_STATUS.NEW_CONTACT:
      return [step("schedule", "Marcar aula", true), ...later, step("enroll", "Matricular"), close];

    case CONTACT_STATUS.PENDING_CONFIRMATION:
    case CONTACT_STATUS.CONFIRMED: {
      const pending = contact.status === CONTACT_STATUS.PENDING_CONFIRMATION;
      const past = date && date < today;
      // Antes do dia não há presença para marcar
      const presence = date && date <= today ? [step("attended", "Veio", past || !pending), step("no_show", "Faltou")] : [];
      return [...(pending && !past ? [step("confirm", "Confirmar aula", true)] : []), ...presence, step("schedule", "Remarcar aula"), close];
    }

    case CONTACT_STATUS.ATTENDED:
      return [step("enroll", "Matricular", true), ...later, close];

    case CONTACT_STATUS.NO_SHOW:
      return [step("schedule", "Remarcar aula", true), ...later, close];

    case CONTACT_STATUS.FOLLOW_UP:
      return [step("schedule", "Marcar aula", true), step("enroll", "Matricular"), step("follow_up", "Outro retorno"), later[1], close];

    case CONTACT_STATUS.WAITING_LIST:
      return [step("schedule", "Marcar aula", true), step("enroll", "Matricular"), later[0], close];

    // Encerrado volta pela aula; matrícula se desfaz na ficha do aluno
    case CONTACT_STATUS.LOST:
    case CONTACT_STATUS.CANCELLED:
      return [step("schedule", "Marcar aula")];

    default:
      return [];
  }
}

// De quem é a faixa de etapa: o escolhido no funil, senão quem está em andamento
export function contactInFocus(contacts, chosenId) {
  const open = contacts.filter((contact) => !contact.archived_at && stageOf(contact));
  return open.find((contact) => contact.id === chosenId) ?? open.find((contact) => !stageOf(contact).recentOnly) ?? open[0] ?? null;
}
