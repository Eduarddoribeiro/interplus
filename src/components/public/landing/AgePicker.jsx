import { Link } from "react-router-dom";

import { MAX_AGE, MIN_AGE } from "../../../constants/landing";
import { formatSchedules, phaseForAge, subForAge } from "../../../helpers/landing";

/*
 * Turma da idade, escrita por cima do tecido da camisa (o número
 * gigante é desenhado no tecido). `category` traz as turmas abertas
 * do banco; `status` diz se elas já chegaram.
 */
export default function AgePicker({ age, year, category, status, onChange, bookingTo, interestUrl, questionRef, controlsRef }) {
  const phase = phaseForAge(age);
  const sub = subForAge(age);
  const group = category?.groups[0];
  const full = status === "ready" && !group;

  const availability = status === "ready" ? (full ? "turma completa" : "com vaga") : null;

  return (
    <>
      <p ref={questionRef} className="lp-question">
        Que idade seu filho ou sua filha faz em {year}?
      </p>

      <div>
        <div ref={controlsRef} className="lp-age">
          <button type="button" aria-label="Uma idade a menos" disabled={age === MIN_AGE} onClick={() => onChange(age - 1)}>
            −
          </button>
          <strong aria-live="polite">
            {sub}
            <small>{[`${age} anos`, availability].filter(Boolean).join(", ")}</small>
          </strong>
          <button type="button" aria-label="Uma idade a mais" disabled={age === MAX_AGE} onClick={() => onChange(age + 1)}>
            +
          </button>
        </div>

        <div className="lp-class">
          <div>
            {group ? (
              <>
                <h3>{formatSchedules(group.schedules)}</h3>
                <p>{[group.modality.name, group.location.name].filter(Boolean).join(", ")}</p>
              </>
            ) : full ? (
              <>
                <h3>Entre na lista de interesse</h3>
                <p>Avisamos pelo WhatsApp quando abrir vaga.</p>
              </>
            ) : (
              <>
                <h3>{status === "error" ? "Horários no agendamento" : "Buscando os horários"}</h3>
                <p>{status === "error" ? "Escolha o dia na próxima tela." : "Só um instante."}</p>
              </>
            )}
          </div>
          <div>
            <h3>{phase.title}</h3>
            <p className="lp-phase">{phase.text}</p>
          </div>
        </div>

        {full && interestUrl ? (
          <a className="lp-cta" href={interestUrl}>Entrar na lista de interesse</a>
        ) : (
          <Link className="lp-cta" to={bookingTo}>Agendar para {age} anos</Link>
        )}
      </div>
    </>
  );
}
