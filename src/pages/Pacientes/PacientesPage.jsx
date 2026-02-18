import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/app/store";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { Table } from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
import toast from "react-hot-toast";
import { PatientForm } from "./PatientForm";

export function PacientesPage() {
  const { state, dispatch } = useApp();
  const nav = useNavigate();

  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [q, setQ] = useState("");

  // filtros pro
  const [filter, setFilter] = useState("ALL"); // ALL | NO_PHONE | NO_EMAIL | SEX_F | SEX_M

  const stats = useMemo(() => {
    const total = state.patients.length;
    const noPhone = state.patients.filter((p) => !String(p.telefono || "").trim()).length;
    const noEmail = state.patients.filter((p) => !String(p.email || "").trim()).length;
    return { total, noPhone, noEmail };
  }, [state.patients]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();

    let list = state.patients;

    // aplica chips
    if (filter === "NO_PHONE") list = list.filter((p) => !String(p.telefono || "").trim());
    if (filter === "NO_EMAIL") list = list.filter((p) => !String(p.email || "").trim());
    if (filter === "SEX_F") list = list.filter((p) => (p.sexo || "").toUpperCase() === "F");
    if (filter === "SEX_M") list = list.filter((p) => (p.sexo || "").toUpperCase() === "M");

    // search
    if (!t) return list;

    return list.filter((p) =>
      (
        (p.nombre || "") +
        " " +
        (p.telefono || "") +
        " " +
        (p.email || "") +
        " " +
        (p.ocupacion || "") +
        " " +
        (p.direccion || "")
      )
        .toLowerCase()
        .includes(t)
    );
  }, [state.patients, q, filter]);

  function initials(name = "") {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "P";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function safe(v, fallback = "—") {
    const s = String(v ?? "").trim();
    return s ? s : fallback;
  }

  function removePatient(id) {
    const ok = window.confirm("¿Seguro que deseas eliminar este paciente? Esta acción no se puede deshacer.");
    if (!ok) return;
    dispatch({ type: "patient/delete", payload: id });
    toast.success("Paciente eliminado");
  }

  // columnas desktop
  const columns = [
    {
      key: "nombre",
      header: "Paciente",
      render: (r) => (
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-2xl border border-[color:var(--border)] bg-white/70 grid place-items-center font-extrabold text-[color:var(--text)]">
            {initials(r.nombre)}
          </div>

          <div className="min-w-0">
            <div className="font-extrabold text-[color:var(--text)] truncate">{safe(r.nombre)}</div>
            <div className="text-xs text-[color:var(--muted2)] truncate">
              {safe(r.telefono, "Sin teléfono")} • {safe(r.email, "Sin email")}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "sexo",
      header: "Sexo",
      render: (r) => <Badge tone="neutral">{r.sexo || "—"}</Badge>,
    },
    {
      key: "nacimiento",
      header: "Nacimiento",
      render: (r) => <span className="text-[color:var(--text)]">{r.nacimiento || "—"}</span>,
    },
    {
      key: "status",
      header: "Estado",
      render: (r) => {
        const missing = (!String(r.telefono || "").trim() ? 1 : 0) + (!String(r.email || "").trim() ? 1 : 0);
        if (missing >= 2) return <Badge tone="warn">Incompleto</Badge>;
        if (missing === 1) return <Badge tone="info">Por completar</Badge>;
        return <Badge tone="ok">OK</Badge>;
      },
    },
    {
      key: "actions",
      header: "",
      render: (r) => (
        <div className="flex justify-end gap-2">
          <Button variant="soft" onClick={(e) => { e.stopPropagation(); nav(`/pacientes/${r.id}`); }}>
            Abrir
          </Button>

          <Button variant="soft" onClick={(e) => { e.stopPropagation(); setEdit(r); }}>
            Editar
          </Button>

          <Button
            variant="danger"
            onClick={(e) => { e.stopPropagation(); removePatient(r.id); }}
          >
            Eliminar
          </Button>
        </div>
      ),
    },
  ];

  // cards mobile (pro)
  function renderMobileRow(r) {
    return (
      <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-11 w-11 rounded-2xl border border-[color:var(--border)] bg-white/70 grid place-items-center font-extrabold text-[color:var(--text)]">
              {initials(r.nombre)}
            </div>

            <div className="min-w-0">
              <div className="font-extrabold text-[color:var(--text)] truncate">{safe(r.nombre)}</div>
              <div className="text-xs text-[color:var(--muted2)] truncate">
                {safe(r.telefono, "Sin teléfono")} • {safe(r.email, "Sin email")}
              </div>
            </div>
          </div>

          <Badge tone="neutral">ID: {String(r.id).slice(0, 6)}…</Badge>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone="neutral">Sexo: {r.sexo || "—"}</Badge>
          <Badge tone="neutral">Nac: {r.nacimiento || "—"}</Badge>

          {(!String(r.telefono || "").trim() || !String(r.email || "").trim()) ? (
            <Badge tone="warn">Datos incompletos</Badge>
          ) : (
            <Badge tone="ok">OK</Badge>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Button
            variant="soft"
            onClick={() => nav(`/pacientes/${r.id}`)}
            className="w-full"
          >
            Abrir expediente
          </Button>

          <Button
            variant="soft"
            onClick={() => setEdit(r)}
            className="w-full"
          >
            Editar
          </Button>

          <Button
            variant="danger"
            onClick={() => removePatient(r.id)}
            className="w-full"
          >
            Eliminar
          </Button>
        </div>
      </Card>
    );
  }

  // chips UI
  function Chip({ id, label, count }) {
    const active = filter === id;
    return (
      <button
        type="button"
        onClick={() => setFilter(id)}
        className={[
          "rounded-full px-3 py-1.5 text-sm border transition",
          active
            ? "bg-slate-900 text-white border-slate-900"
            : "bg-white/70 text-slate-700 border-slate-200 hover:border-slate-300",
        ].join(" ")}
      >
        {label}
        {typeof count === "number" ? (
          <span className={["ml-2 text-xs font-bold", active ? "text-white/90" : "text-slate-500"].join(" ")}>
            {count}
          </span>
        ) : null}
      </button>
    );
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Pacientes"
        subtitle="Gestión de pacientes + acceso a expediente clínico."
        right={
          <div className="w-full flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
            <input
              className="w-full sm:w-[320px] rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300"
              placeholder="Buscar paciente..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <Button onClick={() => setOpen(true)} className="w-full sm:w-auto">
              Registrar paciente
            </Button>
          </div>
        }
      />

      {/* KPIs pro */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="p-4">
          <div className="text-xs text-[color:var(--muted2)]">Total</div>
          <div className="mt-1 text-2xl font-extrabold text-[color:var(--text)]">{stats.total}</div>
        </Card>

        <Card className="p-4">
          <div className="text-xs text-[color:var(--muted2)]">Sin teléfono</div>
          <div className="mt-1 flex items-center justify-between">
            <div className="text-2xl font-extrabold text-[color:var(--text)]">{stats.noPhone}</div>
            <Badge tone={stats.noPhone > 0 ? "warn" : "ok"}>{stats.noPhone > 0 ? "Atención" : "OK"}</Badge>
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-xs text-[color:var(--muted2)]">Sin email</div>
          <div className="mt-1 flex items-center justify-between">
            <div className="text-2xl font-extrabold text-[color:var(--text)]">{stats.noEmail}</div>
            <Badge tone={stats.noEmail > 0 ? "warn" : "ok"}>{stats.noEmail > 0 ? "Atención" : "OK"}</Badge>
          </div>
        </Card>
      </div>

      {/* filtros chips */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-2">
          <Chip id="ALL" label="Todos" count={state.patients.length} />
          <Chip id="NO_PHONE" label="Sin teléfono" count={stats.noPhone} />
          <Chip id="NO_EMAIL" label="Sin email" count={stats.noEmail} />
          <Chip id="SEX_F" label="Sexo F" />
          <Chip id="SEX_M" label="Sexo M" />

          <div className="ml-auto text-sm text-[color:var(--muted2)]">
            Mostrando <b className="text-[color:var(--text)]">{filtered.length}</b>
          </div>
        </div>
      </Card>

      {/* tabla/cards */}
      <Card className="p-4">
        <Table
          columns={columns}
          rows={filtered.map((x) => ({ ...x, _rowKey: x.id }))}
          emptyText="No hay pacientes registrados."
          getRowKey={(r) => r.id}
          onRowClick={(r) => nav(`/pacientes/${r.id}`)}
          renderMobileRow={renderMobileRow}
        />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Registrar paciente">
        <PatientForm
          onCancel={() => setOpen(false)}
          onSubmit={(payload) => dispatch({ type: "patient/add", payload })}
        />
      </Modal>

      <Modal open={!!edit} onClose={() => setEdit(null)} title="Editar paciente">
        {edit ? (
          <PatientForm
            initial={edit}
            onCancel={() => setEdit(null)}
            onSubmit={(payload) =>
              dispatch({ type: "patient/update", payload: { id: edit.id, patch: payload } })
            }
          />
        ) : null}
      </Modal>
    </div>
  );
}
