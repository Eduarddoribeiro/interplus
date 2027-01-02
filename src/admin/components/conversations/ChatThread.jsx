import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { CornerUpLeft, FileText, Image, MapPin, Mic, RotateCcw, User, Video } from "lucide-react";

import { hourLabel, KIND_LABEL, messageText, threadRows } from "../../../helpers/conversations";
import MessageTicks from "./MessageTicks";

const KIND_ICON = { audio: Mic, image: Image, sticker: Image, video: Video, document: FileText, location: MapPin, contact: User };

function Media({ kind, body }) {
  const Icon = KIND_ICON[kind] ?? FileText;

  return (
    <span className="mb-1 flex items-center gap-2.5 rounded-md bg-black/5 px-3 py-2.5">
      <Icon size={20} aria-hidden="true" className="shrink-0 text-muted" />
      <span className="min-w-0">
        <span className="block font-medium">{KIND_LABEL[kind] ?? KIND_LABEL.other}</span>
        <span className="block text-xs text-muted">Abra no celular</span>
        {body ? <span className="block">{body}</span> : null}
      </span>
    </span>
  );
}

export default function ChatThread({ chatId, messages, name, hasMore, onMore, onReply, onRetry }) {
  const box = useRef(null);
  const atEnd = useRef(true);
  const rows = useMemo(() => threadRows(messages ?? []), [messages]);
  const lastId = rows.at(-1)?.id;

  useEffect(() => {
    atEnd.current = true;
  }, [chatId]);

  // Só desce sozinho se a pessoa já estava no fim ou acabou de enviar
  useLayoutEffect(() => {
    const node = box.current;
    if (node && (atEnd.current || rows.at(-1)?.status === "queued")) node.scrollTop = node.scrollHeight;
  }, [chatId, lastId]);

  return (
    <div
      ref={box}
      tabIndex={0}
      role="log"
      aria-label="Mensagens"
      onScroll={({ currentTarget: node }) => {
        atEnd.current = node.scrollHeight - node.scrollTop - node.clientHeight < 80;
      }}
      className="min-h-0 flex-1 overflow-y-auto bg-chat-wall bg-[radial-gradient(#DFD7CA_1.4px,transparent_1.5px)] bg-[length:22px_22px] px-3 py-4 text-[0.9375rem] focus:outline-none sm:px-[5%]"
    >
      {hasMore ? (
        <button type="button" onClick={onMore} className="mx-auto mb-3 block h-9 rounded-lg bg-white px-4 text-sm font-medium touch:h-11">
          Ver mais antigas
        </button>
      ) : null}
      {messages && rows.length === 0 ? <p className="mx-auto w-fit rounded-lg bg-white px-4 py-2 text-sm text-muted">Nenhuma mensagem ainda.</p> : null}

      {rows.map((message) => (
        <div key={message.id}>
          {message.day ? <p className="mx-auto my-3 w-fit rounded-lg bg-white px-3 py-1 text-xs text-muted first-letter:uppercase">{message.day}</p> : null}

          <div className={`group flex items-center gap-1 ${message.first ? "mt-2.5" : "mt-0.5"} ${message.from_me ? "flex-row-reverse" : ""}`}>
            <div
              className={`min-w-0 max-w-[82%] whitespace-pre-wrap rounded-lg px-2.5 py-1.5 shadow-[0_1px_1px_rgba(0,0,0,0.1)] [overflow-wrap:anywhere] sm:max-w-[70%] ${
                message.from_me ? `bg-chat-out ${message.first ? "rounded-tr-none" : ""}` : `bg-white ${message.first ? "rounded-tl-none" : ""}`
              }`}
            >
              {message.author && message.first && !message.from_me ? <span className="block text-sm font-semibold text-chat-read">{message.author}</span> : null}
              {message.reply ? (
                <span className="mb-1 block rounded-md border-l-4 border-ok bg-black/5 px-2.5 py-1 text-sm text-muted">
                  <span className="block font-semibold text-ok">{message.reply.from_me ? "Você" : message.reply.author ?? name}</span>
                  <span className="line-clamp-3">{messageText(message.reply.kind, message.reply.body)}</span>
                </span>
              ) : null}
              {message.kind === "text" ? message.body : <Media kind={message.kind} body={message.body} />}
              <span className="float-right ml-3 mt-1.5 inline-flex items-center gap-1 text-xs tabular-nums text-muted">
                {hourLabel(message.sent_at)}
                {message.from_me ? <MessageTicks status={message.status} /> : null}
              </span>
            </div>

            {message.status === "failed" ? (
              <button type="button" onClick={() => onRetry(message)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white px-2.5 text-sm font-semibold text-alert-text touch:h-11">
                <RotateCcw size={15} aria-hidden="true" /> Enviar de novo
              </button>
            ) : message.wa_id ? (
              <button
                type="button"
                onClick={() => onReply(message)}
                aria-label="Responder a esta mensagem"
                title="Responder"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted opacity-0 hover:bg-white focus-visible:opacity-100 group-hover:opacity-100 touch:h-11 touch:w-11 touch:opacity-70"
              >
                <CornerUpLeft size={17} />
              </button>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}
