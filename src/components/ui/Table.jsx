import React from "react";

/**
 * Table pro + responsiva:
 * - Desktop (sm+): tabla tradicional
 * - Mobile: cards (si pasas renderMobileRow), si no, se queda la tabla con scroll
 *
 * Props:
 * - columns: [{ key, header, render? }]
 * - rows: array
 * - emptyText?: string
 * - getRowKey?: (row) => string
 * - onRowClick?: (row) => void
 * - rowClassName?: (row) => string
 * - renderMobileRow?: (row) => ReactNode  // cards en mobile
 * - tableClassName?: string
 */
export function Table({
  columns,
  rows,
  emptyText = "Sin datos",
  getRowKey,
  onRowClick,
  rowClassName,
  renderMobileRow,
  tableClassName = "",
}) {
  const keyOf = (r) => (getRowKey ? getRowKey(r) : r._rowKey);

  const clickable = typeof onRowClick === "function";

  return (
    <div className="overflow-hidden rounded-2xl border border-[color:var(--border)] bg-white/60">
      {/* =========================
          MOBILE: cards (pro)
         ========================= */}
      {renderMobileRow ? (
        <div className="sm:hidden p-3">
          {rows.length === 0 ? (
            <div className="rounded-2xl border border-[color:var(--border2)] bg-white/60 p-4 text-sm text-[color:var(--muted2)]">
              {emptyText}
            </div>
          ) : (
            <div className="space-y-3">
              {rows.map((r) => (
                <div key={keyOf(r)}>{renderMobileRow(r)}</div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* =========================
          DESKTOP: tabla
         ========================= */}
      <div className={renderMobileRow ? "hidden sm:block" : ""}>
        <div className="overflow-x-auto">
          <table className={["min-w-full text-left text-sm", tableClassName].join(" ")}>
            <thead className="bg-black/5 text-[color:var(--muted)]">
              <tr>
                {columns.map((c) => (
                  <th key={c.key} className="px-4 py-3 font-semibold whitespace-nowrap">
                    {c.header}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-[color:var(--border2)]">
              {rows.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-[color:var(--muted2)]" colSpan={columns.length}>
                    {emptyText}
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const extra = rowClassName ? rowClassName(r) : "";
                  return (
                    <tr
                      key={keyOf(r)}
                      className={[
                        "transition",
                        clickable ? "cursor-pointer hover:bg-black/5" : "hover:bg-black/5",
                        extra,
                      ].join(" ")}
                      onClick={clickable ? () => onRowClick(r) : undefined}
                      role={clickable ? "button" : undefined}
                      tabIndex={clickable ? 0 : undefined}
                      onKeyDown={
                        clickable
                          ? (e) => {
                              if (e.key === "Enter") onRowClick(r);
                            }
                          : undefined
                      }
                    >
                      {columns.map((c) => (
                        <td key={c.key} className="px-4 py-3 text-[color:var(--text)] align-middle">
                          {c.render ? c.render(r) : r[c.key]}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
