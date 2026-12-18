import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Lock } from "lucide-react";

import { submitParentSurvey } from "../services/parentSurvey";
import {
  SURVEY_CATEGORY,
  SURVEY_PARTS,
  SURVEY_SCALE,
  SURVEY_SEASON,
  SURVEY_STAY,
  SURVEY_TEXT_MAX,
  surveyClosed,
} from "../constants/parentSurvey";
import { errorMessage } from "../helpers/errorMessage";
import { maskPhone } from "../helpers/enrollmentForm";
import { BRAND } from "../constants/brand";

// Só lembra neste aparelho que já respondeu; não identifica ninguém
const SENT_KEY = `pesquisa-pais-${SURVEY_SEASON}-enviada`;

const emptyForm = () => ({
  rating: 0,
  ratings: {},
  best: "",
  improve: "",
  suggestion: "",
  stay: "",
  category: "",
  contact: "no",
  contactName: "",
  contactPhone: "",
});

const CONTACT_OPTIONS = [
  { value: "no", label: "Não, fico anônimo" },
  { value: "yes", label: "Sim, deixo meu contato" },
];

const digits = (value) => value.replace(/\D/g, "");

const inputClass =
  "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-base text-ink placeholder:text-neutral-500 focus:border-ink focus:outline-none focus:ring-2 focus:ring-neutral-200 aria-[invalid=true]:border-alert";

const textareaClass =
  "min-h-28 w-full resize-y rounded-lg border border-line bg-white px-3 py-2.5 text-base text-ink placeholder:text-neutral-500 focus:border-ink focus:outline-none focus:ring-2 focus:ring-neutral-200";

const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

function readSent() {
  try {
    return window.localStorage.getItem(SENT_KEY) === "1";
  } catch {
    return false;
  }
}

function markSent() {
  try {
    window.localStorage.setItem(SENT_KEY, "1");
  } catch {
    // Sem localStorage (aba anônima): só não lembra
  }
}

