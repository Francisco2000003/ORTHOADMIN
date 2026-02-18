import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';

import { AgendaPage } from '@/pages/Agenda/AgendaPage';
import { IngresosPage } from '@/pages/Ingresos/IngresosPage';
import { InsumosPage } from '@/pages/Insumos/InsumosPage';
import { PacientesPage } from '@/pages/Pacientes/PacientesPage';
import { PacienteDetallePage } from '@/pages/Pacientes/PacienteDetallePage';

export default function App() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route path="/" element={<Navigate to="/agenda" replace />} />
        <Route path="/agenda" element={<AgendaPage />} />
        <Route path="/ingresos" element={<IngresosPage />} />
        <Route path="/insumos" element={<InsumosPage />} />
        <Route path="/pacientes" element={<PacientesPage />} />
        <Route path="/pacientes/:id" element={<PacienteDetallePage />} />
        <Route path="*" element={<Navigate to="/agenda" replace />} />
      </Route>
    </Routes>
  );
}
