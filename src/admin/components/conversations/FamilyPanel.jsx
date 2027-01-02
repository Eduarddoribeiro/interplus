import { useEffect, useState } from "react";
import { CalendarClock, UserPlus, X } from "lucide-react";

import { Button, inputClass } from "../../ui";
import { Avatar } from "./ChatList";
import { chatPhone } from "../../../helpers/conversations";
import { CONTACT_STATUS_LABEL } from "../../../constants/contactStatus";

const ageOf = (birth) => (birth ? Math.floor((Date.now() - new Date(`${birth}T12:00:00`)) / 31557600000) : null);

// key={chat.id} na página: a nota recomeça a cada conversa
export default function FamilyPanel({ chat, name, family, floating = false, onClose, onRegister, onFollowUp, onNote, onDelete }) {
  const [note, setNote] = useState(chat.note ?? "");
  const empty = !family.contacts.length && !family.students.length;

  // Fechar com Esc quando cobre a conversa (tela menor)
  useEffect(() => {
    const close = (event) => event.key === "Escape" && !document.querySelector('[role="dialog"]') && onClose();
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [onClose]);

  return (
    <aside aria-label="Ficha da família" className={`fixed inset-y-0 right-0 z-40 w-full overflow-y-auto border-l border-line bg-white px-5 pb-6 sm:w-80 ${floating ? "shadow-lg" : "2xl:static 2xl:z-auto 2xl:w-80 2xl:shrink-0"}`}>
      <header className="-mr-2 flex h-16 items-center justify-between">
        <h2 className="font-semibold">{chat.is_group ? "Dados do grupo" : "Ficha da família"}</h2>
        <button type="button" onClick={onClose} aria-label="Fechar ficha" className="grid h-11 w-11 place-items-center rounded-full text-muted hover:bg-neutral-100">
          <X size={20} />
        </button>
      </header>

      <div className="flex flex-col items-center text-center">
        <Avatar chat={chat} name={name} size="h-20 w-20 text-2xl" />
        <p className="mt-3 break-words text-lg font-semibold">{name}</p>
        <p className="text-sm text-muted">{chatPhone(chat)}</p>
      </div>

      {family.students.map((student) => (
        <section key={student.id} className="mt-5 border-t border-line pt-4">
          <p className="break-words font-semibold">{student.name}</p>
          <p className="text-sm text-muted">Aluno{ageOf(student.birth_date) != null ? `, ${ageOf(student.birth_date)} anos` : ""}</p>
          <Button to={`/admin/students/${student.id}`} size="sm" className="mt-3 w-full">Abrir ficha do aluno</Button>
        </section>
      ))}

      {family.contacts
        .filter((contact) => !family.students.some((student) => student.contact_id === contact.id))
        .map((contact) => (
          <section key={contact.id} className="mt-5 border-t border-line pt-4">
            <p className="break-words font-semibold">{contact.child_name || "Criança sem nome"}</p>
            <p className="text-sm text-muted">
              {[CONTACT_STATUS_LABEL[contact.status], contact.category?.name, ageOf(contact.birth_date) != null && `${ageOf(contact.birth_date)} anos`].filter(Boolean).join(", ")}
            </p>
            <div className="mt-3 grid gap-2">
              <Button to={`/admin/contacts/${contact.id}`} size="sm">Abrir contato</Button>
              {contact.status === "enrolled" ? null : (
                <Button size="sm" onClick={() => onFollowUp(contact)}>
                  <CalendarClock size={16} aria-hidden="true" /> Programar retorno
                </Button>
              )}
            </div>
          </section>
        ))}

      {empty && !chat.is_group ? (
        <section className="mt-5 border-t border-line pt-4">
          <p className="text-sm text-muted">{chatPhone(chat) ? "Este número ainda não está nos contatos." : "O WhatsApp não mostrou o número desta pessoa."}</p>
          <Button variant="primary" size="sm" className="mt-3 w-full" onClick={onRegister}>
            <UserPlus size={16} aria-hidden="true" /> Cadastrar contato
          </Button>
        </section>
      ) : null}

      <label htmlFor="chat-note" className="mt-6 block text-sm font-medium">Nota (a família não vê)</label>
      <textarea
        id="chat-note"
        rows={4}
        maxLength={2000}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        onBlur={() => note.trim() !== (chat.note ?? "") && onNote(note.trim())}
        className={`${inputClass} mt-1.5 resize-y`}
      />

      <Button variant="quiet" size="sm" className="mt-4 w-full text-alert-text" onClick={onDelete}>Apagar conversa do CRM</Button>
    </aside>
  );
}
