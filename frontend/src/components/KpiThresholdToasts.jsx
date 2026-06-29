// KpiThresholdToasts.jsx — inline threshold-alert banner, rendered directly
// below a page's KPI row (never floats over content). Each page computes its
// own small list of { id, label, value, status } and passes it to
// useKpiThresholdToasts(); the hook only fires a new alert when a KPI's
// status changes (not on every re-render), so live data ticking doesn't spam
// the same alert repeatedly. Individual alerts auto-dismiss after 6s; the
// whole banner collapses to nothing when no alerts are active.
import React, { useEffect, useRef, useState } from 'react';
import { useThresholdAlerts } from '../context/ThresholdAlertsContext';

let toastSeq = 0;

const isBreaching = (status) => status === 'critical' || status === 'warn' || status === 'warning';

export function useKpiThresholdToasts(kpis, pageLabel = '') {
  const [toasts, setToasts] = useState([]);
  const prevStatus = useRef({});
  const global = useThresholdAlerts(); // null if no provider mounted — fine, just skips the global log

  useEffect(() => {
    const fresh = [];
    kpis.forEach(k => {
      const prev = prevStatus.current[k.id];
      if (isBreaching(k.status) && prev !== k.status) {
        const status = k.status === 'critical' ? 'critical' : 'warn';
        fresh.push({ toastId: `${k.id}-${++toastSeq}`, label: k.label, value: k.value, status });
        global?.addAlert({ page: pageLabel, label: k.label, value: k.value, status });
      }
      prevStatus.current[k.id] = k.status;
    });
    if (fresh.length) setToasts(prev => [...prev, ...fresh]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(kpis.map(k => [k.id, k.status]))]);

  const dismiss = (toastId) => setToasts(prev => prev.filter(t => t.toastId !== toastId));

  return { toasts, dismiss };
}

export default function KpiThresholdToastStack({ toasts, onDismiss, isDark = true }) {
  useEffect(() => {
    if (!toasts.length) return;
    const timers = toasts.map(t => setTimeout(() => onDismiss(t.toastId), 6000));
    return () => timers.forEach(clearTimeout);
  }, [toasts, onDismiss]);

  if (!toasts.length) return null;

  const hasCritical = toasts.some(t => t.status === 'critical');
  const accent = hasCritical ? '#ef4444' : '#f59e0b';

  return (
    <div style={{
      background: isDark ? `${accent}14` : `${accent}0d`,
      border: `1px solid ${accent}4d`,
      borderRadius: 8,
      padding: '9px 16px',
      display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center',
      animation: 'kpiBannerIn 0.2s ease-out',
      marginBottom: 16,
    }}>
      <span style={{ fontSize: 11, fontWeight: 800, color: isDark ? '#94a3b8' : '#334155', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>THRESHOLD ALERTS</span>
      {toasts.map(t => {
        const critical = t.status === 'critical';
        const c = critical ? '#ef4444' : '#f59e0b';
        return (
          <span key={t.toastId} style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            fontSize: 10, fontWeight: 700,
            background: `${c}1f`, color: isDark ? c : (critical ? '#b91c1c' : '#b45309'),
            borderRadius: 4, padding: '3px 9px',
          }}>
            {critical ? '⛔' : '⚠'} {t.label}{t.value !== undefined && t.value !== null ? ` — ${t.value}` : ''}
            <button onClick={() => onDismiss(t.toastId)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: 12, lineHeight: 1, padding: 0, marginLeft: 2, opacity: 0.7 }}>×</button>
          </span>
        );
      })}
      <style>{`@keyframes kpiBannerIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </div>
  );
}
