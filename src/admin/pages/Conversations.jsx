import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Archive, ArrowLeft, MailOpen, MoreVertical, PanelRight, Pin, Smartphone } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { Button, buttonClass, inputClass } from "../ui";
import { toast } from "../components/common/Toaster";
import NewContactModal from "../components/contacts/NewContactModal";
import ChatList, { Avatar } from "../components/conversations/ChatList";
import ChatThread from "../components/conversations/ChatThread";
import Composer from "../components/conversations/Composer";
import FamilyPanel from "../components/conversations/FamilyPanel";
import FormDialog from "../components/conversations/FormDialog";
import FunnelBoard from "../components/conversations/FunnelBoard";
import LinkDialog from "../components/conversations/LinkDialog";
import StageBar, { FollowUpDialog } from "../components/conversations/StageBar";
import ConfirmDialog from "./administration/components/ConfirmDialog";
import { chatName, chatPhone, childrenNames, familyIndex, familyOf, linkNotice, numberStage, visibleChats } from "../../helpers/conversations";
import { errorMessage } from "../../helpers/errorMessage";
import { createWhatsAppUrl } from "../../helpers/contactPresentation";
import { contactInFocus, stageOf } from "../../helpers/funnel";
import { getContacts } from "../../services/contacts";
import { deleteChat, getChats, getLinkStatus, getMessages, removeOldFiles, requestFile, sendMessage, startChat, updateChat } from "../../services/conversations";
import { getStudents } from "../../services/students";

const REFRESH_MS = 3000;
const STATUS_MS = 15000;
const PEOPLE_MS = 60000;
const PAGE = 100;

// No funil, a conversa abre ao lado do quadro
const PANE = {
  conversa: "flex h-full min-w-0 flex-1 flex-col",
  funil: "flex h-full min-w-0 flex-1 flex-col border-l border-line lg:w-[26rem] lg:flex-none",
};

