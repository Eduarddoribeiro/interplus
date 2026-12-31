import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CreditCard, Home, LayoutGrid, Search, Store, UserRound } from "lucide-react";

import FamilyLogin from "../components/family/FamilyLogin";
import StudentCard from "../components/family/StudentCard";
import FamilyHome, { categoryIcon } from "../components/family/FamilyHome";
import FamilyProfile from "../components/family/FamilyProfile";
import CardShowView from "../components/family/CardShowView";
import PartnerSheet, { PartnerLogo } from "../components/family/PartnerSheet";
import { BRAND } from "../constants/brand";
import { discountLabel, formatPhoneInput, initials, isFamilySession, partnerCategories, searchPartners, whatsappLink } from "../helpers/familyPortal";
import { errorMessage } from "../helpers/errorMessage";
import { supabase } from "../lib/supabase";
import { getActivePartners, getFamilyHome, signOutFamily, uploadCardPhoto } from "../services/family";

/*
 * Portal da Família (/familia), fase 1: entrar pelo celular, ver a
 * carteirinha de cada filho, os parceiros com desconto e o perfil.
 */
export default function FamilyPortal() {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <img src={BRAND.logo} alt={BRAND.logoAlt} className="h-auto w-40" />
      </div>
    );
  }

  // Equipe logada no painel também vê o login: aqui só entra responsável
  if (!isFamilySession(session)) return <FamilyLogin />;

  return <FamilyApp key={session.user.id} phone={session.user.phone} />;
}

const TABS = [
  { id: "home", label: "Início", icon: Home },
  { id: "card", label: "Carteirinha", icon: CreditCard },
  { id: "partners", label: "Parceiros", icon: Store },
  { id: "profile", label: "Perfil", icon: UserRound },
];

