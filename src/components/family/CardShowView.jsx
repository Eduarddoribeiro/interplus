import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import StudentCard from "./StudentCard";
import { openedAtLabel } from "../../helpers/familyPortal";

/*
 * "Mostrar carteirinha": tela inteira e deitada, para mostrar no balcão,
 * com a data de hoje e o relógio andando. Um print fica com a hora
 * parada e a data velha; é isso que o parceiro confere.
 *
 * Deitada: no Android pede tela cheia e trava na horizontal. No iPhone
 * o site não pode fazer isso; aí a tela é desenhada já girada e a pessoa
 * só vira o celular.
 */

// Largura em que o cartão é desenhado; depois é ampliado por inteiro
// (transform), para crescer sem mudar as proporções do que está dentro
const CARD_BASE = 340;
const RATIO = 1.586;

function readViewport() {
  const vv = window.visualViewport;
  return { w: Math.round(vv?.width ?? window.innerWidth), h: Math.round(vv?.height ?? window.innerHeight) };
}

async function enterLandscape() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: "hide" });
    await window.screen?.orientation?.lock?.("landscape");
  } catch {
    // iPhone e navegadores sem suporte: fica a tela girada por CSS
  }
}

function leaveLandscape() {
  try {
    window.screen?.orientation?.unlock?.();
  } catch {
    // sem suporte
  }
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}

export default function CardShowView({ student, onClose }) {
  const [now, setNow] = useState(() => new Date());
  const [viewport, setViewport] = useState(readViewport);
  // Escondida quando o app sai da frente (troca de apps, outra aba):
  // a prévia do sistema não guarda a carteirinha, e para mostrar de
  // novo é preciso tocar, com a hora atualizada
  const [hidden, setHidden] = useState(false);
  const closeRef = useRef(null);
  const openedAt = useRef(Date.now());

  useEffect(() => {
    enterLandscape();
    return leaveLandscape;
  }, []);

  useEffect(() => {
    function update() {
      setViewport(readViewport());
    }
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    window.screen?.orientation?.addEventListener?.("change", update);
    return () => {
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
      window.screen?.orientation?.removeEventListener?.("change", update);
    };
  }, []);

  useEffect(() => {
    // Entrar em tela cheia pode tirar o foco por um instante: ignora o
    // primeiro segundo
    function hide() {
      if (Date.now() - openedAt.current > 1000) setHidden(true);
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

  // Celular em pé: desenha a tela deitada e gira 90°
  const rotated = viewport.h > viewport.w;
  const frameW = rotated ? viewport.h : viewport.w;
  const frameH = rotated ? viewport.w : viewport.h;

  const pad = 16;
  const sideW = Math.min(300, Math.max(190, Math.round(frameW * 0.3)));
  const cardW = Math.max(240, Math.min(frameW - sideW - pad * 3, (frameH - pad * 2) * RATIO));
  const scale = cardW / CARD_BASE;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Carteirinha de ${student.name}`}
      className="fixed inset-0 z-50 overflow-hidden bg-white"
    >
      <div
        className="absolute left-1/2 top-1/2 flex items-center"
        style={{
          width: frameW,
          height: frameH,
          gap: pad,
          padding: pad,
          transform: `translate(-50%, -50%)${rotated ? " rotate(90deg)" : ""}`,
        }}
      >
        <div className="flex flex-1 items-center justify-center">
          {hidden ? (
            <button
              type="button"
              onClick={() => {
                setNow(new Date());
                setHidden(false);
              }}
              style={{ width: cardW, height: cardW / RATIO }}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-canvas px-6 text-center"
            >
              <span className="font-display text-3xl leading-none text-ink">Toque para mostrar a carteirinha</span>
              <span className="text-sm text-muted">Ela some quando você sai do app, para não ficar guardada em print.</span>
            </button>
          ) : (
            <div style={{ width: cardW, height: cardW / RATIO }}>
              <div style={{ width: CARD_BASE, transform: `scale(${scale})`, transformOrigin: "top left" }}>
                <StudentCard student={student} />
              </div>
            </div>
          )}
        </div>

        <aside className="flex h-full shrink-0 flex-col justify-center gap-3" style={{ width: sideW }}>
          <div className={`family-live rounded-xl px-4 py-4 text-center ${active ? "bg-inter-red-light" : "bg-canvas"}`}>
            <p className="text-sm text-muted">Aberta agora, em</p>
            <p className="mt-0.5 text-sm font-medium leading-snug text-ink first-letter:uppercase">{openedAtLabel(now)}</p>
            <p className="mt-1 font-display text-5xl leading-none tabular-nums text-ink" aria-live="off">
              {time}
            </p>
          </div>

          <p className="text-center text-xs leading-snug text-muted">
            {active
              ? "Aumente o brilho e mostre no caixa. O relógio andando mostra que não é print."
              : "Matrícula inativa: a carteirinha fica em preto e branco e não vale desconto."}
          </p>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="flex h-11 items-center justify-center gap-2 rounded-lg border border-line text-sm font-medium text-ink hover:bg-canvas"
          >
            <X size={18} aria-hidden="true" />
            Fechar
          </button>
        </aside>
      </div>
    </div>
  );
}
