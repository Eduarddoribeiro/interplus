import { useState } from "react";

import { Button, Dialog, DialogActions, inputClass } from "../../ui";
import { errorMessage } from "../../../helpers/errorMessage";
import { createPipelineKey, revokePipelineKey, setPipelineFullBoard } from "../../../services/myBoard";

const when = (iso) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

/*
 * Liga e desliga a esteira. A chave só aparece uma vez, ao ser criada;
 * o banco guarda apenas o hash dela.
 */
export default function PipelineDialog({ open, status, onClose, onChanged }) {
  const [line, setLine] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function close() {
    setLine("");
    setCopied(false);
    setError("");
    onClose();
  }

  async function run(action) {
    try {
      setBusy(true);
      setError("");
      await action();
      await onChanged();
    } catch (err) {
      console.error("Erro na esteira:", err);
      setError(errorMessage(err, "Não foi possível mudar a esteira. Tente de novo."));
    } finally {
      setBusy(false);
    }
  }

  const create = () =>
    run(async () => {
      setCopied(false);
      setLine(`ESTEIRA_CHAVE=${await createPipelineKey()}`);
    });
  const revoke = () =>
    run(async () => {
      await revokePipelineKey();
      setLine("");
    });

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
      title="Esteira"
      description="Tarefas de programação deste CRM que o Claude faz por você."
      footer={
        <DialogActions className={status ? "sm:justify-between" : ""}>
          {status ? <Button variant="quiet" onClick={revoke} disabled={busy}>Desligar</Button> : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button onClick={close} disabled={busy}>Fechar</Button>
            {line ? null : (
              <Button variant={status ? "secondary" : "primary"} onClick={create} disabled={busy}>
                {status ? "Trocar a chave" : "Ligar"}
              </Button>
            )}
          </div>
        </DialogActions>
      }
    >
      <div className="space-y-4 text-sm text-ink">
        {status ? (
          <p>
            <span className="font-semibold text-ok">Ligada.</span>{" "}
            {status.last_used_at ? `Última conferência em ${when(status.last_used_at)}.` : "O Claude ainda não conferiu a fila."}
          </p>
        ) : (
          <p className="font-semibold">Desligada.</p>
        )}

        <ol className="list-decimal space-y-1.5 pl-5">
          <li>Na tarefa, marque “Programação do CRM”.</li>
          <li>Arraste para Em andamento: é a ordem de começar.</li>
          <li>A tarefa mostra a dúvida ou o link para revisar. Nada vai ao ar sem o seu ok.</li>
        </ol>
        <p className="text-muted">
          {status?.full_board
            ? "O Claude vê e muda o quadro inteiro, mas não apaga nada. Não escreva nome de aluno nem telefone nas tarefas."
            : "O Claude só lê as tarefas marcadas e em andamento. Não escreva nome de aluno nem telefone nelas."}
        </p>

        {status ? (
          <label className="flex items-start gap-2 rounded-lg border border-line p-3">
            <input
              type="checkbox"
              checked={Boolean(status.full_board)}
              disabled={busy}
              onChange={(event) => {
                const full = event.target.checked;
                run(() => setPipelineFullBoard(full));
              }}
              className="mt-0.5 h-5 w-5 shrink-0 accent-ink"
            />
            <span>
              <span className="font-medium">Deixar o Claude usar o quadro inteiro</span>
              <span className="block text-muted">Para pedir na conversa: ver, criar, editar e mover tarefas. Trocar a chave desliga.</span>
            </span>
          </label>
        ) : null}

        {line ? (
          <div>
            <label htmlFor="pipeline-key" className="mb-1.5 block font-medium">
              Salve esta linha no arquivo .env.esteira, na pasta do projeto. Ela não aparece de novo.
            </label>
            <div className="flex gap-2">
              <input id="pipeline-key" readOnly value={line} onFocus={(event) => event.target.select()} className={inputClass} />
              <Button onClick={copy}>{copied ? "Copiada" : "Copiar"}</Button>
            </div>
          </div>
        ) : null}
        {error ? <p role="alert" className="font-medium text-alert-text">{error}</p> : null}
      </div>
    </Dialog>
  );
}
