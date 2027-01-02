import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { messageText } from "../../../helpers/conversations";
import { buildFunnel } from "../../../helpers/funnel";
import { RECENT_DAYS } from "../../../helpers/journey";
import { inputClass } from "../../ui";
import ViewSwitch from "./ViewSwitch";

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// Uma coluna por etapa; o cartão abre a conversa da família ao lado
export default function FunnelBoard({ contacts, chats, numbers, linkId, currentId, unknown, onLink, onView, onUnknown, onOpen }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");

  const columns = useMemo(() => buildFunnel(contacts, chats, { linkId, search, category }), [contacts, chats, linkId, search, category]);
  const categories = useMemo(
    () => [...new Set(contacts.map((contact) => contact.category?.name).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true })),
    [contacts],
  );
  const unitOf = (chat) => (numbers.length > 1 && !linkId ? numbers.find((number) => number.id === chat?.link_id)?.name : null);

  return (
    <section aria-label="Funil" className="flex h-full min-h-0 min-w-0 flex-col bg-canvas">
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-white px-4 py-3">
        <h1 className="mr-2 font-display text-4xl font-semibold leading-none">Conversas</h1>
        <div className="w-full sm:w-auto"><ViewSwitch view="funil" onChange={onView} /></div>
        {numbers.length > 1 ? (
          <select value={linkId} onChange={(event) => onLink(event.target.value)} aria-label="Unidade" className={`${inputClass} !w-auto min-w-0 flex-1 !py-2 sm:flex-none`}>
            <option value="">Unidades</option>
            {numbers.map((number) => <option key={number.id} value={number.id}>{number.name}</option>)}
          </select>
        ) : null}
        {categories.length > 1 ? (
          <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Categoria" className={`${inputClass} !w-auto min-w-0 flex-1 !py-2 sm:flex-none`}>
            <option value="">Categorias</option>
            {categories.map((name) => <option key={name}>{name}</option>)}
          </select>
        ) : null}
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Família, atleta ou telefone" aria-label="Buscar no funil" className={`${inputClass} !py-2 sm:!w-60`} />
      </header>

      {unknown ? (
        <button type="button" onClick={onUnknown} className="shrink-0 border-b border-line bg-white px-4 py-2 text-left text-sm text-muted hover:text-ink touch:h-11">
          <strong className="font-semibold text-ink">{unknown}</strong> {unknown === 1 ? "conversa sem cadastro ainda não está" : "conversas sem cadastro ainda não estão"} no funil. <span className="underline underline-offset-4">Ver</span>
        </button>
      ) : null}

      <ol className="flex min-h-0 flex-1 snap-x scroll-px-4 gap-4 overflow-x-auto px-4 py-3 sm:snap-none">
        {columns.map((column) => (
          <li key={column.key} aria-labelledby={`funil-${column.key}`} className="flex h-full w-[82vw] max-w-[17rem] shrink-0 snap-start flex-col sm:w-60">
            <div className="flex items-baseline justify-between gap-2 px-1 pb-2">
              <h2 id={`funil-${column.key}`} className="font-semibold">{column.label}</h2>
              <span className="text-sm tabular-nums text-muted">{column.items.length}</span>
            </div>
            <ul className="-mx-1 min-h-0 flex-1 space-y-2 overflow-y-auto px-1 pb-2">
              {column.items.length ? null : <li className="text-sm text-muted">Ninguém nesta etapa.</li>}
              {column.items.map(({ contact, chat, detail, waiting, awaiting }) => (
                <li key={contact.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(contact, chat)}
                    aria-current={contact.id === currentId || undefined}
                    className={`block w-full rounded-lg border bg-white px-3 py-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink ${
                      contact.id === currentId ? "border-ink" : "border-line hover:border-neutral-400"
                    }`}
                  >
                    <span className="flex items-start gap-2">
                      <span className="min-w-0 flex-1 break-words font-semibold">{contact.child_name}</span>
                      {chat?.unread ? (
                        <span aria-label={`${chat.unread} não lidas`} className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-ok px-1.5 text-xs font-semibold tabular-nums text-white">{chat.unread}</span>
                      ) : null}
                    </span>
                    <span className="block break-words text-sm text-muted">{[contact.responsible_name, contact.category?.name, unitOf(chat)].filter(Boolean).join(", ")}</span>
                    {detail ? <span className="mt-1 block text-sm">{detail}</span> : null}
                    {chat?.last_message_at ? <span className="mt-1 block truncate text-sm text-muted">{messageText(chat.last_kind, chat.last_body)}</span> : null}
                    {waiting || awaiting ? (
                      <span className="mt-1 block text-sm font-medium text-attention-text">{[awaiting && "esperando resposta", waiting].filter(Boolean).map((text, at) => (at ? text : capitalize(text))).join(", ")}</span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
            {column.recentOnly ? (
              <p className="px-1 pt-2 text-xs text-muted">
                Últimos {RECENT_DAYS} dias. <Link to={column.moreTo} className="underline hover:text-ink">Ver todos</Link>
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
