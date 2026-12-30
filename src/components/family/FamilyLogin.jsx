import { useEffect, useRef, useState } from "react";

import { BRAND } from "../../constants/brand";
import { formatPhoneInput, isBrMobile, normalizeBrPhone } from "../../helpers/familyPortal";
import { isDemo, supabase } from "../../lib/supabase";
import { requestFamilyCode, verifyFamilyCode } from "../../services/family";
import { inputClass } from "../../admin/ui";

const RESEND_SECONDS = 60;

function codeError(err) {
  if (err?.status === 429 || /rate|too many/i.test(err?.message ?? "")) {
    return "Muitas tentativas seguidas. Espere um minuto e tente de novo.";
  }
  if (/invalid|expired/i.test(err?.message ?? "")) {
    return "Código errado ou vencido. Confira os 6 números ou peça outro.";
  }
  return "Não foi possível conferir agora. Verifique a internet e tente de novo.";
}

export default function FamilyLogin() {
  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [demoCode, setDemoCode] = useState(null);
  const [demoPhone, setDemoPhone] = useState(null);
  const codeRef = useRef(null);

  const e164 = normalizeBrPhone(phone);

  useEffect(() => {
    if (!isDemo) return;
    supabase.rpc("demo_family_phone").then(({ data }) => setDemoPhone(data ?? null));
  }, []);

  useEffect(() => {
    if (!wait) return undefined;
    const timer = setTimeout(() => setWait((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  async function sendCode(event) {
    event?.preventDefault();
    setError("");

    if (!isBrMobile(e164)) {
      setError("Digite o celular com DDD, do jeito que está na ficha do aluno. Ex.: (51) 9 9999-8888");
      return;
    }

    setBusy(true);
    try {
      setDemoCode(await requestFamilyCode(e164));
      setCode("");
      setStep("code");
      setWait(RESEND_SECONDS);
    } catch (err) {
      setError(codeError(err));
    } finally {
      setBusy(false);
    }
  }

  async function checkCode(event) {
    event.preventDefault();
    setError("");

    if (!/^\d{6}$/.test(code)) {
      setError("O código tem 6 números.");
      return;
    }

    setBusy(true);
    try {
      await verifyFamilyCode(e164, code);
    } catch (err) {
      setError(codeError(err));
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="bg-inter-red px-6 pb-10 pt-12 text-white">
        <img src={BRAND.logoWhite} alt={BRAND.logoAlt} className="h-auto w-40" />
        <h1 className="mt-8 font-display text-5xl leading-none">Portal da Família</h1>
        <p className="mt-2 max-w-sm text-white/90">
          A carteirinha do seu filho e os descontos dos parceiros da escola. Grátis, sem senha.
        </p>
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-6 py-8">
        {step === "phone" ? (
          <form onSubmit={sendCode} noValidate>
            <label htmlFor="family-phone" className="block font-medium text-ink">
              Seu celular com WhatsApp
            </label>
            <p id="family-phone-hint" className="mt-1 text-sm text-muted">
              O mesmo que está na ficha do aluno. Pai e mãe entram cada um com o seu.
            </p>
            <input
              id="family-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="(51) 9 9999-8888"
              value={phone}
              onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
              aria-describedby={`family-phone-hint${error ? " family-error" : ""}`}
              aria-invalid={Boolean(error)}
              className={`${inputClass} mt-3 h-12 text-lg tabular-nums`}
            />

            {error ? (
              <p id="family-error" role="alert" className="mt-2 text-sm text-alert-text">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={busy}
              className="mt-5 h-12 w-full rounded-lg bg-inter-red font-semibold text-white hover:bg-inter-red-dark disabled:opacity-60"
            >
              {busy ? "Enviando…" : "Receber código no WhatsApp"}
            </button>

            {isDemo && demoPhone ? (
              <div className="mt-6 rounded-xl bg-attention-soft p-4 text-sm text-attention-text">
                <p>Demonstração: use o número de uma família fictícia com dois filhos.</p>
                <button
                  type="button"
                  onClick={() => setPhone(formatPhoneInput(demoPhone))}
                  className="mt-2 font-semibold underline underline-offset-4"
                >
                  Usar {formatPhoneInput(demoPhone)}
                </button>
              </div>
            ) : null}
          </form>
        ) : (
          <form onSubmit={checkCode} noValidate>
            <p className="text-ink">
              Se o número <strong className="whitespace-nowrap tabular-nums">{formatPhoneInput(phone)}</strong> estiver
              na ficha de um aluno, o código chega no WhatsApp em instantes.
            </p>

            <label htmlFor="family-code" className="mt-6 block font-medium text-ink">
              Código de 6 números
            </label>
            <input
              id="family-code"
              ref={codeRef}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              aria-describedby={error ? "family-error" : undefined}
              aria-invalid={Boolean(error)}
              className={`${inputClass} mt-2 h-14 text-center font-display text-4xl tracking-[0.4em] tabular-nums`}
            />

            {error ? (
              <p id="family-error" role="alert" className="mt-2 text-sm text-alert-text">
                {error}
              </p>
            ) : null}

            {isDemo ? (
              <p className="mt-3 rounded-xl bg-attention-soft p-4 text-sm text-attention-text">
                {demoCode
                  ? <>Demonstração: o código que iria no WhatsApp é <strong className="tabular-nums">{demoCode}</strong>.</>
                  : "Demonstração: esse número não está em nenhuma ficha, então nenhum código foi enviado. A tela é a mesma de propósito."}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={busy}
              className="mt-5 h-12 w-full rounded-lg bg-inter-red font-semibold text-white hover:bg-inter-red-dark disabled:opacity-60"
            >
              {busy ? "Conferindo…" : "Entrar"}
            </button>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setError("");
                }}
                className="h-11 font-medium text-ink underline underline-offset-4"
              >
                Trocar o número
              </button>

              <button
                type="button"
                onClick={() => sendCode()}
                disabled={wait > 0 || busy}
                className="h-11 font-medium text-ink underline underline-offset-4 disabled:text-muted disabled:no-underline"
              >
                {wait > 0 ? `Pedir outro código em ${wait} s` : "Pedir outro código"}
              </button>
            </div>

            <p className="mt-6 text-sm text-muted">
              Não chegou? Confira se o número é o da ficha. Se mudou de número, avise a secretaria.
            </p>
          </form>
        )}
      </main>
    </div>
  );
}
