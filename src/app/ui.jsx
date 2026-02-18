import React, { createContext, useContext, useMemo, useState } from "react";

const UIContext = createContext(null);

export function UIProvider({ children }) {
    const [agendaAnchorDate, setAgendaAnchorDate] = useState(new Date());

    const value = useMemo(
        () => ({ agendaAnchorDate, setAgendaAnchorDate }),
        [agendaAnchorDate]
    );

    return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI() {
    const ctx = useContext(UIContext);
    if (!ctx) throw new Error("useUI debe usarse dentro de UIProvider");
    return ctx;
}