function FamilyApp({ phone }) {
  const [tab, setTab] = useState("home");
  const [home, setHome] = useState(null);
  const [partners, setPartners] = useState([]);
  const [error, setError] = useState("");
  const [showing, setShowing] = useState(null);
  const [partner, setPartner] = useState(null);
  const [category, setCategory] = useState(null);
  const [query, setQuery] = useState("");
  const [uploading, setUploading] = useState(null);
  const [photoError, setPhotoError] = useState("");
  const fileRef = useRef(null);
  const photoFor = useRef(null);

  const load = useCallback(async () => {
    try {
      const [family, list] = await Promise.all([getFamilyHome(), getActivePartners()]);
      setHome(family);
      setPartners(list);
      setError("");
    } catch (err) {
      setError(errorMessage(err, "Não foi possível carregar. Verifique a internet e tente de novo."));
    }
  }, []);

  useEffect(() => {
    load();
    function onVisible() {
      if (document.visibilityState === "visible") load();
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  const students = useMemo(() => home?.students ?? [], [home]);
  const activeStudents = students.filter((student) => student.status === "active");
  const categories = useMemo(() => partnerCategories(partners), [partners]);
  const shown = searchPartners(category ? partners.filter((item) => item.category === category) : partners, query);

  function askPhoto(studentId) {
    photoFor.current = studentId;
    setPhotoError("");
    fileRef.current?.click();
  }

  async function onPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !photoFor.current) return;

    setUploading(photoFor.current);
    try {
      await uploadCardPhoto(photoFor.current, file);
      await load();
    } catch (err) {
      setPhotoError(errorMessage(err, "Não foi possível enviar a foto. Tente de novo."));
    } finally {
      setUploading(null);
    }
  }

  function showCard() {
    const first = activeStudents[0] ?? students[0];
    if (!first) return;
    setPartner(null);
    setShowing(first.id);
  }

  const showingStudent = students.find((student) => student.id === showing);

  return (
    <div className="min-h-screen bg-canvas pb-24">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-md items-center justify-between px-5">
          <img src={BRAND.logo} alt={BRAND.logoAlt} className="h-auto w-28" />
          {home && students.length ? (
            <button
              type="button"
              onClick={() => setTab("profile")}
              aria-label="Abrir o perfil"
              className="grid h-11 w-11 place-items-center rounded-full bg-inter-red-light pt-0.5 font-display text-xl text-inter-red-dark"
            >
              {initials(home.guardianName)}
            </button>
          ) : null}
        </div>
      </header>

      <main className="mx-auto max-w-md">
        {error ? (
          <div role="alert" className="m-5 rounded-xl bg-white p-5">
            <p className="text-ink">{error}</p>
            <button type="button" onClick={load} className="mt-3 h-11 font-medium text-ink underline underline-offset-4">
              Tentar de novo
            </button>
          </div>
        ) : !home ? (
          <p role="status" className="p-5 text-muted">Carregando…</p>
        ) : !students.length ? (
          <NoStudents phone={phone} />
        ) : tab === "home" ? (
          <FamilyHome
            guardianName={home.guardianName}
            students={students}
            partners={partners}
            onShowCard={setShowing}
            onOpenPartner={setPartner}
            onPickCategory={(item) => {
              setCategory(item);
              setQuery("");
              setTab("partners");
            }}
          />
        ) : tab === "card" ? (
          <div className="space-y-6 px-5 py-6">
            <h1 className="font-display text-4xl leading-none text-ink">
              {students.length > 1 ? "Carteirinhas" : "Carteirinha"}
            </h1>

            {photoError ? <p role="alert" className="text-sm text-alert-text">{photoError}</p> : null}

            {students.map((student) => (
              <section key={student.id} aria-label={student.name}>
                <StudentCard student={student} onAddPhoto={() => askPhoto(student.id)} />
                <div className="mt-3 grid grid-cols-[1.4fr_1fr] gap-3">
                  <button
                    type="button"
                    onClick={() => setShowing(student.id)}
                    className="h-12 rounded-lg bg-inter-red font-semibold text-white hover:bg-inter-red-dark"
                  >
                    Mostrar carteirinha
                  </button>
                  <button
                    type="button"
                    onClick={() => askPhoto(student.id)}
                    disabled={uploading === student.id}
                    className="h-12 rounded-lg border border-line bg-white font-medium text-ink disabled:opacity-60"
                  >
                    {uploading === student.id ? "Enviando…" : student.photo ? "Trocar foto" : "Pôr foto"}
                  </button>
                </div>
                {student.status !== "active" ? (
                  <p className="mt-2 text-sm text-muted">
                    Matrícula inativa: a carteirinha fica em preto e branco e não vale desconto. Voltou a treinar? Fale com a secretaria.
                  </p>
                ) : null}
              </section>
            ))}

            <p className="text-sm text-muted">
              Use uma foto de rosto, de frente e com fundo claro, como de documento. Só a família e a escola veem.
            </p>
          </div>
        ) : tab === "profile" ? (
          <FamilyProfile
            guardianName={home.guardianName}
            phone={phone}
            students={students}
            onShowCard={setShowing}
            onSignOut={signOutFamily}
          />
        ) : (
          <div className="px-5 py-6">
            <h1 className="font-display text-4xl leading-none text-ink">Parceiros</h1>
            <p className="mt-1 text-muted">Mostre a carteirinha no caixa e ganhe o desconto.</p>

            <label className="relative mt-4 block">
              <span className="sr-only">Buscar parceiro</span>
              <Search size={20} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar pizza, ótica, farmácia"
                className="h-12 w-full rounded-xl border border-line bg-white pl-12 pr-4 text-base text-ink placeholder:text-muted focus:border-ink focus:outline-none"
              />
            </label>

            {categories.length > 1 ? (
              <div role="group" aria-label="Filtrar por tipo" className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
                {[null, ...categories].map((item) => {
                  const Icon = item ? categoryIcon(item) : LayoutGrid;
                  return (
                    <button
                      key={item ?? "all"}
                      type="button"
                      aria-pressed={category === item}
                      onClick={() => setCategory(item)}
                      className={`flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium ${category === item ? "border-ink bg-ink text-white" : "border-line bg-white text-ink"}`}
                    >
                      <Icon size={18} aria-hidden="true" />
                      {item ?? "Todos"}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {shown.length ? (
              <PartnerList partners={shown} onOpen={setPartner} />
            ) : (
              <p className="mt-6 text-muted">
                {partners.length ? "Nenhum parceiro com essa busca. Tente outro nome ou toque em Todos." : "Os parceiros aparecem aqui assim que a escola cadastrar."}
              </p>
            )}
          </div>
        )}
      </main>

      {students.length ? (
        <nav aria-label="Seções" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto grid h-16 max-w-md grid-cols-4">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-current={tab === id ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 text-xs ${tab === id ? "font-semibold text-inter-red" : "font-medium text-muted"}`}
              >
                <Icon size={22} aria-hidden="true" strokeWidth={tab === id ? 2.4 : 1.8} />
                {label}
              </button>
            ))}
          </div>
        </nav>
      ) : null}

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPhoto} />

      {partner ? (
        <PartnerSheet
          partner={partner}
          onClose={() => setPartner(null)}
          onShowCard={showCard}
          canShowCard={students.length > 0}
        />
      ) : null}

      {showingStudent ? <CardShowView student={showingStudent} onClose={() => setShowing(null)} /> : null}
    </div>
  );
}

function PartnerList({ partners, onOpen }) {
  return (
    <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl bg-white">
      {partners.map((item) => (
        <li key={item.id}>
          <button type="button" onClick={() => onOpen(item)} className="flex w-full items-center gap-3 p-4 text-left">
            <PartnerLogo partner={item} className="h-12 w-12 text-base" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-ink">{item.name}</span>
              <span className="block text-sm text-muted">{item.category}</span>
            </span>
            {item.discount ? (
              <span className={`shrink-0 font-display leading-none text-inter-red ${discountLabel(item.discount).off ? "text-3xl font-semibold" : "text-lg"}`}>
                {discountLabel(item.discount).value}
              </span>
            ) : null}
          </button>
        </li>
      ))}
    </ul>
  );
}

/*
 * Entrou, mas o celular não está em nenhuma ficha do CRM (comum quando o
 * número certo só está no sistema financeiro). A mensagem para a
 * secretaria já vai com o número, para a escola achar e corrigir a ficha.
 */
function NoStudents({ phone }) {
  const shown = formatPhoneInput(phone);
  const message =
    `Olá! Tentei entrar no Portal da Família com o celular ${shown}, mas não aparece nenhum aluno. ` +
    "Meu nome é ___ e sou responsável por ___. Podem colocar esse número na ficha?";
  const link = whatsappLink(BRAND.whatsapp, message);

  return (
    <div className="m-5 rounded-xl bg-white p-5">
      <h1 className="font-display text-4xl leading-none text-ink">Esse número ainda não está na ficha</h1>
      <p className="mt-3 text-ink">
        Você entrou com <strong className="whitespace-nowrap tabular-nums">{shown}</strong>, mas ele não está ligado a
        nenhum aluno no cadastro da escola. Isso acontece quando a ficha tem outro número, ou o de outro responsável.
      </p>

      <ol className="mt-4 list-decimal space-y-1 pl-5 text-ink">
        <li>Mande uma mensagem para a secretaria com o seu nome e o do aluno.</li>
        <li>A escola coloca este número na ficha.</li>
        <li>Volte aqui e entre de novo: a carteirinha aparece.</li>
      </ol>

      {link ? (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 flex h-12 items-center justify-center rounded-lg bg-whatsapp px-4 font-semibold text-white"
        >
          Avisar a secretaria no WhatsApp
        </a>
      ) : (
        <p className="mt-5 text-ink">Fale com a secretaria da escola e informe este número.</p>
      )}

      <button
        type="button"
        onClick={signOutFamily}
        className="mt-3 h-12 w-full rounded-lg border border-line font-medium text-ink"
      >
        Entrar com outro número
      </button>
    </div>
  );
}
