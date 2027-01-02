import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

import "@fontsource/sofia-sans-extra-condensed/latin-900.css";
import "@fontsource/sofia-sans/latin-500.css";
import "@fontsource/sofia-sans/latin-700.css";
import "@fontsource/sofia-sans/latin-800.css";

import AgePicker from "../components/public/landing/AgePicker";
import LandingMenu from "../components/public/landing/LandingMenu";
import { createDive } from "../components/public/landing/dive";
import { createFabric } from "../components/public/landing/fabric";
import "../components/public/landing/landing.css";
import { BRAND } from "../constants/brand";
import {
  ENROLLMENT_BENEFITS,
  GAINS,
  INITIAL_AGE,
  LESSON,
  MAX_AGE,
  MIN_AGE,
  SCENES,
  WHATSAPP_MESSAGE,
  photoUrl,
} from "../constants/landing";
import { SCHOOL } from "../constants/school";
import { currentYear } from "../helpers/categoryAge";
import { activeBenefits, categoryForAge, subForAge } from "../helpers/landing";
import { getSiteCategories, getSiteLocations } from "../services/landing";
import { mapsUrl } from "../utils/calendar";

/*
 * Página inicial: um mergulho só. A rolagem entra no escudo de cada
 * foto e sai na cena seguinte (dive.js); no meio, o tecido da camisa
 * mostra a idade e os benefícios (fabric.js). Turmas e locais vêm do
 * banco, com a mesma regra do formulário de agendamento.
 */

const INSTAGRAM_URL = "https://www.instagram.com/escoladointerviamao";

const sceneIndex = (id) => SCENES.findIndex((scene) => scene.id === id);

const whatsappUrl = (message) =>
  SCHOOL.whatsapp ? `https://wa.me/${SCHOOL.whatsapp}?text=${encodeURIComponent(message)}` : null;

const titleClass = (size) => (size ? `lp-title lp-title-${size}` : "lp-title");

const todayISO = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

