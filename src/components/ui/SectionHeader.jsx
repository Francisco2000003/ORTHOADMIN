import React from "react";

export function SectionHeader({ title, subtitle, right }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="min-w-0">
        {/* Antes estaba text-slate-100 (blanco). Cámbialo a negro */}
        <h1 className="text-xl md:text-2xl font-extrabold tracking-tight text-slate-900">
          {title}
        </h1>

        {/* Subtítulo más oscuro para que se lea en fondo claro */}
        {subtitle ? (
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        ) : null}
      </div>

      {/* ✅ Responsivo:
          - En mobile: ocupa todo el ancho y puede bajar abajo
          - En desktop: vuelve a auto y se alinea a la derecha */}
      {right ? (
        <div className="w-full sm:w-auto sm:shrink-0">
          {right}
        </div>
      ) : null}
    </div>
  );
}
