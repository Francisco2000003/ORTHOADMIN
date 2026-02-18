import React, { useMemo, useState } from "react";
import { addDays, addMonths, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, startOfMonth, startOfWeek } from "date-fns";
import { es } from "date-fns/locale";
import { DndContext, DragOverlay, useDraggable, useDroppable } from "@dnd-kit/core";
import { restrictToWindowEdges } from "@dnd-kit/modifiers";

import { useApp } from "@/app/store";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { AppointmentForm } from "./AppointmentForm";
import { useUI } from "@/app/ui";

// Helpers de fecha
const fmt = (d, f) => format(d, f, { locale: es });
const isoDate = (d) => format(d, "yyyy-MM-dd");
const clampTo30 = (date) => {
    const d = new Date(date);
    const m = d.getMinutes();
    const rounded = m < 15 ? 0 : m < 45 ? 30 : 0;
    if (m >= 45) d.setHours(d.getHours() + 1);
    d.setMinutes(rounded, 0, 0);
    return d;
};

function toneByStatus(estado) {
    if (estado === "COMPLETADA") return "ok";
    if (estado === "CANCELADA") return "bad";
    return "info";
}

function DroppableCell({ id, children, className }) {
    const { setNodeRef, isOver } = useDroppable({ id });

    return (
        <div
            ref={setNodeRef}
            className={[
                "relative h-14 border-r border-b border-[color:var(--border2)]",
                "bg-white/60",
                isOver ? "ring-2 ring-[color:var(--brand)]/30 bg-[color:var(--brand)]/8" : "",
                className || "",
            ].join(" ")}
        >
            {children}
        </div>
    );
}

function DraggableAppt({ appt }) {
    const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
        id: `appt:${appt.id}`,
        data: { appt },
    });

    const style = transform
        ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
        : undefined;

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...listeners}
            {...attributes}
            className={[
                "select-none cursor-grab active:cursor-grabbing",
                "rounded-xl border p-2 shadow-sm",
                "bg-white border-[color:var(--border)]",
                isDragging ? "opacity-70" : "",
            ].join(" ")}
        >
            <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-[color:var(--text)] truncate">
                    {appt.patientNombre || "Paciente"}
                </div>
                <Badge tone={toneByStatus(appt.estado)}>{appt.estado}</Badge>
            </div>
            <div className="mt-1 text-[11px] text-[color:var(--muted)] truncate">{appt.motivo || "Consulta"}</div>
            <div className="mt-1 text-[11px] text-[color:var(--muted2)]">
                {format(new Date(appt.fechaHora), "HH:mm")} • {appt.duracionMin} min
            </div>
        </div>
    );
}

/**
 * Agenda tipo AgendaPro:
 * - 7 días
 * - Horario 08:00–21:00
 * - Navegación semana (prev/next)
 * - Click en celda para agendar rápido (pre-llenar fecha/hora)
 * - Drag & drop para reagendar: mueve cita a nueva celda (día+hora)
 */
