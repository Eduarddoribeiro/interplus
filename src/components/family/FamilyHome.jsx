import {
  Dumbbell,
  Gift,
  Glasses,
  GraduationCap,
  HeartPulse,
  Home,
  LayoutGrid,
  PawPrint,
  Smartphone,
  Store,
  Utensils,
} from "lucide-react";

import { PartnerLogo } from "./PartnerSheet";
import StudentCard from "./StudentCard";
import TrainingWeek from "./TrainingWeek";
import { discountLabel, featuredPartners, initials, partnerCategories, partnerColors, splitName } from "../../helpers/familyPortal";

/*
 * Início do Portal da Família no jeito dos apps que as famílias já usam:
 * a carteirinha em cima, como o cartão no app do banco, e os descontos
 * com ícone, cor e número grande, como nos apps de entrega.
 */

const CATEGORY_ICONS = [
  [/comer|restaurante|pizza|lanche|bebida|padaria|caf/i, Utensils],
  [/sa[uú]de|cl[ií]nica|dentista|farm/i, HeartPulse],
  [/[oó]tica/i, Glasses],
  [/esporte|academia|fitness/i, Dumbbell],
  [/pet/i, PawPrint],
  [/escola|papelaria|curso|livr/i, GraduationCap],
  [/presente|joia|acess[oó]rio|moda|roupa/i, Gift],
  [/casa|constru|m[oó]ve/i, Home],
];

const CATEGORY_TONES = [
  { bg: "#FDECEC", fg: "#C8102E" },
  { bg: "#E7F6EC", fg: "#17713E" },
  { bg: "#FFF6D6", fg: "#8A5A00" },
  { bg: "#E8EEFC", fg: "#2F5D8A" },
  { bg: "#F1EAFB", fg: "#6B4E9B" },
];

export function categoryIcon(category) {
  return CATEGORY_ICONS.find(([pattern]) => pattern.test(category))?.[1] ?? Store;
}

function Discount({ discount, big = false }) {
  const { value, off } = discountLabel(discount);
  if (!value) return null;

  if (!off) {
    return <span className={`font-display leading-none ${big ? "text-3xl" : "text-xl"}`}>{value}</span>;
  }

  return (
    <span className={`font-display font-semibold leading-[0.8] tabular-nums ${big ? "text-6xl" : "text-3xl"}`}>
      {value}
      <span className={`ml-1 font-medium ${big ? "text-2xl" : "text-base"}`}>off</span>
    </span>
  );
}

function SectionTitle({ title, note, action }) {
  return (
    <h2 className="mb-3 mt-8 flex items-baseline justify-between gap-3 px-5 text-lg font-semibold text-ink">
      <span>
        {title} {note ? <small className="text-sm font-normal text-muted">{note}</small> : null}
      </span>
      {action}
    </h2>
  );
}

