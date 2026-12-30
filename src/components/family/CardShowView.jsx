import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import StudentCard from "./StudentCard";
import { openedAtLabel } from "../../helpers/familyPortal";

/*
 * "Mostrar carteirinha": tela cheia para mostrar no balcão, com a
 * data de hoje e o relógio andando. Um print fica com a hora parada
 * e a data velha; é isso que o parceiro confere.
 */
export default function CardShowView({ student, onClose }) {
  const [now, setNow] = useState(() => new Date());
  const closeRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus();

    function onKey(event) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [onClose]);

  const active = student.status === "active";
  const time = now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Carteirinha de ${student.name}`}
      className="fixed inset-0 z-50 flex flex-col bg-white"
    >
      <div className="flex items-center justify-between px-5 pt-5">
        <p className="text-sm text-muted">Mostre esta tela no parceiro</p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-ink hover:bg-canvas"
          aria-label="Fechar"
        >
          <X size={22} aria-hidden="true" />
        </button>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 pb-8">
        <StudentCard student={student} size="lg" />

        <div className={`family-live rounded-xl px-5 py-4 text-center ${active ? "bg-inter-red-light" : "bg-canvas"}`}>
          <p className="text-sm text-muted">Aberta agora, em</p>
          <p className="mt-0.5 font-medium text-ink first-letter:uppercase">{openedAtLabel(now)}</p>
          <p className="mt-1 font-display text-5xl leading-none tabular-nums text-ink" aria-live="off">
            {time}
          </p>
        </div>

        <p className="text-center text-sm text-muted">
          {active
            ? "O relógio andando e a data de hoje mostram que não é um print."
            : "Matrícula inativa: a carteirinha fica em preto e branco e não vale desconto."}
        </p>
      </div>
    </div>
  );
}
