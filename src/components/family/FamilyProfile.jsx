import { ChevronRight, LogOut, MessageCircle } from "lucide-react";

import { BRAND } from "../../constants/brand";
import { formatPhoneInput, initials, whatsappLink } from "../../helpers/familyPortal";

const STEPS = [
  ["Escolha um parceiro", "Veja o desconto e como chegar."],
  ["Toque em Mostrar carteirinha", "Ela abre na tela inteira, deitada."],
  ["Mostre no caixa", "O relógio andando prova que é a verdadeira."],
];

// Perfil: quem está logado, os filhos, ajuda e sair
export default function FamilyProfile({ guardianName, phone, students, onShowCard, onSignOut }) {
  const contact = whatsappLink(BRAND.whatsapp, "Olá! Sou da família de um aluno e preciso de ajuda com o Portal da Família.");

  return (
    <div className="space-y-6 px-5 py-6">
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-inter-red pt-1 font-display text-3xl text-white">
          {initials(guardianName)}
        </span>
        <div className="min-w-0">
          <h1 className="break-words font-display text-4xl leading-none text-ink">{guardianName || "Perfil"}</h1>
          <p className="mt-1 tabular-nums text-muted">{formatPhoneInput(phone)}</p>
        </div>
      </div>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-ink">{students.length > 1 ? "Meus alunos" : "Meu aluno"}</h2>
        <ul className="divide-y divide-line rounded-2xl bg-white px-4">
          {students.map((student) => (
            <li key={student.id}>
              <button type="button" onClick={() => onShowCard(student.id)} className="flex w-full items-center gap-3 py-3 text-left">
                <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-inter-red-light font-display text-xl text-inter-red-dark">
                  {student.photo ? <img src={student.photo} alt="" className="h-full w-full object-cover" /> : initials(student.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-medium text-ink">{student.name}</span>
                  <span className={`block text-sm ${student.status === "active" ? "text-ok" : "text-muted"}`}>
                    {student.status === "active" ? "Aluno ativo" : "Matrícula inativa"}
                  </span>
                </span>
                <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-muted" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-ink">Como usar o desconto</h2>
        <ol className="space-y-4 rounded-2xl bg-white p-4">
          {STEPS.map(([title, text], index) => (
            <li key={title} className="flex gap-3">
              <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-inter-red-light font-semibold text-inter-red-dark">
                {index + 1}
              </span>
              <span>
                <span className="block font-medium text-ink">{title}</span>
                <span className="block text-sm text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="space-y-3">
        {contact ? (
          <a
            href={contact}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-whatsapp font-semibold text-white"
          >
            <MessageCircle size={20} aria-hidden="true" />
            Falar com a secretaria
          </a>
        ) : null}
        <button
          type="button"
          onClick={onSignOut}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white font-medium text-ink"
        >
          <LogOut size={18} aria-hidden="true" />
          Sair
        </button>
      </div>
    </div>
  );
}
