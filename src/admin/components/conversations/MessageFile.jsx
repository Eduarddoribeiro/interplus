import { useEffect, useRef } from "react";
import { Download, FileText, Image, LoaderCircle, MapPin, MessageCircle, Mic, RotateCcw, User, Video } from "lucide-react";

import { clockLabel, documentLink, fileStage, KIND_LABEL, mapLink, opensAlone, sizeLabel } from "../../../helpers/conversations";
import AudioPlayer from "./AudioPlayer";

const ICON = { audio: Mic, image: Image, sticker: Image, video: Video, document: FileText, location: MapPin, contact: User };
const row = "flex w-64 max-w-full items-center gap-2.5 rounded-md bg-black/5 px-3 py-2.5 text-left";

function Row({ kind, title, detail, end }) {
  const Icon = ICON[kind] ?? FileText;

  return (
    <>
      <Icon size={20} aria-hidden="true" className="shrink-0 text-muted" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        {detail ? <span className="block text-xs text-muted">{detail}</span> : null}
      </span>
      {end}
    </>
  );
}

// Áudio, foto, vídeo, documento, lugar ou contato dentro do balão
export default function MessageFile({ message, url, isGroup, online, onOpen, onPhoto, onChat }) {
  const box = useRef(null);
  const { kind, body, file } = message;
  const stage = fileStage(message);
  const alone = online && opensAlone(message, isGroup);

  // Só pede o que apareceu na tela
  useEffect(() => {
    if (!alone || !box.current) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      onOpen(message.id, true);
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [alone, message.id, onOpen]);

  const name = kind === "document" ? file?.name ?? body ?? KIND_LABEL.document : KIND_LABEL[kind] ?? KIND_LABEL.other;
  const detail = [kind !== "document" && file?.seconds ? clockLabel(file.seconds) : "", sizeLabel(file?.size)].filter(Boolean).join(", ");
  const caption = body && body !== name && kind !== "contact" ? <span className="mt-1 block">{body}</span> : null;

  function content() {
    if (kind === "location") {
      const link = mapLink(file);
      return link ? (
        <a href={link} target="_blank" rel="noopener noreferrer" className={`${row} hover:bg-black/10`}>
          <Row kind={kind} title={name} detail="Ver no mapa" />
        </a>
      ) : <span className={row}><Row kind={kind} title={name} detail="Abra no celular" /></span>;
    }

    if (kind === "contact" && file?.contacts?.length) {
      return file.contacts.map((contact, position) => (
        <span key={`${contact.phone}-${position}`} className={`${row} mb-1`}>
          <Row
            kind={kind}
            title={contact.name ?? name}
            detail={contact.phone ? null : "Sem número"}
            end={contact.phone ? (
              <button type="button" onClick={() => onChat(contact.phone, contact.name)} aria-label={`Conversar com ${contact.name ?? "este contato"}`} title="Conversar" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ok hover:bg-black/5 touch:h-11 touch:w-11">
                <MessageCircle size={18} />
              </button>
            ) : null}
          />
        </span>
      ));
    }

    if (stage === "none") return <span className={row}><Row kind={kind} title={name} detail="Abra no celular" /></span>;
    if (stage === "risky") return <span className={row}><Row kind={kind} title={name} detail="Programa: pode ser golpe, não abrimos aqui" /></span>;

    if (stage === "ready" && url) {
      if (kind === "image") {
        return (
          <button type="button" onClick={() => onPhoto(message.id)} aria-label="Ampliar foto" className="block overflow-hidden rounded-md">
            <img src={url} alt={body ?? "Foto recebida"} className="max-h-80 min-h-24 max-w-full object-cover" />
          </button>
        );
      }
      if (kind === "sticker") return <img src={url} alt="Figurinha" className="h-32 w-32 object-contain" />;
      if (kind === "audio") return <AudioPlayer url={url} seconds={file?.seconds} />;
      if (kind === "video") return <video src={url} controls preload="metadata" aria-label="Vídeo recebido" className="max-h-80 w-full rounded-md bg-black" />;
      return (
        <a href={documentLink(url, message)} target="_blank" rel="noopener noreferrer" className={`${row} hover:bg-black/10`}>
          <Row kind={kind} title={name} detail={["Abrir", detail].filter(Boolean).join(", ")} />
        </a>
      );
    }

    if (stage === "ready" || stage === "loading") {
      return (
        <span className={row} role="status">
          <Row kind={kind} title={name} detail="Abrindo" end={<LoaderCircle size={18} aria-hidden="true" className="shrink-0 animate-spin text-muted motion-reduce:animate-none" />} />
        </span>
      );
    }

    const failed = stage === "failed";
    const Action = failed ? RotateCcw : Download;
    return (
      <button type="button" disabled={!online || !message.wa_id} onClick={() => onOpen(message.id)} className={`${row} enabled:hover:bg-black/10`}>
        <Row
          kind={kind}
          title={name}
          detail={failed ? "Não abriu. Tente de novo ou veja no celular" : online ? ["Abrir", detail].filter(Boolean).join(", ") : "Abre quando o WhatsApp conectar"}
          end={online ? <Action size={18} aria-hidden="true" className="shrink-0 text-muted" /> : null}
        />
      </button>
    );
  }

  return (
    <span ref={box} className="mb-1 block">
      {content()}
      {caption}
    </span>
  );
}
