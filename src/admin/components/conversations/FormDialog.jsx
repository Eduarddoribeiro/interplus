import { useEffect, useState } from "react";

import { errorMessage } from "../../../helpers/errorMessage";
import { Button, Dialog, DialogActions } from "../../ui";

// Campos + salvar de uma janela pequena; o erro fica na janela
export default function FormDialog({ open, title, description, action, fallback, onClose, onSubmit, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) setError("");
  }, [open]);

  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      setBusy(true);
      setError("");
      await onSubmit(values);
    } catch (err) {
      console.error(err);
      setError(errorMessage(err, fallback));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} busy={busy} size="sm" title={title} description={description}>
      <form onSubmit={submit} className="space-y-4">
        {children}
        {error ? <p role="alert" className="text-sm font-medium text-alert-text">{error}</p> : null}
        <DialogActions>
          <Button onClick={onClose} disabled={busy}>Cancelar</Button>
          <Button type="submit" variant="primary" disabled={busy}>{action}</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
