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

// Tamanho mínimo em que o cartão é desenhado; depois é ampliado por
// inteiro (transform), para crescer sem mudar as proporções de dentro
const BASE_H = 248;
const BASE_W = 480;

function readViewport() {
  const vv = window.visualViewport;
  return { w: Math.round(vv?.width ?? window.innerWidth), h: Math.round(vv?.height ?? window.innerHeight) };
}

async function enterLandscape() {
  // No computador (mouse) não faz sentido tomar o monitor inteiro
  if (!window.matchMedia("(pointer: coarse)").matches) return;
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

  // Cor das laterais do entalhe do iPhone: o Safari pinta essa faixa com o
  // fundo da página, que seria branco
  const edge = student.status === "active" ? "#9E0D23" : "#1C1F24";

  useEffect(() => {
    const nodes = [document.documentElement, document.body];
    const previous = nodes.map((node) => node.style.backgroundColor);
    nodes.forEach((node) => {
      node.style.backgroundColor = edge;
    });
    return () => {
      nodes.forEach((node, i) => {
        node.style.backgroundColor = previous[i];
      });
    };
  }, [edge]);

  // Celular em pé: desenha a tela deitada e gira 90°
  const rotated = viewport.h > viewport.w;
  const frameW = rotated ? viewport.h : viewport.w;
  const frameH = rotated ? viewport.w : viewport.h;

  // O cartão cobre a tela inteira, sem borda: é desenhado na
  // proporção da tela, com espaço para todos os dados, e depois ampliado
  const scale = Math.min(frameH / BASE_H, frameW / BASE_W);
  const baseH = frameH / scale;
  const baseW = frameW / scale;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Carteirinha de ${student.name}`}
      className="fixed inset-0 z-50 overflow-hidden"
      style={{ backgroundColor: edge }}
    >
      <div
        className="absolute left-1/2 top-1/2"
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
            className="flex h-full w-full flex-col items-center justify-center gap-2 bg-canvas px-6 text-center"
          >
            <span className="font-display text-4xl leading-none text-ink">Toque para mostrar a carteirinha</span>
            <span className="text-muted">Ela some quando você sai do app, para não ficar guardada em print.</span>
          </button>
        ) : (
          <div style={{ width: baseW, height: baseH, transform: `scale(${scale})`, transformOrigin: "top left" }}>
            <StudentCard student={student} live={now} fill />
          </div>
        )}

        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute left-1/2 top-3 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full bg-black/40 text-white"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
