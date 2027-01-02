import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Archive, ArrowLeft, MailOpen, MoreVertical, PanelRight, Pin, Smartphone } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { Button, Dialog, DialogActions, inputClass } from "../ui";
import { toast } from "../components/common/Toaster";
import NewContactModal from "../components/contacts/NewContactModal";
import ChatList, { Avatar } from "../components/conversations/ChatList";
import ChatThread from "../components/conversations/ChatThread";
import Composer from "../components/conversations/Composer";
import FamilyPanel from "../components/conversations/FamilyPanel";
import LinkDialog from "../components/conversations/LinkDialog";
import ConfirmDialog from "./administration/components/ConfirmDialog";
import { chatName, chatPhone, childrenNames, familyIndex, familyOf, linkNotice, numberStage, visibleChats } from "../../helpers/conversations";
import { errorMessage } from "../../helpers/errorMessage";
import { getTodayISO } from "../../helpers/contactPresentation";
import { getContacts, scheduleFollowUp } from "../../services/contacts";
import { deleteChat, getChats, getLinkStatus, getMessages, removeOldFiles, requestFile, sendMessage, startChat, updateChat } from "../../services/conversations";
import { getStudents } from "../../services/students";

const REFRESH_MS = 3000;
const STATUS_MS = 15000;
const PAGE = 100;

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

  const [chats, setChats] = useState(null);
  const [thread, setThread] = useState({ chatId: null, messages: null });
  const [limit, setLimit] = useState(PAGE);
  const [people, setPeople] = useState({ contacts: [], students: [] });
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

  const index = useMemo(() => familyIndex(people.contacts, people.students), [people]);
  const shown = useMemo(() => visibleChats(chats ?? [], { filter, linkId, search, index }), [chats, filter, linkId, search, index]);
  const chat = chats?.find((item) => item.id === currentId) ?? null;
  const family = chat ? familyOf(chat, index) : null;
  const name = chat ? chatName(chat, family) : "";
  const messages = thread.chatId === currentId ? thread.messages : null;
  const numbers = status?.numbers ?? [];
  const unit = numbers.length > 1 ? numbers.find((number) => number.id === chat?.link_id)?.name : null;
  // undefined: ainda não perguntou, então não mostra aviso
  const notice = status === undefined ? null : linkNotice(status);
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
    loadPeople();
    removeOldFiles().catch((err) => console.error("Erro ao limpar arquivos antigos:", err));
  }, [loadPeople]);
  usePolling(loadChats, REFRESH_MS);
  usePolling(loadThread, REFRESH_MS);
  usePolling(loadStatus, dialog === "link" ? REFRESH_MS : STATUS_MS);

  const show = useCallback(
    (id) => {
      setReply(null);
      setMenu(false);
      setLimit(PAGE);
      // No celular, o Voltar do aparelho volta para a lista
      setParams(id ? { conversa: id } : {});
    },
    [setParams],
  );

  function open(item) {
    show(item.id);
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
    show(id);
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
        <div className={`h-full w-full shrink-0 border-r border-line md:block md:w-80 xl:w-96 ${chat ? "hidden" : ""}`}>
          {chats ? (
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
            />
          ) : failed ? (
            <p role="alert" className="p-6 text-sm text-alert-text">Não foi possível carregar as conversas. Tentando de novo.</p>
          ) : null}
        </div>

        {chat ? (
          <section aria-label={`Conversa com ${name}`} className="flex h-full min-w-0 flex-1 flex-col">
            <header className="relative flex min-h-16 shrink-0 items-center gap-1 border-b border-line bg-white px-2 md:pl-4">
              <button type="button" onClick={() => show(null)} aria-label="Voltar para a lista" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted md:hidden">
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
        ) : (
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

// Campos + salvar de uma janela pequena; o erro fica na janela
function FormDialog({ open, title, description, action, fallback, onClose, onSubmit, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) setError("");
  }, [open]);

  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      setBusy(true);
      setError("");
      await onSubmit(values);
    } catch (err) {
      console.error(err);
      setError(errorMessage(err, fallback));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} busy={busy} size="sm" title={title} description={description}>
      <form onSubmit={submit} className="space-y-4">
        {children}
        {error ? <p role="alert" className="text-sm font-medium text-alert-text">{error}</p> : null}
        <DialogActions>
          <Button onClick={onClose} disabled={busy}>Cancelar</Button>
          <Button type="submit" variant="primary" disabled={busy}>{action}</Button>
        </DialogActions>
      </form>
    </Dialog>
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

function FollowUpDialog({ contact, onClose, onSaved }) {
  async function save({ date, notes }) {
    await scheduleFollowUp(contact.id, date, notes);
    await onSaved();
    toast("Retorno programado", { type: "success" });
    onClose();
  }

  return (
    <FormDialog open={Boolean(contact)} title="Programar retorno" description={contact?.child_name} action="Programar" fallback="Não foi possível programar o retorno." onClose={onClose} onSubmit={save}>
      <label className="block text-sm font-medium">
        Data do retorno
        <input name="date" type="date" required min={getTodayISO()} data-autofocus className={`${inputClass} mt-1.5`} />
      </label>
      <label className="block text-sm font-medium">
        Observação
        <textarea name="notes" rows={3} className={`${inputClass} mt-1.5`} />
      </label>
    </FormDialog>
  );
}
