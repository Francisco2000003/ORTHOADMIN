import React, { useMemo, useState } from "react";
import { Field, Input, Select } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import toast from "react-hot-toast";

export function SupplyForm({ initial, onCancel, onSubmit }) {
  const isEdit = !!initial;

  const unitPresets = useMemo(
    () => ["pzas", "cajas", "ml", "l", "mg", "g", "kg", "rollos", "pares", "sobres", "ampollas", "frascos", "otro"],
    []
  );

  const [form, setForm] = useState(() => ({
    nombre: initial?.nombre || "",
    categoria: initial?.categoria || "Insumo",
    proveedor: initial?.proveedor || "",
    unidad: initial?.unidad || "pzas",
    unidadCustom: "",
    cantidad: initial?.cantidad ?? 0,
    minimo: initial?.minimo ?? 0,
    costoUnitario: initial?.costoUnitario ?? 0,
    lote: initial?.lote || "",
    caducidad: initial?.caducidad || "", // YYYY-MM-DD
    notas: initial?.notas || "",
    movimientos: Array.isArray(initial?.movimientos) ? initial.movimientos : [],
  }));

  // Si inicial trae unidad no contemplada => "otro"
  React.useEffect(() => {
    if (!initial) return;
    const u = (initial.unidad || "").trim();
    if (!u) return;
    if (!unitPresets.includes(u)) {
      setForm((s) => ({ ...s, unidad: "otro", unidadCustom: u }));
    }
  }, [initial, unitPresets]);

  function change(k, v) {
    setForm((s) => ({ ...s, [k]: v }));
  }

  function num(n) {
    const x = Number(n);
    if (Number.isNaN(x)) return 0;
    return Math.max(0, x);
  }

  function adjustQty(delta) {
    setForm((s) => ({
      ...s,
      cantidad: Math.max(0, Number(s.cantidad || 0) + delta),
    }));
  }

  function submit(e) {
    e.preventDefault();

    const nombre = (form.nombre || "").trim();
    if (!nombre) return toast.error("Nombre requerido");

    const cantidad = num(form.cantidad);
    const minimo = num(form.minimo);
    const costoUnitario = num(form.costoUnitario);

    const unidad =
      form.unidad === "otro"
        ? (form.unidadCustom || "").trim()
        : (form.unidad || "").trim();

    if (!unidad) return toast.error("Unidad requerida");

    // Validación suave de caducidad si viene algo raro
    if (form.caducidad) {
      const d = new Date(form.caducidad);
      if (Number.isNaN(d.getTime())) return toast.error("Fecha de caducidad inválida");
    }

    const payload = {
      ...form,
      nombre,
      proveedor: (form.proveedor || "").trim(),
      unidad,
      cantidad,
      minimo,
      costoUnitario,
      lote: (form.lote || "").trim(),
      caducidad: form.caducidad || "",
      notas: (form.notas || "").trim(),
    };

    delete payload.unidadCustom;

    // si no hay movimientos y es nuevo, lo dejamos como []
    if (!Array.isArray(payload.movimientos)) payload.movimientos = [];

    onSubmit?.(payload);
    toast.success(isEdit ? "Cambios guardados" : "Insumo agregado");
    onCancel?.();
  }

  const qty = Number(form.cantidad || 0);
  const min = Number(form.minimo || 0);
  const low = qty <= min;

  const costo = Number(form.costoUnitario || 0);
  const valor = qty * costo;

  const exp = expirationStatus(form.caducidad);

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="md:col-span-2">
          <Field label="Nombre">
            <Input
              value={form.nombre}
              onChange={(e) => change("nombre", e.target.value)}
              placeholder="Ej. Guantes de látex"
            />
          </Field>
        </div>

        <Field label="Categoría">
          <Select value={form.categoria} onChange={(e) => change("categoria", e.target.value)}>
            <option>Insumo</option>
            <option>Medicamento</option>
          </Select>
        </Field>

        <Field label="Proveedor">
          <Input
            value={form.proveedor}
            onChange={(e) => change("proveedor", e.target.value)}
            placeholder="Ej. Farmacia X / Proveedor Y"
          />
        </Field>

        <Field label="Unidad">
          <Select value={form.unidad} onChange={(e) => change("unidad", e.target.value)}>
            {unitPresets.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </Select>
        </Field>

        {form.unidad === "otro" ? (
          <Field label="Especifica unidad">
            <Input
              value={form.unidadCustom}
              onChange={(e) => change("unidadCustom", e.target.value)}
              placeholder="Ej. sobres, ampollas, frascos..."
            />
          </Field>
        ) : null}

        <Field label="Cantidad">
          <div className="flex gap-2">
            <Button type="button" variant="soft" onClick={() => adjustQty(-1)}>
              -1
            </Button>
            <Input
              type="number"
              min={0}
              value={form.cantidad}
              onChange={(e) => change("cantidad", e.target.value)}
            />
            <Button type="button" variant="soft" onClick={() => adjustQty(+1)}>
              +1
            </Button>
          </div>
        </Field>

        <Field label="Stock mínimo">
          <Input
            type="number"
            min={0}
            value={form.minimo}
            onChange={(e) => change("minimo", e.target.value)}
          />
        </Field>

        <Field label="Costo unitario">
          <Input
            type="number"
            min={0}
            step="0.01"
            value={form.costoUnitario}
            onChange={(e) => change("costoUnitario", e.target.value)}
            placeholder="0.00"
          />
        </Field>

        <Field label="Lote (opcional)">
          <Input
            value={form.lote}
            onChange={(e) => change("lote", e.target.value)}
            placeholder="Ej. L-2026-02"
          />
        </Field>

        <Field label="Caducidad (si aplica)">
          <Input
            type="date"
            value={form.caducidad || ""}
            onChange={(e) => change("caducidad", e.target.value)}
          />
        </Field>

        <div className="md:col-span-2">
          <Field label="Notas (opcional)">
            <textarea
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300"
              value={form.notas}
              onChange={(e) => change("notas", e.target.value)}
              rows={3}
              placeholder="Ej. Uso específico, recomendaciones, observaciones..."
            />
          </Field>
        </div>

        {/* Preview pro */}
        <div className="md:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-slate-900">Resumen</div>

              <div className="flex items-center gap-2">
                <span
                  className={[
                    "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold border",
                    low
                      ? "bg-amber-100 text-amber-900 border-amber-200"
                      : "bg-emerald-100 text-emerald-900 border-emerald-200",
                  ].join(" ")}
                >
                  {low ? "Bajo stock" : "OK"}
                </span>

                <span
                  className={[
                    "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold border",
                    exp === "EXPIRED"
                      ? "bg-rose-100 text-rose-900 border-rose-200"
                      : exp === "SOON"
                      ? "bg-amber-100 text-amber-900 border-amber-200"
                      : exp === "OK"
                      ? "bg-emerald-100 text-emerald-900 border-emerald-200"
                      : "bg-slate-100 text-slate-700 border-slate-200",
                  ].join(" ")}
                >
                  {exp === "EXPIRED"
                    ? "Caducado"
                    : exp === "SOON"
                    ? "Por vencer"
                    : exp === "OK"
                    ? "Caducidad OK"
                    : "Sin caducidad"}
                </span>
              </div>
            </div>

            <div className="mt-2 text-sm text-slate-700">
              Cantidad: <span className="font-semibold">{qty}</span> {form.unidad === "otro" ? (form.unidadCustom || "—") : form.unidad} •
              Mínimo: <span className="font-semibold">{min}</span>
            </div>

            <div className="mt-1 text-sm text-slate-700">
              Costo/u: <span className="font-semibold">${fmtMoney(costo)}</span> • Valor:{" "}
              <span className="font-semibold">${fmtMoney(valor)}</span>
            </div>

            {form.caducidad ? (
              <div className="mt-1 text-xs text-slate-600">
                Caducidad: <span className="font-semibold">{form.caducidad}</span>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit">{isEdit ? "Guardar cambios" : "Agregar"}</Button>
      </div>
    </form>
  );
}

/* ---------- utils ---------- */

function fmtMoney(n) {
  const x = Number(n || 0);
  return x.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function expirationStatus(caducidad) {
  // NONE | OK | SOON | EXPIRED
  const DIAS = 30;
  if (!caducidad) return "NONE";
  const d = new Date(caducidad);
  if (Number.isNaN(d.getTime())) return "NONE";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const exp = new Date(d);
  exp.setHours(0, 0, 0, 0);

  if (exp < today) return "EXPIRED";

  const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
  if (diffDays <= DIAS) return "SOON";
  return "OK";
}
