import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { Button, inputClass } from "../../ui";
import { toast } from "../common/Toaster";
import NoShowNextStepDialog from "../experimentals/NoShowNextStepDialog";
import RescheduleExperimentalModal from "../experimentals/RescheduleExperimentalModal";
import ContactActionModal from "../followUps/ContactActionModal";
import FormDialog from "./FormDialog";
import { FOLLOW_UP_ACTION } from "../../../constants/followUpActions";
import { WAITING_LIST_REASONS } from "../../../constants/waitingListReasons";
import { getTodayISO } from "../../../helpers/contactPresentation";
import { errorMessage } from "../../../helpers/errorMessage";
import { formatShortDate } from "../../../helpers/experimentalDates";
import { nextSteps, stageOf } from "../../../helpers/funnel";
import { describeJourneyCard } from "../../../helpers/journey";
import {
  addToWaitingList,
  closeOpportunity,
  enrollContact,
  getContactExperimentalSessions,
  rescheduleExperimental,
  scheduleFollowUp,
  updateExperimentalSessionStatus,
} from "../../../services/contacts";

const PRESENCE = {
  confirm: { status: "confirmed", done: "Aula confirmada." },
  attended: { status: "attended", done: "Presença marcada." },
  no_show: { status: "no_show", done: "Falta marcada." },
};

/*
 * Etapa da família, em cima da conversa. Usa os mesmos serviços das telas
 * de Experimentais e Retornos: mudar de etapa mexe em aula e retorno, por
 * isso é botão com data ou motivo, e não arrastar.
 */
