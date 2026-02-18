import React, { useMemo, useState } from "react";
import { useApp } from "@/app/store";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { Table } from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
import toast from "react-hot-toast";
import { SupplyForm } from "./SupplyForm";

/**
 * supply = {
 *  id, nombre, categoria, cantidad, minimo, unidad,
 *  proveedor, costoUnitario, lote, caducidad, notas,
 *  movimientos: [{ id, fechaISO, tipo, cantidad, motivo, before, after }]
 * }
 */

const DIAS_ALERTA_CADUCIDAD = 30;

export function InsumosPage() {
  const { state, dispatch } = useApp();

  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);

  // Kardex modal
  const [kardexOpen, setKardexOpen] = useState(false);
  const [kardexItem, setKardexItem] = useState(null);

  // filtros
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("ALL"); // ALL | LOW | OK
  const [cat, setCat] = useState("ALL"); // ALL | Insumo | Medicamento
  const [supplier, setSupplier] = useState("ALL"); // ALL | proveedor
  const [exp, setExp] = useState("ALL"); // ALL | EXP_SOON | EXPIRED | NO_DATE

  const supplies = state.supplies || [];

  const categories = useMemo(() => {
    const set = new Set(supplies.map((s) => (s.categoria || "Insumo").trim()));
    return ["ALL", ...Array.from(set)];
  }, [supplies]);

  const suppliers = useMemo(() => {
    const set = new Set(
      supplies.map((s) => (s.proveedor || "").trim()).filter(Boolean)
    );
    return ["ALL", ...Array.from(set)];
  }, [supplies]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    let rows = supplies;

    if (cat !== "ALL") rows = rows.filter((s) => (s.categoria || "Insumo") === cat);
    if (supplier !== "ALL") rows = rows.filter((s) => (s.proveedor || "") === supplier);

    if (status !== "ALL") {
      rows = rows.filter((s) => {
        const qty = Number(s.cantidad || 0);
        const min = Number(s.minimo || 0);
        const low = qty <= min;
        return status === "LOW" ? low : !low;
      });
    }

    if (exp !== "ALL") {
      rows = rows.filter((s) => {
        const st = expirationStatus(s.caducidad);
        if (exp === "EXPIRED") return st === "EXPIRED";
        if (exp === "EXP_SOON") return st === "SOON";
        if (exp === "NO_DATE") return st === "NONE";
        return true;
      });
    }

    if (!t) return rows;

    return rows.filter((s) => {
      const hay = `${s.nombre || ""} ${s.categoria || ""} ${s.unidad || ""} ${s.proveedor || ""} ${s.lote || ""}`.toLowerCase();
      return hay.includes(t);
    });
  }, [supplies, q, status, cat, supplier, exp]);

  const stats = useMemo(() => {
    const total = supplies.length;
    const lowCount = supplies.filter((s) => Number(s.cantidad || 0) <= Number(s.minimo || 0)).length;
    const meds = supplies.filter((s) => (s.categoria || "").toLowerCase() === "medicamento").length;

    const expired = supplies.filter((s) => expirationStatus(s.caducidad) === "EXPIRED").length;
    const soon = supplies.filter((s) => expirationStatus(s.caducidad) === "SOON").length;

    const valorTotal = supplies.reduce((acc, s) => {
      const qty = Number(s.cantidad || 0);
      const c = Number(s.costoUnitario || 0);
      return acc + qty * c;
    }, 0);

    return { total, lowCount, meds, expired, soon, valorTotal };
  }, [supplies]);

  function patchSupply(id, patch) {
    dispatch({ type: "supply/update", payload: { id, patch } });
  }

  function removeSupply(r) {
    const ok = window.confirm(`¿Eliminar "${r.nombre}"? Esta acción no se puede deshacer.`);
    if (!ok) return;
    dispatch({ type: "supply/delete", payload: r.id });
    toast.success("Eliminado");
  }

  function inc(r, delta) {
    const next = Math.max(0, Number(r.cantidad || 0) + delta);
    patchSupply(r.id, { cantidad: next });
    toast.success(delta > 0 ? "Stock aumentado" : "Stock reducido");
  }

  function openKardex(r) {
    setKardexItem(r);
    setKardexOpen(true);
  }

  function addMovement({ tipo, cantidad, motivo }) {
    if (!kardexItem) return;

    const qty = Math.max(0, Number(cantidad || 0));
    if (!qty) return toast.error("Cantidad inválida");

    const before = Number(kardexItem.cantidad || 0);

    let after = before;
    if (tipo === "ENTRADA") after = before + qty;
    if (tipo === "SALIDA") after = Math.max(0, before - qty);
    if (tipo === "AJUSTE") after = qty;

    const mov = {
      id: uid(),
      fechaISO: new Date().toISOString(),
      tipo,
      cantidad: qty,
      motivo: (motivo || "").trim(),
      before,
      after,
    };

    const movimientos = Array.isArray(kardexItem.movimientos) ? kardexItem.movimientos : [];
    const nextMovs = [mov, ...movimientos];

    patchSupply(kardexItem.id, { cantidad: after, movimientos: nextMovs });

    setKardexItem({ ...kardexItem, cantidad: after, movimientos: nextMovs });

    toast.success("Movimiento registrado");
  }

  function printPDF() {
    const html = buildPrintableHTML(supplies);
    const w = window.open("", "_blank");
    if (!w) return toast.error("Tu navegador bloqueó la ventana emergente.");

    w.document.open();
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();
  }

  const columns = [
    {
      key: "nombre",
      header: "Insumo",
      render: (r) => (
        <div className="min-w-0">
          <div className="font-semibold text-[color:var(--text)] truncate">{r.nombre}</div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Badge tone="neutral">{r.categoria || "Insumo"}</Badge>
            {r.proveedor ? <Badge tone="info">{r.proveedor}</Badge> : null}
            {r.lote ? <Badge tone="neutral">Lote: {r.lote}</Badge> : null}
          </div>
          {r.notas ? (
            <div className="mt-1 text-xs text-[color:var(--muted2)] truncate">{r.notas}</div>
          ) : null}
        </div>
      ),
    },
    {
      key: "cad",
      header: "Caducidad",
      render: (r) => {
        const st = expirationStatus(r.caducidad);
        const label =
          st === "EXPIRED" ? "Caducado" : st === "SOON" ? "Por vencer" : st === "OK" ? "OK" : "—";
        const tone =
          st === "EXPIRED" ? "bad" : st === "SOON" ? "warn" : st === "OK" ? "ok" : "neutral";
        return (
          <div className="min-w-[150px]">
            <div className="text-sm text-[color:var(--text)]">{r.caducidad || "—"}</div>
            <div className="mt-2">
              <Badge tone={tone}>{label}</Badge>
            </div>
          </div>
        );
      },
    },
    {
      key: "stock",
      header: "Stock",
      render: (r) => {
        const qty = Number(r.cantidad || 0);
        const min = Number(r.minimo || 0);
        const low = qty <= min;

        const denom = Math.max(1, min);
        const pct = Math.min(100, Math.round((qty / denom) * 100));

        return (
          <div className="min-w-[240px]">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold text-[color:var(--text)]">
                {qty} <span className="text-[color:var(--muted2)]">{r.unidad || ""}</span>
              </div>
              <div className="text-xs text-[color:var(--muted2)]">
                Mín: <span className="font-semibold text-[color:var(--text)]">{min}</span>
              </div>
            </div>

            <div className="mt-2 h-2 rounded-full bg-black/5 overflow-hidden border border-[color:var(--border2)]">
              <div
                className={["h-full", low ? "bg-amber-400/70" : "bg-emerald-400/70"].join(" ")}
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between">
              <Badge tone={low ? "warn" : "ok"}>{low ? "Bajo" : "OK"}</Badge>
              <span className="text-xs text-[color:var(--muted2)]">
                Movs: <span className="font-semibold text-[color:var(--text)]">{(r.movimientos || []).length}</span>
              </span>
            </div>
          </div>
        );
      },
    },
    {
      key: "valor",
      header: "Costo / Valor",
      render: (r) => {
        const c = Number(r.costoUnitario || 0);
        const qty = Number(r.cantidad || 0);
        const v = qty * c;
        return (
          <div className="min-w-[160px]">
            <div className="text-sm text-[color:var(--text)]">
              ${fmtMoney(c)} <span className="text-[color:var(--muted2)]">/u</span>
            </div>
            <div className="mt-1 text-sm font-semibold text-[color:var(--text)]">${fmtMoney(v)}</div>
          </div>
        );
      },
    },
    {
      key: "quick",
      header: "Acciones rápidas",
      render: (r) => (
        <div className="flex justify-end flex-wrap gap-2 min-w-[240px]">
          <Button variant="soft" onClick={() => inc(r, -1)} title="Restar 1">-1</Button>
          <Button variant="soft" onClick={() => inc(r, +1)} title="Sumar 1">+1</Button>
          <Button variant="soft" onClick={() => openKardex(r)} title="Kardex / movimientos">Kardex</Button>
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      render: (r) => (
        <div className="flex justify-end gap-2">
          <Button variant="soft" onClick={() => setEdit(r)}>Editar</Button>
          <Button variant="danger" onClick={() => removeSupply(r)}>Eliminar</Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Control de insumos"
        subtitle="Inventario profesional: stock mínimo, caducidad, proveedores y kardex."
        right={
          // ✅ SUPER RESPONSIVO: en mobile stack, en desktop row
          <div className="w-full flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
            {/* Desktop search */}
            <input
              className="hidden lg:block w-[320px] rounded-xl border border-[color:var(--border)] bg-white/70 px-3 py-2 text-sm text-[color:var(--text)] placeholder:text-[color:var(--muted2)] outline-none focus:ring-2 focus:ring-[color:var(--brand)]/30"
              placeholder="Buscar (nombre, proveedor, lote...)"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex gap-2">
              <Button variant="soft" onClick={printPDF} className="w-full sm:w-auto">
                Imprimir / PDF
              </Button>
              <Button onClick={() => setOpen(true)} className="w-full sm:w-auto">
                Agregar insumo
              </Button>
            </div>
          </div>
        }
      />

      {/* Mobile/Tablet search (debajo del header) */}
      <Card className="p-4 lg:hidden">
        <input
          className="w-full rounded-xl border border-[color:var(--border)] bg-white/70 px-3 py-2 text-sm text-[color:var(--text)] placeholder:text-[color:var(--muted2)] outline-none focus:ring-2 focus:ring-[color:var(--brand)]/30"
          placeholder="Buscar (nombre, proveedor, lote...)"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </Card>

      {/* KPIs responsivos */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <Kpi title="Total" value={stats.total} />
        <Kpi title="Bajo stock" value={stats.lowCount} tone={stats.lowCount > 0 ? "warn" : "ok"} />
        <Kpi title="Caducados" value={stats.expired} tone={stats.expired > 0 ? "bad" : "ok"} />
        <Kpi title={`Por vencer (${DIAS_ALERTA_CADUCIDAD}d)`} value={stats.soon} tone={stats.soon > 0 ? "warn" : "ok"} />
        <Kpi title="Medicamentos" value={stats.meds} />
        <Kpi title="Valor inventario" value={`$${fmtMoney(stats.valorTotal)}`} />
      </div>

      {/* Filtros pro (responsivo) */}
      <Card className="p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <Pill active={status === "ALL"} onClick={() => setStatus("ALL")} label="Todos" />
            <Pill active={status === "LOW"} onClick={() => setStatus("LOW")} label="Bajo stock" />
            <Pill active={status === "OK"} onClick={() => setStatus("OK")} label="OK" />

            <div className="mx-2 h-8 w-px bg-[color:var(--border2)] hidden lg:block" />

            <Pill active={exp === "ALL"} onClick={() => setExp("ALL")} label="Caducidad: Todas" />
            <Pill active={exp === "EXP_SOON"} onClick={() => setExp("EXP_SOON")} label="Por vencer" />
            <Pill active={exp === "EXPIRED"} onClick={() => setExp("EXPIRED")} label="Caducados" />
            <Pill active={exp === "NO_DATE"} onClick={() => setExp("NO_DATE")} label="Sin fecha" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <select
              className="w-full rounded-xl border border-[color:var(--border)] bg-white/70 px-3 py-2 text-sm text-[color:var(--text)] outline-none focus:ring-2 focus:ring-[color:var(--brand)]/30"
              value={cat}
              onChange={(e) => setCat(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === "ALL" ? "Todas las categorías" : c}
                </option>
              ))}
            </select>

            <select
              className="w-full rounded-xl border border-[color:var(--border)] bg-white/70 px-3 py-2 text-sm text-[color:var(--text)] outline-none focus:ring-2 focus:ring-[color:var(--brand)]/30"
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
            >
              {suppliers.map((p) => (
                <option key={p} value={p}>
                  {p === "ALL" ? "Todos los proveedores" : p}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <Table
          columns={columns}
          rows={filtered.map((x) => ({ ...x, _rowKey: x.id }))}
          emptyText="No hay insumos registrados."
        />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Agregar insumo">
        <SupplyForm
          onCancel={() => setOpen(false)}
          onSubmit={(payload) => dispatch({ type: "supply/add", payload })}
        />
      </Modal>

      <Modal open={!!edit} onClose={() => setEdit(null)} title="Editar insumo">
        {edit ? (
          <SupplyForm
            initial={edit}
            onCancel={() => setEdit(null)}
            onSubmit={(payload) =>
              dispatch({ type: "supply/update", payload: { id: edit.id, patch: payload } })
            }
          />
        ) : null}
      </Modal>

      <Modal
        open={kardexOpen}
        onClose={() => {
          setKardexOpen(false);
          setKardexItem(null);
        }}
        title="Kardex del insumo"
      >
        {kardexItem ? (
          <KardexPanel
            item={kardexItem}
            onSubmitMovement={addMovement}
            onClose={() => {
              setKardexOpen(false);
              setKardexItem(null);
            }}
          />
        ) : null}
      </Modal>
    </div>
  );
}

/* ---------------- UI helpers ---------------- */

function Kpi({ title, value, tone }) {
  const badgeTone = tone || "neutral";
  return (
    <Card className="p-4">
      <div className="text-xs text-[color:var(--muted2)]">{title}</div>
      <div className="mt-1 flex items-center justify-between gap-2">
        <div className="text-2xl font-extrabold text-[color:var(--text)]">{value}</div>
        <Badge tone={badgeTone}>{title}</Badge>
      </div>
    </Card>
  );
}

function Pill({ active, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "rounded-full px-3 py-1 text-sm border transition",
        active
          ? "bg-slate-900 text-white border-slate-900"
          : "bg-white text-slate-700 border-slate-200 hover:border-slate-300",
      ].join(" ")}
    >
      {label}
    </button>
  );
}

/* ---------------- Kardex ---------------- */

function KardexPanel({ item, onSubmitMovement, onClose }) {
  const [tipo, setTipo] = useState("ENTRADA");
  const [cantidad, setCantidad] = useState("");
  const [motivo, setMotivo] = useState("");

  const movimientos = useMemo(() => {
    const m = Array.isArray(item.movimientos) ? item.movimientos : [];
    return [...m].sort((a, b) => new Date(b.fechaISO) - new Date(a.fechaISO));
  }, [item.movimientos]);

  const qty = Number(item.cantidad || 0);
  const min = Number(item.minimo || 0);
  const low = qty <= min;

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <div className="text-lg font-extrabold text-[color:var(--text)] truncate">{item.nombre}</div>
            <div className="text-sm text-[color:var(--muted2)]">
              {item.categoria || "Insumo"} • {item.proveedor || "Sin proveedor"} • {item.unidad || "—"}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Badge tone={low ? "warn" : "ok"}>{low ? "Bajo stock" : "OK"}</Badge>
            {item.caducidad ? (
              <Badge tone={expirationStatus(item.caducidad) === "EXPIRED" ? "bad" : "neutral"}>
                {item.caducidad}
              </Badge>
            ) : null}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <Box label="Cantidad actual" value={`${qty} ${item.unidad || ""}`} />
          <Box label="Stock mínimo" value={`${min}`} />
          <Box label="Valor actual" value={`$${fmtMoney(qty * Number(item.costoUnitario || 0))}`} />
        </div>
      </Card>

      <Card className="p-4">
        <div className="text-sm font-extrabold text-[color:var(--text)]">Registrar movimiento</div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="block">
            <div className="text-xs font-semibold text-[color:var(--muted)]">Tipo</div>
            <select
              className="mt-1 w-full rounded-2xl border border-[color:var(--border)] bg-white/70 px-3 py-2 text-sm text-[color:var(--text)] outline-none focus:ring-2 focus:ring-[color:var(--brand)]/30"
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
            >
              <option value="ENTRADA">Entrada (compra/reposición)</option>
              <option value="SALIDA">Salida (uso/consumo)</option>
              <option value="AJUSTE">Ajuste (set absoluto)</option>
            </select>
          </label>

          <label className="block">
            <div className="text-xs font-semibold text-[color:var(--muted)]">
              {tipo === "AJUSTE" ? "Nueva cantidad" : "Cantidad"}
            </div>
            <input
              type="number"
              min="0"
              className="mt-1 w-full rounded-2xl border border-[color:var(--border)] bg-white/70 px-3 py-2 text-sm text-[color:var(--text)] outline-none focus:ring-2 focus:ring-[color:var(--brand)]/30"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              placeholder="0"
            />
          </label>

          <label className="block">
            <div className="text-xs font-semibold text-[color:var(--muted)]">Motivo (opcional)</div>
            <input
              className="mt-1 w-full rounded-2xl border border-[color:var(--border)] bg-white/70 px-3 py-2 text-sm text-[color:var(--text)] outline-none focus:ring-2 focus:ring-[color:var(--brand)]/30"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ej. Compra, consumo consulta, ajuste inventario..."
            />
          </label>
        </div>

        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="soft" onClick={onClose} className="w-full sm:w-auto">
            Cerrar
          </Button>
          <Button
            onClick={() => {
              onSubmitMovement({ tipo, cantidad: Number(cantidad), motivo });
              setCantidad("");
              setMotivo("");
            }}
            className="w-full sm:w-auto"
          >
            Guardar movimiento
          </Button>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-end justify-between gap-2">
          <div>
            <div className="text-sm font-extrabold text-[color:var(--text)]">Historial (Kardex)</div>
            <div className="text-xs text-[color:var(--muted2)]">Entradas, salidas y ajustes con fecha.</div>
          </div>
          <Badge tone="neutral">{movimientos.length} movimientos</Badge>
        </div>

        <div className="mt-3 overflow-x-auto rounded-2xl border border-[color:var(--border)] bg-white/60">
          <table className="min-w-[780px] w-full text-left text-sm">
            <thead className="bg-black/5 text-[color:var(--muted)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Fecha</th>
                <th className="px-4 py-3 font-semibold">Tipo</th>
                <th className="px-4 py-3 font-semibold">Cantidad</th>
                <th className="px-4 py-3 font-semibold">Antes</th>
                <th className="px-4 py-3 font-semibold">Después</th>
                <th className="px-4 py-3 font-semibold">Motivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--border2)]">
              {movimientos.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-[color:var(--muted2)]" colSpan={6}>
                    Sin movimientos todavía.
                  </td>
                </tr>
              ) : (
                movimientos.map((m) => (
                  <tr key={m.id} className="hover:bg-black/5">
                    <td className="px-4 py-3 text-[color:var(--text)]">
                      {new Date(m.fechaISO).toLocaleString("es-MX")}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={m.tipo === "SALIDA" ? "warn" : m.tipo === "AJUSTE" ? "info" : "ok"}>
                        {m.tipo}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-[color:var(--text)]">{m.cantidad}</td>
                    <td className="px-4 py-3 text-[color:var(--text)]">{m.before}</td>
                    <td className="px-4 py-3 text-[color:var(--text)]">{m.after}</td>
                    <td className="px-4 py-3 text-[color:var(--text)]">{m.motivo || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Box({ label, value }) {
  return (
    <div className="rounded-2xl border border-[color:var(--border2)] bg-white/60 p-3">
      <div className="text-xs font-semibold text-[color:var(--muted)]">{label}</div>
      <div className="mt-1 font-semibold text-[color:var(--text)] break-words">{value}</div>
    </div>
  );
}

/* ---------------- Utils ---------------- */

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function fmtMoney(n) {
  const x = Number(n || 0);
  return x.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function expirationStatus(caducidad) {
  if (!caducidad) return "NONE";
  const d = new Date(caducidad);
  if (Number.isNaN(d.getTime())) return "NONE";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const exp = new Date(d);
  exp.setHours(0, 0, 0, 0);

  if (exp < today) return "EXPIRED";

  const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
  if (diffDays <= DIAS_ALERTA_CADUCIDAD) return "SOON";
  return "OK";
}

function buildPrintableHTML(supplies) {
  const rows = supplies
    .map((s) => {
      const qty = Number(s.cantidad || 0);
      const min = Number(s.minimo || 0);
      const c = Number(s.costoUnitario || 0);
      const v = qty * c;
      const st = expirationStatus(s.caducidad);
      const cad = s.caducidad || "—";
      const cadLabel =
        st === "EXPIRED" ? "CADUCADO" : st === "SOON" ? "POR VENCER" : st === "OK" ? "OK" : "—";

      return `
        <tr>
          <td>${safeHtml(s.nombre)}</td>
          <td>${safeHtml(s.categoria || "")}</td>
          <td>${safeHtml(s.proveedor || "")}</td>
          <td>${safeHtml(s.lote || "")}</td>
          <td>${cad} (${cadLabel})</td>
          <td style="text-align:right;">${qty}</td>
          <td style="text-align:right;">${min}</td>
          <td>${safeHtml(s.unidad || "")}</td>
          <td style="text-align:right;">$${fmtMoney(c)}</td>
          <td style="text-align:right;">$${fmtMoney(v)}</td>
        </tr>
      `;
    })
    .join("");

  return `
  <html>
    <head>
      <title>Inventario de insumos</title>
      <meta charset="utf-8" />
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; }
        h1 { margin: 0 0 8px; }
        .muted { color: #555; margin: 0 0 16px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th, td { border: 1px solid #ddd; padding: 8px; vertical-align: top; }
        th { background: #f3f3f3; text-align: left; }
      </style>
    </head>
    <body>
      <h1>Inventario de insumos</h1>
      <p class="muted">Generado: ${new Date().toLocaleString("es-MX")}</p>
      <table>
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Categoría</th>
            <th>Proveedor</th>
            <th>Lote</th>
            <th>Caducidad</th>
            <th>Cantidad</th>
            <th>Mínimo</th>
            <th>Unidad</th>
            <th>Costo/u</th>
            <th>Valor</th>
          </tr>
        </thead>
        <tbody>
          ${rows || `<tr><td colspan="10">Sin insumos</td></tr>`}
        </tbody>
      </table>
    </body>
  </html>
  `;
}

function safeHtml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
