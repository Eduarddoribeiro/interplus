import { AlertCircle, Check, CheckCheck, Clock } from "lucide-react";

const TICKS = {
  queued: [Clock, "Na fila"],
  sending: [Clock, "Enviando"],
  sent: [Check, "Enviada"],
  delivered: [CheckCheck, "Entregue"],
  read: [CheckCheck, "Lida", "text-chat-read"],
  failed: [AlertCircle, "Não enviada", "text-alert"],
};

export default function MessageTicks({ status }) {
  const [Icon, label, tone = ""] = TICKS[status] ?? [];
  if (!Icon) return null;

  return (
    <span role="img" aria-label={label} title={label} className={`inline-flex shrink-0 ${tone}`}>
      <Icon size={16} aria-hidden="true" />
    </span>
  );
}
