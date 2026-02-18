import React, { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useApp } from "@/app/store";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { Modal } from "@/components/ui/Modal";
import { PatientForm } from "./PatientForm";
import { fmtHuman, asDate } from "@/utils/dates";
import BodyPainMap from "@/components/medical/BodyPainMap";
import toast from "react-hot-toast";

export function PacienteDetallePage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { state, dispatch } = useApp();

  const patient = state.patients.find((p) => p.id === id);
  const [edit, setEdit] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  // Modales / UI recetas
  const [openReceta, setOpenReceta] = useState(false);
  const [recetaEdit, setRecetaEdit] = useState(null); // {mode:'new'|'edit', receta}
  const [busyFiles, setBusyFiles] = useState(false);

  const history = useMemo(() => {
    if (!patient) return [];
    return state.appointments
      .filter((a) => a.patientId === patient.id)
      .sort((a, b) => new Date(b.fechaHora) - new Date(a.fechaHora));
  }, [state.appointments, patient]);

  if (!patient) {
    return (
      <Card className="p-6">
        <div className="text-sm text-[color:var(--muted2)]">
          Paciente no encontrado.
        </div>
        <Button className="mt-3" onClick={() => nav("/pacientes")}>
          Volver
        </Button>
      </Card>
    );
  }

  const safe = (v) => (v === undefined || v === null || v === "" ? "—" : v);
  const yesNo = (v) => (v === true ? "Sí" : v === false ? "No" : "—");

  const selected = useMemo(() => {
    const idToUse = selectedId || (history[0]?.id ?? null);
    return history.find((h) => h.id === idToUse) || null;
  }, [history, selectedId]);

  // Helpers: recetas/archivos con compat
  const selectedRecetas = useMemo(() => {
    if (!selected) return [];
    const r = selected.recetas;
    return Array.isArray(r) ? r : [];
  }, [selected]);

  const selectedArchivos = useMemo(() => {
    if (!selected) return [];
    // compat por si antes usaste "documentos"
    const a = selected.archivos ?? selected.documentos;
    return Array.isArray(a) ? a : [];
  }, [selected]);

  function updateRecetas(next) {
    if (!selected) return;
    patchAppt(dispatch, selected.id, { recetas: next });
  }

  function updateArchivos(next) {
    if (!selected) return;
    patchAppt(dispatch, selected.id, { archivos: next });
  }

  function onNuevaReceta() {
    if (!selected) return;
    setRecetaEdit({ mode: "new", receta: blankReceta() });
    setOpenReceta(true);
  }

  function onEditarReceta(r) {
    setRecetaEdit({ mode: "edit", receta: { ...r } });
    setOpenReceta(true);
  }

  function onGuardarReceta(payload) {
    if (!selected) return;

    const nowIso = new Date().toISOString();
    if (recetaEdit?.mode === "new") {
      const next = [
        {
          ...payload,
          id: uid(),
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        ...selectedRecetas,
      ];
      updateRecetas(next);
      toast.success("Receta creada");
    } else {
      const next = selectedRecetas.map((x) =>
        x.id === payload.id
          ? { ...x, ...payload, updatedAt: nowIso }
          : x
      );
      updateRecetas(next);
      toast.success("Receta actualizada");
    }

    setOpenReceta(false);
    setRecetaEdit(null);
  }

  function onEliminarReceta(rid) {
    if (!selected) return;
    const ok = confirm("¿Eliminar esta receta? (No se puede deshacer)");
    if (!ok) return;
    updateRecetas(selectedRecetas.filter((x) => x.id !== rid));
    toast.success("Receta eliminada");
  }

  async function onUploadArchivos(e) {
    if (!selected) return;
    const files = Array.from(e.target.files || []);
    e.target.value = ""; // reset para permitir subir el mismo archivo otra vez

    if (!files.length) return;

    // límites sanos (prototipo)
    const MAX_MB = 8;
    const tooBig = files.find((f) => f.size > MAX_MB * 1024 * 1024);
    if (tooBig) {
      toast.error(`Archivo muy grande: ${tooBig.name} (máx ${MAX_MB}MB)`);
      return;
    }

    setBusyFiles(true);
    try {
      const mapped = [];
      for (const f of files) {
        const dataUrl = await fileToDataUrl(f);
        mapped.push({
          id: uid(),
          tipo: guessTipoByMime(f.type, f.name), // RADIOGRAFIA / LAB / RECETA / OTRO
          nombre: f.name,
          mime: f.type || "application/octet-stream",
          size: f.size,
          createdAt: new Date().toISOString(),
          dataUrl,
        });
      }

      updateArchivos([...mapped, ...selectedArchivos]);
      toast.success("Archivo(s) agregado(s)");
    } catch (err) {
      console.error(err);
      toast.error("No se pudo leer el archivo");
    } finally {
      setBusyFiles(false);
    }
  }

  function onCambiarTipoArchivo(fileId, tipo) {
    const next = selectedArchivos.map((x) =>
      x.id === fileId ? { ...x, tipo } : x
    );
    updateArchivos(next);
  }

  function onEliminarArchivo(fileId) {
    const ok = confirm("¿Eliminar este archivo?");
    if (!ok) return;
    updateArchivos(selectedArchivos.filter((x) => x.id !== fileId));
    toast.success("Archivo eliminado");
  }

  function abrirArchivo(x) {
    // dataUrl abre bien en nueva pestaña para imágenes/PDFs
    if (x?.dataUrl) window.open(x.dataUrl, "_blank", "noopener,noreferrer");
  }

  const tabItems = [
    {
      key: "resumen",
      label: "Resumen",
      content: (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 min-w-0">
          <div className="space-y-4 lg:col-span-2">
            <Card className="p-4">
              <div className="text-sm font-extrabold text-[color:var(--text)]">
                Datos personales
              </div>
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <Info label="Nombre completo" value={safe(patient.nombre)} />
                <Info
                  label="Edad"
                  value={safe(patient.edad ?? calcEdad(patient.nacimiento))}
                />
                <Info label="Sexo" value={safe(patient.sexo)} />
                <Info label="Fecha de nacimiento" value={safe(patient.nacimiento)} />
                <Info
                  label="Ocupación / trabajo"
                  value={safe(patient.ocupacion)}
                />
                <Info label="Teléfono / celular" value={safe(patient.telefono)} />
                <Info label="Correo electrónico" value={safe(patient.email)} />
                <Info
                  className="md:col-span-2"
                  label="Dirección completa"
                  value={safe(patient.direccion)}
                />
              </div>
            </Card>

            <Card className="p-4">
              <div className="text-sm font-extrabold text-[color:var(--text)]">
                Antecedentes (NOM-004)
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 text-sm">
                <Info
                  label="Antecedentes heredo-familiares"
                  value={safe(patient.heredoFamiliares)}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Info
                    label="Diabetes"
                    value={yesNo(patient.antecedentes?.diabetes)}
                  />
                  <Info
                    label="Presión alta"
                    value={yesNo(patient.antecedentes?.presionAlta)}
                  />

                  {/* Soporta viejo y nuevo */}
                  <Info
                    label="Problemas del corazón"
                    value={yesNo(
                      patient.antecedentes?.corazon ??
                        patient.antecedentes?.problemasCorazon
                    )}
                  />

                  <Info
                    label="Alergias"
                    value={yesNo(patient.antecedentes?.alergias)}
                  />
                  <Info
                    label="Asma"
                    value={yesNo(patient.antecedentes?.asma)}
                  />
                  <Info
                    label="Cirugías previas"
                    value={yesNo(patient.antecedentes?.cirugiasPrevias)}
                  />
                  <Info
                    label="Fracturas anteriores"
                    value={yesNo(patient.antecedentes?.fracturasAnteriores)}
                  />
                </div>

                <Info
                  label="Otras enfermedades"
                  value={safe(patient.antecedentes?.otrasEnfermedades)}
                />
                <Info
                  label="Tratamientos previos"
                  value={safe(patient.antecedentes?.tratamientosPrevios)}
                />
                <Info
                  label="Medicamentos actuales"
                  value={safe(patient.antecedentes?.medicamentosActuales)}
                />
              </div>
            </Card>

            <Card className="p-4">
              <div className="text-sm font-extrabold text-[color:var(--text)]">
                Hábitos y estilo de vida
              </div>
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <Info label="Fumo" value={yesNo(patient.habitos?.fumo)} />
                <Info
                  label="Tomo alcohol"
                  value={yesNo(patient.habitos?.tomoAlcohol)}
                />
                <Info
                  label="Otras sustancias"
                  value={yesNo(patient.habitos?.otrasSustancias)}
                />
                <Info
                  label="Hago ejercicio regularmente"
                  value={yesNo(patient.habitos?.hagoEjercicio)}
                />
              </div>
            </Card>

            <Card className="p-4">
              <div className="text-sm font-extrabold text-[color:var(--text)]">
                Notas clínicas
              </div>
              <div className="mt-2 text-sm text-[color:var(--text)] whitespace-pre-wrap">
                {safe(patient.notas)}
              </div>
            </Card>
          </div>

          <Card className="p-4">
            <div className="text-sm font-extrabold text-[color:var(--text)]">
              Indicadores
            </div>
            <div className="mt-3 space-y-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <div className="text-xs text-[color:var(--muted2)]">
                  Visitas registradas
                </div>
                <div className="mt-1 text-2xl font-extrabold">
                  {history.length}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <div className="text-xs text-[color:var(--muted2)]">
                  Última visita
                </div>
                <div className="mt-1 font-semibold">
                  {history[0]
                    ? fmtHuman(asDate(history[0].fechaHora), "dd MMM yyyy")
                    : "—"}
                </div>
              </div>
            </div>

            {/* Resumen pro de docs/recetas (opcional pero útil) */}
            <div className="mt-4 space-y-2">
              <div className="text-xs font-semibold text-[color:var(--muted)]">
                Documentos clínicos (por historial)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="text-xs text-[color:var(--muted2)]">Recetas</div>
                  <div className="mt-1 text-xl font-extrabold">
                    {history.reduce((acc, h) => acc + (Array.isArray(h.recetas) ? h.recetas.length : 0), 0)}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="text-xs text-[color:var(--muted2)]">Archivos</div>
                  <div className="mt-1 text-xl font-extrabold">
                    {history.reduce((acc, h) => {
                      const a = h.archivos ?? h.documentos;
                      return acc + (Array.isArray(a) ? a.length : 0);
                    }, 0)}
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      ),
    },
    {
      key: "historial",
      label: "Historial clínico",
      content: (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="text-sm font-extrabold text-[color:var(--text)]">
              Consultas / Citas
            </div>

            <div className="mt-3">
              <div className="overflow-hidden rounded-2xl border border-[color:var(--border)] bg-white/60">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-black/5 text-[color:var(--muted)]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Fecha</th>
                      <th className="px-4 py-3 font-semibold">Motivo</th>
                      <th className="px-4 py-3 font-semibold">Estado</th>
                      <th className="px-4 py-3 font-semibold"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[color:var(--border2)]">
                    {history.length === 0 ? (
                      <tr>
                        <td
                          className="px-4 py-6 text-[color:var(--muted2)]"
                          colSpan={4}
                        >
                          Sin historial todavía.
                        </td>
                      </tr>
                    ) : (
                      history.map((h) => {
                        const active = selected?.id === h.id;
                        const recetasCount = Array.isArray(h.recetas) ? h.recetas.length : 0;
                        const archivosCount = Array.isArray(h.archivos ?? h.documentos) ? (h.archivos ?? h.documentos).length : 0;

                        return (
                          <tr
                            key={h.id}
                            className={
                              active
                                ? "bg-[color:var(--brand)]/8"
                                : "hover:bg-black/5"
                            }
                          >
                            <td className="px-4 py-3 text-[color:var(--text)]">
                              {new Date(h.fechaHora).toLocaleString("es-MX")}
                            </td>
                            <td className="px-4 py-3 text-[color:var(--text)]">
                              <div className="font-semibold">{h.motivo || "—"}</div>
                              <div className="mt-1 flex flex-wrap gap-2 text-xs text-[color:var(--muted2)]">
                                <span className="rounded-full border border-[color:var(--border2)] bg-white/60 px-2 py-0.5">
                                  Recetas: <b>{recetasCount}</b>
                                </span>
                                <span className="rounded-full border border-[color:var(--border2)] bg-white/60 px-2 py-0.5">
                                  Archivos: <b>{archivosCount}</b>
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <Badge
                                tone={
                                  h.estado === "CANCELADA"
                                    ? "bad"
                                    : h.estado === "COMPLETADA"
                                    ? "ok"
                                    : "info"
                                }
                              >
                                {h.estado}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Button
                                variant="soft"
                                onClick={() => setSelectedId(h.id)}
                              >
                                Ver detalle
                              </Button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-end justify-between gap-2">
              <div>
                <div className="text-sm font-extrabold text-[color:var(--text)]">
                  Detalle por consulta
                </div>
                <div className="text-xs text-[color:var(--muted2)]">
                  {selected
                    ? `Consulta seleccionada: ${new Date(
                        selected.fechaHora
                      ).toLocaleString("es-MX")}`
                    : "Selecciona una consulta del historial."}
                </div>
              </div>

              {/* acciones rápidas */}
              {!selected ? null : (
                <div className="flex flex-wrap gap-2">
                  <Button variant="soft" onClick={onNuevaReceta}>
                    + Nueva receta
                  </Button>
                  <label className="inline-flex">
                    <input
                      type="file"
                      multiple
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={onUploadArchivos}
                      disabled={busyFiles}
                    />
                    <span
                      className={[
                        "cursor-pointer select-none rounded-2xl px-3 py-2 text-sm font-semibold border transition",
                        busyFiles
                          ? "opacity-60 border-[color:var(--border)] bg-white/60 text-[color:var(--muted)]"
                          : "border-[color:var(--border)] bg-white/70 text-[color:var(--text)] hover:bg-white",
                      ].join(" ")}
                    >
                      {busyFiles ? "Subiendo..." : "+ Adjuntar archivo"}
                    </span>
                  </label>
                </div>
              )}
            </div>

            {!selected ? null : (
              <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
                {/* Columna izquierda */}
                <div className="space-y-4">
                  <Card className="p-4 bg-white/50 border border-[color:var(--border2)]">
                    <div className="text-sm font-extrabold text-[color:var(--text)]">
                      Dolor
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3">
                      <LabeledInput
                        label="Tiempo con el problema"
                        placeholder="Ej. 2 semanas"
                        value={selected.dolorTiempo || ""}
                        onChange={(v) =>
                          patchAppt(dispatch, selected.id, { dolorTiempo: v })
                        }
                      />

                      <div>
                        <div className="text-xs font-semibold text-[color:var(--muted)]">
                          Nivel de dolor (0-10)
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {Array.from({ length: 11 }).map((_, n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() =>
                                patchAppt(dispatch, selected.id, { dolorNivel: n })
                              }
                              className={[
                                "h-9 w-9 rounded-xl border text-sm font-bold transition",
                                selected.dolorNivel === n
                                  ? "border-[color:var(--brand)] bg-[color:var(--brand)]/12 text-[color:var(--text)]"
                                  : "border-[color:var(--border)] bg-white/60 text-[color:var(--muted)] hover:bg-white",
                              ].join(" ")}
                              aria-label={`Dolor ${n}`}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[color:var(--border)] bg-white/60 p-3">
                        <div className="mt-3">
                          <BodyPainMap
                            value={selected.pain || { front: [], back: [] }}
                            onChange={(nextPain) =>
                              patchAppt(dispatch, selected.id, { pain: nextPain })
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-4 bg-white/50 border border-[color:var(--border2)]">
                    <div className="text-sm font-extrabold text-[color:var(--text)]">
                      Evaluación médica y/o terapéutica
                    </div>

                    <div className="mt-3 space-y-3">
                      <LabeledInput
                        label="Diagnóstico preliminar"
                        placeholder="Escribe el diagnóstico..."
                        value={selected.evaluacion?.diagnostico || ""}
                        onChange={(v) =>
                          patchNested(
                            dispatch,
                            selected.id,
                            "evaluacion",
                            { diagnostico: v },
                            selected.evaluacion
                          )
                        }
                      />
                      <LabeledInput
                        label="Tratamiento o estudios sugeridos"
                        placeholder="Escribe el tratamiento..."
                        value={selected.evaluacion?.tratamiento || ""}
                        onChange={(v) =>
                          patchNested(
                            dispatch,
                            selected.id,
                            "evaluacion",
                            { tratamiento: v },
                            selected.evaluacion
                          )
                        }
                      />
                      <LabeledTextarea
                        label="Observaciones"
                        placeholder="Notas y observaciones..."
                        value={selected.evaluacion?.observaciones || ""}
                        onChange={(v) =>
                          patchNested(
                            dispatch,
                            selected.id,
                            "evaluacion",
                            { observaciones: v },
                            selected.evaluacion
                          )
                        }
                      />
                    </div>
                  </Card>

                  <Card className="p-4 bg-white/50 border border-[color:var(--border2)]">
                    <div className="text-sm font-extrabold text-[color:var(--text)]">
                      Consentimiento informado
                    </div>

                    <div className="mt-3 space-y-3">
                      <label className="flex items-center gap-2 text-sm text-[color:var(--text)]">
                        <input
                          type="checkbox"
                          className="h-4 w-4"
                          checked={!!selected.consentimiento?.autorizo}
                          onChange={(e) =>
                            patchNested(
                              dispatch,
                              selected.id,
                              "consentimiento",
                              { autorizo: e.target.checked },
                              selected.consentimiento
                            )
                          }
                        />
                        Autorizo valoración y tratamiento
                      </label>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <LabeledInput
                          label="Firma del paciente (texto)"
                          placeholder="Nombre / firma"
                          value={selected.consentimiento?.firma || ""}
                          onChange={(v) =>
                            patchNested(
                              dispatch,
                              selected.id,
                              "consentimiento",
                              { firma: v },
                              selected.consentimiento
                            )
                          }
                        />
                        <LabeledInput
                          label="Fecha"
                          placeholder="dd/mm/aaaa"
                          value={selected.consentimiento?.fecha || ""}
                          onChange={(v) =>
                            patchNested(
                              dispatch,
                              selected.id,
                              "consentimiento",
                              { fecha: v },
                              selected.consentimiento
                            )
                          }
                        />
                      </div>

                      <div className="text-xs text-[color:var(--muted2)]">
                        Nota: aquí guardamos el consentimiento por consulta (como en tu formato físico).
                      </div>
                    </div>
                  </Card>
                </div>

                {/* Columna derecha (Recetas + Archivos) */}
                <div className="space-y-4">
                  <Card className="p-4 bg-white/50 border border-[color:var(--border2)]">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-[color:var(--text)]">
                          Recetas (por consulta)
                        </div>
                        <div className="text-xs text-[color:var(--muted2)]">
                          Puedes crear varias recetas para esta misma consulta.
                        </div>
                      </div>

                      <Button variant="soft" onClick={onNuevaReceta}>
                        + Receta
                      </Button>
                    </div>

                    {selectedRecetas.length === 0 ? (
                      <div className="mt-3 rounded-2xl border border-[color:var(--border)] bg-white/60 p-3 text-sm text-[color:var(--muted2)]">
                        No hay recetas registradas en esta consulta.
                      </div>
                    ) : (
                      <div className="mt-3 space-y-2">
                        {selectedRecetas.map((r) => (
                          <div
                            key={r.id}
                            className="rounded-2xl border border-[color:var(--border)] bg-white/70 p-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="text-sm font-extrabold text-[color:var(--text)] truncate">
                                  {r.titulo?.trim() || "Receta"}
                                </div>
                                <div className="mt-1 text-xs text-[color:var(--muted2)]">
                                  {r.createdAt
                                    ? `Creada: ${new Date(r.createdAt).toLocaleString("es-MX")}`
                                    : "—"}
                                  {r.updatedAt && r.updatedAt !== r.createdAt
                                    ? ` • Editada: ${new Date(r.updatedAt).toLocaleString("es-MX")}`
                                    : ""}
                                </div>

                                {/* preview rápido */}
                                <div className="mt-2 text-sm text-[color:var(--text)] whitespace-pre-wrap break-words">
                                  {previewReceta(r)}
                                </div>
                              </div>

                              <div className="flex shrink-0 flex-col gap-2">
                                <Button variant="soft" onClick={() => onEditarReceta(r)}>
                                  Editar
                                </Button>
                                <Button variant="danger" onClick={() => onEliminarReceta(r.id)}>
                                  Eliminar
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>

                  <Card className="p-4 bg-white/50 border border-[color:var(--border2)]">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-[color:var(--text)]">
                          Archivos / Estudios (por consulta)
                        </div>
                        <div className="text-xs text-[color:var(--muted2)]">
                          Radiografías, laboratorios, PDFs, fotos clínicas, etc.
                        </div>
                      </div>

                      <label className="inline-flex">
                        <input
                          type="file"
                          multiple
                          accept="image/*,application/pdf"
                          className="hidden"
                          onChange={onUploadArchivos}
                          disabled={busyFiles}
                        />
                        <span
                          className={[
                            "cursor-pointer select-none rounded-2xl px-3 py-2 text-sm font-semibold border transition",
                            busyFiles
                              ? "opacity-60 border-[color:var(--border)] bg-white/60 text-[color:var(--muted)]"
                              : "border-[color:var(--border)] bg-white/70 text-[color:var(--text)] hover:bg-white",
                          ].join(" ")}
                        >
                          {busyFiles ? "Subiendo..." : "+ Adjuntar"}
                        </span>
                      </label>
                    </div>

                    {selectedArchivos.length === 0 ? (
                      <div className="mt-3 rounded-2xl border border-[color:var(--border)] bg-white/60 p-3 text-sm text-[color:var(--muted2)]">
                        No hay archivos adjuntos en esta consulta.
                      </div>
                    ) : (
                      <div className="mt-3 space-y-2">
                        {selectedArchivos.map((x) => {
                          const isImg = (x.mime || "").startsWith("image/");
                          return (
                            <div
                              key={x.id}
                              className="rounded-2xl border border-[color:var(--border)] bg-white/70 p-3"
                            >
                              <div className="flex items-start gap-3">
                                {/* thumb */}
                                <div className="shrink-0">
                                  {isImg ? (
                                    <img
                                      src={x.dataUrl}
                                      alt={x.nombre}
                                      className="h-14 w-14 rounded-xl object-cover border border-[color:var(--border2)]"
                                    />
                                  ) : (
                                    <div className="h-14 w-14 rounded-xl border border-[color:var(--border2)] bg-white/60 flex items-center justify-center text-xs font-extrabold text-[color:var(--muted)]">
                                      PDF
                                    </div>
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="text-sm font-extrabold text-[color:var(--text)] truncate">
                                        {x.nombre}
                                      </div>
                                      <div className="mt-1 text-xs text-[color:var(--muted2)]">
                                        {x.createdAt
                                          ? new Date(x.createdAt).toLocaleString("es-MX")
                                          : "—"}{" "}
                                        • {formatBytes(x.size || 0)}
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      <select
                                        className="rounded-xl border border-[color:var(--border)] bg-white/70 px-3 py-2 text-sm text-[color:var(--text)] outline-none focus:ring-2 focus:ring-[color:var(--brand)]/30"
                                        value={x.tipo || "OTRO"}
                                        onChange={(e) => onCambiarTipoArchivo(x.id, e.target.value)}
                                      >
                                        <option value="RADIOGRAFIA">Radiografía</option>
                                        <option value="LAB">Laboratorio</option>
                                        <option value="RECETA_ADJUNTA">Receta (PDF/Imagen)</option>
                                        <option value="FOTO_CLINICA">Foto clínica</option>
                                        <option value="OTRO">Otro</option>
                                      </select>

                                      <Button variant="soft" onClick={() => abrirArchivo(x)}>
                                        Ver
                                      </Button>
                                      <Button variant="danger" onClick={() => onEliminarArchivo(x.id)}>
                                        Eliminar
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </Card>
                </div>
              </div>
            )}
          </Card>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Expediente del paciente"
        subtitle="Resumen del paciente e historial."
        right={
          <>
            <Button variant="ghost" onClick={() => nav("/pacientes")}>
              Volver
            </Button>
            <Button variant="soft" onClick={() => setEdit(true)}>
              Editar datos
            </Button>
          </>
        }
      />

      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-lg font-extrabold">{patient.nombre}</div>
            <div className="text-sm text-[color:var(--muted2)]">
              {patient.telefono || "—"} • {patient.email || "—"}
            </div>
          </div>
          <Badge tone="neutral">ID: {patient.id.slice(0, 8)}…</Badge>
        </div>
      </Card>

      <Tabs items={tabItems} />

      <Modal open={edit} onClose={() => setEdit(false)} title="Editar paciente">
        <PatientForm
          initial={patient}
          onCancel={() => setEdit(false)}
          onSubmit={(payload) =>
            dispatch({
              type: "patient/update",
              payload: { id: patient.id, patch: payload },
            })
          }
        />
      </Modal>

      {/* Modal Receta */}
      <Modal
        open={openReceta}
        onClose={() => {
          setOpenReceta(false);
          setRecetaEdit(null);
        }}
        title={recetaEdit?.mode === "edit" ? "Editar receta" : "Nueva receta"}
      >
        <RecetaForm
          initial={
            recetaEdit?.mode === "edit"
              ? recetaEdit.receta
              : recetaEdit?.receta || blankReceta()
          }
          onCancel={() => {
            setOpenReceta(false);
            setRecetaEdit(null);
          }}
          onSubmit={(payload) => onGuardarReceta(payload)}
        />
      </Modal>
    </div>
  );
}

function Info({ label, value, className = "" }) {
  return (
    <div
      className={[
        "rounded-2xl border border-[color:var(--border2)] bg-white/60 p-3",
        className,
      ].join(" ")}
    >
      <div className="text-xs font-semibold text-[color:var(--muted)]">
        {label}
      </div>
      <div className="mt-1 font-semibold text-[color:var(--text)] break-words">
        {value}
      </div>
    </div>
  );
}

function LabeledInput({ label, value, onChange, placeholder = "" }) {
  return (
    <label className="block">
      <div className="text-xs font-semibold text-[color:var(--muted)]">
        {label}
      </div>
      <input
        className="mt-1 w-full rounded-2xl border border-[color:var(--border)] bg-white/70 px-3 py-2 text-sm text-[color:var(--text)] outline-none focus:ring-2 focus:ring-[color:var(--brand)]/30"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function LabeledTextarea({ label, value, onChange, placeholder = "" }) {
  return (
    <label className="block">
      <div className="text-xs font-semibold text-[color:var(--muted)]">
        {label}
      </div>
      <textarea
        className="mt-1 min-h-[110px] w-full resize-y rounded-2xl border border-[color:var(--border)] bg-white/70 px-3 py-2 text-sm text-[color:var(--text)] outline-none focus:ring-2 focus:ring-[color:var(--brand)]/30"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function patchAppt(dispatch, id, patch) {
  dispatch({
    type: "appt/update",
    payload: { id, patch },
  });
}

function patchNested(dispatch, id, key, patch, current) {
  patchAppt(dispatch, id, { [key]: { ...(current || {}), ...patch } });
}

function calcEdad(nacimiento) {
  if (!nacimiento) return "—";
  const d = new Date(nacimiento);
  if (Number.isNaN(d.getTime())) return "—";
  const hoy = new Date();
  let edad = hoy.getFullYear() - d.getFullYear();
  const m = hoy.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < d.getDate())) edad--;
  return edad;
}

/* -------------------------
   Recetas (UI + helpers)
------------------------- */

function RecetaForm({ initial, onCancel, onSubmit }) {
  const [form, setForm] = useState(() => ({
    id: initial?.id || "",
    titulo: initial?.titulo || "Receta",
    medico: initial?.medico || "",
    cedula: initial?.cedula || "",
    indicacionesGenerales: initial?.indicacionesGenerales || "",
    items: Array.isArray(initial?.items) ? initial.items : [
      { medicamento: "", dosis: "", via: "", frecuencia: "", duracion: "", notas: "" },
    ],
  }));

  function change(k, v) {
    setForm((s) => ({ ...s, [k]: v }));
  }

  function changeItem(idx, k, v) {
    setForm((s) => {
      const next = [...s.items];
      next[idx] = { ...next[idx], [k]: v };
      return { ...s, items: next };
    });
  }

  function addItem() {
    setForm((s) => ({
      ...s,
      items: [
        ...s.items,
        { medicamento: "", dosis: "", via: "", frecuencia: "", duracion: "", notas: "" },
      ],
    }));
  }

  function removeItem(idx) {
    setForm((s) => {
      const next = s.items.filter((_, i) => i !== idx);
      return { ...s, items: next.length ? next : s.items };
    });
  }

  function submit(e) {
    e.preventDefault();

    const hasAny = form.items.some((it) => (it.medicamento || "").trim().length > 0);
    if (!hasAny) {
      toast.error("Agrega al menos 1 medicamento");
      return;
    }

    // Limpieza
    const payload = {
      ...form,
      titulo: (form.titulo || "Receta").trim(),
      medico: form.medico.trim(),
      cedula: form.cedula.trim(),
      indicacionesGenerales: form.indicacionesGenerales.trim(),
      items: form.items
        .map((it) => ({
          medicamento: (it.medicamento || "").trim(),
          dosis: (it.dosis || "").trim(),
          via: (it.via || "").trim(),
          frecuencia: (it.frecuencia || "").trim(),
          duracion: (it.duracion || "").trim(),
          notas: (it.notas || "").trim(),
        }))
        .filter((it) => it.medicamento.length > 0),
    };

    onSubmit(payload);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <LabeledInput
          label="Título (opcional)"
          value={form.titulo}
          onChange={(v) => change("titulo", v)}
          placeholder="Ej. Receta / Indicaciones"
        />
        <LabeledInput
          label="Médico"
          value={form.medico}
          onChange={(v) => change("medico", v)}
          placeholder="Ej. Dr(a). Juan Pérez"
        />
        <LabeledInput
          label="Cédula profesional"
          value={form.cedula}
          onChange={(v) => change("cedula", v)}
          placeholder="Ej. 1234567"
        />
      </div>

      <div className="rounded-2xl border border-[color:var(--border)] bg-white/60 p-3">
        <div className="text-sm font-extrabold text-[color:var(--text)]">
          Medicamentos
        </div>

        <div className="mt-3 space-y-3">
          {form.items.map((it, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-[color:var(--border2)] bg-white/70 p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-semibold text-[color:var(--muted)]">
                  Medicamento #{idx + 1}
                </div>
                {form.items.length > 1 ? (
                  <button
                    type="button"
                    className="text-xs font-bold text-rose-600 hover:underline"
                    onClick={() => removeItem(idx)}
                  >
                    Quitar
                  </button>
                ) : null}
              </div>

              <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-3">
                <LabeledInput
                  label="Medicamento"
                  value={it.medicamento}
                  onChange={(v) => changeItem(idx, "medicamento", v)}
                  placeholder="Ej. Ibuprofeno 400mg"
                />
                <LabeledInput
                  label="Dosis"
                  value={it.dosis}
                  onChange={(v) => changeItem(idx, "dosis", v)}
                  placeholder="Ej. 1 tableta"
                />
                <LabeledInput
                  label="Vía"
                  value={it.via}
                  onChange={(v) => changeItem(idx, "via", v)}
                  placeholder="Ej. VO"
                />
                <LabeledInput
                  label="Frecuencia"
                  value={it.frecuencia}
                  onChange={(v) => changeItem(idx, "frecuencia", v)}
                  placeholder="Ej. Cada 8 horas"
                />
                <LabeledInput
                  label="Duración"
                  value={it.duracion}
                  onChange={(v) => changeItem(idx, "duracion", v)}
                  placeholder="Ej. 5 días"
                />
                <LabeledInput
                  label="Notas"
                  value={it.notas}
                  onChange={(v) => changeItem(idx, "notas", v)}
                  placeholder="Ej. Con alimentos"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3">
          <Button type="button" variant="soft" onClick={addItem}>
            + Agregar medicamento
          </Button>
        </div>
      </div>

      <LabeledTextarea
        label="Indicaciones generales (opcional)"
        value={form.indicacionesGenerales}
        onChange={(v) => change("indicacionesGenerales", v)}
        placeholder="Ej. Reposo relativo, hielo 15 min 3 veces al día, etc."
      />

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit">
          Guardar receta
        </Button>
      </div>
    </form>
  );
}

function blankReceta() {
  return {
    titulo: "Receta",
    medico: "",
    cedula: "",
    indicacionesGenerales: "",
    items: [{ medicamento: "", dosis: "", via: "", frecuencia: "", duracion: "", notas: "" }],
  };
}

function previewReceta(r) {
  const items = Array.isArray(r.items) ? r.items : [];
  const first = items[0];
  const lines = [];

  if (items.length) {
    const name = first?.medicamento || "";
    const freq = first?.frecuencia || "";
    const dosis = first?.dosis || "";
    const dur = first?.duracion || "";
    const parts = [name, dosis, freq, dur].filter(Boolean);
    if (parts.length) lines.push(parts.join(" • "));
  }

  if (r.indicacionesGenerales) {
    lines.push(r.indicacionesGenerales);
  }

  return lines.join("\n") || "—";
}

/* -------------------------
   Archivos (helpers)
------------------------- */

function uid() {
  // suficiente para prototipo (sin backend)
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = () => reject(new Error("file_read_error"));
    fr.readAsDataURL(file);
  });
}

function guessTipoByMime(mime, name) {
  const n = (name || "").toLowerCase();
  const m = (mime || "").toLowerCase();

  if (n.includes("rx") || n.includes("radiografia") || n.includes("rayos") || n.includes("xray")) return "RADIOGRAFIA";
  if (n.includes("lab") || n.includes("estudio") || n.includes("analisis")) return "LAB";
  if (n.includes("receta")) return "RECETA_ADJUNTA";
  if (m === "application/pdf") return "OTRO";
  if (m.startsWith("image/")) return "FOTO_CLINICA";
  return "OTRO";
}

function formatBytes(bytes) {
  const b = Number(bytes || 0);
  if (!b) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(b) / Math.log(k));
  return `${(b / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
}