function WeekScheduler({
    anchorDate,
    setAnchorDate,
    appointments,
    onCancel,
    onOpenEdit,
    onOpenCreateAt,
    onMove,
}) {
    const weekStart = useMemo(() => startOfWeek(anchorDate, { weekStartsOn: 1 }), [anchorDate]);
    const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

    // 08:00 a 21:00 cada 30 mins (28 filas)
    const slots = useMemo(() => {
        const res = [];
        for (let h = 8; h <= 20; h++) {
            res.push({ h, m: 0 });
            res.push({ h, m: 30 });
        }
        // 21:00 como última etiqueta (sin slot extra)
        return res;
    }, []);

    // Index por celda: key = yyyy-MM-dd|HH:mm
    const byCell = useMemo(() => {
        const map = new Map();
        for (const a of appointments) {
            const d = clampTo30(new Date(a.fechaHora));
            const k = `${isoDate(d)}|${format(d, "HH:mm")}`;
            if (!map.has(k)) map.set(k, []);
            map.get(k).push(a);
        }
        // orden dentro de celda (por hora real)
        for (const [k, list] of map) {
            list.sort((x, y) => new Date(x.fechaHora) - new Date(y.fechaHora));
            map.set(k, list);
        }
        return map;
    }, [appointments]);

    return (
        <Card className="p-0 overflow-hidden">
            {/* Header calendario */}
            <div className="flex items-center justify-between gap-3 p-4 border-b border-[color:var(--border2)] bg-white/70">
                <div>
                    <div className="text-sm font-extrabold text-[color:var(--text)]">Semana</div>
                    <div className="text-xs text-[color:var(--muted2)]">
                        {fmt(days[0], "EEEE, d 'de' MMMM 'de' yyyy")} — {fmt(days[6], "EEEE, d 'de' MMMM 'de' yyyy")}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button variant="soft" onClick={() => setAnchorDate(addDays(anchorDate, -7))}>◀</Button>
                    <Button variant="soft" onClick={() => setAnchorDate(new Date())}>Hoy</Button>
                    <Button variant="soft" onClick={() => setAnchorDate(addDays(anchorDate, 7))}>▶</Button>
                </div>
            </div>

            {/* Encabezados de días */}
            <div className="grid" style={{ gridTemplateColumns: "110px repeat(7, minmax(140px, 1fr))" }}>
                <div className="h-12 border-b border-r border-[color:var(--border2)] bg-white/60 flex items-center justify-center">
                    <span className="text-xs font-semibold text-[color:var(--muted2)]">Hora</span>
                </div>
                {days.map((d) => (
                    <div
                        key={d.toISOString()}
                        className="h-12 border-b border-r border-[color:var(--border2)] bg-white/60 px-3 flex flex-col justify-center"
                    >
                        <div className="text-xs font-bold text-[color:var(--text)]">{fmt(d, "EEEE")}</div>
                        <div className="text-[11px] text-[color:var(--muted2)]">{fmt(d, "dd/MM")}</div>
                    </div>
                ))}
            </div>

            {/* Grid de slots */}
            <div className="grid" style={{ gridTemplateColumns: "110px repeat(7, minmax(140px, 1fr))" }}>
                {slots.map((s, rowIdx) => {
                    const label = `${String(s.h).padStart(2, "0")}:${String(s.m).padStart(2, "0")}`;

                    return (
                        <React.Fragment key={`${s.h}-${s.m}`}>
                            {/* Columna hora */}
                            <div className="h-14 border-b border-r border-[color:var(--border2)] bg-white/50 px-3 flex items-center">
                                <span className="text-xs font-semibold text-[color:var(--muted2)]">{label}</span>
                            </div>

                            {/* 7 días */}
                            {days.map((d) => {
                                const cellId = `cell:${isoDate(d)}|${label}`;
                                const list = byCell.get(`${isoDate(d)}|${label}`) || [];

                                return (
                                    <DroppableCell
                                        key={`${cellId}`}
                                        id={cellId}
                                        className="px-2 py-1"
                                    >
                                        {/* Click rápido para crear */}
                                        <button
                                            className="absolute inset-0 z-0"
                                            onClick={() => onOpenCreateAt(d, label)}
                                            title="Click para agendar en esta hora"
                                        />
                                        <div className="relative z-10 space-y-2">
                                            {list.slice(0, 2).map((appt) => (
                                                <div key={appt.id} className="group">
                                                    <DraggableAppt appt={appt} />
                                                    <div className="mt-1 hidden group-hover:flex gap-2">
                                                        <Button
                                                            variant="soft"
                                                            className="px-3 py-1 text-xs"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onOpenEdit(appt);
                                                            }}
                                                        >
                                                            Editar
                                                        </Button>

                                                        <Button
                                                            variant="danger"
                                                            className="px-3 py-1 text-xs"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onCancel(appt);
                                                            }}
                                                        >
                                                            Cancelar
                                                        </Button>
                                                    </div>

                                                </div>
                                            ))}

                                            {list.length > 2 ? (
                                                <div className="text-[11px] font-semibold text-[color:var(--muted2)] bg-black/5 rounded-lg px-2 py-1 border border-[color:var(--border)]">
                                                    +{list.length - 2} más…
                                                </div>
                                            ) : null}
                                        </div>
                                    </DroppableCell>
                                );
                            })}
                        </React.Fragment>
                    );
                })}
            </div>
        </Card>
    );
}

