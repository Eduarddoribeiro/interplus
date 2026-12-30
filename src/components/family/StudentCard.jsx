import { Camera } from "lucide-react";

import { BRAND } from "../../constants/brand";
import { initials, splitName } from "../../helpers/familyPortal";

/*
 * Carteirinha do aluno. Ativo: vermelho da escola. Inativo: preto e
 * branco, para o parceiro ver de longe, sem escanear nada.
 */
export default function StudentCard({ student, size = "md", onAddPhoto }) {
  const active = student.status === "active";
  const { first, last } = splitName(student.name);
  const big = size === "lg";

  return (
    <article
      aria-label={`Carteirinha de ${student.name}, ${active ? "aluno ativo" : "matrícula inativa"}`}
      className={[
        "relative isolate overflow-hidden rounded-2xl text-white",
        active ? "bg-inter-red" : "bg-ink grayscale",
        big ? "p-6" : "p-4",
      ].join(" ")}
    >
      {/* Escudo grande ao fundo, só textura */}
      <img
        src={BRAND.shield}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 -right-8 -z-10 h-auto w-56 opacity-10 brightness-0 invert"
      />

      <div className="flex items-start justify-between gap-3">
        <img src={BRAND.logoWhite} alt={BRAND.logoAlt} className={big ? "h-auto w-28" : "h-auto w-20"} />
        <span className={`text-right font-medium ${big ? "text-sm" : "text-xs"}`}>
          {active ? "Aluno ativo" : "Matrícula inativa"}
          {student.season ? <span className="block font-normal text-white/80">Temporada {student.season}</span> : null}
        </span>
      </div>

      <div className={`flex items-end gap-4 ${big ? "mt-8" : "mt-5"}`}>
        <div className={`relative shrink-0 overflow-hidden rounded-xl bg-white/15 ring-2 ring-white/70 ${big ? "h-36 w-28" : "h-24 w-[4.5rem]"}`}>
          {student.photo ? (
            <img src={student.photo} alt={`Foto de ${student.name}`} className="h-full w-full object-cover" />
          ) : onAddPhoto ? (
            <button
              type="button"
              onClick={onAddPhoto}
              className="flex h-full w-full flex-col items-center justify-center gap-1 text-xs font-medium text-white"
            >
              <Camera size={20} aria-hidden="true" />
              Pôr foto
            </button>
          ) : (
            <span aria-hidden="true" className="flex h-full w-full items-center justify-center font-display text-3xl">
              {initials(student.name)}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className={`font-display leading-none ${big ? "text-5xl" : "text-4xl"}`}>{first}</p>
          {last ? <p className={`break-words text-white/90 ${big ? "text-lg" : "text-sm"}`}>{last}</p> : null}
          <p className={`mt-2 text-white/90 ${big ? "text-base" : "text-sm"}`}>
            {[student.category, student.goalkeeper ? "Goleiro" : null].filter(Boolean).join(", ") || BRAND.shortName}
          </p>
        </div>

        {student.shirt_number ? (
          <p className="shrink-0 text-right">
            <span className="sr-only">Camisa </span>
            <span className={`block font-display leading-none tabular-nums ${big ? "text-7xl" : "text-5xl"}`}>
              {student.shirt_number}
            </span>
          </p>
        ) : null}
      </div>
    </article>
  );
}
