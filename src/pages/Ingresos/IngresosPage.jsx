import React, { useMemo, useState } from "react";
import { useApp } from "@/app/store";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Stat } from "@/components/ui/Stat";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Table } from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";

export function IngresosPage() {
    const { state } = useApp();
    const [mode, setMode] = useState("mensual");
    const data = state.incomes;

    const totals = useMemo(() => {
        const totalIngresos = data.reduce((acc, x) => acc + x.ingresos, 0);
        const totalPacientes = data.reduce((acc, x) => acc + x.pacientes, 0);
        const totalCanceladas = data.reduce((acc, x) => acc + x.canceladas, 0);
        return { totalIngresos, totalPacientes, totalCanceladas };
    }, [data]);

    const pieData = useMemo(
        () => [
            { name: "Atendidas (estimado)", value: Math.max(0, totals.totalPacientes - totals.totalCanceladas) },
            { name: "Canceladas", value: totals.totalCanceladas },
        ],
        [totals]
    );

    const columns = [
        { key: "key", header: "Periodo" },
        { key: "ingresos", header: "Ingresos", render: (r) => `$${r.ingresos.toLocaleString("es-MX")}` },
        { key: "pacientes", header: "Pacientes" },
        { key: "canceladas", header: "Canceladas", render: (r) => <Badge tone={r.canceladas > 12 ? "warn" : "neutral"}>{r.canceladas}</Badge> },
    ];

    return (
        <div className="space-y-4">
            <SectionHeader
                title="Panel de ingresos"
                subtitle="Control visual + tabular. Ideal para BI rápido mientras conectamos backend."
                right={
                    <>
                        <Button variant={mode === "semanal" ? "primary" : "soft"} onClick={() => setMode("semanal")}>Semanal</Button>
                        <Button variant={mode === "mensual" ? "primary" : "soft"} onClick={() => setMode("mensual")}>Mensual</Button>
                        <Button variant={mode === "anual" ? "primary" : "soft"} onClick={() => setMode("anual")}>Anual</Button>
                    </>
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Stat title="Ingresos (acumulado)" value={`$${totals.totalIngresos.toLocaleString("es-MX")}`} hint="Mock: últimos 5 periodos" />
                <Stat title="Pacientes" value={`${totals.totalPacientes}`} hint="Visitas registradas (mock)" />
                <Stat title="Cancelaciones" value={`${totals.totalCanceladas}`} hint="Control de pérdidas/ajustes" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <Card className="p-4 lg:col-span-2">
                    <div className="text-sm font-extrabold text-[color:var(--text)]">Ingresos por periodo</div>
                    <div className="mt-3 h-[280px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={data}>
                                <XAxis dataKey="key" />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="ingresos" fill="var(--brand)" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                <Card className="p-4">
                    <div className="text-sm font-extrabold text-[color:var(--text)]">Tendencia (pacientes)</div>
                    <div className="mt-3 h-[280px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={data}>
                                <XAxis dataKey="key" />
                                <YAxis />
                                <Tooltip />
                                <Line type="monotone" dataKey="pacientes" stroke="var(--brand)" strokeWidth={2} dot />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                <Card className="p-4 lg:col-span-2">
                    <div className="text-sm font-extrabold text-[color:var(--text)]">Tabla de control</div>
                    <div className="mt-3">
                        <Table columns={columns} rows={data.map((x) => ({ ...x, _rowKey: x.key }))} emptyText="Sin datos" />
                    </div>
                </Card>

                <Card className="p-4">
                    <div className="text-sm font-extrabold text-[color:var(--text)]">Mix: atendidas vs canceladas</div>
                    <div className="mt-3 h-[260px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Tooltip />
                                <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={90}>
                                    <Cell fill="var(--brand2)" />
                                    <Cell fill="var(--accent)" />
                                </Pie>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="mt-2 text-xs text-[color:var(--muted2)]">
                        Nota: al conectar backend, este panel se alimenta de pagos/facturas reales.
                    </div>
                </Card>
            </div>
        </div>
    );
}
