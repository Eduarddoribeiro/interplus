import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";

const button = "grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30";

// Foto em tela cheia; as setas passam pelas outras fotos abertas da conversa
export default function PhotoViewer({ photos, currentId, onChange, onClose }) {
  const dialog = useRef(null);
  const position = photos.findIndex((photo) => photo.id === currentId);
  const photo = photos[position];

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  if (!photo) return null;

  const go = (step) => photos[position + step] && onChange(photos[position + step].id);

  return (
    <dialog
      ref={dialog}
      aria-label="Foto"
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") go(-1);
        if (event.key === "ArrowRight") go(1);
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/90 p-0 text-white backdrop:bg-transparent"
    >
      <div className="pointer-events-none flex h-full flex-col">
        <div className="pointer-events-auto flex items-center justify-end gap-2 p-3">
          <span className="mr-auto pl-2 text-sm tabular-nums">{photos.length > 1 ? `${position + 1} de ${photos.length}` : ""}</span>
          <a href={`${photo.url}${photo.url.includes("?") ? "&" : "?"}download=foto.jpg`} download="foto.jpg" aria-label="Baixar foto" className={button}>
            <Download size={20} />
          </a>
          <button type="button" onClick={onClose} aria-label="Fechar foto" className={button}>
            <X size={20} />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-between gap-2 px-3 pb-4">
          <button type="button" onClick={() => go(-1)} disabled={position === 0} aria-label="Foto anterior" className={`${button} pointer-events-auto`}>
            <ChevronLeft size={22} />
          </button>
          <img src={photo.url} alt={photo.body ?? "Foto da conversa"} className="pointer-events-auto max-h-full min-w-0 max-w-full object-contain" />
          <button type="button" onClick={() => go(1)} disabled={position === photos.length - 1} aria-label="Próxima foto" className={`${button} pointer-events-auto`}>
            <ChevronRight size={22} />
          </button>
        </div>
        {photo.body ? <p className="px-6 pb-6 text-center">{photo.body}</p> : null}
      </div>
    </dialog>
  );
}
