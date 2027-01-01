import { useEffect, useRef } from "react";
import { AtSign, Globe, MapPin, MessageCircle, X } from "lucide-react";

import { initials, instagramLink, mapsLink, partnerColors, whatsappLink } from "../../helpers/familyPortal";

export function PartnerLogo({ partner, colors = partnerColors(partner.name), className = "h-14 w-14 text-lg" }) {
  if (partner.logo_url) {
    return <img src={partner.logo_url} alt="" className={`${className} shrink-0 rounded-xl border border-line bg-white object-contain`} />;
  }

  return (
    <span
      aria-hidden="true"
      className={`${className} flex shrink-0 items-center justify-center rounded-xl pt-0.5 font-display`}
      style={{ background: colors.bg, color: colors.fg }}
    >
      {initials(partner.name)}
    </span>
  );
}

function LinkRow({ href, icon: Icon, label, detail }) {
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-h-12 items-center gap-3 border-t border-line py-3 text-ink"
    >
      <Icon size={20} aria-hidden="true" className="shrink-0 text-muted" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
        {detail ? <span className="block break-words text-sm text-muted">{detail}</span> : null}
      </span>
    </a>
  );
}

// Folha que sobe de baixo com tudo do parceiro e o atalho da carteirinha
export default function PartnerSheet({ partner, onClose, onShowCard, canShowCard }) {
  const closeRef = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus();

    function onKey(event) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  const wa = whatsappLink(partner.whatsapp, "Olá! Sou da família de um aluno da escola de futebol e vi o desconto de vocês no Portal da Família.");
  const place = [partner.address, partner.city].filter(Boolean).join(", ");

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center">
      <button type="button" aria-label="Fechar" onClick={onClose} className="absolute inset-0 bg-ink/40" tabIndex={-1} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="partner-title"
        className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 pb-8 sm:rounded-2xl"
      >
        <div className="flex items-start gap-4">
          <PartnerLogo partner={partner} />
          <div className="min-w-0 flex-1">
            <h2 id="partner-title" className="text-lg font-semibold text-ink">{partner.name}</h2>
            {partner.category ? <p className="text-sm text-muted">{partner.category}</p> : null}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="-mr-2 -mt-2 flex h-11 w-11 items-center justify-center rounded-lg text-ink hover:bg-canvas"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {partner.discount ? (
          <p className="mt-5 rounded-xl bg-inter-red-light px-4 py-3 text-inter-red-dark">
            <span className="font-display text-3xl leading-none">{partner.discount}</span>
            <span className="ml-2 text-sm">para famílias da escola</span>
          </p>
        ) : null}

        {partner.description ? <p className="mt-4 text-ink">{partner.description}</p> : null}

        <div className="mt-5">
          <LinkRow href={mapsLink(partner)} icon={MapPin} label="Como chegar" detail={place || "Abrir no mapa"} />
          <LinkRow href={wa} icon={MessageCircle} label="Chamar no WhatsApp" />
          <LinkRow href={instagramLink(partner.instagram)} icon={AtSign} label="Instagram" detail={partner.instagram} />
          <LinkRow href={partner.site} icon={Globe} label="Site" />
        </div>

        {canShowCard ? (
          <button
            type="button"
            onClick={onShowCard}
            className="mt-6 h-12 w-full rounded-lg bg-inter-red font-semibold text-white hover:bg-inter-red-dark"
          >
            Mostrar carteirinha no balcão
          </button>
        ) : null}
      </div>
    </div>
  );
}
