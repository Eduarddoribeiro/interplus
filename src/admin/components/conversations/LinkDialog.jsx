import { useState } from "react";

import { Button, Dialog, DialogActions, inputClass } from "../../ui";
import { errorMessage } from "../../../helpers/errorMessage";
import { numberStage } from "../../../helpers/conversations";
import { createLinkKey, revokeLinkKey, saveNumber, turnOffNumber } from "../../../services/conversations";

const STAGE = {
  offline: "Computador desligado ou ponte parada",
  inactive: "Desligado. As conversas continuam aqui",
  off: "Desconectado, aguarde o QR Code",
  qr: "Falta ler o QR Code",
  open: "Conectado",
};

/* Liga o computador (uma chave) e os números (um por unidade). A chave
 * aparece uma vez só; o banco guarda o hash. */
export default function LinkDialog({ open, status, onClose, onChanged }) {
  const [line, setLine] = useState("");
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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

  function add(event) {
    event.preventDefault();
    if (name.trim()) run(async () => { await saveNumber(name.trim()); setName(""); });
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
          {status ? <Button variant="quiet" disabled={busy} onClick={() => run(async () => { await revokeLinkKey(); setLine(""); })}>Desligar tudo</Button> : null}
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
      <div className="space-y-5 text-sm">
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

        {status?.online ? null : (
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>Toque em Conectar e salve a linha no arquivo (só na primeira vez).</li>
            <li>Com o Docker aberto, rode <code className="rounded bg-neutral-100 px-1.5 py-0.5">npm run conversas</code> na pasta do projeto.</li>
            <li>Adicione cada número aqui e leia o QR Code com o celular dele.</li>
          </ol>
        )}

        {status ? (
          <section>
            <h3 className="font-semibold">Números</h3>
            <ul className="mt-2 space-y-3">
              {status.numbers.map((number) => {
                const stage = numberStage(status, number.id);
                return (
                  <li key={number.id} className="rounded-lg border border-line p-3">
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-semibold">{number.name}</p>
                        <p className={stage === "open" ? "text-ok" : "text-muted"}>{STAGE[stage]}</p>
                      </div>
                      {number.active ? (
                        <Button size="sm" disabled={busy} onClick={() => run(() => turnOffNumber(number.id))} aria-label={`Desligar ${number.name}`}>Desligar</Button>
                      ) : (
                        <Button size="sm" disabled={busy} onClick={() => run(() => saveNumber(number.name, number.id))} aria-label={`Ligar ${number.name}`}>Ligar</Button>
                      )}
                    </div>
                    {stage === "qr" && number.qr ? (
                      <div className="mt-3 text-center">
                        <img src={number.qr} alt={`QR Code para conectar ${number.name}`} className="mx-auto w-64 max-w-full" />
                        <p className="mt-2 text-muted">No celular de {number.name}: WhatsApp, Aparelhos conectados, Conectar um aparelho.</p>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>

            <form onSubmit={add} className="mt-3">
              <label htmlFor="whatsapp-number" className="mb-1.5 block font-medium">Adicionar número</label>
              <div className="flex gap-2">
                <input id="whatsapp-number" value={name} onChange={(event) => setName(event.target.value)} maxLength={40} placeholder="Nome da unidade ou cidade" className={inputClass} />
                <Button type="submit" disabled={busy || !name.trim()}>Adicionar</Button>
              </div>
            </form>
          </section>
        ) : null}

        <p className="text-muted">Com o computador desligado, o WhatsApp do celular continua normal; o CRM recebe as mensagens quando ele voltar.</p>
        {error ? <p role="alert" className="font-medium text-alert-text">{error}</p> : null}
      </div>
    </Dialog>
  );
}
