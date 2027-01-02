/* Regras da página inicial: fase, categoria e horários por idade. */
import { WEEKDAYS } from "../constants/weekdays";

// Fases da metodologia da rede Escola do Inter
const PHASES = [
  { upTo: 6, title: "Movimentos fundamentais", text: "Equilíbrio e coordenação. Aprende brincando." },
  { upTo: 10, title: "Gestos com mais controle", text: "Refina os movimentos e ganha competência motora." },
  { upTo: 12, title: "Habilidade e precisão", text: "Atenção à forma e à precisão técnica." },
  { upTo: 14, title: "Auge do desenvolvimento motor", text: "Começa a se especializar no jogo." },
  { upTo: Infinity, title: "Especialização", text: "Aprofunda a técnica e a leitura de jogo." },
];

export function phaseForAge(age) {
  return PHASES.find((phase) => age <= phase.upTo);
}

// 8 -> "Sub-9" (a idade é a que o aluno completa no ano)
export function subForAge(age) {
  return `Sub-${age % 2 ? age : age + 1}`;
}

export function categoryForAge(categories, age) {
  return (
    categories.find(
      (category) =>
        category.min_age != null && category.max_age != null && age >= category.min_age && age <= category.max_age,
    ) ?? null
  );
}

// "19:00:00" -> "19h"; "19:30:00" -> "19h30"
function formatHour(time) {
  const [hour, minute] = time.split(":");

  return `${Number(hour)}h${minute === "00" ? "" : minute}`;
}

/**
 * "Ter e sex, 19h às 20h" quando o horário é igual nos dias;
 * "Qui, 19h às 20h, e sex, 18h às 19h" quando muda.
 */
export function formatSchedules(schedules) {
  const byTime = new Map();

  [...schedules]
    .sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time))
    .forEach((schedule) => {
      const time = `${formatHour(schedule.start_time)} às ${formatHour(schedule.end_time)}`;
      const day = WEEKDAYS.find((item) => item.value === schedule.weekday)?.short.toLowerCase() ?? "";
      byTime.set(time, [...(byTime.get(time) ?? []), day]);
    });

  const text = [...byTime]
    .map(([time, days]) => `${joinList(days)}, ${time}`)
    .reduce((all, part, index, parts) => (index === 0 ? part : `${all}${index === parts.length - 1 ? ", e " : ", "}${part}`), "");

  return text.charAt(0).toUpperCase() + text.slice(1);
}

function joinList(items) {
  return items.length > 1 ? `${items.slice(0, -1).join(", ")} e ${items.at(-1)}` : items.join("");
}

// Benefício com data (`until`) some depois do último dia
export function activeBenefits(benefits, today) {
  return benefits.filter((benefit) => !benefit.until || today <= benefit.until);
}
