import React, { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import toast from "react-hot-toast";

/**
 * Wizard de registro/edición de paciente:
 * 1) Datos básicos
 * 2) Antecedentes (NOM-004: heredo-familiares, patológicos, no patológicos)
 * 3) Documentos (Consentimientos)
 * 4) Confirmación
 *
 * Props:
 * - initial?: objeto paciente para editar
 * - onCancel: () => void
 * - onSubmit: (payload) => void
 */
export function PatientForm({ initial, onCancel, onSubmit }) {
  const isEdit = !!initial;

  const defaultValue = useMemo(
    () => ({
      // Ficha de identificación (mínimo práctico)
      nombre: "",
      telefono: "",
      email: "",
      nacimiento: "",
      sexo: "",
      ocupacion: "",
      direccion: "",
      notas: "",

      // NOM-004: antecedentes heredo-familiares
      heredoFamiliares: "",

      // Antecedentes personales patológicos
      antecedentes: {
        diabetes: null,
        presionAlta: null,
        corazon: null, // <-- unificado (antes tu form usaba problemasCorazon)
        alergias: null,
        asma: null,
        cirugiasPrevias: null,
        fracturasAnteriores: null,

        // textos
        otrasEnfermedades: "",
        tratamientosPrevios: "",
        medicamentosActuales: "",
      },

      // Antecedentes personales NO patológicos
      habitos: {
        fumo: null,
        tomoAlcohol: null,
        otrasSustancias: null,
        hagoEjercicio: null,
      },

      // Documentos / consentimientos (checkbox)
      docs: {
        evaluacion: false, // Evaluación médica/terapéutica (ficha)
        consentimiento: false, // Consentimiento informado
        privacidad: false, // Aviso de privacidad
      },
    }),
    []
  );

  const [step, setStep] = useState(0); // 0..3

  const [form, setForm] = useState(() => {
    if (!initial) return defaultValue;

    const ant = initial.antecedentes || {};
    const hab = initial.habitos || {};

    return {
      ...defaultValue,
      ...initial,

      // ficha extra
      ocupacion: initial.ocupacion || "",
      direccion: initial.direccion || "",
      heredoFamiliares: initial.heredoFamiliares || "",

      // normaliza antecedentes soportando pacientes viejos
      antecedentes: {
        ...defaultValue.antecedentes,
        diabetes: ant.diabetes ?? null,
        presionAlta: ant.presionAlta ?? null,
        corazon: ant.corazon ?? ant.problemasCorazon ?? null, // fallback

        alergias: ant.alergias ?? null,
        asma: ant.asma ?? null,
        cirugiasPrevias: ant.cirugiasPrevias ?? null,
        fracturasAnteriores: ant.fracturasAnteriores ?? null,

        otrasEnfermedades: ant.otrasEnfermedades ?? "",
        tratamientosPrevios: ant.tratamientosPrevios ?? initial.antecedentesNotas ?? "",
        medicamentosActuales: ant.medicamentosActuales ?? "",
      },

      // normaliza hábitos soportando viejos
      habitos: {
        ...defaultValue.habitos,
        fumo: hab.fumo ?? null,
        tomoAlcohol: hab.tomoAlcohol ?? null,
        otrasSustancias: hab.otrasSustancias ?? null,
        hagoEjercicio: hab.hagoEjercicio ?? null,
      },

      // docs
      docs: {
        ...defaultValue.docs,
        ...(initial.docs || {}),
      },
    };
  });

  const steps = useMemo(
    () => [
      { key: "basicos", label: "Datos básicos" },
      { key: "antecedentes", label: "Antecedentes" },
      { key: "docs", label: "Documentos" },
      { key: "confirm", label: "Confirmación" },
    ],
    []
  );

  const canGoNext = useMemo(() => {
    if (step === 0) {
      return form.nombre.trim().length >= 3;
    }
    if (step === 2) {
      return form.docs.consentimiento && form.docs.privacidad;
    }
    return true;
  }, [step, form]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateAntecedente(key, value) {
    setForm((prev) => ({
      ...prev,
      antecedentes: { ...(prev.antecedentes || {}), [key]: value },
    }));
  }

  function updateHabito(key, value) {
    setForm((prev) => ({
      ...prev,
      habitos: { ...(prev.habitos || {}), [key]: value },
    }));
  }

  function updateDoc(key, value) {
    setForm((prev) => ({
      ...prev,
      docs: { ...prev.docs, [key]: value },
    }));
  }

  function next() {
    if (!canGoNext) {
      if (step === 0) toast.error("Escribe al menos el nombre completo.");
      if (step === 2) toast.error("Marca Consentimiento y Aviso de privacidad.");
      return;
    }
    setStep((s) => Math.min(s + 1, steps.length - 1));
  }

  function back() {
    setStep((s) => Math.max(s - 1, 0));
  }

  function handleSubmit() {
    const payload = {
      ...form,
      nombre: form.nombre.trim(),
      telefono: (form.telefono || "").trim(),
      email: (form.email || "").trim(),
      ocupacion: (form.ocupacion || "").trim(),
      direccion: (form.direccion || "").trim(),
      heredoFamiliares: (form.heredoFamiliares || "").trim(),
      notas: (form.notas || "").trim(),
      antecedentes: {
        ...(form.antecedentes || {}),
        otrasEnfermedades: (form.antecedentes?.otrasEnfermedades || "").trim(),
        tratamientosPrevios: (form.antecedentes?.tratamientosPrevios || "").trim(),
        medicamentosActuales: (form.antecedentes?.medicamentosActuales || "").trim(),
      },
    };

    onSubmit(payload);
    toast.success(isEdit ? "Cambios guardados" : "Paciente registrado");
  }

  return (
    <div className="w-full">
      {/* Header wizard */}
      <div className="mb-4">
        <div className="text-sm text-slate-500">
          Paso {step + 1} de {steps.length}
        </div>

        <div className="mt-1 flex flex-wrap gap-2">
          {steps.map((s, idx) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setStep(idx)}
              className={[
                "rounded-full px-3 py-1 text-sm border transition",
                idx === step
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-300",
              ].join(" ")}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      {step === 0 && <StepDatosBasicos form={form} updateField={updateField} />}
      {step === 1 && (
        <StepAntecedentes
          form={form}
          updateAntecedente={updateAntecedente}
          updateHabito={updateHabito}
          updateField={updateField}
        />
      )}
      {step === 2 && <StepDocumentos form={form} updateDoc={updateDoc} />}
      {step === 3 && <StepConfirmacion form={form} />}

      {/* Footer */}
      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        <Button variant="soft" onClick={onCancel}>
          Cancelar
        </Button>

        <div className="flex gap-2 justify-end">
          {step > 0 && (
            <Button variant="soft" onClick={back}>
              Volver
            </Button>
          )}

          {step < steps.length - 1 ? (
            <Button onClick={next} disabled={!canGoNext}>
              Siguiente
            </Button>
          ) : (
            <Button onClick={handleSubmit}>
              {isEdit ? "Guardar cambios" : "Registrar"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* -----------------------------
 * Paso 1: Datos básicos (Ficha)
 * ----------------------------- */
function StepDatosBasicos({ form, updateField }) {
  return (
    <div className="space-y-4">
      <Field label="Nombre completo" required>
        <input
          className={inputClass()}
          value={form.nombre}
          onChange={(e) => updateField("nombre", e.target.value)}
          placeholder="Ej. María Fernanda"
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Teléfono">
          <input
            className={inputClass()}
            value={form.telefono}
            onChange={(e) => updateField("telefono", e.target.value)}
            placeholder="Ej. 55 1234 5678"
          />
        </Field>

        <Field label="Email">
          <input
            className={inputClass()}
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            placeholder="Ej. maria@email.com"
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Nacimiento">
          <input
            type="date"
            className={inputClass()}
            value={form.nacimiento || ""}
            onChange={(e) => updateField("nacimiento", e.target.value)}
          />
        </Field>

        <Field label="Sexo">
          <select
            className={inputClass()}
            value={form.sexo || ""}
            onChange={(e) => updateField("sexo", e.target.value)}
          >
            <option value="">—</option>
            <option value="F">F</option>
            <option value="M">M</option>
            <option value="Otro">Otro</option>
          </select>
        </Field>
      </div>

      {/* Agregados mínimos NOM */}
      <Field label="Ocupación / trabajo">
        <input
          className={inputClass()}
          value={form.ocupacion || ""}
          onChange={(e) => updateField("ocupacion", e.target.value)}
          placeholder="Ej. Empleado, comerciante, estudiante..."
        />
      </Field>

      <Field label="Dirección completa">
        <textarea
          className={textareaClass()}
          value={form.direccion || ""}
          onChange={(e) => updateField("direccion", e.target.value)}
          placeholder="Calle, número, colonia, ciudad..."
          rows={2}
        />
      </Field>

      <Field label="Notas clínicas (resumen)">
        <textarea
          className={textareaClass()}
          value={form.notas || ""}
          onChange={(e) => updateField("notas", e.target.value)}
          placeholder="Motivo general, observaciones iniciales..."
          rows={3}
        />
      </Field>
    </div>
  );
}

/* -----------------------------
 * Paso 2: Antecedentes (NOM)
 * ----------------------------- */
function StepAntecedentes({ form, updateAntecedente, updateHabito, updateField }) {
  const A = form.antecedentes || {};
  const H = form.habitos || {};

  return (
    <div className="space-y-4">
      <div className="text-sm text-slate-500">
        Captura antecedentes conforme a NOM-004 (heredo-familiares, patológicos y no patológicos).
      </div>

      {/* Heredo-familiares */}
      <Field label="Antecedentes heredo-familiares (NOM)" required>
        <textarea
          className={textareaClass()}
          value={form.heredoFamiliares || ""}
          onChange={(e) => updateField("heredoFamiliares", e.target.value)}
          placeholder="Ej. Padre diabético, madre hipertensa, cáncer en abuelos..."
          rows={3}
        />
      </Field>

      <div className="text-sm font-semibold text-slate-900">
        Antecedentes personales patológicos
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <YesNo label="Diabetes" value={A.diabetes} onChange={(v) => updateAntecedente("diabetes", v)} />
        <YesNo label="Presión alta" value={A.presionAlta} onChange={(v) => updateAntecedente("presionAlta", v)} />
        <YesNo label="Problemas del corazón" value={A.corazon} onChange={(v) => updateAntecedente("corazon", v)} />
        <YesNo label="Alergias" value={A.alergias} onChange={(v) => updateAntecedente("alergias", v)} />
        <YesNo label="Asma" value={A.asma} onChange={(v) => updateAntecedente("asma", v)} />
        <YesNo label="Cirugías previas" value={A.cirugiasPrevias} onChange={(v) => updateAntecedente("cirugiasPrevias", v)} />
        <YesNo label="Fracturas anteriores" value={A.fracturasAnteriores} onChange={(v) => updateAntecedente("fracturasAnteriores", v)} />
      </div>

      <Field label="Otras enfermedades (detalle)">
        <textarea
          className={textareaClass()}
          value={A.otrasEnfermedades || ""}
          onChange={(e) => updateAntecedente("otrasEnfermedades", e.target.value)}
          placeholder="Ej. Hipotiroidismo, gastritis, lesión previa..."
          rows={2}
        />
      </Field>

      <Field label="Tratamientos previos (detalle)">
        <textarea
          className={textareaClass()}
          value={A.tratamientosPrevios || ""}
          onChange={(e) => updateAntecedente("tratamientosPrevios", e.target.value)}
          placeholder="Ej. Fisioterapia 2023, infiltración, medicamentos usados..."
          rows={2}
        />
      </Field>

      <Field label="Medicamentos actuales (si aplica)">
        <textarea
          className={textareaClass()}
          value={A.medicamentosActuales || ""}
          onChange={(e) => updateAntecedente("medicamentosActuales", e.target.value)}
          placeholder="Ej. Metformina, losartán, antiinflamatorios..."
          rows={2}
        />
      </Field>

      <div className="text-sm font-semibold text-slate-900">
        Antecedentes personales no patológicos
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <YesNo label="Fumo" value={H.fumo} onChange={(v) => updateHabito("fumo", v)} />
        <YesNo label="Tomo alcohol" value={H.tomoAlcohol} onChange={(v) => updateHabito("tomoAlcohol", v)} />
        <YesNo label="Otras sustancias" value={H.otrasSustancias} onChange={(v) => updateHabito("otrasSustancias", v)} />
        <YesNo label="Hago ejercicio regularmente" value={H.hagoEjercicio} onChange={(v) => updateHabito("hagoEjercicio", v)} />
      </div>
    </div>
  );
}

/* -----------------------------
 * Paso 3: Documentos
 * ----------------------------- */
function StepDocumentos({ form, updateDoc }) {
  const d = form.docs || {};

  return (
    <div className="space-y-4">
      <div className="text-sm text-slate-500">
        Para un registro “profesional”, aquí confirmas que se revisaron/aceptaron los documentos clave.
      </div>

      <DocCheck
        title="Evaluación médica y/o terapéutica"
        desc="Ficha de identificación / evaluación interna (uso del personal de la clínica)."
        checked={d.evaluacion}
        onChange={(v) => updateDoc("evaluacion", v)}
      />

      <DocCheck
        title="Consentimiento informado"
        desc="Autorización para valoración y tratamiento médico o fisioterapéutico."
        checked={d.consentimiento}
        onChange={(v) => updateDoc("consentimiento", v)}
      />

      <DocCheck
        title="Aviso de privacidad"
        desc="Uso y resguardo de datos personales del paciente."
        checked={d.privacidad}
        onChange={(v) => updateDoc("privacidad", v)}
      />

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
        Recomendación: exige al menos <b>Consentimiento</b> y <b>Aviso de privacidad</b> marcados antes de finalizar.
      </div>
    </div>
  );
}

/* -----------------------------
 * Paso 4: Confirmación
 * ----------------------------- */
function StepConfirmacion({ form }) {
  const A = form.antecedentes || {};
  const H = form.habitos || {};
  const d = form.docs || {};

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="text-sm text-slate-500">Resumen</div>
        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SummaryItem label="Nombre" value={form.nombre || "—"} />
          <SummaryItem label="Teléfono" value={form.telefono || "—"} />
          <SummaryItem label="Email" value={form.email || "—"} />
          <SummaryItem label="Nacimiento" value={form.nacimiento || "—"} />
          <SummaryItem label="Sexo" value={form.sexo || "—"} />
          <SummaryItem label="Ocupación" value={form.ocupacion || "—"} />
        </div>

        <div className="mt-3">
          <div className="text-sm font-semibold text-slate-900">Dirección</div>
          <div className="text-sm text-slate-700">{form.direccion || "—"}</div>
        </div>

        <div className="mt-4 text-sm font-semibold text-slate-900">Heredo-familiares (NOM)</div>
        <div className="mt-1 text-sm text-slate-700 whitespace-pre-wrap">
          {form.heredoFamiliares || "—"}
        </div>

        <div className="mt-4 text-sm font-semibold text-slate-900">Patológicos</div>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 text-sm">
          <Mini label="Diabetes" value={yn(A.diabetes)} />
          <Mini label="Presión alta" value={yn(A.presionAlta)} />
          <Mini label="Corazón" value={yn(A.corazon)} />
          <Mini label="Alergias" value={yn(A.alergias)} />
          <Mini label="Asma" value={yn(A.asma)} />
          <Mini label="Cirugías" value={yn(A.cirugiasPrevias)} />
          <Mini label="Fracturas" value={yn(A.fracturasAnteriores)} />
        </div>

        <div className="mt-2 text-sm text-slate-700">
          <span className="font-semibold">Otras enfermedades:</span>{" "}
          {A.otrasEnfermedades ? A.otrasEnfermedades : "—"}
        </div>
        <div className="mt-1 text-sm text-slate-700">
          <span className="font-semibold">Tratamientos previos:</span>{" "}
          {A.tratamientosPrevios ? A.tratamientosPrevios : "—"}
        </div>
        <div className="mt-1 text-sm text-slate-700">
          <span className="font-semibold">Medicamentos actuales:</span>{" "}
          {A.medicamentosActuales ? A.medicamentosActuales : "—"}
        </div>

        <div className="mt-4 text-sm font-semibold text-slate-900">No patológicos</div>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 text-sm">
          <Mini label="Fumo" value={yn(H.fumo)} />
          <Mini label="Alcohol" value={yn(H.tomoAlcohol)} />
          <Mini label="Otras sustancias" value={yn(H.otrasSustancias)} />
          <Mini label="Ejercicio" value={yn(H.hagoEjercicio)} />
        </div>

        <div className="mt-4 text-sm font-semibold text-slate-900">Documentos</div>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3 text-sm">
          <Mini label="Evaluación" value={d.evaluacion ? "Aceptado" : "Pendiente"} />
          <Mini label="Consentimiento" value={d.consentimiento ? "Aceptado" : "Pendiente"} />
          <Mini label="Privacidad" value={d.privacidad ? "Aceptado" : "Pendiente"} />
        </div>

        {form.notas ? (
          <div className="mt-4 text-sm text-slate-700">
            <span className="font-semibold">Notas clínicas:</span> {form.notas}
          </div>
        ) : null}
      </div>

      <div className="text-sm text-slate-500">
        Si todo está bien, finaliza con <b>Registrar</b> / <b>Guardar cambios</b>.
      </div>
    </div>
  );
}

/* -----------------------------
 * Componentes chicos
 * ----------------------------- */
function Field({ label, required, children }) {
  return (
    <label className="block">
      <div className="mb-1 text-sm font-semibold text-slate-900">
        {label} {required ? <span className="text-rose-500">*</span> : null}
      </div>
      {children}
    </label>
  );
}

function YesNo({ label, value, onChange }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <div className="text-sm font-semibold text-slate-900">{label}</div>

      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={() => onChange(true)}
          className={[
            "flex-1 rounded-xl border px-3 py-2 text-sm transition",
            value === true
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-white text-slate-700 border-slate-200 hover:border-slate-300",
          ].join(" ")}
        >
          Sí
        </button>

        <button
          type="button"
          onClick={() => onChange(false)}
          className={[
            "flex-1 rounded-xl border px-3 py-2 text-sm transition",
            value === false
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-white text-slate-700 border-slate-200 hover:border-slate-300",
          ].join(" ")}
        >
          No
        </button>
      </div>

      <div className="mt-2 text-xs text-slate-500">
        Estado: <span className="font-semibold text-slate-700">{yn(value)}</span>
      </div>
    </div>
  );
}

function DocCheck({ title, desc, checked, onChange }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4"
          checked={!!checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900">{title}</div>
          <div className="text-sm text-slate-500">{desc}</div>
        </div>
      </div>
    </div>
  );
}

function SummaryItem({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-sm font-semibold text-slate-900">{value}</div>
    </div>
  );
}

function Mini({ label, value }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2">
      <div className="text-slate-600">{label}</div>
      <div className="font-semibold text-slate-900">{value}</div>
    </div>
  );
}

function yn(v) {
  if (v === true) return "Sí";
  if (v === false) return "No";
  return "—";
}

function inputClass() {
  return "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300";
}

function textareaClass() {
  return "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300";
}
