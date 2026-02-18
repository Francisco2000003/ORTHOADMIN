import React, { useMemo, useState } from "react";
import { addDays, addMonths, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, startOfMonth, startOfWeek } from "date-fns";
import { es } from "date-fns/locale";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

const fmt = (d, f) => format(d, f, { locale: es });

export default function MiniCalendar({ value, onChange }) {
    const [month, setMonth] = useState(() => startOfMonth(value));

    const gridDays = useMemo(() => {
        const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
        const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
        const days = [];
        let cur = start;
        while (cur <= end) {
            days.push(cur);
            cur = addDays(cur, 1);
        }
        return days;
    }, [month]);

    const weekLabels = ["L", "M", "X", "J", "V", "S", "D"];

    return (
        <Card className="p-4">
            <div className="flex items-center justify-between gap-2">
                <div>
                    <div className="text-sm font-extrabold text-[color:var(--text)]">Calendario</div>
                    <div className="text-xs text-[color:var(--muted2)]">{fmt(month, "MMMM 'de' yyyy")}</div>
                </div>
                <div className="flex gap-2">
                    <Button variant="soft" className="px-3" onClick={() => setMonth((m) => addMonths(m, -1))}>◀</Button>
                    <Button variant="soft" className="px-3" onClick={() => setMonth((m) => addMonths(m, 1))}>▶</Button>
                </div>
            </div>

            <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[color:var(--muted2)]">
                {weekLabels.map((w) => (
                    <div key={w} className="py-1">{w}</div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
                {gridDays.map((d) => {
                    const isCurrentMonth = isSameMonth(d, month);
                    const selected = isSameDay(d, value);

                    return (
                        <button
                            key={d.toISOString()}
                            onClick={() => onChange(d)}
                            className={[
                                "h-9 rounded-xl border text-sm font-semibold transition",
                                isCurrentMonth ? "text-[color:var(--text)]" : "text-[color:var(--muted2)] opacity-60",
                                selected
                                    ? "bg-[color:var(--brand)]/15 border-[color:var(--brand)]/25"
                                    : "bg-white/60 border-[color:var(--border)] hover:bg-black/5",
                            ].join(" ")}
                        >
                            {format(d, "d")}
                        </button>
                    );
                })}
            </div>
        </Card>
    );
}
