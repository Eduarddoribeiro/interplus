import { useEffect, useRef } from "react";

/* Atalhos para quem quer achar algo rápido, sem passar pelas cenas. */
export default function LandingMenu({ open, items, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={dialogRef} className="lp-menu" aria-label="Menu" onClose={onClose}>
      <button type="button" className="lp-menu-close" onClick={onClose}>
        Fechar
      </button>

      <nav>
        {items.map((item) =>
          item.href ? (
            <a key={item.label} href={item.href}>{item.label}</a>
          ) : (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                // Fecha antes: com a janela aberta a página não rola
                dialogRef.current.close();
                item.onSelect();
              }}
            >
              {item.label}
            </button>
          ),
        )}
      </nav>
    </dialog>
  );
}
