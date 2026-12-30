import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CreditCard, Home, LogOut, Store } from "lucide-react";

import FamilyLogin from "../components/family/FamilyLogin";
import StudentCard from "../components/family/StudentCard";
import FamilyHome from "../components/family/FamilyHome";
import CardShowView from "../components/family/CardShowView";
import PartnerSheet, { PartnerLogo } from "../components/family/PartnerSheet";
import { BRAND } from "../constants/brand";
import { discountLabel, isFamilySession, partnerCategories, whatsappLink } from "../helpers/familyPortal";
import { errorMessage } from "../helpers/errorMessage";
import { supabase } from "../lib/supabase";
import { getActivePartners, getFamilyHome, signOutFamily, uploadCardPhoto } from "../services/family";

/*
 * Portal da Família (/familia), fase 1: entrar pelo celular, ver a
 * carteirinha de cada filho e os parceiros com desconto.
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

  return <FamilyApp key={session.user.id} />;
}

const TABS = [
  { id: "home", label: "Início", icon: Home },
  { id: "card", label: "Carteirinha", icon: CreditCard },
  { id: "partners", label: "Parceiros", icon: Store },
];

function FamilyApp() {
  const [tab, setTab] = useState("home");
  const [home, setHome] = useState(null);
  const [partners, setPartners] = useState([]);
  const [error, setError] = useState("");
  const [showing, setShowing] = useState(null);
  const [partner, setPartner] = useState(null);
  const [category, setCategory] = useState(null);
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
  const shown = category ? partners.filter((item) => item.category === category) : partners;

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
  const school = whatsappLink(BRAND.whatsapp, "Olá! Preciso de ajuda com o Portal da Família.");

  return (
    <div className="min-h-screen bg-canvas pb-24">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-md items-center justify-between px-5">
          <img src={BRAND.logo} alt={BRAND.logoAlt} className="h-auto w-28" />
          <button
            type="button"
            onClick={signOutFamily}
            className="flex h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-muted hover:bg-canvas hover:text-ink"
          >
            <LogOut size={18} aria-hidden="true" />
            Sair
          </button>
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
          <div className="m-5 rounded-xl bg-white p-5">
            <h1 className="font-display text-4xl leading-none text-ink">Nenhum aluno neste número</h1>
            <p className="mt-3 text-ink">
              O celular com que você entrou não está ligado a nenhum aluno. Pode ser que a ficha tenha outro número.
            </p>
            {school ? (
              <a href={school} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex h-11 items-center rounded-lg bg-whatsapp px-4 font-medium text-white">
                Falar com a secretaria
              </a>
            ) : null}
          </div>
        ) : tab === "home" ? (
          <FamilyHome
            guardianName={home.guardianName}
            students={students}
            partners={partners}
            onShowCard={setShowing}
            onOpenPartner={setPartner}
            onPickCategory={(item) => {
              setCategory(item);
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
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setShowing(student.id)}
                    className="h-12 rounded-lg bg-inter-red font-semibold text-white hover:bg-inter-red-dark"
                  >
                    Mostrar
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
        ) : (
          <div className="px-5 py-6">
            <h1 className="font-display text-4xl leading-none text-ink">Parceiros</h1>
            <p className="mt-1 text-muted">Mostre a carteirinha aberta no balcão para ganhar o desconto.</p>

            {categories.length > 1 ? (
              <div role="group" aria-label="Filtrar por tipo" className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5">
                {[null, ...categories].map((item) => (
                  <button
                    key={item ?? "all"}
                    type="button"
                    aria-pressed={category === item}
                    onClick={() => setCategory(item)}
                    className={`h-11 shrink-0 rounded-lg border px-4 text-sm font-medium ${category === item ? "border-ink bg-ink text-white" : "border-line bg-white text-ink"}`}
                  >
                    {item ?? "Todos"}
                  </button>
                ))}
              </div>
            ) : null}

            {shown.length ? (
              <PartnerList partners={shown} onOpen={setPartner} />
            ) : (
              <p className="mt-6 text-muted">Os parceiros aparecem aqui assim que a escola cadastrar.</p>
            )}
          </div>
        )}
      </main>

      {students.length ? (
        <nav aria-label="Seções" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto grid h-16 max-w-md grid-cols-3">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-current={tab === id ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 text-xs font-medium ${tab === id ? "text-ink" : "text-muted"}`}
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
    <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl bg-white">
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
