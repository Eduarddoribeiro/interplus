/*
 * Regras do Portal da Família (carteirinha e parceiros).
 * Funções puras, testadas em familyPortal.test.js.
 */

// "(51) 9 9999-8888", "51999998888" ou "+55 51 99999-8888" -> "5551999998888".
// Sem DDD, ou com dígitos a mais ou a menos, devolve null.
export function normalizeBrPhone(input) {
  let digits = String(input ?? "").replace(/\D/g, "");

  if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
    digits = digits.slice(2);
  }

  if (digits.length !== 10 && digits.length !== 11) return null;

  return `55${digits}`;
}

// O código vai pelo WhatsApp: só celular (DDD + 9 + 8 dígitos)
export function isBrMobile(e164) {
  return typeof e164 === "string" && /^55\d{2}9\d{8}$/.test(e164);
}

// Máscara enquanto digita: "(51) 9 9999-8888"
export function formatPhoneInput(input) {
  const d = String(input ?? "").replace(/\D/g, "").replace(/^55(?=\d{11})/, "").slice(0, 11);

  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 3) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3)}`;

  return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
}

// "Lucas da Silva Moreira" -> { first: "Lucas", last: "Moreira" }
export function splitName(name) {
  const parts = String(name ?? "").trim().split(/\s+/).filter(Boolean);

  return {
    first: parts[0] ?? "",
    last: parts.length > 1 ? parts[parts.length - 1] : "",
  };
}

// "Bella Pizza" -> "BP"; "Ótica" -> "ÓT"
export function initials(name) {
  const parts = String(name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return (parts[0][0] + parts[1][0]).toUpperCase();
}

// "quarta-feira, 30 de dezembro de 2026"
export function openedAtLabel(date) {
  return date.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Tipos de parceiro que existem, do que tem mais parceiros para o que tem menos
export function partnerCategories(partners) {
  const count = new Map();
  partners.forEach((partner) => {
    const category = partner.category?.trim();
    if (category) count.set(category, (count.get(category) ?? 0) + 1);
  });

  return [...count.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"))
    .map(([category]) => category);
}

// "15%" -> 15; "brinde" -> 0
export function discountValue(discount) {
  const match = String(discount ?? "").match(/\d+/);
  return match ? Number(match[0]) : 0;
}

// Destaques só fazem sentido com parceiros suficientes; maior desconto primeiro
export const FEATURED_MIN = 4;

export function featuredPartners(partners, limit = 4) {
  if (partners.length < FEATURED_MIN) return [];

  return [...partners]
    .sort((a, b) => discountValue(b.discount) - discountValue(a.discount) || (a.sort ?? 0) - (b.sort ?? 0))
    .slice(0, limit);
}

export function whatsappLink(phone, text = "") {
  const e164 = normalizeBrPhone(phone);
  if (!e164) return null;

  return `https://wa.me/${e164}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function instagramLink(handle) {
  const value = String(handle ?? "").trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;

  return `https://instagram.com/${value.replace(/^@/, "")}`;
}

export function mapsLink(partner) {
  if (partner.maps_url) return partner.maps_url;
  if (!partner.address) return null;

  const query = [partner.name, partner.address, partner.city].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

// Quem está logado é responsável (entrou pelo celular), não alguém da equipe
export function isFamilySession(session) {
  const user = session?.user;
  return Boolean(user?.phone) && !user?.email;
}

// Cor de cada parceiro nos destaques e no logo, sempre a mesma para o
// mesmo nome. Pares fundo/texto com contraste AA.
export const PARTNER_PALETTE = [
  { bg: "#B5432B", fg: "#FFFFFF" },
  { bg: "#2F5D8A", fg: "#FFFFFF" },
  { bg: "#3C7A5A", fg: "#FFFFFF" },
  { bg: "#EDE7DA", fg: "#1C1F24" },
  { bg: "#6B4E9B", fg: "#FFFFFF" },
  { bg: "#1C1F24", fg: "#FFFFFF" },
  { bg: "#F2C14E", fg: "#1C1F24" },
  { bg: "#A23B5E", fg: "#FFFFFF" },
];

export function partnerColors(name) {
  const text = String(name ?? "");
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;

  // Mistura os bits altos: só o resto da divisão repetia muito a cor
  hash = Math.imul(hash ^ (hash >>> 15), 2246822519) >>> 0;

  return PARTNER_PALETTE[(hash >>> 13) % PARTNER_PALETTE.length];
}

// "15%" -> { value: "15%", off: true }; "Avaliação grátis" -> { value: "Avaliação grátis", off: false }
export function discountLabel(discount) {
  const text = String(discount ?? "").trim();
  const match = text.match(/^(\d+\s*%)/);

  return match ? { value: match[1].replace(/\s/g, ""), off: true } : { value: text, off: false };
}

const WEEKDAY_SHORT = { 1: "seg", 2: "ter", 3: "qua", 4: "qui", 5: "sex", 6: "sáb", 7: "dom" };

// "18:00:00" -> "18h"; "18:30" -> "18h30"
export function shortTime(time) {
  const [h, m] = String(time ?? "").split(":");
  if (!h) return "";
  return `${Number(h)}h${m && m !== "00" ? m : ""}`;
}

function joinPt(items) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;
}

// Turma na carteirinha: "Futsal, ter e qui 18h" (ou "ter 18h e qui 19h")
export function scheduleLabel(modality, schedules = []) {
  const list = [...schedules]
    .filter((item) => WEEKDAY_SHORT[item.weekday])
    .sort((a, b) => a.weekday - b.weekday || String(a.start_time).localeCompare(String(b.start_time)));

  let when = "";
  if (list.length) {
    const times = new Set(list.map((item) => shortTime(item.start_time)));
    when =
      times.size === 1
        ? `${joinPt([...new Set(list.map((item) => WEEKDAY_SHORT[item.weekday]))])} ${[...times][0]}`
        : joinPt(list.map((item) => `${WEEKDAY_SHORT[item.weekday]} ${shortTime(item.start_time)}`));
  }

  return [modality, when].filter(Boolean).join(", ");
}

// Semana de segunda a domingo, com os dias de treino marcados
export function trainingWeek(schedules = []) {
  const days = new Set(schedules.map((item) => item.weekday));
  return Object.entries(WEEKDAY_SHORT).map(([weekday, label]) => ({
    weekday: Number(weekday),
    label,
    on: days.has(Number(weekday)),
  }));
}

// Busca de parceiros por nome, tipo ou cidade, sem ligar para acento
export function searchPartners(partners, query) {
  const plain = (text) => String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const wanted = plain(query).trim();
  if (!wanted) return partners;

  return partners.filter((item) => plain([item.name, item.category, item.city].join(" ")).includes(wanted));
}

// "2017-05-12" -> "12/05/2017"
export function birthLabel(iso) {
  const match = String(iso ?? "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : "";
}

// Número de matrícula da carteirinha: ano de entrada + camisa (única na
// escola toda). 2026 e 10 -> "2026-0010". Sem um dos dois, não tem número.
export function enrollmentNumber(entryYear, shirtNumber) {
  if (!entryYear || shirtNumber == null || shirtNumber === "") return "";
  return `${entryYear}-${String(shirtNumber).padStart(4, "0")}`;
}
