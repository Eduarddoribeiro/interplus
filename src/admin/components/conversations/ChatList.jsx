import { Pin, Search, SquarePen, Users } from "lucide-react";

import { CHAT_FILTERS, chatName, childrenNames, familyOf, listTime, messageText } from "../../../helpers/conversations";
import { inputClass } from "../../ui";
import MessageTicks from "./MessageTicks";
import ViewSwitch from "./ViewSwitch";

const initials = (name) => name.split(/\s+/).filter((part) => /^\p{L}/u.test(part)).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "#";

export function Avatar({ chat, name, size = "h-12 w-12 text-base" }) {
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-muted font-semibold text-white ${size}`}>
      {chat.is_group ? <Users size={20} /> : initials(name)}
    </span>
  );
}

export default function ChatList({ chats, total, index, numbers, linkId, currentId, filter, search, onLink, onFilter, onSearch, onOpen, onNew, onView }) {
  return (
    <section aria-label="Lista de conversas" className="flex h-full min-h-0 flex-col bg-white">
      <header className="flex items-center justify-between px-4 pt-4">
        <h1 className="font-display text-4xl font-semibold leading-none">Conversas</h1>
        <button type="button" onClick={onNew} aria-label="Nova conversa" title="Nova conversa" className="grid h-11 w-11 place-items-center rounded-full text-muted hover:bg-neutral-100 hover:text-ink">
          <SquarePen size={20} />
        </button>
      </header>

      <div className="px-4 pt-2">
        <ViewSwitch view="conversa" onChange={onView} />
      </div>

      {/* Com um número só, não há o que escolher */}
      {numbers.length > 1 ? (
        <select value={linkId} onChange={(event) => onLink(event.target.value)} aria-label="Unidade" className={`${inputClass} mx-4 mt-2 !w-auto`}>
          <option value="">Todas as unidades</option>
          {numbers.map((number) => <option key={number.id} value={number.id}>{number.name}</option>)}
        </select>
      ) : null}

      <label className="mx-4 mt-2 flex items-center gap-2.5 rounded-full bg-neutral-100 px-4 text-muted focus-within:ring-2 focus-within:ring-ink">
        <Search size={18} aria-hidden="true" />
        <input
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Família, atleta ou telefone"
          aria-label="Pesquisar conversa"
          className="h-10 min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-neutral-500 focus:outline-none touch:h-11"
        />
      </label>

      <div className="flex shrink-0 gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
        {CHAT_FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={filter === item.value}
            onClick={() => onFilter(item.value)}
            className={`h-8 shrink-0 rounded-full border px-3 text-sm touch:h-11 ${
              filter === item.value ? "border-transparent bg-ink font-semibold text-white" : "border-line text-muted hover:border-neutral-400 hover:text-ink"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {chats.map((chat) => {
          const family = familyOf(chat, index);
          const name = chatName(chat, family);
          const unit = numbers.length > 1 && !linkId ? numbers.find((number) => number.id === chat.link_id)?.name : null;
          const detail = [...childrenNames(family), unit].filter(Boolean).join(", ");

          return (
            <button
              key={chat.id}
              type="button"
              onClick={() => onOpen(chat)}
              aria-current={chat.id === currentId || undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left ${chat.id === currentId ? "bg-neutral-100" : "hover:bg-canvas"}`}
            >
              <Avatar chat={chat} name={name} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className={`min-w-0 flex-1 break-words text-[0.9375rem] ${chat.unread ? "font-bold" : "font-medium"}`}>{name}</span>
                  <span className={`shrink-0 text-xs tabular-nums ${chat.unread ? "font-semibold text-ok" : "text-muted"}`}>{listTime(chat.last_message_at)}</span>
                </span>
                <span className="flex items-center gap-1 text-sm text-muted">
                  {chat.last_from_me ? <MessageTicks status={chat.last_status} /> : null}
                  <span className="min-w-0 flex-1 truncate">{messageText(chat.last_kind, chat.last_body) || "Sem mensagens"}</span>
                  {chat.pinned ? <Pin size={14} aria-label="Fixada" className="shrink-0" /> : null}
                  {chat.unread ? (
                    <span aria-label={`${chat.unread} não lidas`} className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-ok px-1.5 text-xs font-semibold tabular-nums text-white">
                      {chat.unread}
                    </span>
                  ) : null}
                </span>
                {detail ? <span className="block break-words text-xs text-muted">{detail}</span> : null}
              </span>
            </button>
          );
        })}

        {chats.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted">{total ? "Nenhuma conversa aqui." : "As conversas aparecem quando chegar a primeira mensagem."}</p>
        ) : null}
      </div>
    </section>
  );
}