// Botões de escolha: seleção em tinta, nunca em vermelho
function Choices({ options, value, onChange, label, columns = "grid-cols-3" }) {
  return (
    <div role="group" aria-label={label} className={`grid ${columns} gap-1.5`}>
      {options.map((option) => {
        const selected = value === option.value;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(selected ? "" : option.value)}
            className={`h-11 rounded-lg border px-2 text-sm font-medium transition-colors ${focusRing} ${
              selected ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-muted"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function Question({ title, hint, children, id }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div>
        <h2 id={id} className="text-[17px] font-semibold leading-snug">
          {title}
        </h2>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function TextQuestion({ id, label, placeholder, value, onChange }) {
  return (
    <section className="space-y-2">
      <label htmlFor={id} className="block text-[17px] font-semibold leading-snug">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        maxLength={SURVEY_TEXT_MAX}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={textareaClass}
      />
    </section>
  );
}

/*
 * Pesquisa anônima dos pais sobre o ano (link mandado no grupo da
 * escola). Sem login e sem nome ou telefone: só a nota é obrigatória.
 */
export default function ParentSurvey() {
  const [form, setForm] = useState(emptyForm);
  const [alreadySent, setAlreadySent] = useState(readSent);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [missingRating, setMissingRating] = useState(false);
  const [sendError, setSendError] = useState("");
  const [contactErrors, setContactErrors] = useState({});
  const [sentWithContact, setSentWithContact] = useState(false);
  // Depois da data de encerramento o link só agradece
  const [closed] = useState(() => surveyClosed());

  useEffect(() => {
    document.title = `Pesquisa dos pais ${SURVEY_SEASON} | ${BRAND.shortName}`;
  }, []);

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const setPart = (part, value) =>
    setForm((current) => ({ ...current, ratings: { ...current.ratings, [part]: value } }));

  async function handleSubmit(event) {
    event.preventDefault();
    setSendError("");

    if (!form.rating) {
      setMissingRating(true);
      document.getElementById("nota")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const wantsContact = form.contact === "yes";

    if (wantsContact) {
      const problems = {};
      if (form.contactName.trim().length < 2) problems.name = "Escreva seu nome.";
      if (![10, 11].includes(digits(form.contactPhone).length)) problems.phone = "Confira o WhatsApp com DDD.";
      setContactErrors(problems);

      if (Object.keys(problems).length) {
        document.getElementById(problems.name ? "pesquisa-nome" : "pesquisa-whatsapp")?.focus();
        return;
      }
    }

    const ratings = Object.fromEntries(Object.entries(form.ratings).filter(([, value]) => value));

    try {
      setSending(true);
      await submitParentSurvey({
        season: SURVEY_SEASON,
        rating: form.rating,
        ratings,
        best: form.best,
        improve: form.improve,
        suggestion: form.suggestion,
        stay: form.stay || null,
        category: form.category || null,
        contact: wantsContact ? { name: form.contactName.trim(), phone: digits(form.contactPhone) } : null,
      });
      setSentWithContact(wantsContact);
      markSent();
      setSent(true);
      setForm(emptyForm());
      window.scrollTo({ top: 0 });
    } catch (err) {
      console.error("Erro ao enviar a pesquisa:", err);
      setSendError(errorMessage(err, "Não foi possível enviar. Confira a internet e tente de novo."));
    } finally {
      setSending(false);
    }
  }

  function answerAgain() {
    setSent(false);
    setAlreadySent(false);
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="bg-inter-red text-white">
        <div className="mx-auto max-w-lg px-4 pb-7 pt-6">
          <img src={BRAND.logoWhite} alt={BRAND.logoAlt} width={112} height={46} className="h-auto w-24" />

          <h1 className="mt-5 font-display text-[2.6rem] font-semibold leading-[0.9]">
            Como foi {SURVEY_SEASON} para a sua família?
          </h1>

          {!closed && (
            <p className="mt-3 flex gap-2 text-[15px] leading-snug">
              <Lock size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
              Leva uns 2 minutos e é anônima. Só no final, se você quiser, pode deixar seu contato para a escola falar com
              você.
            </p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 pb-16 pt-6">
        {closed && !sent ? (
          <div role="status" className="rounded-xl border border-line bg-white p-6 text-center">
            <CheckCircle2 size={36} aria-hidden="true" className="mx-auto text-ok" />
            <p className="mt-3 text-lg font-semibold">A pesquisa de {SURVEY_SEASON} foi encerrada.</p>
            <p className="mt-1 text-sm text-muted">
              Obrigado a todas as famílias que responderam. A coordenação está lendo cada resposta e vai contar no grupo
              o que muda em {SURVEY_SEASON + 1}.
            </p>
          </div>
        ) : sent || alreadySent ? (
          <div role="status" className="rounded-xl border border-line bg-white p-6 text-center">
            <CheckCircle2 size={36} aria-hidden="true" className="mx-auto text-ok" />
            <p className="mt-3 text-lg font-semibold">
              {sent ? "Obrigado pela resposta!" : "Você já respondeu neste aparelho."}
            </p>
            {sent && sentWithContact && (
              <p className="mt-1 text-sm text-muted">A coordenação vai falar com você pelo WhatsApp.</p>
            )}
            <p className="mt-1 text-sm text-muted">
              A coordenação lê todas as respostas antes de planejar {SURVEY_SEASON + 1}. Depois contamos no grupo o
              que vai mudar.
            </p>
            <button
              type="button"
              onClick={answerAgain}
              className={`mt-5 h-11 rounded-lg border border-line bg-white px-4 text-sm font-medium hover:border-muted ${focusRing}`}
            >
              {sent ? "Enviar outra resposta" : "Responder mesmo assim"}
            </button>
            <p className="mt-2 text-xs text-muted">Para o outro responsável usar o mesmo celular, por exemplo.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-8">
            <Question
              id="nota"
              title={`De 1 a 5, que nota você dá para a escola em ${SURVEY_SEASON}?`}
              hint="1 = muito insatisfeito, 5 = muito satisfeito"
            >
              <div role="group" aria-labelledby="nota" className="flex gap-2">
                {[1, 2, 3, 4, 5].map((value) => {
                  const filled = value <= form.rating;

                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={form.rating === value}
                      aria-label={`Nota ${value}`}
                      onClick={() => {
                        set("rating", value);
                        setMissingRating(false);
                      }}
                      className={`h-12 flex-1 rounded-lg border text-xl font-semibold tabular-nums transition-colors ${focusRing} ${
                        filled ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-muted"
                      }`}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
              {missingRating && (
                <p role="alert" className="text-sm text-alert-text">
                  Escolha uma nota de 1 a 5 para enviar.
                </p>
              )}
            </Question>

            <Question id="partes" title="Como você avalia cada parte?" hint="Pule o que não souber dizer.">
              <div className="divide-y divide-line">
                {SURVEY_PARTS.map((part) => (
                  <div key={part.value} className="space-y-2 py-3 first:pt-0">
                    <p className="text-[15px] font-medium">{part.label}</p>
                    <Choices
                      label={part.label}
                      options={SURVEY_SCALE}
                      value={form.ratings[part.value] ?? ""}
                      onChange={(value) => setPart(part.value, value)}
                    />
                  </div>
                ))}
              </div>
            </Question>

            <TextQuestion
              id="pesquisa-melhor"
              label={`O que mais funcionou em ${SURVEY_SEASON}?`}
              placeholder="Ex.: os treinos, o cuidado dos professores, os jogos"
              value={form.best}
              onChange={(value) => set("best", value)}
            />

            <TextQuestion
              id="pesquisa-melhorar"
              label={`O que você mudaria para ${SURVEY_SEASON + 1}?`}
              placeholder="Horários, comunicação, uniforme, jogos, o que vier à cabeça"
              value={form.improve}
              onChange={(value) => set("improve", value)}
            />

            <TextQuestion
              id="pesquisa-sugestao"
              label="Quer deixar uma sugestão ou recado?"
              placeholder="Opcional"
              value={form.suggestion}
              onChange={(value) => set("suggestion", value)}
            />

            <Question id="continua" title={`Seu filho deve continuar em ${SURVEY_SEASON + 1}?`}>
              <Choices
                label={`Seu filho deve continuar em ${SURVEY_SEASON + 1}?`}
                options={SURVEY_STAY}
                value={form.stay}
                onChange={(value) => set("stay", value)}
              />
            </Question>

            <Question
              id="categoria"
              title="Categoria do seu filho"
              hint="Opcional. Só separamos o resultado por categoria quando ela tiver várias respostas."
            >
              <Choices
                label="Categoria do seu filho"
                options={SURVEY_CATEGORY}
                value={form.category}
                onChange={(value) => set("category", value)}
              />
            </Question>

            <Question
              id="contato"
              title="Quer que a escola fale com você sobre a sua resposta?"
              hint="Opcional. Se deixar nome e WhatsApp, a coordenação fica sabendo que esta resposta é sua. O contato serve só para isso."
            >
              <Choices
                label="Quer que a escola fale com você?"
                columns="grid-cols-2"
                options={CONTACT_OPTIONS}
                value={form.contact}
                onChange={(value) => {
                  if (!value) return;
                  set("contact", value);
                  setContactErrors({});
                }}
              />

              {form.contact === "yes" && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label htmlFor="pesquisa-nome" className="block text-sm font-medium">
                      Seu nome
                    </label>
                    <input
                      id="pesquisa-nome"
                      autoComplete="name"
                      value={form.contactName}
                      maxLength={120}
                      aria-invalid={Boolean(contactErrors.name)}
                      aria-describedby={contactErrors.name ? "pesquisa-nome-erro" : undefined}
                      onChange={(event) => set("contactName", event.target.value)}
                      className={inputClass}
                    />
                    {contactErrors.name && (
                      <p id="pesquisa-nome-erro" className="text-sm text-alert-text">
                        {contactErrors.name}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="pesquisa-whatsapp" className="block text-sm font-medium">
                      WhatsApp com DDD
                    </label>
                    <input
                      id="pesquisa-whatsapp"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      placeholder="(51) 99999-9999"
                      value={form.contactPhone}
                      aria-invalid={Boolean(contactErrors.phone)}
                      aria-describedby={contactErrors.phone ? "pesquisa-whatsapp-erro" : undefined}
                      onChange={(event) => set("contactPhone", maskPhone(event.target.value))}
                      className={inputClass}
                    />
                    {contactErrors.phone && (
                      <p id="pesquisa-whatsapp-erro" className="text-sm text-alert-text">
                        {contactErrors.phone}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </Question>

            <div className="space-y-2">
              {sendError && (
                <p role="alert" className="rounded-lg bg-alert-soft px-3 py-2 text-sm text-alert-text">
                  {sendError}
                </p>
              )}
              <button
                type="submit"
                disabled={sending}
                className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-inter-red text-[17px] font-semibold text-white hover:bg-inter-red-dark disabled:opacity-60 ${focusRing}`}
              >
                {sending && <Loader2 size={18} aria-hidden="true" className="animate-spin" />}
                {sending ? "Enviando…" : form.contact === "yes" ? "Enviar resposta" : "Enviar resposta anônima"}
              </button>
              <p className="text-center text-xs text-muted">Só a nota é obrigatória.</p>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
