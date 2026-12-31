import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import StudentCard from "./StudentCard";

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

  // Celular em pé: desenha a tela deitada e gira 90°
  const rotated = viewport.h > viewport.w;
  const frameW = rotated ? viewport.h : viewport.w;
  const frameH = rotated ? viewport.w : viewport.h;

  const pad = 12;
  const cardW = Math.max(240, Math.min(frameW - pad * 2, (frameH - pad * 2) * RATIO));
  const scale = cardW / CARD_BASE;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Carteirinha de ${student.name}`}
      className="fixed inset-0 z-50 overflow-hidden bg-white"
    >
      <div
        className="absolute left-1/2 top-1/2 flex items-center justify-center"
        style={{
          width: frameW,
          height: frameH,
          transform: `translate(-50%, -50%)${rotated ? " rotate(90deg)" : ""}`,
        }}
      >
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
            <span className="font-display text-4xl leading-none text-ink">Toque para mostrar a carteirinha</span>
            <span className="text-muted">Ela some quando você sai do app, para não ficar guardada em print.</span>
          </button>
        ) : (
          <div style={{ width: cardW, height: cardW / RATIO }}>
            <div style={{ width: CARD_BASE, transform: `scale(${scale})`, transformOrigin: "top left" }}>
              <StudentCard student={student} live={now} />
            </div>
          </div>
        )}

        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm ring-1 ring-line"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
