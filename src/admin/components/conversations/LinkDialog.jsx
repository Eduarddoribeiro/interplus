import { useState } from "react";

import { Button, Dialog, DialogActions, inputClass } from "../../ui";
import { errorMessage } from "../../../helpers/errorMessage";
import { linkStage } from "../../../helpers/conversations";
import { createLinkKey, revokeLinkKey } from "../../../services/conversations";

const STAGE = {
  none: "Ainda não conectado.",
  offline: "A ponte está parada no computador.",
  off: "A ponte está ligada, mas o WhatsApp está desconectado.",
  qr: "Falta ler o QR Code com o celular da escola.",
  open: "Conectado.",
};

/* Liga o WhatsApp. A chave aparece uma vez só; o banco guarda o hash. */
export default function LinkDialog({ open, status, onClose, onChanged }) {
  const [line, setLine] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const stage = linkStage(status);

  async function run(action) {
    try {
      setBusy(true);
      setError("");
      await action();
      await onChanged();
    } catch (err) {
      console.error("Erro na conexão do WhatsApp:", err);
      setError(errorMessage(err, "Não foi possível mudar a conexão. Tente de novo."));
    } finally {
      setBusy(false);
    }
  }

  function close() {
    setLine("");
    setCopied(false);
    setError("");
    onClose();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(line);
      setCopied(true);
    } catch {
      setError("Não foi possível copiar. Selecione o texto e copie.");
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      busy={busy}
      title="WhatsApp da escola"
      description="Só você vê estas conversas."
      footer={
        <DialogActions className={status ? "sm:justify-between" : ""}>
          {status ? <Button variant="quiet" disabled={busy} onClick={() => run(async () => { await revokeLinkKey(); setLine(""); })}>Desligar</Button> : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button onClick={close} disabled={busy}>Fechar</Button>
            {line ? null : (
              <Button
                variant={status ? "secondary" : "primary"}
                disabled={busy}
                onClick={() => run(async () => { setCopied(false); setLine(`WHATSAPP_CHAVE=${await createLinkKey()}`); })}
              >
                {status ? "Trocar a chave" : "Conectar"}
              </Button>
            )}
          </div>
        </DialogActions>
      }
    >
      <div className="space-y-4 text-sm">
        <p className={`font-semibold ${stage === "open" ? "text-ok" : ""}`}>{STAGE[stage]}</p>

        {stage === "qr" && status.qr ? (
          <div className="text-center">
            <img src={status.qr} alt="QR Code para conectar o WhatsApp" className="mx-auto w-64 max-w-full" />
            <p className="mt-2 text-muted">No celular da escola: WhatsApp, Aparelhos conectados, Conectar um aparelho.</p>
          </div>
        ) : null}

        {line ? (
          <div>
            <label htmlFor="whatsapp-key" className="mb-1.5 block font-medium">
              Salve esta linha no arquivo .env.whatsapp, na pasta do projeto. Ela não aparece de novo.
            </label>
            <div className="flex gap-2">
              <input id="whatsapp-key" readOnly value={line} onFocus={(event) => event.target.select()} className={inputClass} />
              <Button onClick={copy}>{copied ? "Copiada" : "Copiar"}</Button>
            </div>
          </div>
        ) : null}

        {stage === "open" ? null : (
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>Toque em Conectar e salve a linha no arquivo.</li>
            <li>Com o Docker aberto, rode <code className="rounded bg-neutral-100 px-1.5 py-0.5">npm run conversas</code> na pasta do projeto.</li>
            <li>Volte aqui e leia o QR Code com o celular.</li>
          </ol>
        )}
        <p className="text-muted">Com o computador desligado, o WhatsApp do celular continua normal; o CRM recebe as mensagens quando ele voltar.</p>
        {error ? <p role="alert" className="font-medium text-alert-text">{error}</p> : null}
      </div>
    </Dialog>
  );
}
