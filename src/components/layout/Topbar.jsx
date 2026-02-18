import React from "react";
import { MagnifyingGlassIcon, Bars3Icon, ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

export function Topbar({ search, setSearch, collapsed, onToggleCollapsed, onOpenMobile }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl glass p-3">
      {/* izquierda */}
      <div className="flex items-center gap-2 min-w-0">
        {/* ✅ móvil: botón hamburguesa */}
        <button
          type="button"
          onClick={onOpenMobile}
          className="md:hidden grid place-items-center rounded-xl border border-[color:var(--border)] bg-white/60 px-2 py-2"
          aria-label="Abrir menú"
        >
          <Bars3Icon className="h-5 w-5 text-[color:var(--text)]" />
        </button>

        {/* ✅ desktop: colapsar sidebar */}
        <button
          type="button"
          onClick={onToggleCollapsed}
          className="hidden md:grid place-items-center rounded-xl border border-[color:var(--border)] bg-white/60 px-2 py-2"
          aria-label="Colapsar menú"
          title={collapsed ? "Expandir menú" : "Colapsar menú"}
        >
          {collapsed ? (
            <ChevronRightIcon className="h-5 w-5 text-[color:var(--text)]" />
          ) : (
            <ChevronLeftIcon className="h-5 w-5 text-[color:var(--text)]" />
          )}
        </button>

        <div className="min-w-0">
          <div className="text-sm font-bold text-[color:var(--text)] truncate">Dashboard</div>
          <div className="text-xs text-[color:var(--muted2)] truncate">• Clínica</div>
        </div>
      </div>

      {/* derecha */}
      <div className="w-[320px] hidden md:block">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-[color:var(--muted2)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar en la pantalla..."
            className="pl-10 bg-white/70"
          />
        </div>
      </div>
    </div>
  );
}