export default function FamilyHome({ guardianName, students, partners, onShowCard, onOpenPartner, onPickCategory }) {
  const firstName = splitName(guardianName).first;
  const anyActive = students.some((student) => student.status === "active");
  const hasTraining = students.some((student) => student.status === "active" && student.schedules?.length);
  const categories = partnerCategories(partners).slice(0, 4);
  const featured = featuredPartners(partners);
  const featuredIds = new Set(featured.map((item) => item.id));
  // "Para conhecer": quem não está nos destaques primeiro, para variar
  const toMeet = [...partners.filter((item) => !featuredIds.has(item.id)), ...featured].slice(0, 5);

  return (
    <div className="pb-8">
      <section className="px-5 pt-5">
        <h1 className="font-display text-[2.6rem] font-medium leading-none text-ink">
          {firstName ? `Oi, ${firstName}` : "Oi"}
        </h1>
        {anyActive ? null : <p className="mt-1 text-muted">A matrícula está inativa. Fale com a secretaria.</p>}
      </section>

      {/* Carteirinhas: um toque abre em tela cheia para mostrar no balcão */}
      <section
        aria-label="Carteirinhas"
        className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none]"
        style={{ scrollPaddingInline: 20 }}
      >
        {students.map((student) => (
          <div key={student.id} className={`flex shrink-0 snap-start flex-col ${students.length === 1 ? "basis-full" : "basis-[92%]"}`}>
            <div className="relative flex-1">
              <StudentCard student={student} />
              <button
                type="button"
                onClick={() => onShowCard(student.id)}
                aria-label={`Abrir a carteirinha de ${student.name}`}
                className="absolute inset-0 rounded-2xl"
              />
            </div>
            <button
              type="button"
              onClick={() => onShowCard(student.id)}
              className="mt-3 flex h-12 items-center justify-center gap-2 rounded-xl bg-ink font-semibold text-white"
            >
              <Smartphone size={20} aria-hidden="true" />
              Mostrar carteirinha
            </button>
          </div>
        ))}
      </section>

      {categories.length ? (
        <>
          <SectionTitle title="Descontos para a família" />
          <div className="grid grid-cols-5 gap-1.5 px-5">
            {categories.map((category, index) => {
              const Icon = categoryIcon(category);
              const tone = CATEGORY_TONES[index % CATEGORY_TONES.length];
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => onPickCategory(category)}
                  className="grid justify-items-center gap-1.5 py-1 text-xs font-medium text-ink"
                >
                  <span className="grid h-14 w-14 place-items-center rounded-[18px]" style={{ background: tone.bg, color: tone.fg }}>
                    <Icon size={26} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <span className="max-w-full break-words text-center">{category}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onPickCategory(null)}
              className="grid justify-items-center gap-1.5 py-1 text-xs font-medium text-ink"
            >
              <span className="grid h-14 w-14 place-items-center rounded-[18px] bg-[#F1F2F4] text-ink">
                <LayoutGrid size={26} strokeWidth={1.8} aria-hidden="true" />
              </span>
              Ver todos
            </button>
          </div>
        </>
      ) : null}

      {featured.length ? (
        <>
          <SectionTitle
            title="Maiores descontos"
            action={
              <button type="button" onClick={() => onPickCategory(null)} className="text-sm font-semibold text-inter-red">
                Ver todos
              </button>
            }
          />
          <div
            className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1.5 pt-0.5 [scrollbar-width:none]"
            style={{ scrollPaddingInline: 20 }}
          >
            {featured.map((item) => {
              const colors = partnerColors(item.name);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenPartner(item)}
                  className="relative flex min-h-[150px] shrink-0 basis-[74%] snap-start flex-col justify-end overflow-hidden rounded-2xl p-4 text-left"
                  style={{ background: colors.bg, color: colors.fg }}
                >
                  <span aria-hidden="true" className="absolute -right-2.5 -top-5 font-display text-[130px] font-semibold leading-none opacity-[0.14]">
                    {initials(item.name)}
                  </span>
                  <Discount discount={item.discount} big />
                  <span className="mt-1.5 block text-base font-semibold">{item.name}</span>
                  <span className="block text-sm opacity-85">{item.category}</span>
                </button>
              );
            })}
          </div>
        </>
      ) : null}

      {hasTraining ? (
        <>
          <SectionTitle title="Treinos da semana" />
          <TrainingWeek students={students} />
        </>
      ) : null}

      {toMeet.length ? (
        <>
          <SectionTitle title="Para conhecer" note="parceiros da escola" />
          <div className="mx-5 rounded-xl bg-white px-4">
            {toMeet.map((item) => {
              const colors = partnerColors(item.name);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenPartner(item)}
                  className="grid w-full grid-cols-[48px_1fr_auto] items-center gap-3 border-b border-line py-3 text-left last:border-b-0"
                >
                  <PartnerLogo partner={item} colors={colors} className="h-12 w-12 text-[22px]" />
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">{item.name}</span>
                    <span className="block text-sm text-muted">{item.category}</span>
                  </span>
                  <span className="text-inter-red">
                    <Discount discount={item.discount} />
                  </span>
                </button>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
}
