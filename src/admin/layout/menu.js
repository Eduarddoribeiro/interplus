import {
  BarChart3,
  Building2,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  MessageCircle,
  MessagesSquare,
  PhoneCall,
  Route as RouteIcon,
  School,
  ShieldCheck,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";

/*
 * Menu do painel por área. Item solto fica sempre à vista (uso de
 * todo dia); área abre e fecha.
 */
export const MENU = [
  { key: "dashboard", label: "Visão geral", icon: LayoutDashboard, to: "/admin" },
  { key: "conversations", label: "Conversas", icon: MessageCircle, to: "/admin/conversas" },
  { key: "tasks", label: "Tarefas", icon: ClipboardCheck, to: "/admin/tarefas" },
  {
    key: "interested",
    label: "Interessados",
    icon: UserPlus,
    items: [
      { key: "contacts", label: "Contatos", icon: Users, to: "/admin/contacts" },
      { key: "experimentals", label: "Experimentais", icon: CalendarDays, to: "/admin/experimentals" },
      { key: "followUps", label: "Retornos", icon: PhoneCall, to: "/admin/follow-ups" },
      { key: "waitingList", label: "Lista de interesse", icon: ListChecks, to: "/admin/waiting-list" },
      { key: "journey", label: "Jornada", icon: RouteIcon, to: "/admin/jornada" },
    ],
  },
  {
    key: "school",
    label: "Escola",
    icon: School,
    items: [
      { key: "students", label: "Alunos", icon: GraduationCap, to: "/admin/students" },
      { key: "events", label: "Eventos", icon: Trophy, to: "/admin/events" },
    ],
  },
  {
    key: "management",
    label: "Gestão",
    icon: Building2,
    items: [
      { key: "reports", label: "Relatórios", icon: BarChart3, to: "/admin/reports" },
      { key: "survey", label: "Pesquisa dos pais", icon: MessagesSquare, to: "/admin/pesquisa" },
      { key: "administration", label: "Administração", icon: ShieldCheck, to: "/admin/administration" },
    ],
  },
];

/*
 * Contador de cada item do menu a partir das pendências da Visão
 * geral. Só aparece o que pede ação: vermelho = atrasado, âmbar =
 * atenção. Números só informativos (lista de interesse, triagem)
 * ficam nas próprias telas, para o menu não virar ruído.
 */
const count = (value, urgency, title) => (value ? { value, urgency, title } : null);

// Lista de contadores do item (Alunos pode ter dois: atrasadas e fichas)
export function menuCounts(key, pending) {
  if (!pending) return [];

  switch (key) {
    case "experimentals":
      return [
        count(pending.overdue, "alert", "experimentais sem baixa") ??
          count(pending.toConfirm, "attention", "experimentais para confirmar"),
      ].filter(Boolean);
    case "conversations":
      return [count(pending.unreadChats, "attention", "conversas não lidas")].filter(Boolean);
    case "followUps":
      return [count(pending.followUpsDue, "alert", "retornos vencidos")].filter(Boolean);
    case "students":
      return [
        count(pending.studentsOverdue, "alert", "alunos com pendência atrasada"),
        count(pending.formsToReview, "attention", "fichas da família para conferir"),
      ].filter(Boolean);
    case "tasks":
      return [count(pending.tasksOverdue, "alert", "tarefas atrasadas")].filter(Boolean);
    default:
      return [];
  }
}

// Área fechada soma os contadores dos itens, um por cor: pendência nunca fica escondida
export function groupCounts(group, pending) {
  const all = group.items.flatMap((item) => menuCounts(item.key, pending));

  return ["alert", "attention"]
    .map((urgency) => {
      const same = all.filter((entry) => entry.urgency === urgency);
      const total = same.reduce((sum, entry) => sum + entry.value, 0);
      return count(total, urgency, same.map((entry) => entry.title).join(" e "));
    })
    .filter(Boolean);
}

export const mostUrgent = (counts) => counts.find((entry) => entry.urgency === "alert") ?? counts[0] ?? null;

// Para o botão do menu no celular: o contador mais urgente de todos os itens
export function menuAlert(pending) {
  return mostUrgent(MENU.flatMap((entry) => entry.items ?? entry).flatMap((item) => menuCounts(item.key, pending)));
}

// Área da tela aberta (as telas de dentro, como a ficha do aluno, também contam)
export function activeGroupKey(pathname) {
  return (
    MENU.find((entry) => entry.items?.some((item) => pathname === item.to || pathname.startsWith(`${item.to}/`)))?.key ??
    null
  );
}
