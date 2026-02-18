import React, { useMemo, useState } from 'react';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { useApp } from '@/app/store';
import toast from 'react-hot-toast';

export function AppointmentForm({ mode = 'create', initial, onSave, onCancel }) {
  const { state, dispatch } = useApp();
  const patients = state.patients;

  const [registrarNuevo, setRegistrarNuevo] = useState(false);

  const [form, setForm] = useState(() => ({
    patientId: initial?.patientId || (patients[0]?.id ?? ''),
    patientNombre: initial?.patientNombre || '',
    motivo: initial?.motivo || '',
    fechaHora: initial?.fechaHora ? initial.fechaHora.slice(0, 16) : '',
    duracionMin: initial?.duracionMin || 45,
    notas: initial?.notas || '',
    estado: initial?.estado || 'AGENDADA',

    // NUEVO: campos para mantener consistencia
    recetas: Array.isArray(initial?.recetas) ? initial.recetas : [],
    archivos: Array.isArray(initial?.archivos) ? initial.archivos : (Array.isArray(initial?.documentos) ? initial.documentos : []),
  }));

  const patientSelected = useMemo(
    () => patients.find((p) => p.id === form.patientId),
    [patients, form.patientId]
  );

  function change(k, v) {
    setForm((s) => ({ ...s, [k]: v }));
  }

  function onSubmit(e) {
    e.preventDefault();

    if (!form.fechaHora) return toast.error('Selecciona fecha y hora');
    if (!form.motivo.trim()) return toast.error('Escribe el motivo');

    let patientId = form.patientId;
    let patientNombre = patientSelected?.nombre || form.patientNombre;

    // Registrar paciente “desde la cita”
    if (registrarNuevo) {
      if (!form.patientNombre.trim()) return toast.error('Nombre del paciente requerido');

      dispatch({
        type: 'patient/add',
        payload: {
          nombre: form.patientNombre.trim(),
          telefono: '',
          email: '',
          nacimiento: '',
          sexo: '',
          notas: '',
        },
      });

      // prototipo en memoria
      const created = { ...state.patients[0] };
      patientId = created.id;
      patientNombre = created.nombre;
    } else {
      if (!patientId) return toast.error('Selecciona paciente');
      patientNombre = patientSelected?.nombre || '';
    }

    const payload = {
      ...form,
      patientId,
      patientNombre,
      fechaHora: new Date(form.fechaHora).toISOString(),
      duracionMin: Number(form.duracionMin || 45),

      // NUEVO: garantizamos que existan
      recetas: Array.isArray(form.recetas) ? form.recetas : [],
      archivos: Array.isArray(form.archivos) ? form.archivos : [],
    };

    if (mode === 'create') {
      dispatch({ type: 'appt/add', payload });
      toast.success('Cita agendada');
    } else {
      onSave?.(payload);
      toast.success('Cita actualizada');
    }

    onCancel?.();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="md:col-span-2 flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-3">
          <div>
            <div className="text-sm font-bold text-slate-100">Paciente</div>
            <div className="text-xs text-slate-400">
              Puedes seleccionar uno existente o registrar uno nuevo sin salir.
            </div>
          </div>
          <Button type="button" variant="soft" onClick={() => setRegistrarNuevo((v) => !v)}>
            {registrarNuevo ? 'Elegir existente' : 'Registrar nuevo'}
          </Button>
        </div>

        {registrarNuevo ? (
          <div className="md:col-span-2">
            <Field label="Nombre del paciente">
              <Input value={form.patientNombre} onChange={(e) => change('patientNombre', e.target.value)} />
            </Field>
          </div>
        ) : (
          <Field label="Paciente">
            <Select value={form.patientId} onChange={(e) => change('patientId', e.target.value)}>
              <option value="">Selecciona...</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </Select>
          </Field>
        )}

        <Field label="Fecha y hora">
          <Input type="datetime-local" value={form.fechaHora} onChange={(e) => change('fechaHora', e.target.value)} />
        </Field>

        <Field label="Duración">
          <Select value={form.duracionMin} onChange={(e) => change('duracionMin', e.target.value)}>
            {[30, 45, 60, 75, 90].map((m) => (
              <option key={m} value={m}>
                {m} min
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Motivo">
          <Input
            value={form.motivo}
            onChange={(e) => change('motivo', e.target.value)}
            placeholder="Ej. dolor, limpieza, revisión..."
          />
        </Field>

        <Field label="Estado">
          <Select value={form.estado} onChange={(e) => change('estado', e.target.value)}>
            <option value="AGENDADA">Agendada</option>
            <option value="COMPLETADA">Completada</option>
            <option value="CANCELADA">Cancelada</option>
          </Select>
        </Field>

        <div className="md:col-span-2">
          <Field label="Notas (opcional)">
            <Textarea value={form.notas} onChange={(e) => change('notas', e.target.value)} />
          </Field>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit">{mode === 'create' ? 'Agendar cita' : 'Guardar cambios'}</Button>
      </div>
    </form>
  );
}
