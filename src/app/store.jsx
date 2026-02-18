import React, { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { mockData, seedAppointments } from './mockData';
import { nanoid } from 'nanoid';

const STORAGE_KEY = 'clinic_admin_v1';

const AppContext = createContext(null);

function initState() {
    const fromLS = localStorage.getItem(STORAGE_KEY);
    if (fromLS) return JSON.parse(fromLS);

    const patients = mockData.patients;
    const appointments = seedAppointments(patients);

    return {
        patients,
        supplies: mockData.supplies,
        appointments,
        incomes: mockData.incomes,
    };
}

function reducer(state, action) {
    switch (action.type) {
        // PACIENTES
        case 'patient/add': {
            const p = { ...action.payload, id: nanoid(), creadoEn: new Date().toISOString() };
            return { ...state, patients: [p, ...state.patients] };
        }
        case 'patient/update': {
            const { id, patch } = action.payload;
            return {
                ...state,
                patients: state.patients.map((p) => (p.id === id ? { ...p, ...patch } : p)),
                appointments: state.appointments.map((a) =>
                    a.patientId === id && patch.nombre ? { ...a, patientNombre: patch.nombre } : a
                ),
            };
        }
        case 'patient/delete': {
            const id = action.payload;
            return {
                ...state,
                patients: state.patients.filter((p) => p.id !== id),
                appointments: state.appointments.filter((a) => a.patientId !== id),
            };
        }

        // INSUMOS
        case 'supply/add': {
            const s = { ...action.payload, id: nanoid(), actualizadoEn: new Date().toISOString() };
            return { ...state, supplies: [s, ...state.supplies] };
        }
        case 'supply/update': {
            const { id, patch } = action.payload;
            return {
                ...state,
                supplies: state.supplies.map((s) =>
                    s.id === id ? { ...s, ...patch, actualizadoEn: new Date().toISOString() } : s
                ),
            };
        }
        case 'supply/delete': {
            const id = action.payload;
            return { ...state, supplies: state.supplies.filter((s) => s.id !== id) };
        }

        // CITAS
        case 'appt/add': {
            const a = { ...action.payload, id: nanoid(), creadoEn: new Date().toISOString() };
            return { ...state, appointments: [a, ...state.appointments] };
        }
        case 'appt/update': {
            const { id, patch } = action.payload;
            return {
                ...state,
                appointments: state.appointments.map((a) => (a.id === id ? { ...a, ...patch } : a)),
            };
        }
        case 'appt/cancel': {
            const id = action.payload;
            return {
                ...state,
                appointments: state.appointments.map((a) => (a.id === id ? { ...a, estado: 'CANCELADA' } : a)),
            };
        }

        default:
            return state;
    }
}

export function AppProvider({ children }) {
    const [state, dispatch] = useReducer(reducer, null, initState);

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }, [state]);

    const api = useMemo(() => ({ state, dispatch }), [state]);

    return <AppContext.Provider value={api}>{children}</AppContext.Provider>;
}

export function useApp() {
    const ctx = useContext(AppContext);
    if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
    return ctx;
}
