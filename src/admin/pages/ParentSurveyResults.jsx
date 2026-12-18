import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Copy, ExternalLink, MessageCircle, Search, Trash2 } from "lucide-react";

import SectionTitle from "../components/common/SectionTitle";
import { toast } from "../components/common/Toaster";
import { Button, Dialog, DialogActions, Panel, Tabs, buttonClass, inputClass } from "../ui";

import { deleteSurveyResponse, getSurveyResponses } from "../../services/parentSurvey";
import {
  SURVEY_CATEGORY,
  SURVEY_CLOSES_AT,
  SURVEY_QUESTIONS,
  SURVEY_SCALE,
  SURVEY_SEASON,
  surveyClosed,
} from "../../constants/parentSurvey";
import { formatAverage, summarizeSurvey, surveyComments } from "../../helpers/parentSurvey";
import { createWhatsAppUrl } from "../../helpers/contactPresentation";
import { formatPhone } from "../../helpers/phoneHelpers";
import { errorMessage } from "../../helpers/errorMessage";

const SURVEY_URL = `${window.location.origin}/pesquisa`;

const TABS = [
  { value: "comentarios", label: "Comentários" },
  { value: "contato", label: "Pediram contato" },
];

const STAY_TEXT = { yes: "Continua em 2027", maybe: "Talvez continue", no: "Não continua" };
const STAY_ROWS = [
  { value: "yes", label: "Sim" },
  { value: "maybe", label: "Talvez" },
  { value: "no", label: "Não" },
];

// Partes: "melhorar" em tinta, à esquerda, para saltar aos olhos
const SCALE_STYLE = { improve: "bg-ink", good: "bg-neutral-400", great: "bg-neutral-200" };
const SCALE_ORDER = ["improve", "good", "great"];

const labelOf = (list, value) => list.find((item) => item.value === value)?.label ?? "";
const formatDay = (iso) => (iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) : "");
const closesOn = formatDay(SURVEY_CLOSES_AT.slice(0, 10));
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

const chipClass = (selected) =>
  `h-9 shrink-0 rounded-lg border px-3 text-sm font-medium touch:h-11 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
    selected ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-neutral-400"
  }`;

// Barra horizontal simples: fundo cinza, preenchimento em tinta
function Bar({ value, total, label }) {
  const percent = total ? Math.round((value / total) * 100) : 0;

  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-12 shrink-0 text-muted">{label}</span>
      <span className="h-2 flex-1 overflow-hidden rounded-full bg-canvas">
        <span className="block h-full rounded-full bg-ink" style={{ width: `${percent}%` }} />
      </span>
      <span className="w-20 shrink-0 whitespace-nowrap text-right tabular-nums">
        {value} <span className="text-muted">({percent}%)</span>
      </span>
    </div>
  );
}

// Linha de dados de uma resposta: dia, nota, categoria, se continua
function responseMeta(row) {
  return [
    formatDay(row.answered_on),
    `nota ${row.rating}`,
    labelOf(SURVEY_CATEGORY, row.category),
    row.stay ? STAY_TEXT[row.stay].toLowerCase() : "",
  ]
    .filter(Boolean)
    .join(", ");
}

