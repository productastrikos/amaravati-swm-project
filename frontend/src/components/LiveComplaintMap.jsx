import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ALL_GRIEVANCES, TIME_WINDOWS } from '../data/grievanceData';

const CENTRE = [16.5193, 80.5033];

const STATUS_CFG = {
  open:        { color: '#94a3b8', label: 'Open'        },
  in_progress: { color: '#64748b', label: 'In Progress' },
  resolved:    { color: '#334155', label: 'Resolved'    },
};

function MapRecentre({ centre }) {
  const map = useMap();
  useEffect(() => { map.setView(centre, map.getZoom()); }, [centre, map]);
  return null;
}

export default function LiveComplaintMap() {
  const [timeWindow, setTimeWindow] = useState(TIME_WINDOWS[3]); // default 7 Days
  const [statusFilter, setStatusFilter] = useState('All');
  const [selected, setSelected]     = useState(null);
  const [liveTime, setLiveTime]     = useState('');

  useEffect(() => {
    const tick = () => setLiveTime(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Filter by time window
  const cutoff = new Date(Date.now() - timeWindow.hours * 3600000);
  const inWindow = ALL_GRIEVANCES.filter(g => new Date(g.createdAt) >= cutoff);
  const filtered = statusFilter === 'All' ? inWindow : inWindow.filter(g => {
    if (statusFilter === 'Open')        return g.status === 'open';
    if (statusFilter === 'In Progress') return g.status === 'in_progress';
    if (statusFilter === 'Resolved')    return g.status === 'resolved';
    return true;
  });

  const counts = {
    total:      inWindow.length,
    open:       inWindow.filter(g => g.status === 'open').length,
    inProgress: inWindow.filter(g => g.status === 'in_progress').length,
    resolved:   inWindow.filter(g => g.status === 'resolved').length,
    high:       inWindow.filter(g => g.priority === 'high').length,
  };

  return (
    <section style={{ background: 'rgba(5,10,24,0.95)', border: '1px solid rgba(148,163,184,0.12)', borderRadius: '14px', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ padding: '12px 18px', background: 'rgba(15,23,42,0.7)', borderBottom: '1px solid rgba(148,163,184,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#94a3b8', boxShadow: '0 0 6px #94a3b8', display: 'inline-block', animation: 'telemetryPulse 1.8s infinite' }} />
          <span style={{ fontSize: '13px', fontWeight: '800', color: '#cbd5e1', letterSpacing: '1px', textTransform: 'uppercase' }}>Live Complaint Locations — PostGIS Spatial</span>
          <span style={{ fontSize: '10px', color: '#475569', fontFamily: 'monospace' }}>{liveTime} IST</span>
        </div>
        {/* Status filters */}
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          {['All', 'Open', 'In Progress', 'Resolved'].map(f => (
            <button key={f} onClick={() => setStatusFilter(f)}
              style={{ fontSize: '10px', fontWeight: '700', padding: '4px 10px', borderRadius: '6px', cursor: 'pointer', border: '1px solid', borderColor: statusFilter === f ? '#94a3b8' : 'rgba(100,116,139,0.3)', background: statusFilter === f ? 'rgba(148,163,184,0.12)' : 'transparent', color: statusFilter === f ? '#cbd5e1' : '#475569' }}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* TIME WINDOW row */}
      <div style={{ padding: '8px 18px', background: 'rgba(10,15,30,0.6)', borderBottom: '1px solid rgba(148,163,184,0.06)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '9.5px', fontWeight: '800', color: '#475569', letterSpacing: '0.8px', textTransform: 'uppercase' }}>Time Window:</span>
        {TIME_WINDOWS.map(tw => (
          <button key={tw.label} onClick={() => setTimeWindow(tw)}
            style={{ fontSize: '10px', fontWeight: '700', padding: '3px 10px', borderRadius: '5px', cursor: 'pointer', border: '1px solid', borderColor: timeWindow.label === tw.label ? '#38bdf8' : 'rgba(100,116,139,0.25)', background: timeWindow.label === tw.label ? 'rgba(56,189,248,0.1)' : 'transparent', color: timeWindow.label === tw.label ? '#38bdf8' : '#475569' }}>
            {tw.label}
          </button>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: '9.5px', color: '#334155', fontFamily: 'monospace' }}>{filtered.length} of {ALL_GRIEVANCES.length} records</span>
      </div>

      {/* Summary row */}
      <div style={{ display: 'flex', gap: '1px', background: 'rgba(148,163,184,0.06)', borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
        {[
          { label: 'Total',       val: counts.total,      col: '#94a3b8' },
          { label: 'Open',        val: counts.open,       col: '#94a3b8' },
          { label: 'In Progress', val: counts.inProgress, col: '#64748b' },
          { label: 'Resolved',    val: counts.resolved,   col: '#475569' },
          { label: 'High Prio.',  val: counts.high,       col: '#dc2626' },
        ].map(item => (
          <div key={item.label} style={{ flex: 1, padding: '8px 14px', textAlign: 'center', borderRight: '1px solid rgba(148,163,184,0.06)' }}>
            <div style={{ fontSize: '16px', fontWeight: '800', color: item.col, fontFamily: 'monospace' }}>{item.val}</div>
            <div style={{ fontSize: '9px', color: '#334155', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.6px', marginTop: '2px' }}>{item.label}</div>
          </div>
        ))}
      </div>

      {/* Map + sidebar */}
      <div style={{ display: 'flex', height: '320px' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <MapContainer center={CENTRE} zoom={13} style={{ height: '100%', width: '100%' }} zoomControl={true} attributionControl={false}>
            <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
            <MapRecentre centre={CENTRE} />
            {filtered.map(g => {
              const cfg   = STATUS_CFG[g.status] || STATUS_CFG.open;
              const isSel = selected?.id === g.id;
              return (
                <CircleMarker key={g.id} center={[g.lat, g.lng]}
                  radius={g.priority === 'high' ? 9 : 6}
                  pathOptions={{ color: isSel ? '#f8fafc' : cfg.color, fillColor: cfg.color, fillOpacity: 0.8, weight: isSel ? 2 : 1.2 }}
                  eventHandlers={{ click: () => setSelected(g) }}>
                  <Popup>
                    <div style={{ minWidth: '170px', fontFamily: "'Inter',sans-serif", fontSize: '12px' }}>
                      <div style={{ fontWeight: '700', color: '#1e293b', marginBottom: '4px' }}>{g.type}</div>
                      <div style={{ color: '#64748b', fontSize: '11px' }}>{g.ward} · {g.id}</div>
                      <div style={{ color: '#64748b', fontSize: '11px', marginTop: '2px' }}>{g.citizen}</div>
                      <div style={{ display: 'flex', gap: '6px', marginTop: '6px', alignItems: 'center' }}>
                        <span style={{ fontSize: '10px', fontWeight: '700', padding: '2px 7px', borderRadius: '4px', background: g.status === 'open' ? '#fef2f2' : g.status === 'in_progress' ? '#fff7ed' : '#f0fdf4', color: g.status === 'open' ? '#dc2626' : g.status === 'in_progress' ? '#d97706' : '#16a34a' }}>{STATUS_CFG[g.status]?.label}</span>
                        <span style={{ fontSize: '10px', color: '#94a3b8' }}>{new Date(g.createdAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short' })}</span>
                      </div>
                      {g.resolvedIn && <div style={{ fontSize: '10px', color: '#22c55e', marginTop: '4px' }}>Resolved in {g.resolvedIn}h</div>}
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>
        </div>

        {/* Feed sidebar */}
        <div style={{ width: '220px', flexShrink: 0, background: 'rgba(3,6,18,0.9)', borderLeft: '1px solid rgba(148,163,184,0.08)', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '8px 12px', fontSize: '8.5px', fontWeight: '800', color: '#475569', letterSpacing: '1px', textTransform: 'uppercase', borderBottom: '1px solid rgba(148,163,184,0.06)', position: 'sticky', top: 0, background: 'rgba(3,6,18,0.95)' }}>
            Grievances · {timeWindow.label}
          </div>
          {filtered.slice(0, 16).map((g, i) => {
            const isSel = selected?.id === g.id;
            const cfg   = STATUS_CFG[g.status] || STATUS_CFG.open;
            return (
              <div key={g.id} onClick={() => setSelected(g)}
                style={{ padding: '7px 12px', borderBottom: '1px solid rgba(148,163,184,0.05)', cursor: 'pointer', background: isSel ? 'rgba(148,163,184,0.06)' : 'transparent', borderLeft: isSel ? '2px solid #94a3b8' : '2px solid transparent' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '4px' }}>
                  <span style={{ fontSize: '9.5px', fontWeight: '700', color: '#94a3b8', flex: 1, lineHeight: 1.4 }}>{g.type}</span>
                  <span style={{ fontSize: '9px', color: cfg.color, fontWeight: '700', flexShrink: 0 }}>{g.status === 'open' ? '●' : g.status === 'in_progress' ? '◑' : '○'}</span>
                </div>
                <div style={{ fontSize: '8.5px', color: '#475569', marginTop: '2px' }}>{g.ward} · {g.id}</div>
                {g.priority === 'high' && <div style={{ fontSize: '8px', color: '#dc2626', fontWeight: '800', marginTop: '1px' }}>⚠ HIGH PRIORITY</div>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: '16px', padding: '8px 18px', background: 'rgba(5,10,24,0.9)', borderTop: '1px solid rgba(148,163,184,0.06)', flexWrap: 'wrap', alignItems: 'center' }}>
        {Object.entries(STATUS_CFG).map(([key,cfg]) => (
          <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: cfg.color, display: 'inline-block', border: '1.5px solid rgba(148,163,184,0.4)' }} />
            <span style={{ fontSize: '9.5px', color: '#475569', fontWeight: '700' }}>{cfg.label}</span>
          </div>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: '9px', color: '#334155', fontFamily: 'monospace' }}>Source: Amaravati SWM GRM Portal · PostGIS v3.4</span>
      </div>
    </section>
  );
}