export default function StageBar({ contact, siblings, onPick, onChanged }) {
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [saving, setSaving] = useState(false);

  const stage = stageOf(contact);
  const steps = nextSteps(contact);
  const main = steps.find((step) => step.main);
  const others = steps.filter((step) => !step.main);
  const detail = describeJourneyCard(contact).detail;
  const category = contact.category ?? contact.interest_category;

  const close = () => !saving && setDialog(null);

  async function run(action, done, fallback = "Não foi possível mudar a etapa. Tente de novo.") {
    try {
      setSaving(true);
      await action();
      setDialog(null);
      await onChanged();
      if (done) toast(done, { type: "success" });
      return true;
    } catch (err) {
      console.error("Erro ao mudar a etapa:", err);
      toast(errorMessage(err, fallback));
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function markSession({ status, done }) {
    let session;
    const saved = await run(async () => {
      const sessions = (await getContactExperimentalSessions(contact.id)) ?? [];
      session = sessions.find((item) => ["pending_confirmation", "confirmed"].includes(item.status));
      if (!session) throw new Error("Não achei a aula marcada. Confira no contato.");
      await updateExperimentalSessionStatus(session.id, status);
    });
    if (!saved) return;

    toast(done, {
      type: "success",
      action: {
        label: "Desfazer",
        onClick: () => {
          setDialog(null);
          run(() => updateExperimentalSessionStatus(session.id, session.status), null, "Não foi possível desfazer. Confira a aula.");
        },
      },
    });
    if (status === "no_show") setDialog("after_no_show");
  }

  function choose(key) {
    setMenu(false);
    if (PRESENCE[key]) return markSession(PRESENCE[key]);
    if (key === "schedule" && !category?.id) return toast("Defina a categoria no contato antes de marcar a aula.");
    setDialog(key);
  }

  return (
    <div className="relative flex min-h-14 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-white px-4 py-2">
      <div className="min-w-0 flex-1">
        {siblings.length > 1 ? (
          <select value={contact.id} onChange={(event) => onPick(event.target.value)} aria-label="Criança" className="-ml-1 max-w-full rounded bg-transparent text-xs text-muted">
            {siblings.map((item) => <option key={item.id} value={item.id}>{item.child_name || "Criança sem nome"}</option>)}
          </select>
        ) : null}
        <p className="break-words text-sm font-semibold">{stage.label}</p>
        {detail ? <p className="text-xs text-muted">{detail}</p> : null}
      </div>

      {others.length ? (
        <Button size="sm" aria-expanded={menu} disabled={saving} onClick={() => setMenu((current) => !current)}>
          Mudar <ChevronDown size={16} aria-hidden="true" />
        </Button>
      ) : null}
      {main ? <Button size="sm" variant="primary" disabled={saving} onClick={() => choose(main.key)}>{main.label}</Button> : null}

      {menu ? (
        <>
          <div aria-hidden="true" className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
          <div className="absolute right-4 top-full z-20 mt-1 w-56 rounded-xl border border-line bg-white p-1.5 shadow-lg" onKeyDown={(event) => event.key === "Escape" && setMenu(false)}>
            {others.map((step) => (
              <button key={step.key} type="button" onClick={() => choose(step.key)} className="flex h-10 w-full items-center rounded-lg px-3 text-left text-sm hover:bg-neutral-100 touch:h-11">
                {step.label}
              </button>
            ))}
          </div>
        </>
      ) : null}

      {dialog === "schedule" ? (
        <RescheduleExperimentalModal
          session={{ ...contact, category, contact }}
          saving={saving}
          onClose={close}
          onSave={({ slot, notes, coachNotes }) =>
            run(
              () => rescheduleExperimental(contact.id, { categoryId: category.id, trainingGroupScheduleId: slot.scheduleId, experimentalDate: slot.date, notes, coachNotes }),
              `Aula marcada para ${formatShortDate(slot.date)}.`,
            )
          }
        />
      ) : null}

      {dialog === "enroll" || dialog === "close" ? (
        <ContactActionModal
          contact={contact}
          type={dialog === "enroll" ? FOLLOW_UP_ACTION.ENROLL : FOLLOW_UP_ACTION.LOSE}
          saving={saving}
          onClose={close}
          onSave={({ lostReason, notes }) =>
            dialog === "enroll"
              ? run(() => enrollContact(contact.id, { notes }), "Matrícula registrada.")
              : run(() => closeOpportunity(contact.id, { lostReason, notes }), "Contato encerrado.")
          }
        />
      ) : null}

      {dialog === "after_no_show" ? (
        <NoShowNextStepDialog
          session={{ contact }}
          onReschedule={() => choose("schedule")}
          onScheduleFollowUp={() => choose("follow_up")}
          onCloseOpportunity={() => choose("close")}
          onClose={close}
        />
      ) : null}

      <FollowUpDialog contact={dialog === "follow_up" ? contact : null} onClose={close} onSaved={onChanged} />

      <FormDialog
        open={dialog === "waiting"}
        title="Lista de interesse"
        description={contact.child_name}
        action="Adicionar"
        fallback="Não foi possível adicionar à lista."
        onClose={close}
        onSubmit={async ({ reason, notes }) => {
          await addToWaitingList(contact.id, {
            reason,
            notes,
            categoryId: contact.interest_category_id || contact.category_id,
            preferredShift: contact.preferred_shift,
            preferredDays: contact.preferred_days ?? [],
          });
          await onChanged();
          toast("Família na lista de interesse.", { type: "success" });
          setDialog(null);
        }}
      >
        <label className="block text-sm font-medium">
          O que a família espera
          <select name="reason" required defaultValue="" data-autofocus className={`${inputClass} mt-1.5`}>
            <option value="" disabled>Escolha</option>
            {WAITING_LIST_REASONS.map((reason) => <option key={reason.value} value={reason.value}>{reason.label}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Observação
          <textarea name="notes" rows={3} className={`${inputClass} mt-1.5`} />
        </label>
      </FormDialog>
    </div>
  );
}

export function FollowUpDialog({ contact, onClose, onSaved }) {
  async function save({ date, notes }) {
    await scheduleFollowUp(contact.id, date, notes);
    await onSaved();
    toast("Retorno programado", { type: "success" });
    onClose();
  }

  return (
    <FormDialog open={Boolean(contact)} title="Programar retorno" description={contact?.child_name} action="Programar" fallback="Não foi possível programar o retorno." onClose={onClose} onSubmit={save}>
      <label className="block text-sm font-medium">
        Data do retorno
        <input name="date" type="date" required min={getTodayISO()} data-autofocus className={`${inputClass} mt-1.5`} />
      </label>
      <label className="block text-sm font-medium">
        Observação
        <textarea name="notes" rows={3} className={`${inputClass} mt-1.5`} />
      </label>
    </FormDialog>
  );
}