function Answers({ answers }) {
  return (
    <dl className="mt-2 space-y-2">
      {answers.map(({ key, text }) => (
        <div key={key}>
          <dt className="text-xs font-medium text-muted">{labelOf(SURVEY_QUESTIONS, key)}</dt>
          <dd className="whitespace-pre-line break-words text-sm text-ink">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

/*
 * Pesquisa dos pais (/pesquisa): resultado do ano. Nota geral, cada
 * parte avaliada, quem continua em 2027, os comentários com busca e
 * a lista de quem escolheu deixar o contato.
 */
export default function ParentSurveyResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState(() => (searchParams.get("aba") === "contato" ? "contato" : "comentarios"));
  const [question, setQuestion] = useState("");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setSearchParams(tab === "comentarios" ? {} : { aba: tab }, { replace: true });
  }, [tab, setSearchParams]);

  useEffect(() => {
    load();

    function handleVisibility() {
      if (document.visibilityState === "visible") load();
    }

    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  async function load() {
    try {
      setError("");
      setRows(await getSurveyResponses(SURVEY_SEASON));
    } catch (err) {
      console.error("Erro ao carregar a pesquisa:", err);
      setError(errorMessage(err, "Não foi possível carregar as respostas."));
    } finally {
      setLoading(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(SURVEY_URL);
      toast("Link da pesquisa copiado.", { type: "success" });
    } catch {
      toast(`Não deu para copiar. O link é ${SURVEY_URL}`);
    }
  }

  async function confirmDelete() {
    try {
      setDeleting(true);
      await deleteSurveyResponse(toDelete.id);
      setRows((current) => current.filter((row) => row.id !== toDelete.id));
      setToDelete(null);
      toast("Resposta apagada.", { type: "success" });
    } catch (err) {
      console.error("Erro ao apagar a resposta:", err);
      toast(errorMessage(err, "Não foi possível apagar a resposta."));
    } finally {
      setDeleting(false);
    }
  }

  const summary = useMemo(() => summarizeSurvey(rows), [rows]);
  const comments = useMemo(() => surveyComments(rows, { question, category, search }), [rows, question, category, search]);
  const closed = surveyClosed();

  const status = closed ? `Encerrada em ${closesOn}.` : `Aberta até ${closesOn}.`;

  return (
    <div className="space-y-5">
      <SectionTitle
        title="Pesquisa dos pais"
        summary={
          loading
            ? ""
            : `${plural(summary.total, "resposta", "respostas")} sobre ${SURVEY_SEASON}${
                summary.lastAnswer ? `, a última em ${formatDay(summary.lastAnswer)}` : ""
              }. ${status}`
        }
        actions={
          <>
            <a href="/pesquisa" target="_blank" rel="noreferrer" className={buttonClass("quiet")}>
              <ExternalLink size={16} aria-hidden="true" />
              Ver a pesquisa
            </a>
            <Button onClick={copyLink}>
              <Copy size={16} aria-hidden="true" />
              Copiar link
            </Button>
          </>
        }
      />

      {loading && rows.length === 0 ? (
        <p role="status" className="py-12 text-center text-muted">
          Carregando respostas…
        </p>
      ) : error ? (
        <Panel className="p-5">
          <p role="alert" className="font-medium text-alert-text">
            {error}
          </p>
          <Button className="mt-3" onClick={load}>
            Tentar de novo
          </Button>
        </Panel>
      ) : summary.total === 0 ? (
        <Panel className="px-6 py-10 text-center">
          <p className="font-semibold">Nenhuma resposta ainda.</p>
          <p className="mt-1 text-sm text-muted">
            Mande o link no grupo dos pais. As respostas aparecem aqui assim que chegam.
          </p>
        </Panel>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel className="p-5">
              <h2 className="font-semibold">Nota geral</h2>
              <p className="mt-2 font-display text-5xl font-semibold leading-none tabular-nums">
                {formatAverage(summary.average)}
                <span className="ml-1 text-2xl text-muted">de 5</span>
              </p>
              <div className="mt-4 space-y-2">
                {[5, 4, 3, 2, 1].map((value) => (
                  <Bar key={value} label={`Nota ${value}`} value={summary.ratings[value]} total={summary.total} />
                ))}
              </div>
            </Panel>

            <Panel className="p-5">
              <h2 className="font-semibold">Continua em {SURVEY_SEASON + 1}?</h2>
              <p className="mt-1 text-sm text-muted">
                {summary.stayAnswered === summary.total
                  ? "Todos responderam."
                  : `${plural(summary.stayAnswered, "família respondeu", "famílias responderam")} a esta pergunta.`}
              </p>
              <div className="mt-4 space-y-2">
                {STAY_ROWS.map((item) => (
                  <Bar key={item.value} label={item.label} value={summary.stay[item.value]} total={summary.stayAnswered} />
                ))}
              </div>
              <p className="mt-5 border-t border-line pt-4 text-sm">
                <span className="font-semibold tabular-nums">{summary.contacts.length}</span>{" "}
                {summary.contacts.length === 1 ? "família pediu" : "famílias pediram"} para a escola entrar em contato.
              </p>
            </Panel>
          </div>

          <Panel className="p-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
              <h2 className="font-semibold">Cada parte da escola</h2>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Legenda">
                {SCALE_ORDER.map((value) => (
                  <li key={value} className="inline-flex items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 rounded-sm ${SCALE_STYLE[value]}`} aria-hidden="true" />
                    {labelOf(SURVEY_SCALE, value)}
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-1 text-sm text-muted">Da que mais pediram para melhorar para a que menos pediram.</p>

            <ul className="mt-4 space-y-4">
              {summary.parts.map((part) => (
                <li key={part.value}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                    <span className="font-medium">{part.label}</span>
                    <span className="tabular-nums text-muted">
                      {part.answered
                        ? SCALE_ORDER.map((value) => `${part.counts[value]} ${labelOf(SURVEY_SCALE, value).toLowerCase()}`).join(", ")
                        : "Ninguém avaliou"}
                    </span>
                  </div>
                  <div className="mt-1.5 flex h-2.5 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
                    {SCALE_ORDER.map((value) =>
                      part.counts[value] ? (
                        <span
                          key={value}
                          className={SCALE_STYLE[value]}
                          style={{ width: `${(part.counts[value] / part.answered) * 100}%` }}
                        />
                      ) : null,
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Tabs
            label="Respostas"
            value={tab}
            onChange={setTab}
            items={TABS.map((item) => ({
              ...item,
              count: item.value === "contato" ? summary.contacts.length : undefined,
            }))}
          />

          {tab === "comentarios" ? (
            <div className="space-y-3">
              <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
                <div role="group" aria-label="Pergunta" className="flex gap-1.5 overflow-x-auto">
                  {[{ value: "", label: "Todas" }, ...SURVEY_QUESTIONS].map((item) => (
                    <button
                      key={item.value || "todas"}
                      type="button"
                      aria-pressed={question === item.value}
                      onClick={() => setQuestion(item.value)}
                      className={chipClass(question === item.value)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-1 gap-2">
                  <label className="relative min-w-0 flex-1">
                    <span className="sr-only">Buscar nos comentários</span>
                    <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                    <input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Buscar: horário, uniforme…"
                      className={`${inputClass} pl-9`}
                    />
                  </label>
                  <label className="w-32 shrink-0">
                    <span className="sr-only">Categoria</span>
                    <select value={category} onChange={(event) => setCategory(event.target.value)} className={inputClass}>
                      <option value="">Todas</option>
                      {SURVEY_CATEGORY.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              <p className="text-sm text-muted" role="status">
                {plural(comments.length, "resposta com comentário", "respostas com comentário")}
              </p>

              {comments.length === 0 ? (
                <Panel className="px-6 py-10 text-center">
                  <p className="font-semibold">Nenhum comentário com esses filtros.</p>
                </Panel>
              ) : (
                <Panel as="ul" className="overflow-hidden">
                  {comments.map(({ row, answers }) => (
                    <li key={row.id} className="border-t border-line px-4 py-4 first:border-t-0">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm text-muted">{responseMeta(row)}</p>
                        <Button
                          variant="quiet"
                          size="sm"
                          onClick={() => setToDelete(row)}
                          aria-label={`Apagar a resposta de ${formatDay(row.answered_on)}`}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </Button>
                      </div>
                      <Answers answers={answers} />
                    </li>
                  ))}
                </Panel>
              )}
            </div>
          ) : summary.contacts.length === 0 ? (
            <Panel className="px-6 py-10 text-center">
              <p className="font-semibold">Ninguém pediu contato.</p>
              <p className="mt-1 text-sm text-muted">Só aparece aqui quem escolheu deixar nome e WhatsApp no fim da pesquisa.</p>
            </Panel>
          ) : (
            <Panel as="ul" className="overflow-hidden">
              {summary.contacts.map((row) => {
                const answers = SURVEY_QUESTIONS.filter((item) => row[item.value]).map((item) => ({
                  key: item.value,
                  text: row[item.value],
                }));

                return (
                  <li key={row.id} className="border-t border-line px-4 py-4 first:border-t-0">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-semibold">{row.contact_name}</p>
                        <p className="text-sm tabular-nums text-muted">
                          {formatPhone(row.contact_phone)}, {responseMeta(row)}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <a
                          href={createWhatsAppUrl(row.contact_phone)}
                          target="_blank"
                          rel="noreferrer"
                          className={buttonClass("whatsapp", "sm")}
                        >
                          <MessageCircle size={16} aria-hidden="true" />
                          WhatsApp
                        </a>
                        <Button
                          variant="quiet"
                          size="sm"
                          onClick={() => setToDelete(row)}
                          aria-label={`Apagar a resposta de ${row.contact_name}`}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                    {answers.length > 0 && <Answers answers={answers} />}
                  </li>
                );
              })}
            </Panel>
          )}
        </>
      )}

      <Dialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title="Apagar resposta"
        description={toDelete ? `Resposta de ${formatDay(toDelete.answered_on)}, nota ${toDelete.rating}.` : ""}
        size="sm"
        busy={deleting}
        footer={
          <DialogActions>
            <Button onClick={() => setToDelete(null)} disabled={deleting}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={confirmDelete} disabled={deleting}>
              {deleting ? "Apagando…" : "Apagar resposta"}
            </Button>
          </DialogActions>
        }
      >
        <p className="text-sm text-ink">
          Use para respostas de teste ou enviadas duas vezes. A resposta sai das contas e não há como desfazer.
        </p>
      </Dialog>
    </div>
  );
}