export function AgendaPage() {
    const { state, dispatch } = useApp();
    const { agendaAnchorDate: anchorDate, setAgendaAnchorDate: setAnchorDate } = useUI();

    const [openCreate, setOpenCreate] = useState(false);
    const [createPreset, setCreatePreset] = useState(null); // { dateISO, timeHHmm }
    const [edit, setEdit] = useState(null);

    const [dragging, setDragging] = useState(null);

    // Citas visibles: solo la semana actual
    const weekStart = useMemo(() => startOfWeek(anchorDate, { weekStartsOn: 1 }), [anchorDate]);
    const weekEnd = useMemo(() => addDays(weekStart, 7), [weekStart]);

    const weekAppointments = useMemo(() => {
        return state.appointments.filter((a) => {
            const d = new Date(a.fechaHora);
            return d >= weekStart && d < weekEnd;
        });
    }, [state.appointments, weekStart, weekEnd]);

    function openCreateAt(dayDate, labelHHmm) {
        const dateISO = isoDate(dayDate);
        setCreatePreset({ dateISO, timeHHmm: labelHHmm });
        setOpenCreate(true);
    }

    function handleCancel(appt) {
        dispatch({ type: "appt/cancel", payload: appt.id });
    }

    function handleOpenEdit(appt) {
        setEdit(appt);
    }

    function handleDragStart(event) {
        const id = event.active?.id;
        if (typeof id === "string" && id.startsWith("appt:")) {
            setDragging(event.active.data.current?.appt || null);
        }
    }

    function handleDragEnd(event) {
        setDragging(null);

        const activeId = event.active?.id;
        const overId = event.over?.id;

        if (!activeId || !overId) return;
        if (typeof activeId !== "string" || typeof overId !== "string") return;

        if (!activeId.startsWith("appt:")) return;
        if (!overId.startsWith("cell:")) return;

        const apptId = activeId.replace("appt:", "");
        const appt = state.appointments.find((a) => a.id === apptId);
        if (!appt) return;

        const target = overId.replace("cell:", ""); // yyyy-MM-dd|HH:mm
        const [dateISO, timeHHmm] = target.split("|");
        const [hh, mm] = timeHHmm.split(":").map((x) => Number(x));

        const newDate = new Date(`${dateISO}T00:00:00`);
        newDate.setHours(hh, mm, 0, 0);

        dispatch({
            type: "appt/update",
            payload: { id: appt.id, patch: { fechaHora: newDate.toISOString() } },
        });
    }

    // Prellenar form cuando se abre desde celda
    const initialForCreate = useMemo(() => {
        if (!createPreset) return null;
        const { dateISO, timeHHmm } = createPreset;
        return {
            fechaHora: new Date(`${dateISO}T${timeHHmm}:00`).toISOString(),
            duracionMin: 45,
            estado: "AGENDADA",
            motivo: "",
            notas: "",
        };
    }, [createPreset]);

    return (
        <div className="space-y-4">
            <SectionHeader
                title="Sistema de agenda"
                subtitle="Agenda estilo tablero semanal. Arrastra para reagendar rápido."
                right={
                    <Button onClick={() => { setCreatePreset(null); setOpenCreate(true); }}>
                        Agendar cita
                    </Button>
                }
            />

            <div className="">
                {/* Calendario general + DnD */}
                <DndContext
                    modifiers={[restrictToWindowEdges]}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                >
                    <WeekScheduler
                        anchorDate={anchorDate}
                        setAnchorDate={setAnchorDate}
                        appointments={weekAppointments}
                        onCancel={handleCancel}
                        onOpenEdit={handleOpenEdit}
                        onOpenCreateAt={openCreateAt}
                    />

                    <DragOverlay>
                        {dragging ? (
                            <div className="w-full">
                                <DraggableAppt appt={dragging} />
                            </div>
                        ) : null}
                    </DragOverlay>
                </DndContext>
            </div>

            {/* Crear */}
            <Modal open={openCreate} onClose={() => setOpenCreate(false)} title="Agendar cita">
                <AppointmentForm
                    initial={initialForCreate ? { ...initialForCreate, fechaHora: initialForCreate.fechaHora } : null}
                    onCancel={() => setOpenCreate(false)}
                />
            </Modal>

            {/* Editar / Reagendar */}
            <Modal open={!!edit} onClose={() => setEdit(null)} title="Editar / Reagendar cita">
                {edit ? (
                    <AppointmentForm
                        mode="edit"
                        initial={edit}
                        onCancel={() => setEdit(null)}
                        onSave={(payload) =>
                            dispatch({ type: "appt/update", payload: { id: edit.id, patch: payload } })
                        }
                    />
                ) : null}
            </Modal>
        </div>
    );
}
