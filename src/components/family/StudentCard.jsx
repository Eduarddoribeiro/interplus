import { Camera } from "lucide-react";

import { BRAND } from "../../constants/brand";
import { birthLabel, enrollmentNumber, initials, scheduleLabel } from "../../helpers/familyPortal";

/*
 * Carteirinha do aluno. Ativo: faixa vermelha e rodapé verde. Inativo:
 * a carteirinha inteira em preto e branco, para o parceiro ver de longe,
 * sem escanear nada.
 */
export default function StudentCard({ student, size = "md", onAddPhoto }) {
  const active = student.status === "active";
  const big = size === "lg";
  const number = enrollmentNumber(student.entry_year, student.shirt_number);

  const rows = [
    ["Categoria", student.category],
    ["Nascimento", birthLabel(student.birth_date)],
    ["Turma", scheduleLabel(student.modality, student.schedules)],
    ["Local", student.location],
    ["Matrícula", number && `nº ${number}`],
    ["Responsável", student.guardian],
  ].filter(([, value]) => value);

  return (
    <article
      aria-label={`Carteirinha de ${student.name}, ${active ? "aluno ativo" : "matrícula inativa"}`}
      className={`relative isolate select-none overflow-hidden rounded-2xl text-white ${active ? "" : "grayscale"}`}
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
        className="pointer-events-none absolute -right-14 top-24 -z-10 h-auto w-72 opacity-10 brightness-0 invert"
      />

      <header className={`flex items-center justify-between gap-3 ${big ? "px-6 pt-6" : "px-5 pt-5"}`}>
        <img src={BRAND.logoWhite} alt={BRAND.logoAlt} className={big ? "h-auto w-32" : "h-auto w-28"} />
        <p className="text-right leading-tight">
          <span className="block text-sm font-semibold text-white/90">Carteirinha do aluno</span>
          {student.season ? (
            <span className="block font-display text-3xl font-semibold leading-none tabular-nums">{student.season}</span>
          ) : null}
        </p>
      </header>

      <div className={big ? "px-6 pt-6" : "px-5 pt-5"}>
        <div className="flex items-end gap-5">
          <div className={`shrink-0 overflow-hidden rounded-xl border-[3px] border-white bg-white/15 ${big ? "h-40 w-32" : "h-32 w-[6.5rem]"}`}>
            {student.photo ? (
              <img src={student.photo} alt={`Foto de ${student.name}`} draggable={false} className="h-full w-full object-cover" />
            ) : onAddPhoto ? (
              <button
                type="button"
                onClick={onAddPhoto}
                className="flex h-full w-full flex-col items-center justify-center gap-1 text-sm font-medium text-white"
              >
                <Camera size={22} aria-hidden="true" />
                Pôr foto
              </button>
            ) : (
              <span aria-hidden="true" className="flex h-full w-full items-center justify-center font-display text-4xl">
                {initials(student.name)}
              </span>
            )}
          </div>

          {student.shirt_number ? (
            <p className="pb-1">
              <span className="block text-sm font-medium text-white/80">{student.goalkeeper ? "Camisa, goleiro" : "Camisa"}</span>
              <span className={`block font-display font-semibold leading-[0.85] tabular-nums ${big ? "text-8xl" : "text-7xl"}`}>
                {student.shirt_number}
              </span>
            </p>
          ) : null}
        </div>

        <h2 className={`mt-4 break-words font-display font-semibold leading-none ${big ? "text-[2.75rem]" : "text-4xl"}`}>
          {student.name}
        </h2>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 pb-5">
          {rows.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-sm text-white/75">{label}</dt>
              <dd className="break-words font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <footer className="flex items-center justify-between gap-3 bg-black/20 px-5 py-3 font-semibold">
        <span className="flex items-center gap-2">
          <i className={`h-2.5 w-2.5 rounded-full ${active ? "animate-pulse bg-[#7CF0A4]" : "bg-[#bbb]"}`} />
          {active ? "Aluno ativo" : "Matrícula inativa"}
        </span>
        {active && student.season ? <span className="tabular-nums text-white/90">Válida até dez/{student.season}</span> : null}
      </footer>
    </article>
  );
}
