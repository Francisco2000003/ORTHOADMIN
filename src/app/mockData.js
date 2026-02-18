import { nanoid } from "nanoid";
import { addDays } from "date-fns";

const now = new Date();
const iso = (d) => d.toISOString();

export const mockData = {
  patients: [
    {
      id: nanoid(),
      nombre: "María Fernanda",
      telefono: "55 1234 5678",
      email: "maria@email.com",
      nacimiento: "1994-06-12",
      sexo: "F",
      notas: "Alergia a penicilina.",
      creadoEn: iso(now),
    },
    {
      id: nanoid(),
      nombre: "Carlos Alberto",
      telefono: "55 9876 5432",
      email: "carlos@email.com",
      nacimiento: "1989-02-03",
      sexo: "M",
      notas: "",
      creadoEn: iso(now),
    },
  ],
  supplies: [
    {
      id: nanoid(),
      nombre: "Guantes (caja)",
      categoria: "Insumo",
      cantidad: 18,
      minimo: 10,
      unidad: "cajas",
      actualizadoEn: iso(now),
    },
    {
      id: nanoid(),
      nombre: "Ibuprofeno 400mg",
      categoria: "Medicamento",
      cantidad: 32,
      minimo: 15,
      unidad: "pzas",
      actualizadoEn: iso(now),
    },
    {
      id: nanoid(),
      nombre: "Jeringas 5ml",
      categoria: "Insumo",
      cantidad: 8,
      minimo: 12,
      unidad: "pzas",
      actualizadoEn: iso(now),
    },
  ],
  appointments: [],
  incomes: [
    { key: "2026-01", ingresos: 125000, pacientes: 210, canceladas: 14 },
    { key: "2025-12", ingresos: 98000, pacientes: 185, canceladas: 11 },
    { key: "2025-11", ingresos: 112500, pacientes: 205, canceladas: 9 },
    { key: "2025-10", ingresos: 91000, pacientes: 170, canceladas: 15 },
    { key: "2025-09", ingresos: 104000, pacientes: 190, canceladas: 12 },
  ],
};

export function seedAppointments(patients) {
  const [p1, p2] = patients;
  return [
    {
      id: nanoid(),
      patientId: p1.id,
      patientNombre: p1.nombre,
      motivo: "Dolor de muela",
      fechaHora: iso(addDays(now, 1)),
      duracionMin: 45,
      estado: "AGENDADA",
      notas: "Primera valoración.",
      creadoEn: iso(now),

      // NUEVO
      recetas: [],
      archivos: [],
    },
    {
      id: nanoid(),
      patientId: p2.id,
      patientNombre: p2.nombre,
      motivo: "Limpieza dental",
      fechaHora: iso(addDays(now, 2)),
      duracionMin: 60,
      estado: "AGENDADA",
      notas: "",
      creadoEn: iso(now),

      // NUEVO
      recetas: [],
      archivos: [],
    },
  ];
}
