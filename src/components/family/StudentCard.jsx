import { Camera } from "lucide-react";

import { BRAND } from "../../constants/brand";
import { birthLabel, enrollmentNumber, initials, scheduleLabel } from "../../helpers/familyPortal";

/*
 * Carteirinha do aluno: tudo dentro do próprio cartão, como num documento.
 * Ativo: vermelho. Inativo: preto e branco, sem escanear nada.
 *
 * live: data e hora andando no rodapé (tela de mostrar no balcão), no
 *   lugar da validade, que passa para o corpo. Um print fica com a hora parada.
 * fill: ocupa todo o espaço do pai, sem cantos arredondados (tela de mostrar).
 */
export default function StudentCard({ student, onAddPhoto, live = null, fill = false }) {
  const active = student.status === "active";
  const number = enrollmentNumber(student.entry_year, student.shirt_number);
  const validity = active && student.season ? `dez/${student.season}` : "";

  // Linha sem dado não aparece
  const training = ["Treinos", scheduleLabel(null, student.schedules)];
  const place = ["Local", student.location];
  const birth = ["Nascimento", birthLabel(student.birth_date)];
  const guardian = ["Responsável", student.guardian];
  const fields = (
    fill
      ? [training, birth, ["Aluno desde", student.entry_year], guardian, place, ["Válida até", validity]]
      : [training, place, birth, guardian]
  ).filter(([, value]) => value);

  const photo = (
    <div className={`shrink-0 overflow-hidden rounded-lg border-2 border-white bg-white/15 ${fill ? "h-[132px] w-[104px]" : "h-[88px] w-[70px]"}`}>
      {student.photo ? (
        <img src={student.photo} alt={`Foto de ${student.name}`} draggable={false} className="h-full w-full object-cover" />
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
  );

  const identity = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <h2 className={`break-words font-display text-[1.65rem] font-semibold leading-[0.95] ${fill ? "line-clamp-2" : ""}`}>{student.name}</h2>
        <p className="mt-1 text-[13px] font-medium leading-tight text-white/90">
          {[student.category, student.modality, student.goalkeeper ? "Goleiro" : null].filter(Boolean).join(", ")}
        </p>
      </div>
      {student.shirt_number ? (
        <p className="shrink-0 text-right">
          <span className="block text-[11px] font-medium leading-none text-white/90">Camisa</span>
          <span className="mt-1.5 block font-display text-[3.4rem] font-semibold leading-[0.75] tabular-nums">{student.shirt_number}</span>
        </p>
      ) : null}
    </div>
  );

  const details = fields.length ? (
    <dl className={`grid gap-x-3 ${fill ? "grid-cols-[1.25fr_1.25fr_1fr] gap-y-1.5" : "grid-cols-2 gap-y-2"}`}>
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-[11px] leading-tight text-white/80">{label}</dt>
          <dd className={`break-words text-[13px] font-semibold leading-tight tabular-nums ${fill ? "line-clamp-2" : ""}`}>{value}</dd>
        </div>
      ))}
    </dl>
  ) : null;

  return (
    <article
      aria-label={`Carteirinha de ${student.name}, ${active ? "aluno ativo" : "matrícula inativa"}`}
      className={`relative isolate flex w-full select-none flex-col overflow-hidden text-left text-white ${fill ? "h-full" : "h-full min-h-[214px] rounded-2xl"} ${active ? "" : "grayscale"}`}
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
        className="pointer-events-none absolute -right-10 -top-6 -z-10 h-[125%] w-auto max-w-none opacity-[0.08] brightness-0 invert"
      />

      <header className="flex items-start justify-between gap-3 px-4 pt-3">
        <img src={BRAND.logoWhite} alt={BRAND.logoAlt} className="h-auto w-[84px] shrink-0" />
        <p className="text-right text-[11px] font-semibold leading-tight">
          <span className="block text-white/90">Carteirinha do aluno{student.season ? ` ${student.season}` : ""}</span>
          {number ? <span className="block whitespace-nowrap tabular-nums">Matrícula nº {number}</span> : null}
        </p>
      </header>

      {fill ? (
        <div className="flex min-h-0 flex-1 items-center gap-4 px-4">
          {photo}
          <div className="min-w-0 flex-1 space-y-2">
            {identity}
            {details}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-center gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            {photo}
            <div className="min-w-0 flex-1">{identity}</div>
          </div>
          {details}
        </div>
      )}

      <footer className={`flex items-center justify-between gap-3 bg-black/20 px-4 py-2 text-[13px] font-semibold ${live ? "family-live-dark" : ""}`}>
        <span className="flex items-center gap-2">
          <i className={`h-2 w-2 rounded-full ${active ? "animate-pulse bg-[#7CF0A4]" : "bg-[#bbb]"}`} />
          {active ? "Aluno ativo" : "Matrícula inativa"}
        </span>
        {live ? (
          <span className="tabular-nums" aria-live="off">
            {live.toLocaleDateString("pt-BR")} {live.toLocaleTimeString("pt-BR")}
          </span>
        ) : validity ? (
          <span className="tabular-nums text-white/90">Válida até {validity}</span>
        ) : null}
      </footer>
    </article>
  );
}
