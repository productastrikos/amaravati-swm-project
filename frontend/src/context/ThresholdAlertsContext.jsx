// ThresholdAlertsContext.jsx — cross-page log of KPI threshold breaches.
// Each page's useKpiThresholdToasts() hook (KpiThresholdToasts.jsx) pushes
// here whenever a KPI crosses into warning/critical, tagged with which page
// it came from. The header's threshold-alert icon reads this list so a
// breach raised on, say, Route Intelligence is visible from any other page.
import React, { createContext, useCallback, useContext, useState } from 'react';

const ThresholdAlertsContext = createContext(null);

let alertSeq = 0;

export function ThresholdAlertsProvider({ children }) {
  const [alerts, setAlerts] = useState([]);

  const addAlert = useCallback((alert) => {
    setAlerts(prev => [{ ...alert, id: `ta-${++alertSeq}`, ts: Date.now() }, ...prev].slice(0, 50));
  }, []);

  const dismissAlert = useCallback((id) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
  }, []);

  const clearAll = useCallback(() => setAlerts([]), []);

  return (
    <ThresholdAlertsContext.Provider value={{ alerts, addAlert, dismissAlert, clearAll }}>
      {children}
    </ThresholdAlertsContext.Provider>
  );
}

export function useThresholdAlerts() {
  return useContext(ThresholdAlertsContext);
}
