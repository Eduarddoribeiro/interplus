import { NavLink } from "react-router-dom";

const VIEWS = [
  { to: "/admin/tarefas", label: "Da equipe", end: true },
  { to: "/admin/tarefas/meu-quadro", label: "Meu quadro" },
];

// Troca entre as tarefas da equipe e o quadro pessoal
export default function TaskViews() {
  return (
    <nav aria-label="Quadros" className="flex gap-5 border-b border-line">
      {VIEWS.map((view) => (
        <NavLink
          key={view.to}
          to={view.to}
          end={view.end}
          className={({ isActive }) =>
            `-mb-px flex h-11 items-center border-b-2 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink ${
              isActive ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
            }`
          }
        >
          {view.label}
        </NavLink>
      ))}
    </nav>
  );
}
