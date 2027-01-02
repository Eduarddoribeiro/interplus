import { Suspense, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { menuAlert } from "./menu";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import usePendingCounts from "./usePendingCounts";

import NewContactModal from "../components/contacts/NewContactModal";
import Toaster from "../components/common/Toaster";
import DemoBanner from "../../demo/DemoBanner";
import { isDemo } from "../../lib/supabase";

export default function Layout() {
  const [newContactOpen, setNewContactOpen] =
    useState(false);

  // Conversas ocupa a tela inteira e rola por dentro, como o WhatsApp
  const fullScreen = useLocation().pathname === "/admin/conversas";

  // Gaveta do menu no celular
  const [menuOpen, setMenuOpen] =
    useState(false);

  // Muda a cada contato criado, para as páginas recarregarem
  const [contactsVersion, setContactsVersion] =
    useState(0);

  // Contadores do menu (pendências da Visão geral)
  const pending = usePendingCounts(contactsVersion);

  return (
    <div className="flex min-h-screen">
      <Sidebar
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        pending={pending}
      />

      <div className={`min-w-0 flex-1 bg-canvas text-ink ${fullScreen ? "flex h-dvh flex-col" : ""}`}>
        {isDemo && <DemoBanner />}

        <Topbar onOpenMenu={() => setMenuOpen(true)} alert={menuAlert(pending)} />

        <main className={fullScreen ? "min-h-0 flex-1" : "mx-auto max-w-[1400px] p-4 sm:p-6 lg:px-10 lg:py-8"}>
          {/* O menu continua na tela enquanto a página é baixada */}
          <Suspense fallback={null}>
            <Outlet
              context={{
                openNewContact: () => setNewContactOpen(true),
                contactsVersion,
                pending,
              }}
            />
          </Suspense>
        </main>
      </div>

      <NewContactModal
        open={newContactOpen}
        onClose={() =>
          setNewContactOpen(false)
        }
        onCreated={() =>
          setContactsVersion((current) => current + 1)
        }
      />

      <Toaster />
    </div>
  );
}
