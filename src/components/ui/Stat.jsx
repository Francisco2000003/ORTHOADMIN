import React from "react";
import { cn } from "@/utils/cn";

export function Stat({ title, value, hint, className }) {
  return (
    <div className={cn("rounded-2xl border border-slate-200 bg-white p-4 shadow-sm", className)}>
      <div className="text-xs text-slate-600">{title}</div>

      {/* AQUÍ EL CAMBIO CLAVE */}
      <div className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
        {value}
      </div>

      {hint && <div className="mt-1 text-xs text-slate-600">{hint}</div>}
    </div>
  );
}
