import React, { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { UIProvider } from "@/app/ui";

export function DashboardLayout() {
  const [search, setSearch] = useState("");

  // ✅ Sidebar mini tipo tu screenshot
  const [collapsed, setCollapsed] = useState(false);

  // ✅ Sidebar móvil (off-canvas)
  const [mobileOpen, setMobileOpen] = useState(false);

  // Cierra sidebar móvil cuando cambie el tamaño a desktop
  useEffect(() => {
    function onResize() {
      if (window.innerWidth >= 768) setMobileOpen(false);
    }
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <UIProvider>
      <div className="min-h-screen">
        {/* fondo */}
        <div className="pointer-events-none fixed inset-0 -z-10">
          <div className="absolute inset-0 app-dots" />
        </div>

        {/* contenedor principal */}
        <div className="mx-auto flex max-w-[1400px] gap-4 p-4">
          <Sidebar
            collapsed={collapsed}
            mobileOpen={mobileOpen}
            onCloseMobile={() => setMobileOpen(false)}
          />

          <main className="flex-1 space-y-4 min-w-0">
            <Topbar
              search={search}
              setSearch={setSearch}
              collapsed={collapsed}
              onToggleCollapsed={() => setCollapsed((v) => !v)}
              onOpenMobile={() => setMobileOpen(true)}
            />
            <Outlet context={{ search }} />
          </main>
        </div>
      </div>
    </UIProvider>
  );
}
