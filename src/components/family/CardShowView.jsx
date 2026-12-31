import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import StudentCard, { CardDetails } from "./StudentCard";
import { openedAtLabel } from "../../helpers/familyPortal";

/*
 * "Mostrar carteirinha": tela cheia para mostrar no balcão, com a
 * data de hoje e o relógio andando. Um print fica com a hora parada
 * e a data velha; é isso que o parceiro confere.
 */
export default function CardShowView({ student, onClose }) {
  const [now, setNow] = useState(() => new Date());
  // Escondida quando o app sai da frente (troca de apps, outra aba):
  // a prévia do sistema não guarda a carteirinha, e para mostrar de
  // novo é preciso tocar, com a hora atualizada
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    function hide() {
      setHidden(true);
    }
    function onVisibility() {
      if (document.visibilityState !== "visible") hide();
    }

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", hide);
    window.addEventListener("pagehide", hide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", hide);
      window.removeEventListener("pagehide", hide);
    };
  }, []);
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
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-white"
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

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-5 px-5 pb-8">
        {hidden ? (
          <button
            type="button"
            onClick={() => {
              setNow(new Date());
              setHidden(false);
            }}
            className="flex aspect-[1.586/1] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-canvas px-6 text-center"
          >
            <span className="font-display text-3xl leading-none text-ink">Toque para mostrar a carteirinha</span>
            <span className="text-sm text-muted">Ela some quando você sai do app, para não ficar guardada em print.</span>
          </button>
        ) : (
          <StudentCard student={student} size="lg" />
        )}

        <div className={`family-live rounded-xl px-5 py-4 text-center ${active ? "bg-inter-red-light" : "bg-canvas"}`}>
          <p className="text-sm text-muted">Aberta agora, em</p>
          <p className="mt-0.5 font-medium text-ink first-letter:uppercase">{openedAtLabel(now)}</p>
          <p className="mt-1 font-display text-5xl leading-none tabular-nums text-ink" aria-live="off">
            {time}
          </p>
        </div>

        <p className="text-center text-sm text-muted">
          {active
            ? "Aumente o brilho da tela e mostre no caixa do parceiro. O relógio andando mostra que não é um print."
            : "Matrícula inativa: a carteirinha fica em preto e branco e não vale desconto."}
        </p>

        {hidden ? null : <CardDetails student={student} />}
      </div>
    </div>
  );
}
