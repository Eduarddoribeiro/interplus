import { useEffect, useRef, useState } from "react";
import { SendHorizontal, Smile, X } from "lucide-react";

import { QUICK_REPLIES } from "../../../constants/quickReplies";
import { matchReplies, messageText } from "../../../helpers/conversations";

const EMOJIS = ["😊", "👍", "❤️", "🙌", "⚽", "👏", "🎉", "😂", "🙏", "💪", "👋", "✅", "📅", "📍"];
const touch = () => window.matchMedia("(hover: none) and (pointer: coarse)").matches;

// key={chat.id} na página: cada conversa começa com o campo vazio
export default function Composer({ name, reply, disabled, onCancelReply, onSend }) {
  const [text, setText] = useState("");
  const [emojis, setEmojis] = useState(false);
  const field = useRef(null);
  const options = matchReplies(text, QUICK_REPLIES);

  useEffect(() => {
    const node = field.current;
    node.style.height = "44px";
    node.style.height = `${Math.min(140, node.scrollHeight)}px`;
  }, [text]);

  useEffect(() => {
    if (reply) field.current.focus();
  }, [reply]);

  function choose(option) {
    setText(option.text);
    field.current.focus();
  }

  function submit(event) {
    event?.preventDefault();
    const body = text.trim();
    if (!body || disabled) return;
    setText("");
    setEmojis(false);
    // Se não entrar na fila, o texto volta para o campo
    onSend(body).then((ok) => {
      if (!ok) setText((current) => current || body);
    });
  }

  return (
    <form onSubmit={submit} className="relative shrink-0 border-t border-line bg-white px-2 py-2">
      {options.length ? (
        <div role="listbox" aria-label="Respostas prontas" className="absolute inset-x-2 bottom-full mb-2 max-h-72 overflow-y-auto rounded-xl border border-line bg-white p-1.5 shadow-lg">
          {options.map((option) => (
            <button key={option.title} type="button" role="option" aria-selected="false" onClick={() => choose(option)} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-neutral-100">
              <span className="block text-sm font-semibold">{option.title}</span>
              <span className="block truncate text-sm text-muted">{option.text}</span>
            </button>
          ))}
        </div>
      ) : null}

      {emojis ? (
        <div className="absolute bottom-full left-2 mb-2 grid grid-cols-7 rounded-xl border border-line bg-white p-1.5 shadow-lg">
          {EMOJIS.map((emoji) => (
            <button key={emoji} type="button" aria-label={`Emoji ${emoji}`} onClick={() => setText((current) => current + emoji)} className="h-11 w-11 rounded-lg text-2xl hover:bg-neutral-100">
              {emoji}
            </button>
          ))}
        </div>
      ) : null}

      {reply ? (
        <div className="mb-2 flex items-center gap-1 pl-2">
          <p className="min-w-0 flex-1 truncate rounded-md border-l-4 border-ok bg-neutral-100 px-3 py-1.5 text-sm text-muted">
            <span className="font-semibold text-ok">{reply.from_me ? "Você" : reply.author ?? name}</span> {messageText(reply.kind, reply.body)}
          </p>
          <button type="button" onClick={onCancelReply} aria-label="Cancelar resposta" className="grid h-11 w-11 place-items-center rounded-full text-muted hover:bg-neutral-100">
            <X size={18} />
          </button>
        </div>
      ) : null}

      <div className="flex items-end gap-1">
        <button type="button" onClick={() => setEmojis((current) => !current)} aria-expanded={emojis} aria-label="Emojis" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted hover:bg-neutral-100">
          <Smile size={22} />
        </button>
        <textarea
          ref={field}
          rows={1}
          maxLength={4096}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setEmojis(false);
            // No celular, Enter pula linha, como no WhatsApp
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || touch()) return;
            event.preventDefault();
            if (options.length) choose(options[0]);
            else submit();
          }}
          placeholder="Mensagem ou /"
          aria-label="Mensagem. Comece com barra para ver as respostas prontas"
          className="h-11 min-w-0 flex-1 resize-none rounded-[22px] bg-neutral-100 px-4 py-2.5 text-base leading-6 placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-ink"
        />
        <button type="submit" disabled={disabled || !text.trim()} aria-label="Enviar" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ok text-white disabled:opacity-40">
          <SendHorizontal size={20} />
        </button>
      </div>
    </form>
  );
}