export default function Landing() {
  const [age, setAge] = useState(INITIAL_AGE);
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState("loading");
  const [locations, setLocations] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [view, setView] = useState({ scene: "inicio", step: 0, past: false });

  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const ageTextRef = useRef(null);
  const questionRef = useRef(null);
  const controlsRef = useRef(null);
  const faqRef = useRef(null);
  const diveRef = useRef(null);
  const fabricRef = useRef(null);
  const ageRef = useRef(INITIAL_AGE);
  const stepRef = useRef(0);

  const benefits = useMemo(() => activeBenefits(ENROLLMENT_BENEFITS, todayISO()), []);

  // A cena da camisa tem um passo para a idade e um por benefício
  const scenes = useMemo(
    () => SCENES.map((scene) => (scene.id === "camisa" ? { ...scene, steps: scene.steps.slice(0, benefits.length + 1) } : scene)),
    [benefits],
  );

  useEffect(() => {
    getSiteCategories()
      .then((data) => {
        setCategories(data);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));

    getSiteLocations().then(setLocations).catch(() => {});
  }, []);

  // Onde a estampa cabe: entre a pergunta e os botões no celular, à direita no computador
  const printPlace = useCallback((step) => {
    const canvas = canvasRef.current;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const side = Math.min(width, height);

    if (width >= 821) return { x: (width / side) * (step ? 0.36 : 0.34), y: 0, size: step ? 0.9 : 0.95 };
    if (step) return { x: 0, y: (0.06 * height) / side, size: 0.92 };

    const base = ageTextRef.current.offsetTop;
    const top = base + questionRef.current.offsetTop + questionRef.current.offsetHeight;
    const bottom = base + controlsRef.current.offsetTop;

    return { x: 0, y: (height - top - bottom) / side, size: Math.min(0.98, (bottom - top - 22) / 0.8 / side) };
  }, []);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fabric = createFabric(canvasRef.current, { still });
    const linesFor = (step) => (step ? benefits[step - 1].print : [String(ageRef.current)]);

    const dive = createDive(rootRef.current, {
      scenes,
      fabric,
      still,
      onScene: setView,
      onShirtStep(step, direction) {
        stepRef.current = step;
        fabric.setPrint(linesFor(step), printPlace(step), direction);
      },
    });

    fabricRef.current = fabric;
    diveRef.current = dive;

    const resize = () => {
      dive.measure();
      fabric.resize();
      fabric.movePrint(printPlace(stepRef.current));
    };
    fabric.resize();
    fabric.setPrint(linesFor(0), printPlace(0));
    window.addEventListener("resize", resize);

    // A estampa é desenhada com a fonte do título: redesenha quando ela chega
    document.fonts
      ?.load('900 720px "Sofia Sans Extra Condensed"')
      .then(() => {
        fabric.movePrint(printPlace(stepRef.current));
        fabric.repaint();
      })
      .catch(() => {});

    return () => {
      window.removeEventListener("resize", resize);
      dive.destroy();
      fabric.destroy();
    };
  }, [benefits, scenes, printPlace]);

  const changeAge = useCallback((next) => {
    const value = Math.min(MAX_AGE, Math.max(MIN_AGE, next));
    if (value === ageRef.current) return;
    const direction = value > ageRef.current ? -1 : 1;
    ageRef.current = value;
    setAge(value);
    fabricRef.current.setPrint([String(value)], printPlace(0), direction);
  }, [printPlace]);

  const category = useMemo(() => categoryForAge(categories, age), [categories, age]);

  // O texto da turma muda de altura: o número se ajusta ao espaço livre
  useLayoutEffect(() => {
    if (stepRef.current === 0) fabricRef.current?.movePrint(printPlace(0));
  }, [age, category, status, printPlace]);

  /* Dedo no tecido: enruga, e arrastar troca a idade ou o benefício */
  const dragRef = useRef(null);

  function moveTouch(event) {
    const { clientWidth, clientHeight } = canvasRef.current;
    const side = Math.min(clientWidth, clientHeight);
    fabricRef.current.touch.x = (event.clientX * 2 - clientWidth) / side;
    fabricRef.current.touch.y = (clientHeight - event.clientY * 2) / side;
  }

  function handlePointerDown(event) {
    dragRef.current = { x: event.clientX, moved: false };
    moveTouch(event);
    fabricRef.current.touch.target = 1;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event) {
    const drag = dragRef.current;
    if (!drag && event.pointerType !== "mouse") return;
    moveTouch(event);
    if (!drag) {
      fabricRef.current.touch.target = 0.45;
      return;
    }

    const distance = event.clientX - drag.x;
    if (Math.abs(distance) < 46) return;
    const way = distance < 0 ? 1 : -1;

    if (stepRef.current === 0) {
      drag.x = event.clientX;
      changeAge(ageRef.current + way);
    } else if (!drag.moved) {
      diveRef.current.goTo("camisa", stepRef.current + way);
    }
    drag.moved = true;
  }

  function endTouch(event) {
    const drag = dragRef.current;
    dragRef.current = null;
    fabricRef.current.touch.target = 0;
    if (event.type === "pointerup" && drag && !drag.moved && stepRef.current > 0) {
      diveRef.current.goTo("camisa", stepRef.current + 1);
    }
  }

  // Mantém a origem do link (?origem=instagram) até o formulário
  const bookingTo = { pathname: "/experimental", search: window.location.search };
  const contactUrl = whatsappUrl(WHATSAPP_MESSAGE);

  const goTo = (scene, step) => () => diveRef.current.goTo(scene, step);
  const openFaq = (id) => () => {
    const item = faqRef.current.querySelector(`#${id}`);
    item.open = true;
    item.scrollIntoView({ block: "center" });
  };

  const menuItems = [
    { label: "Turmas e horários", onSelect: goTo("camisa", 0) },
    { label: "Onde são os treinos", onSelect: openFaq("onde") },
    { label: "O que vem na matrícula", onSelect: goTo("camisa", 1) },
    { label: "Como é a aula", onSelect: goTo("aula", 0) },
    { label: "Dúvidas", onSelect: openFaq("saber-jogar") },
    contactUrl && { label: "Falar no WhatsApp", href: contactUrl },
    { label: "Já sou da escola", href: "/familia" },
  ].filter(Boolean);

  const hideBooking = view.scene === "agendar" || (view.scene === "camisa" && view.step === 0);

  return (
    <div className="lp">
      <header className={view.past ? "lp-header is-away" : "lp-header"}>
        <img src={BRAND.logoWhite} alt={BRAND.logoAlt} />
        <div>
          <Link className={hideBooking ? "lp-cta is-hidden" : "lp-cta"} tabIndex={hideBooking ? -1 : undefined} to={bookingTo}>
            Agendar
          </Link>
          <button type="button" className="lp-menu-button" onClick={() => setMenuOpen(true)}>
            Menu
          </button>
        </div>
      </header>

      <LandingMenu open={menuOpen} items={menuItems} onClose={() => setMenuOpen(false)} />

      <main>
        <div ref={rootRef} className="lp-dive">
          <div className="lp-stage">
            {scenes.map((scene, index) => (
              <div key={scene.id} className={scene.photo ? "lp-scene" : "lp-scene lp-shirt"} style={{ zIndex: index }}>
                {scene.photo ? (
                  <div className="lp-camera">
                    <img className="lp-backdrop" src={photoUrl(scene.photo)} alt="" />
                    <img className="lp-photo" src={photoUrl(scene.photo)} alt={scene.alt} />
                  </div>
                ) : (
                  <canvas
                    ref={canvasRef}
                    aria-hidden="true"
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={endTouch}
                    onPointerCancel={endTouch}
                    onPointerLeave={(event) => !dragRef.current && endTouch(event)}
                  />
                )}
              </div>
            ))}

            <div className="lp-text" data-scene={sceneIndex("inicio")}>
              <h1 className="lp-title">{BRAND.shortName} {BRAND.city}</h1>
              <p>Futsal e society dos {MIN_AGE} aos {MAX_AGE} anos, com a metodologia da base do Inter.</p>
              <p className="lp-hint">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v15M5 12l7 7 7-7" /></svg>
                Role a tela para baixo
              </p>
            </div>

            {GAINS.map((gain) => (
              <div key={gain.scene} className="lp-text" data-scene={sceneIndex(gain.scene)}>
                <h2 className={titleClass(gain.size)}>{gain.title}</h2>
                <p>{gain.text}</p>
              </div>
            ))}

            <div
              ref={ageTextRef}
              className="lp-text lp-age-text"
              data-scene={sceneIndex("camisa")}
              data-steps="0"
              onFocus={() => view.scene !== "camisa" && diveRef.current.goTo("camisa", 0)}
            >
              <AgePicker
                age={age}
                year={currentYear()}
                category={category}
                status={status}
                onChange={changeAge}
                bookingTo={bookingTo}
                interestUrl={whatsappUrl(`Olá! Quero entrar na lista de interesse do ${subForAge(age)}.`)}
                questionRef={questionRef}
                controlsRef={controlsRef}
              />
            </div>

            <div className="lp-text lp-benefits-title" data-scene={sceneIndex("camisa")} data-steps={benefits.map((_, index) => index + 1).join(",")}>
              <h2>O que vem com a matrícula</h2>
              <p>Toque para ver o próximo</p>
            </div>
            {benefits.map((benefit, index) => (
              <div key={benefit.print[0]} className="lp-text lp-benefit" data-scene={sceneIndex("camisa")} data-steps={index + 1}>
                <h3 className="sr-only">{benefit.print.join(" ")}</h3>
                <p>{benefit.text}</p>
              </div>
            ))}

            {LESSON.map((moment, index) => (
              <div key={moment.title} className="lp-text" data-scene={sceneIndex("aula")} data-steps={index}>
                <h2 className={titleClass(moment.size)}>{moment.title}</h2>
                <p>{moment.text}</p>
              </div>
            ))}

            <div className="lp-text" data-scene={sceneIndex("pos-jogo")}>
              <h2 className="lp-title">Pós-jogo</h2>
              <p>Conversa sobre o treino, água e encerramento.</p>
            </div>

            <div className="lp-text" data-scene={sceneIndex("familia")}>
              <h2 className="lp-title">Família por perto</h2>
              <p>Na aula experimental, vocês conhecem a estrutura e a equipe. Depois, seguem em contato com o professor.</p>
            </div>

            <div className="lp-text" data-scene={sceneIndex("agendar")}>
              <h2 className="lp-title lp-title-medium">Agende a aula experimental</h2>
              <p>Roupa leve, tênis de futsal ou chuteira society e uma garrafa de água.</p>
              <div className="lp-actions">
                <Link className="lp-cta" to={bookingTo}>Escolher o dia</Link>
                {contactUrl && <a className="lp-cta lp-cta-dark" href={contactUrl}>Falar no WhatsApp</a>}
              </div>
            </div>

            {SCENES.map((scene, index) =>
              scene.photo && index < SCENES.length - 1 ? (
                <button
                  key={scene.id}
                  type="button"
                  className="lp-target"
                  data-scene={index}
                  aria-label="Entrar na próxima cena"
                  onClick={() => diveRef.current.goToNext(index)}
                />
              ) : null,
            )}

            <div className="lp-ring" />

            <svg className="lp-clock" viewBox="0 0 200 200" aria-hidden="true">
              <mask id="lp-clock-mask">
                <circle cx="100" cy="100" r="95" pathLength="60" transform="rotate(-90 100 100)" />
              </mask>
              <circle className="lp-clock-off" cx="100" cy="100" r="95" pathLength="60" transform="rotate(-90 100 100)" />
              <g mask="url(#lp-clock-mask)">
                <circle cx="100" cy="100" r="95" pathLength="60" transform="rotate(-90 100 100)" />
              </g>
            </svg>
          </div>
        </div>

        <section ref={faqRef} className="lp-faq" aria-label="Dúvidas">
          <img src={photoUrl("grade")} alt="" />
          <div>
            <details id="saber-jogar">
              <summary>Precisa saber jogar?</summary>
              <p>Não. O professor adapta o treino ao nível de cada aluno.</p>
            </details>
            <details id="onde">
              <summary>Onde são os treinos?</summary>
              {locations.length > 0 ? (
                locations.map((location) => (
                  <p key={location.id}>
                    <strong>{location.name}</strong>
                    {location.address && (
                      <>
                        <br />
                        {location.address}
                        <br />
                        <a href={mapsUrl(location.name, location.address)} target="_blank" rel="noreferrer">Abrir no mapa</a>
                      </>
                    )}
                  </p>
                ))
              ) : (
                <p>Em {BRAND.city}. O local da turma aparece ao escolher a idade.</p>
              )}
            </details>
            <details>
              <summary>De onde vem o método?</summary>
              <p>Da rede Escola do Inter, que adaptou o trabalho das categorias de base. O conteúdo muda conforme a idade do aluno.</p>
            </details>
            <details>
              <summary>Quanto custa?</summary>
              <p>Passamos os planos e o uniforme pelo WhatsApp ou depois da aula experimental.</p>
            </details>

            <div className="lp-actions">
              <Link className="lp-cta" to={bookingTo}>Agendar aula experimental</Link>
            </div>

            <footer>
              <a href={INSTAGRAM_URL}>Instagram</a>
              <Link to="/familia">Portal da Família</Link>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
}
