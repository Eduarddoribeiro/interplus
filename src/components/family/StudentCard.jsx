import { Camera } from "lucide-react";

import { BRAND } from "../../constants/brand";
import { birthLabel, enrollmentNumber, initials, scheduleLabel } from "../../helpers/familyPortal";

/*
 * Carteirinha do aluno, no formato de um cartão (horizontal, proporção
 * de cartão de banco). Na frente, só o que o parceiro confere de longe:
 * foto, nome, camisa, categoria, matrícula e situação. Ativo: vermelho.
 * Inativo: preto e branco, sem escanear nada.
 * O resto (turma, local, nascimento, responsável) fica em CardDetails.
 */
// live: data e hora andando no rodapé (tela de mostrar no balcão),
// no lugar da validade. Um print fica com a hora parada.
// fill: ocupa todo o espaço do pai, sem cantos arredondados (tela de mostrar)
export default function StudentCard({ student, size = "md", onAddPhoto, live = null, fill = false }) {
  const active = student.status === "active";
  const big = size === "lg";
  const number = enrollmentNumber(student.entry_year, student.shirt_number);

  return (
    <article
      aria-label={`Carteirinha de ${student.name}, ${active ? "aluno ativo" : "matrícula inativa"}`}
      className={`relative isolate flex w-full select-none flex-col overflow-hidden text-white ${fill ? "h-full" : "aspect-[1.586/1] rounded-2xl"} ${active ? "" : "grayscale"}`}
      style={{
        WebkitTouchCallout: "none",
        background: active
          ? "repeating-linear-gradient(115deg, transparent 0 18px, rgb(255 255 255 / 0.05) 18px 36px), linear-gradient(160deg, #C8102E, #9E0D23)"
          : "repeating-linear-gradient(115deg, transparent 0 18px, rgb(255 255 255 / 0.04) 18px 36px), linear-gradient(160deg, #3A3F46, #1C1F24)",
      }}
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
    >
      {/* Escudo grande ao fundo, só textura */}
      <img
        src={BRAND.shield}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-6 -z-10 h-[125%] w-auto opacity-10 brightness-0 invert"
      />

      <header className={`flex items-start justify-between gap-3 ${big ? "px-5 pt-4" : "px-4 pt-3.5"}`}>
        <img src={BRAND.logoWhite} alt={BRAND.logoAlt} className="h-auto w-24 shrink-0" />
        <p className="text-right text-[11px] leading-tight">
          <span className="block font-semibold text-white/90">Carteirinha do aluno{student.season ? ` ${student.season}` : ""}</span>
          {number ? <span className="block whitespace-nowrap font-semibold tabular-nums">Matrícula nº {number}</span> : null}
        </p>
      </header>

      <div className={`flex min-h-0 flex-1 items-center gap-3.5 ${big ? "px-5" : "px-4"}`}>
        <div className={`shrink-0 overflow-hidden rounded-lg border-2 border-white bg-white/15 ${big ? "h-[6rem] w-[4.75rem]" : "h-[5.5rem] w-[4.4rem]"}`}>
          {student.photo ? (
            <img src={student.photo} alt={`Foto de ${student.name}`} draggable={false} className="h-full w-full object-cover" />
          ) : onAddPhoto ? (
            <button
              type="button"
              onClick={onAddPhoto}
              className="flex h-full w-full flex-col items-center justify-center gap-1 text-xs font-medium text-white"
            >
              <Camera size={18} aria-hidden="true" />
              Pôr foto
            </button>
          ) : (
            <span aria-hidden="true" className="flex h-full w-full items-center justify-center font-display text-3xl">
              {initials(student.name)}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h2 className={`line-clamp-2 break-words font-display font-semibold leading-[0.95] ${big ? "text-[1.75rem]" : "text-[1.55rem]"}`}>
            {student.name}
          </h2>
          <p className={`mt-1.5 font-medium text-white/90 ${big ? "text-sm" : "text-xs"}`}>
            {[student.category, student.goalkeeper ? "Goleiro" : null].filter(Boolean).join(", ")}
          </p>
        </div>

        {student.shirt_number ? (
          <p className="shrink-0 self-center text-right">
            <span className="block text-[11px] font-medium text-white/80">Camisa</span>
            <span className="block font-display text-6xl font-semibold leading-[0.8] tabular-nums">
              {student.shirt_number}
            </span>
          </p>
        ) : null}
      </div>

      <footer className={`flex items-center justify-between gap-3 bg-black/20 font-semibold ${live ? "family-live-dark" : ""} ${big ? "px-5 py-2 text-sm" : "px-4 py-2 text-xs"}`}>
        <span className="flex items-center gap-2">
          <i className={`h-2 w-2 rounded-full ${active ? "animate-pulse bg-[#7CF0A4]" : "bg-[#bbb]"}`} />
          {active ? "Aluno ativo" : "Matrícula inativa"}
        </span>
        {live ? (
          <span className="tabular-nums" aria-live="off">
            {live.toLocaleDateString("pt-BR")} {live.toLocaleTimeString("pt-BR")}
          </span>
        ) : active && student.season ? (
          <span className="tabular-nums text-white/90">Válida até dez/{student.season}</span>
        ) : null}
      </footer>
    </article>
  );
}

// Verso: o que não precisa estar na frente do cartão
export function CardDetails({ student }) {
  const rows = [
    ["Turma", scheduleLabel(student.modality, student.schedules)],
    ["Local", student.location],
    ["Nascimento", birthLabel(student.birth_date)],
    ["Responsável", student.guardian],
  ].filter(([, value]) => value);

  if (!rows.length) return null;

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-line bg-white p-4">
      {rows.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="break-words font-medium text-ink tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