// Chama `action` já, a cada `ms` e ao voltar para a aba; parado com a aba escondida
function usePolling(action, ms) {
  useEffect(() => {
    let timer;
    let active = true;
    const run = async () => {
      clearTimeout(timer);
      if (document.visibilityState === "visible") await action();
      if (active) timer = setTimeout(run, ms);
    };
    const wake = () => document.visibilityState === "visible" && run();

    run();
    document.addEventListener("visibilitychange", wake);
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [action, ms]);
}

export default function Conversations() {
  const [params, setParams] = useSearchParams();
  const currentId = params.get("conversa");
  const familyId = params.get("familia");
  const view = params.get("ver") === "funil" ? "funil" : "conversa";
  const funnel = view === "funil";

  const [chats, setChats] = useState(null);
  const [thread, setThread] = useState({ chatId: null, messages: null });
  const [limit, setLimit] = useState(PAGE);
  const [people, setPeople] = useState(null);
  const [status, setStatus] = useState(undefined);
  const [failed, setFailed] = useState(false);

  const [filter, setFilter] = useState("all");
  const [linkId, setLinkId] = useState("");
  const [search, setSearch] = useState("");
  const [reply, setReply] = useState(null);
  const [panel, setPanel] = useState(() => window.matchMedia("(min-width: 1536px)").matches);
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState(null); // link | new | register | delete | { followUp: contact }
  const openId = useRef(currentId);
  openId.current = currentId;

  const index = useMemo(() => familyIndex(people?.contacts, people?.students), [people]);
  const shown = useMemo(() => visibleChats(chats ?? [], { filter, linkId, search, index }), [chats, filter, linkId, search, index]);
  const chat = chats?.find((item) => item.id === currentId) ?? null;
  const family = chat ? familyOf(chat, index) : null;
  const contact = contactInFocus(chat ? family.contacts : people?.contacts.filter((item) => item.id === familyId) ?? [], familyId);
  const siblings = chat ? family.contacts.filter((item) => !item.archived_at && stageOf(item)) : [];
  const name = chat ? chatName(chat, family) : contact?.responsible_name || contact?.child_name || "";
  const opened = Boolean(chat || (funnel && contact));
  const unknown = useMemo(() => (people ? visibleChats(chats ?? [], { filter: "new", linkId, index }).length : 0), [people, chats, linkId, index]);
  const messages = thread.chatId === currentId ? thread.messages : null;
  const numbers = status?.numbers ?? [];
  const unit = numbers.length > 1 ? numbers.find((number) => number.id === chat?.link_id)?.name : null;
  // undefined: ainda não perguntou, então não mostra aviso
  // No funil, quem não tem número conectado trabalha normalmente: sem aviso
  const notice = status === undefined || (funnel && !status) ? null : linkNotice(status);
  const stage = status === undefined || !chat ? "open" : numberStage(status, chat.link_id);

  const loadPeople = useCallback(async () => {
    try {
      const [contacts, students] = await Promise.all([getContacts(), getStudents()]);
      setPeople({ contacts, students });
    } catch (err) {
      // As conversas funcionam sem o cadastro ao lado
      console.error("Erro ao carregar contatos:", err);
    }
  }, []);

  const loadChats = useCallback(async () => {
    try {
      const rows = await getChats();
      const open = rows.find((row) => row.id === openId.current);
      // A conversa aberta na tela já está sendo lida
      if (open?.unread) {
        open.unread = 0;
        updateChat(open.id, { unread: 0 }).catch((err) => console.error("Erro ao marcar como lida:", err));
      }
      setChats(rows);
      setFailed(false);
    } catch (err) {
      console.error("Erro ao carregar conversas:", err);
      setFailed(true);
    }
  }, []);

  const loadThread = useCallback(async () => {
    if (!currentId) return;
    try {
      const rows = await getMessages(currentId, limit);
      if (openId.current === currentId) setThread({ chatId: currentId, messages: rows });
    } catch (err) {
      console.error("Erro ao carregar mensagens:", err);
    }
  }, [currentId, limit]);

  const loadStatus = useCallback(async () => {
    try {
      setStatus(await getLinkStatus());
    } catch (err) {
      console.error("Erro ao conferir a conexão:", err);
    }
  }, []);

  useEffect(() => {
    removeOldFiles().catch((err) => console.error("Erro ao limpar arquivos antigos:", err));
  }, []);
  usePolling(loadPeople, PEOPLE_MS);
  usePolling(loadChats, REFRESH_MS);
  usePolling(loadThread, REFRESH_MS);
  usePolling(loadStatus, dialog === "link" ? REFRESH_MS : STATUS_MS);

  const show = useCallback(
    (id, { family: nextFamily = null, view: nextView = view } = {}) => {
      setReply(null);
      setMenu(false);
      setLimit(PAGE);
      // No celular, o Voltar do aparelho volta para a lista ou o funil
      const next = { ver: nextView === "funil" ? "funil" : null, conversa: id, familia: nextFamily };
      setParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value)));
    },
    [setParams, view],
  );

  function open(item, family) {
    show(item.id, { family });
    setChats((rows) => rows.map((row) => (row.id === item.id ? { ...row, unread: 0 } : row)));
    if (item.unread) updateChat(item.id, { unread: 0 }).catch((err) => console.error("Erro ao marcar como lida:", err));
  }

  async function change(values, done) {
    setMenu(false);
    try {
      await updateChat(chat.id, values);
      setChats((rows) => rows.map((row) => (row.id === chat.id ? { ...row, ...values } : row)));
      if (done) toast(done, { type: "success" });
    } catch (err) {
      toast(errorMessage(err, "Não foi possível salvar. Tente de novo."));
    }
  }

  // `alone`: abriu sozinho ao aparecer na tela, então erro não vira aviso
  const openFile = useCallback(
    async (messageId, alone = false) => {
      try {
        await requestFile(messageId);
        await loadThread();
      } catch (err) {
        console.error("Erro ao pedir arquivo:", err);
        if (!alone) toast(errorMessage(err, "Não foi possível abrir. Tente de novo."));
      }
    },
    [loadThread],
  );

  async function send(body) {
    const answered = reply;
    setReply(null);
    try {
      await sendMessage(currentId, body, answered?.wa_id);
      await Promise.all([loadThread(), loadChats()]);
      return true;
    } catch (err) {
      setReply(answered);
      toast(errorMessage(err, "Não foi possível enviar. Tente de novo."));
      return false;
    }
  }

  async function start(fromId, phone, personName) {
    const id = await startChat(fromId, phone, personName);
    await loadChats();
    setDialog(null);
    setFilter("all");
    setLinkId("");
    show(id, { family: familyId });
  }

  async function remove() {
    try {
      await deleteChat(chat.id);
      setDialog(null);
      show(null);
      await loadChats();
      toast("Conversa apagada do CRM", { type: "success" });
    } catch (err) {
      toast(errorMessage(err, "Não foi possível apagar. Tente de novo."));
    }
  }

  const detail = chat ? [childrenNames(family).join(", ") || (chatPhone(chat) === name ? "" : chatPhone(chat)), unit].filter(Boolean).join(", ") : "";

  return (
    <div className="flex h-full min-h-0 flex-col">
      {notice ? (
        <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-attention-soft px-4 py-2 text-sm text-attention-text">
          <span>{notice}</span>
          <button type="button" onClick={() => setDialog("link")} className="font-semibold underline underline-offset-4 touch:h-11">
            {status ? "Ver conexão" : "Conectar"}
          </button>
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1">
        <div className={`h-full ${funnel ? "min-w-0 flex-1 lg:block" : "w-full shrink-0 border-r border-line md:block md:w-80 xl:w-96"} ${opened ? "hidden" : ""}`}>
          {funnel && chats && people ? (
            <FunnelBoard
              contacts={people.contacts}
              chats={chats}
              numbers={numbers}
              linkId={linkId}
              currentId={opened ? contact?.id : null}
              unknown={unknown}
              onLink={setLinkId}
              onView={(next) => show(currentId, { view: next })}
              onUnknown={() => {
                setFilter("new");
                show(null, { view: "conversa" });
              }}
              onOpen={(item, itsChat) => (itsChat ? open(itsChat, item.id) : show(null, { family: item.id }))}
            />
          ) : !funnel && chats ? (
            <ChatList
              chats={shown}
              total={chats.length}
              index={index}
              numbers={numbers}
              linkId={linkId}
              onLink={setLinkId}
              currentId={currentId}
              filter={filter}
              search={search}
              onFilter={setFilter}
              onSearch={setSearch}
              onOpen={open}
              onNew={() => setDialog("new")}
              onView={(next) => show(currentId, { view: next })}
            />
          ) : failed ? (
            <p role="alert" className="p-6 text-sm text-alert-text">Não foi possível carregar as conversas. Tentando de novo.</p>
          ) : null}
        </div>

        {chat ? (
          <section aria-label={`Conversa com ${name}`} className={PANE[view]}>
            <header className="relative flex min-h-16 shrink-0 items-center gap-1 border-b border-line bg-white px-2 md:pl-4">
              <button type="button" onClick={() => show(null)} aria-label={funnel ? "Fechar conversa" : "Voltar para a lista"} className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted ${funnel ? "" : "md:hidden"}`}>
                <ArrowLeft size={20} />
              </button>
              <button type="button" onClick={() => setPanel(true)} className="flex min-w-0 flex-1 items-center gap-3 py-2 text-left">
                <Avatar chat={chat} name={name} size="h-10 w-10 text-sm" />
                <span className="min-w-0">
                  <span className="block break-words font-semibold leading-tight">{name}</span>
                  <span className="block break-words text-xs text-muted">{detail}</span>
                </span>
              </button>
              <button type="button" onClick={() => setPanel((current) => !current)} aria-pressed={panel} aria-label="Ficha da família" title="Ficha da família" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted hover:bg-neutral-100">
                <PanelRight size={20} />
              </button>
              <button type="button" onClick={() => setMenu((current) => !current)} aria-expanded={menu} aria-label="Opções da conversa" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted hover:bg-neutral-100">
                <MoreVertical size={20} />
              </button>
              {menu ? (
                <>
                  <div aria-hidden="true" className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
                  <div className="absolute right-2 top-full z-20 mt-1 w-60 rounded-xl border border-line bg-white p-1.5 shadow-lg" onKeyDown={(event) => event.key === "Escape" && setMenu(false)}>
                    {[
                      [Pin, chat.pinned ? "Desafixar" : "Fixar no topo", () => change({ pinned: !chat.pinned })],
                      [MailOpen, "Marcar como não lida", async () => { await change({ unread: 1 }); show(null); }],
                      [Archive, chat.archived ? "Desarquivar" : "Arquivar", async () => { await change({ archived: !chat.archived }, chat.archived ? "Conversa de volta à lista" : "Conversa arquivada"); show(null); }],
                      [Smartphone, "Conexão do WhatsApp", () => { setMenu(false); setDialog("link"); }],
                    ].map(([Icon, label, action]) => (
                      <button key={label} type="button" onClick={action} className="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm hover:bg-neutral-100">
                        <Icon size={18} aria-hidden="true" className="text-muted" /> {label}
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
            </header>

            {contact ? <StageBar key={contact.id} contact={contact} siblings={siblings} onPick={(id) => show(chat.id, { family: id })} onChanged={loadPeople} /> : null}

            <ChatThread
              chatId={chat.id}
              messages={messages}
              name={name}
              hasMore={(messages?.length ?? 0) >= limit}
              onMore={() => setLimit((current) => current + PAGE)}
              onReply={setReply}
              onRetry={(message) => send(message.body)}
              isGroup={chat.is_group}
              online={stage === "open"}
              onOpenFile={openFile}
              onChat={(phone, personName) => start(chat.link_id, phone, personName).catch((err) => toast(errorMessage(err, "Não foi possível abrir a conversa.")))}
            />
            <Composer key={chat.id} name={name} reply={reply} disabled={stage === "none" || stage === "inactive"} onCancelReply={() => setReply(null)} onSend={send} />
          </section>
        ) : opened ? (
          <section aria-label={`Família de ${contact.child_name}`} className={PANE.funil}>
            <header className="flex min-h-16 shrink-0 items-center gap-1 border-b border-line bg-white px-2">
              <button type="button" onClick={() => show(null)} aria-label="Fechar" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted">
                <ArrowLeft size={20} />
              </button>
              <span className="min-w-0">
                <span className="block break-words font-semibold leading-tight">{name}</span>
                <span className="block break-words text-xs text-muted">{contact.child_name}</span>
              </span>
            </header>
            <StageBar key={contact.id} contact={contact} siblings={[]} onChanged={loadPeople} />
            <StartChat key={`inicio-${contact.id}`} contact={contact} numbers={numbers.filter((number) => number.active)} linkId={linkId} onStart={start} />
          </section>
        ) : funnel ? null : (
          <div className="hidden flex-1 flex-col items-center justify-center gap-4 bg-chat-wall p-6 text-center md:flex">
            <p className="text-muted">Escolha uma conversa na lista.</p>
            <Button onClick={() => setDialog("link")}>
              <Smartphone size={16} aria-hidden="true" /> Conexão do WhatsApp
            </Button>
          </div>
        )}

        {chat && panel ? (
          <FamilyPanel
            key={chat.id}
            chat={chat}
            name={name}
            family={family}
            floating={funnel}
            onClose={() => setPanel(false)}
            onRegister={() => setDialog("register")}
            onFollowUp={(contact) => setDialog({ followUp: contact })}
            onNote={(note) => change({ note: note || null }, "Nota salva")}
            onDelete={() => setDialog("delete")}
          />
        ) : null}
      </div>

      <LinkDialog open={dialog === "link"} status={status ?? null} onClose={() => setDialog(null)} onChanged={loadStatus} />
      <NewChatDialog open={dialog === "new"} numbers={numbers.filter((number) => number.active)} linkId={linkId} onClose={() => setDialog(null)} onStart={start} />
      <FollowUpDialog contact={dialog?.followUp} onClose={() => setDialog(null)} onSaved={loadPeople} />
      <NewContactModal
        open={dialog === "register"}
        initial={chat ? { phone: chatPhone(chat), responsibleName: chat.name ?? "" } : undefined}
        onClose={() => setDialog(null)}
        onCreated={loadPeople}
      />
      <ConfirmDialog
        open={dialog === "delete"}
        title="Apagar conversa"
        description={`As mensagens com ${name} saem do CRM e não dá para desfazer. No celular, nada muda.`}
        onConfirm={remove}
        onCancel={() => setDialog(null)}
      />
    </div>
  );
}

// Família do funil que ainda não conversou por aqui
function StartChat({ contact, numbers, linkId, onStart }) {
  const [from, setFrom] = useState(linkId || numbers[0]?.id || "");
  const [busy, setBusy] = useState(false);
  const url = createWhatsAppUrl(contact.phone);

  async function begin() {
    try {
      setBusy(true);
      await onStart(from || numbers[0].id, contact.phone, contact.responsible_name);
    } catch (err) {
      toast(errorMessage(err, "Não foi possível abrir a conversa."));
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-chat-wall p-6 text-center">
      <p className="text-muted">{contact.phone ? "Nenhuma mensagem com esta família ainda." : "Este contato está sem telefone."}</p>
      {contact.phone && numbers.length > 1 ? (
        <label className="text-sm">
          Pelo número de
          <select value={from} onChange={(event) => setFrom(event.target.value)} className={`${inputClass} mt-1.5`}>
            {numbers.map((number) => <option key={number.id} value={number.id}>{number.name}</option>)}
          </select>
        </label>
      ) : null}
      {contact.phone && numbers.length ? <Button onClick={begin} disabled={busy}>Começar a conversa</Button> : null}
      {/* Sem número conectado, abre no WhatsApp de sempre */}
      {url && !numbers.length ? <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClass()}>Abrir no WhatsApp</a> : null}
      <Button variant="quiet" size="sm" to={`/admin/contacts/${contact.id}`} state={{ back: { to: `/admin/conversas?ver=funil&familia=${contact.id}`, label: "Voltar para o funil" } }}>Abrir contato</Button>
    </div>
  );
}

function NewChatDialog({ open, numbers, linkId, onClose, onStart }) {
  return (
    <FormDialog open={open} title="Nova conversa" action="Abrir conversa" fallback="Não foi possível abrir. Confira o telefone." onClose={onClose} onSubmit={({ from, phone, person }) => onStart(from ?? numbers[0]?.id ?? null, phone, person)}>
      {numbers.length > 1 ? (
        <label className="block text-sm font-medium">
          Enviar pelo número de
          <select name="from" defaultValue={linkId || numbers[0].id} className={`${inputClass} mt-1.5`}>
            {numbers.map((number) => <option key={number.id} value={number.id}>{number.name}</option>)}
          </select>
        </label>
      ) : null}
      <label className="block text-sm font-medium">
        Telefone com DDD
        <input name="phone" type="tel" inputMode="tel" required data-autofocus className={`${inputClass} mt-1.5`} />
      </label>
      <label className="block text-sm font-medium">
        Nome (opcional)
        <input name="person" maxLength={200} className={`${inputClass} mt-1.5`} />
      </label>
    </FormDialog>
  );
}
