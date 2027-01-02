import { ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";

import { signOut } from "../../services/auth";
import { toast } from "../components/common/Toaster";
import { Count } from "../ui";
import { isDemo } from "../../lib/supabase";
import { BRAND } from "../../constants/brand";
import { activeGroupKey, groupCounts, MENU, menuCounts, mostUrgent } from "./menu";

// Na demonstração o painel não mostra o nome de ninguém real
const USER = isDemo
  ? { name: "Visitante", role: "Demonstração" }
  : { name: "Eduardo Ribeiro", role: "Administrador" };

const COLLAPSED_KEY = "admin-sidebar-collapsed";

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

const OPEN_GROUPS_KEY = "admin-sidebar-groups";

function readOpenGroups() {
  try {
    const saved = JSON.parse(localStorage.getItem(OPEN_GROUPS_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function Counts({ counts, onBrand = true, className = "" }) {
  if (!counts.length) return null;

  return (
    <span className={`flex gap-1 ${className}`}>
      {counts.map((entry) => (
        <span key={entry.urgency} title={`${entry.value} ${entry.title}`}>
          <Count value={entry.value} urgency={entry.urgency} onBrand={onBrand} />
          <span className="sr-only"> {entry.title}</span>
        </span>
      ))}
    </span>
  );
}

const ROW =
  "flex h-10 w-full items-center gap-3 rounded-lg pl-3 pr-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";

function MenuLink({ item, pending, collapsed, nested = false, onClick }) {
  const Icon = item.icon;
  const counts = menuCounts(item.key, pending);
  const dot = mostUrgent(counts);

  return (
    <NavLink
      to={item.to}
      end={item.to === "/admin"}
      onClick={onClick}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        `${ROW} ${nested ? "pl-7" : ""} ${collapsed ? "lg:justify-center lg:gap-0 lg:px-0" : ""} ${
          isActive
            ? "bg-white font-semibold text-inter-red"
            : "text-white/90 hover:bg-inter-red-dark hover:text-white"
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span className="relative shrink-0">
            <Icon size={18} aria-hidden="true" />

            {/* Recolhido: o contador vira um ponto no ícone */}
            {dot && collapsed && (
              <span
                aria-hidden="true"
                className={`absolute -right-1 -top-1 hidden h-2 w-2 rounded-full bg-white ring-2 ring-inter-red lg:block ${dot.urgency === "alert" ? "" : "opacity-70"}`}
              />
            )}
          </span>

          <span className={`flex-1 ${collapsed ? "lg:sr-only" : ""}`}>{item.label}</span>
          <Counts counts={counts} onBrand={!isActive} className={collapsed ? "lg:sr-only" : ""} />
        </>
      )}
    </NavLink>
  );
}

// Área que abre e fecha. Com o menu recolhido (só ícones) não há
// título: os itens aparecem todos, separados por um traço.
function MenuGroup({ group, pending, collapsed, open, active, onToggle, onNavigate }) {
  const Icon = group.icon;
  const listId = `menu-${group.key}`;

  return (
    <li className={collapsed ? "lg:mt-2 lg:border-t lg:border-white/20 lg:pt-2" : ""}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={listId}
        className={`${ROW} text-left text-white/90 hover:bg-inter-red-dark hover:text-white ${
          active ? "text-white" : ""
        } ${collapsed ? "lg:hidden" : ""}`}
      >
        <Icon size={18} aria-hidden="true" className="shrink-0" />
        <span className="flex-1">{group.label}</span>
        {!open && <Counts counts={groupCounts(group, pending)} />}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
        />
      </button>

      <ul
        id={listId}
        className={`space-y-0.5 ${open ? "mt-0.5" : "hidden"} ${collapsed ? "lg:mt-0 lg:block" : ""}`}
      >
        {group.items.map((item) => (
          <li key={item.key}>
            <MenuLink item={item} pending={pending} collapsed={collapsed} nested onClick={onNavigate} />
          </li>
        ))}
      </ul>
    </li>
  );
}

/*
 * Menu do painel.
 * Computador: fixo à esquerda. Celular: gaveta aberta pelo botão
 * do topo (open / onClose).
 */
export default function Sidebar({ open = false, onClose, pending }) {
  const navigate = useNavigate();
  const activeGroup = activeGroupKey(useLocation().pathname);
  const closeRef = useRef(null);

  // Computador: menu recolhido só com os ícones (fica lembrado neste
  // navegador). No celular a gaveta abre sempre inteira.
  const [collapsed, setCollapsed] = useState(readCollapsed);

  function toggleCollapsed() {
    setCollapsed((current) => {
      const next = !current;
      try {
        localStorage.setItem(COLLAPSED_KEY, next ? "1" : "0");
      } catch {
        // sem storage: vale só até recarregar
      }
      return next;
    });
  }

  // Áreas abertas (lembradas neste navegador)
  const [openGroups, setOpenGroups] = useState(readOpenGroups);

  useEffect(() => {
    try {
      localStorage.setItem(OPEN_GROUPS_KEY, JSON.stringify(openGroups));
    } catch {
      // sem storage: vale só até recarregar
    }
  }, [openGroups]);

  // Entrar numa tela abre a área dela
  useEffect(() => {
    if (!activeGroup) return;
    setOpenGroups((current) => (current.includes(activeGroup) ? current : [...current, activeGroup]));
  }, [activeGroup]);

  function toggleGroup(key) {
    setOpenGroups((current) => (current.includes(key) ? current.filter((entry) => entry !== key) : [...current, key]));
  }

  // Gaveta aberta no celular: foco no botão de fechar e Esc fecha
  useEffect(() => {
    if (!open) return undefined;

    closeRef.current?.focus();

    function handleKey(event) {
      if (event.key === "Escape") onClose?.();
    }

    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  async function handleSignOut() {
    try {
      await signOut();
      navigate("/admin/login", { replace: true });
    } catch (err) {
      console.error("Erro ao sair:", err);
      toast("Não foi possível sair. Tente de novo.");
    }
  }

  return (
    <>
      {/* Fundo escuro da gaveta no celular */}
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-inter-red text-white transition-[transform,width] duration-200 motion-reduce:transition-none lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          collapsed ? "lg:w-16" : "lg:w-64"
        } ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* Logo */}
        <div className={`flex items-center justify-between px-5 py-5 ${collapsed ? "lg:justify-center lg:px-0" : ""}`}>
          <img
            src={BRAND.logoWhite}
            alt={BRAND.logoAlt}
            width={120}
            height={49}
            className={`h-auto w-[120px] ${collapsed ? "lg:hidden" : ""}`}
          />

          <button
            type="button"
            onClick={toggleCollapsed}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
            title={collapsed ? "Expandir menu" : "Recolher menu"}
            className="hidden rounded-lg p-2 text-white/80 transition-colors hover:bg-inter-red-dark hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white lg:inline-flex"
          >
            {collapsed ? (
              <PanelLeftOpen size={19} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={19} aria-hidden="true" />
            )}
          </button>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-white hover:bg-inter-red-dark lg:hidden"
            aria-label="Fechar menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* Menu */}
        <nav aria-label="Painel" className={`flex-1 overflow-y-auto px-3 ${collapsed ? "lg:px-2" : ""}`}>
          <ul className="space-y-0.5">
            {MENU.map((entry) =>
              entry.items ? (
                <MenuGroup
                  key={entry.key}
                  group={entry}
                  pending={pending}
                  collapsed={collapsed}
                  open={openGroups.includes(entry.key)}
                  active={entry.key === activeGroup}
                  onToggle={() => toggleGroup(entry.key)}
                  onNavigate={onClose}
                />
              ) : (
                <li key={entry.key}>
                  <MenuLink item={entry} pending={pending} collapsed={collapsed} onClick={onClose} />
                </li>
              )
            )}
          </ul>
        </nav>

        {/* Usuário */}
        <div
          className={`flex items-center gap-3 border-t border-white/20 px-5 py-4 ${
            collapsed ? "lg:flex-col lg:gap-2 lg:px-0" : ""
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold text-inter-red">
            {USER.name[0]}
          </div>

          <div className={`min-w-0 flex-1 ${collapsed ? "lg:sr-only" : ""}`}>
            <p className="truncate text-sm font-semibold">{USER.name}</p>
            <p className="text-xs text-white/85">{USER.role}</p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-lg p-2 text-white/80 transition-colors hover:bg-inter-red-dark hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            aria-label="Sair"
            title="Sair"
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>
    </>
  );
}
