import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  CalendarDaysIcon,
  ChartBarSquareIcon,
  CubeIcon,
  UsersIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { cn } from "@/utils/cn";

import logo from "/logo.png";
import MiniCalendar from "@/pages/Agenda/MiniCalendar";
import { useUI } from "@/app/ui";

const items = [
  { to: "/agenda", label: "Agenda", icon: CalendarDaysIcon },
  { to: "/ingresos", label: "Ingresos", icon: ChartBarSquareIcon },
  { to: "/insumos", label: "Insumos", icon: CubeIcon },
  { to: "/pacientes", label: "Pacientes", icon: UsersIcon },
  { to: "/acondicionamiento", label: "Acondicionamiento", icon: UsersIcon },
  { to: "/terapia", label: "Terapia", icon: UsersIcon },
];

export function Sidebar({ collapsed, mobileOpen, onCloseMobile }) {
  const location = useLocation();
  const isAgenda = location.pathname.startsWith("/agenda");
  const { agendaAnchorDate, setAgendaAnchorDate } = useUI();

  // ✅ ancho sidebar según modo
  const widthClass = collapsed ? "w-[84px]" : "w-72";

  // Contenido interno reutilizable
  const Content = ({ isMobile = false }) => (
    <div className={cn("flex flex-col gap-4", isMobile ? "p-2" : "p-2")}>
      {/* header sidebar */}
      <div className="rounded-2xl glass p-4">
        <div className={cn("flex items-center gap-3", collapsed && !isMobile ? "justify-center" : "")}>
          <div className="h-12 w-12 rounded-2xl bg-white/70 border border-[color:var(--border)] grid place-items-center overflow-hidden">
            <img src={logo} alt="Ortho Clinic Córdoba" className="h-10 w-10 object-contain" />
          </div>

          {/* ✅ si está colapsado en desktop, oculto texto */}
          {!collapsed || isMobile ? (
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-[color:var(--text)] tracking-tight truncate">
                Ortho Clinic Córdoba
              </div>
              <div className="text-xs text-[color:var(--muted2)] truncate">Panel administrativo</div>
            </div>
          ) : null}

          {/* ✅ botón cerrar en móvil */}
          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="ml-auto grid place-items-center rounded-xl border border-[color:var(--border)] bg-white/60 p-2"
              aria-label="Cerrar"
            >
              <XMarkIcon className="h-5 w-5 text-[color:var(--text)]" />
            </button>
          ) : null}
        </div>
      </div>

      {/* menú */}
      <div className="rounded-2xl glass p-2">
        {items.map((it) => (
          <NavLink
            key={it.to}
            to={it.to}
            onClick={() => {
              // ✅ si es móvil, al navegar cerramos sidebar
              if (isMobile) onCloseMobile?.();
            }}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold transition",
                isActive
                  ? "bg-[color:var(--brand)]/15 text-[color:var(--text)] border border-[color:var(--brand)]/25"
                  : "text-[color:var(--text)] hover:bg-black/5",
                collapsed && !isMobile ? "justify-center px-2" : ""
              )
            }
            title={collapsed && !isMobile ? it.label : undefined}
          >
            <it.icon className="h-5 w-5 text-[color:var(--brand)]" />
            {!collapsed || isMobile ? it.label : null}
          </NavLink>
        ))}
      </div>

      {/* mini calendario solo en agenda */}
      {isAgenda && (!collapsed || isMobile) ? (
        <MiniCalendar value={agendaAnchorDate} onChange={setAgendaAnchorDate} />
      ) : null}
    </div>
  );

  return (
    <>
      {/* ✅ DESKTOP sidebar (sticky) */}
      <aside
        className={cn(
          "hidden md:flex md:flex-col md:gap-4 md:sticky md:top-4 md:self-start md:max-h-[calc(100vh-2rem)] overflow-y-auto transition-all",
          widthClass
        )}
      >
        <Content />
      </aside>

      {/* ✅ MOBILE off-canvas */}
      {mobileOpen ? (
        <div className="md:hidden fixed inset-0 z-50">
          {/* overlay */}
          <button
            type="button"
            className="absolute inset-0 bg-black/30"
            onClick={onCloseMobile}
            aria-label="Cerrar overlay"
          />

          {/* panel */}
          <div className="absolute left-0 top-0 h-full w-[86%] max-w-[320px] overflow-y-auto">
            <Content isMobile />
          </div>
        </div>
      ) : null}
    </>
  );
}
