// WorkforceDrivers.jsx — GPS-based Staff Attendance & Route Monitoring
// Driver data sourced from masterStaffDirectory.js — single source of truth.
import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../services/api';
import { MASTER_DRIVERS } from '../data/masterStaffDirectory';
import KpiExpandableCard from './KpiExpandableCard';
import { useKpiThresholdToasts } from './KpiThresholdToasts';

const CENTER = [16.5193, 80.5033];

// DRIVERS is now sourced from the Master Staff Directory (22 drivers)
const DRIVERS = MASTER_DRIVERS;

const STATUS_CFG = {
  on_duty:    { color: '#22c55e', label: 'On Duty',    dot: '#22c55e' },
  checked_in: { color: '#f59e0b', label: 'Checked In', dot: '#f59e0b' },
  absent:     { color: '#ef4444', label: 'Absent',     dot: '#ef4444' },
};

// ── Helper: flies map to driver position when trackTarget changes ─
function MapFlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], 16, { duration: 1.2 });
  }, [target, map]);
  return null;
}

export default function WorkforceDrivers({ socket, isDark = true }) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [trackTarget, setTrackTarget] = useState(null);
  const [liveData, setLiveData] = useState(DRIVERS);
  const [selectedKpi, setSelectedKpi] = useState(null);

  // Pull live attendance/status/GPS from the DB (/api/attendance/today) and
  // merge it onto the static profile fields (capacity, route description)
  // that the attendance table doesn't carry. Falls back to the static
  // directory if the request fails, so the page never goes empty.
  useEffect(() => {
    let cancelled = false;
    const fetchLive = () => {
      api.getAttendanceToday().then(data => {
        if (cancelled || !data?.records?.length) return;
        setLiveData(prev => prev.map(d => {
          const rec = data.records.find(r => r.driverId === d.id);
          if (!rec) return d;
          const status = rec.attendanceStatus === 'On Duty' ? 'on_duty'
                        : rec.attendanceStatus === 'Checked In' ? 'checked_in' : 'absent';
          return {
            ...d,
            status,
            checkIn: rec.checkIn || d.checkIn,
            trips: rec.trips ?? d.trips,
            completion: rec.completion ?? d.completion,
            lat: rec.lat ?? d.lat,
            lng: rec.lng ?? d.lng,
          };
        }));
      }).catch(() => {/* keep last known / static data */});
    };
    fetchLive();
    const t = setInterval(fetchLive, 15000);
    return () => { cancelled = true; clearInterval(t); };
  }, []);

  // Live GPS pings between polls — vehicleId N corresponds to driver DRV-00N
  useEffect(() => {
    if (!socket) return;
    const onPing = (ping) => {
      const driverId = `DRV-${String(ping.vehicleId).padStart(3, '0')}`;
      setLiveData(prev => prev.map(d => d.id === driverId ? { ...d, lat: ping.lat, lng: ping.lng } : d));
    };
    socket.on('vehicle:update', onPing);
    return () => socket.off('vehicle:update', onPing);
  }, [socket]);

  const onDuty    = liveData.filter(d => d.status === 'on_duty').length;
  const checkedIn = liveData.filter(d => d.status === 'checked_in').length;
  const absent    = liveData.filter(d => d.status === 'absent').length;
  const attendPct = Math.round(((onDuty + checkedIn) / liveData.length) * 100);
  const avgCompletion = Math.round(liveData.filter(d => d.completion > 0).reduce((s, d) => s + d.completion, 0) / liveData.filter(d => d.completion > 0).length);

  useKpiThresholdToasts([
    { id: 'attendance', label: 'Attendance Rate',     value: `${attendPct}%`, status: attendPct >= 90 ? 'ok' : attendPct >= 75 ? 'warn' : 'critical' },
    { id: 'onDuty',      label: 'On Duty',             value: String(onDuty),  status: onDuty >= 15 ? 'ok' : onDuty >= 10 ? 'warn' : 'critical' },
    { id: 'absent',      label: 'Absent',              value: String(absent),  status: absent <= 2 ? 'ok' : absent <= 5 ? 'warn' : 'critical' },
    { id: 'completion',  label: 'Avg Job Completion',  value: `${avgCompletion}%`, status: avgCompletion >= 85 ? 'ok' : avgCompletion >= 70 ? 'warn' : 'critical' },
  ], 'Workforce & Drivers');

  const filtered = useMemo(() => liveData.filter(d => {
    if (filter !== 'all' && d.status !== filter) return false;
    if (search && !d.name.toLowerCase().includes(search.toLowerCase()) && !d.ward.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [liveData, filter, search]);

  // Theme tokens — light mode uses near-black greys for legibility, not washed-out slates
  const panelBg    = isDark ? 'rgba(15,23,42,0.5)'  : '#ffffff';
  const panelBg2   = isDark ? 'rgba(15,23,42,0.7)'  : '#f8fafc';
  const panelBg3   = isDark ? 'rgba(15,23,42,0.8)'  : '#f1f5f9';
  const cardBorder = isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0';
  const border2    = isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0';
  const headingClr = isDark ? '#f8fafc' : '#0f172a';
  const bodyClr    = isDark ? '#94a3b8' : '#1e293b';
  const labelClr   = isDark ? '#475569' : '#334155';
  const mutedClr   = isDark ? '#64748b' : '#334155';
  const inputBg    = isDark ? 'rgba(255,255,255,0.05)' : '#ffffff';
  const inputBorder= isDark ? 'rgba(255,255,255,0.1)'  : '#cbd5e1';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* KPI row — KpiExpandableCard with full drill-down */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <KpiExpandableCard
          label="ATTENDANCE RATE"
          value={`${attendPct}%`}
          status={attendPct >= 90 ? 'ok' : attendPct >= 75 ? 'warn' : 'critical'}
          trend={+(attendPct - 87).toFixed(1)}
          trendSummary={`${onDuty + checkedIn} of ${liveData.length} drivers present today`}
          description={`Percentage of all ${liveData.length} registered drivers (per Master Staff Directory) who have either checked in or are actively on-duty today. DPR minimum is 85%.`}
          insights={`On Duty: ${onDuty} · Checked In: ${checkedIn} · Absent: ${absent}. ${absent > 3 ? 'Coverage below minimum — consider deploying reserve drivers.' : 'Coverage within acceptable range.'}`}
          aiPrediction="Based on Mon–Sat trends, expect 95%+ attendance mid-week. Friday and Monday historically show 5–8% dropout."
          futurePlans="Short-term: SMS alert for no-show drivers at 06:30. Medium-term: biometric attendance at depot gate. Long-term: AI-predicted absenteeism model by Q3."
          onSelect={setSelectedKpi}
          isDark={isDark}
          chartConfig={{
            color: '#38bdf8', xLabel: 'Day', yLabel: 'Attendance', yUnit: '%',
            data: [{x:'Mon',y:88},{x:'Tue',y:91},{x:'Wed',y:85},{x:'Thu',y:93},{x:'Fri',y:87},{x:'Sat',y:82},{x:'Today',y:attendPct}]
          }}
        />
        <KpiExpandableCard
          label="ON DUTY"
          value={String(onDuty)}
          status={onDuty >= 15 ? 'ok' : onDuty >= 10 ? 'warn' : 'critical'}
          trend={onDuty - 14}
          trendSummary={`${onDuty} drivers actively on route · GPS live`}
          description={`Count of drivers currently transmitting live GPS telemetry and marked as active on-route. Target ≥ 15 during peak collection window (06:00–12:00).`}
          insights={`${onDuty} of 22 drivers on road. ${22 - onDuty - absent} checked in but not yet dispatched. Ward coverage: all 22 wards require at least 1 active driver.`}
          aiPrediction="Peak on-duty count typically hits between 07:30–09:00. Dispatch remaining checked-in drivers before 07:00."
          futurePlans="Short-term: auto-dispatch notification at 06:45. Medium-term: geofence-based auto-status update. Long-term: route-optimised dispatch AI."
          onSelect={setSelectedKpi}
          isDark={isDark}
          chartConfig={{
            color: '#a855f7', xLabel: 'Day', yLabel: 'On Duty', yUnit: '',
            data: [{x:'Mon',y:16},{x:'Tue',y:18},{x:'Wed',y:15},{x:'Thu',y:19},{x:'Fri',y:17},{x:'Sat',y:13},{x:'Today',y:onDuty}]
          }}
        />
        <KpiExpandableCard
          label="ABSENT"
          value={String(absent)}
          status={absent <= 2 ? 'ok' : absent <= 5 ? 'warn' : 'critical'}
          trend={-(absent - 2)}
          trendSummary={`${absent} drivers with no GPS ping today`}
          description={`Drivers with no check-in or GPS activity logged today. More than 3 absentees triggers a coverage alert requiring reserve deployment.`}
          insights={`${absent} absent today. ${absent > 3 ? `Ward coverage gap likely — check Wards with single-driver assignment.` : 'Within tolerance. No immediate action required.'}`}
          aiPrediction={`Absenteeism historically peaks on Mondays (+2.3 avg) and post-holidays. ${absent > 3 ? 'Deploy reserve roster immediately.' : 'No intervention needed today.'}`}
          futurePlans="Short-term: reserve driver SMS on-call list. Medium-term: driver wellness tracking. Long-term: predictive absenteeism alerts 24h in advance."
          onSelect={setSelectedKpi}
          isDark={isDark}
          chartConfig={{
            color: '#38bdf8', xLabel: 'Day', yLabel: 'Absent', yUnit: '',
            data: [{x:'Mon',y:4},{x:'Tue',y:2},{x:'Wed',y:3},{x:'Thu',y:1},{x:'Fri',y:3},{x:'Sat',y:5},{x:'Today',y:absent}]
          }}
        />
        <KpiExpandableCard
          label="AVG JOB COMPLETION"
          value={`${avgCompletion}%`}
          status={avgCompletion >= 85 ? 'ok' : avgCompletion >= 70 ? 'warn' : 'critical'}
          trend={+(avgCompletion - 84).toFixed(1)}
          trendSummary={`Route task completion · ${liveData.filter(d => d.completion > 0).length} active drivers`}
          description={`Average percentage of assigned route tasks completed by all active drivers today. Target ≥ 85% to meet daily waste collection SLA.`}
          insights={`Current avg: ${avgCompletion}%. Highest: ${Math.max(...liveData.map(d=>d.completion))}% · Lowest active: ${Math.min(...liveData.filter(d=>d.completion>0).map(d=>d.completion))}%. Drivers below 60% should be flagged for supervisor follow-up.`}
          aiPrediction="Completion rate accelerates after 09:00 and plateaus by 13:00. Afternoon shift extension recommended for wards below 70%."
          futurePlans="Short-term: real-time completion alerts to supervisors. Medium-term: dynamic route reallocation for lagging drivers. Long-term: ML-based route time estimation."
          onSelect={setSelectedKpi}
          isDark={isDark}
          chartConfig={{
            color: '#a855f7', xLabel: 'Day', yLabel: 'Completion', yUnit: '%',
            data: [{x:'Mon',y:82},{x:'Tue',y:86},{x:'Wed',y:79},{x:'Thu',y:91},{x:'Fri',y:88},{x:'Sat',y:84},{x:'Today',y:avgCompletion}]
          }}
        />
      </div>


      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 20, alignItems: 'start' }}>

        {/* GIS map */}
        <div style={{ background: isDark ? 'rgba(15,23,42,0.5)' : '#ffffff', border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}`, borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ padding: '9px 14px', borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0'}`, background: isDark ? 'rgba(15,23,42,0.7)' : '#f8fafc', fontSize: 11, fontWeight: 800, color: isDark ? '#94a3b8' : '#334155' }}>
            STAFF LOCATIONS — LIVE GPS
          </div>
          <MapContainer center={CENTER} zoom={13} style={{ height: 540 }} zoomControl={false}>
            <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" attribution="© CartoDB" />
            <MapFlyTo target={trackTarget} />
            {liveData.map(d => (
              <CircleMarker
                key={d.id}
                center={[d.lat, d.lng]}
                radius={selected?.id === d.id ? 10 : 6}
                pathOptions={{ color: STATUS_CFG[d.status].color, fillColor: STATUS_CFG[d.status].color, fillOpacity: 0.85, weight: selected?.id === d.id ? 3 : 2 }}
                eventHandlers={{ click: () => { setSelected(d); setTrackTarget(null); } }}>
                <Tooltip direction="top" offset={[0, -8]} opacity={0.95}>
                  <div style={{ fontSize: 11 }}><strong>{d.name}</strong><br />{d.ward} · {STATUS_CFG[d.status].label}</div>
                </Tooltip>
              </CircleMarker>
            ))}
          </MapContainer>
          {/* Legend */}
          <div style={{ padding: '8px 14px', display: 'flex', gap: 16, background: isDark ? 'rgba(15,23,42,0.8)' : '#f1f5f9' }}>
            {Object.entries(STATUS_CFG).map(([k, v]) => (
              <span key={k} style={{ fontSize: 10, color: v.color, display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: v.color, display: 'inline-block' }} />{v.label}
              </span>
            ))}
          </div>
        </div>

        {/* Driver detail card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, height: '100%' }}>
          {!selected && (
            <div style={{ flex: 1, minHeight: 540, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', background: isDark ? 'rgba(15,23,42,0.5)' : '#ffffff', border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}`, borderRadius: 12, padding: 24 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: isDark ? '#94a3b8' : '#334155', marginBottom: 6 }}>No driver selected</div>
                <div style={{ fontSize: 11, color: isDark ? '#475569' : '#64748b', lineHeight: 1.6 }}>Click a pin on the map or a row in the roster below to view full driver details here.</div>
              </div>
            </div>
          )}
          {/* Driver Detail Card */}
          {selected && (() => {
            const cfg = STATUS_CFG[selected.status];
            const compColor = selected.completion >= 85 ? '#22c55e' : selected.completion >= 60 ? '#f59e0b' : '#ef4444';
            const isTracking = trackTarget?.id === selected.id;
            return (
              <div style={{ background: isDark ? 'rgba(10,18,36,0.95)' : '#ffffff', border: `1px solid ${cfg.color}40`, borderRadius: 12, overflow: 'hidden', boxShadow: isDark ? `0 0 20px ${cfg.color}18` : '0 1px 6px rgba(0,0,0,0.07)' }}>
                {/* Card header */}
                <div style={{ padding: '12px 16px', background: `${cfg.color}10`, borderBottom: `1px solid ${cfg.color}20`, display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: `${cfg.color}20`, border: `2px solid ${cfg.color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <span style={{ fontSize: 14, fontWeight: 800, color: cfg.color }}>{selected.name.charAt(0)}</span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: headingClr, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{selected.name}</div>
                    <div style={{ fontSize: 10, color: mutedClr }}>{selected.id} · {selected.ward}</div>
                  </div>
                  <span style={{ fontSize: 9, fontWeight: 700, color: cfg.color, background: `${cfg.color}15`, border: `1px solid ${cfg.color}30`, padding: '2px 8px', borderRadius: 10, flexShrink: 0 }}>{cfg.label}</span>
                  <button onClick={() => { setSelected(null); setTrackTarget(null); }} style={{ background: 'none', border: 'none', color: mutedClr, cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: 0, marginLeft: 4 }}>×</button>
                </div>

                {/* Info grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, background: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc' }}>
                  {[
                    { label: 'TRUCK TYPE',    value: selected.truckType,       color: '#38bdf8' },
                    { label: 'CAPACITY',      value: selected.capacity,        color: '#f97316' },
                    { label: 'PLATE NO.',     value: selected.truckNo,         color: headingClr },
                    { label: 'PHONE',         value: selected.phone,           color: '#22c55e' },
                    { label: 'ROUTE',         value: selected.route,           color: bodyClr },
                    { label: 'CHECK-IN',      value: selected.checkIn,         color: bodyClr },
                    { label: 'TRIPS DONE',    value: `${selected.trips} trips`, color: '#f97316' },
                    { label: 'COMPLETION',    value: `${selected.completion}%`, color: compColor },
                  ].map(({ label, value, color }) => (
                    <div key={label} style={{ padding: '9px 12px', background: panelBg, borderBottom: `1px solid ${border2}` }}>
                      <div style={{ fontSize: 8.5, color: labelClr, fontWeight: 700, marginBottom: 2, letterSpacing: '0.4px' }}>{label}</div>
                      <div style={{ fontSize: 11, fontWeight: 700, color }}>{value}</div>
                    </div>
                  ))}
                </div>

                {/* Completion bar */}
                <div style={{ padding: '8px 12px', borderTop: `1px solid ${border2}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: labelClr, marginBottom: 4, fontWeight: 700 }}>
                    <span>ROUTE COMPLETION</span><span style={{ color: compColor }}>{selected.completion}%</span>
                  </div>
                  <div style={{ height: 4, background: isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0', borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ width: `${selected.completion}%`, height: '100%', background: compColor, borderRadius: 2, boxShadow: `0 0 4px ${compColor}` }} />
                  </div>
                </div>

                {/* Action buttons */}
                <div style={{ padding: '10px 12px', display: 'flex', gap: 8, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <button
                    style={{ flex: 1, padding: '7px 0', background: isTracking ? 'rgba(56,189,248,0.25)' : 'rgba(56,189,248,0.10)', border: `1px solid ${isTracking ? '#38bdf8' : 'rgba(56,189,248,0.3)'}`, borderRadius: 7, color: '#38bdf8', fontSize: 11, fontWeight: 800, cursor: 'pointer', letterSpacing: '0.5px' }}
                    onClick={() => setTrackTarget(isTracking ? null : { id: selected.id, lat: selected.lat, lng: selected.lng })}>
                    {isTracking ? 'TRACKING...' : 'TRACK ON MAP'}
                  </button>
                  <button
                    style={{ flex: 1, padding: '7px 0', background: 'rgba(168,85,247,0.08)', border: '1px solid rgba(168,85,247,0.28)', borderRadius: 7, color: '#a855f7', fontSize: 11, fontWeight: 800, cursor: 'pointer', letterSpacing: '0.5px' }}
                    onClick={() => window.alert(`Driver Profile\n\nName: ${selected.name}\nID: ${selected.id}\nWard: ${selected.ward}\nRole: ${selected.role}\n\nTruck: ${selected.truckType}\nPlate: ${selected.truckNo}\nCapacity: ${selected.capacity}\nRoute: ${selected.route}\n\nPhone: ${selected.phone}\nCheck-In: ${selected.checkIn}\nTrips Today: ${selected.trips}\nCompletion: ${selected.completion}%`)}>
                    DETAILS
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Team Snapshot — fills the remaining column height with a quick
              attendance breakdown + top performers, instead of leaving it blank. */}
          <div style={{ background: panelBg, border: `1px solid ${cardBorder}`, borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: bodyClr, letterSpacing: '0.5px' }}>TEAM SNAPSHOT — TODAY</div>

            {/* Attendance distribution bar */}
            <div>
              <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ width: `${(onDuty / liveData.length) * 100}%`, background: STATUS_CFG.on_duty.color }} title={`On Duty: ${onDuty}`} />
                <div style={{ width: `${(checkedIn / liveData.length) * 100}%`, background: STATUS_CFG.checked_in.color }} title={`Checked In: ${checkedIn}`} />
                <div style={{ width: `${(absent / liveData.length) * 100}%`, background: STATUS_CFG.absent.color }} title={`Absent: ${absent}`} />
              </div>
              <div style={{ display: 'flex', gap: 14, marginTop: 8, fontSize: 10, flexWrap: 'wrap' }}>
                {Object.entries(STATUS_CFG).map(([k, v]) => (
                  <span key={k} style={{ color: mutedClr, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: v.color, display: 'inline-block' }} />
                    {v.label}: <strong style={{ color: headingClr }}>{k === 'on_duty' ? onDuty : k === 'checked_in' ? checkedIn : absent}</strong>
                  </span>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 16, paddingTop: 6, borderTop: `1px solid ${border2}` }}>
              <div>
                <div style={{ fontSize: 9, color: labelClr, fontWeight: 700, letterSpacing: '0.4px' }}>ATTENDANCE</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: headingClr }}>{attendPct}%</div>
              </div>
              <div>
                <div style={{ fontSize: 9, color: labelClr, fontWeight: 700, letterSpacing: '0.4px' }}>AVG COMPLETION</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: headingClr }}>{avgCompletion}%</div>
              </div>
            </div>

            {/* Top performers */}
            <div style={{ paddingTop: 6, borderTop: `1px solid ${border2}` }}>
              <div style={{ fontSize: 9, color: labelClr, fontWeight: 700, letterSpacing: '0.4px', marginBottom: 8 }}>TOP PERFORMERS</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[...liveData].filter(d => d.completion > 0).sort((a, b) => b.completion - a.completion).slice(0, 3).map((d, i) => (
                  <div key={d.id} onClick={() => { setSelected(d); setTrackTarget(null); }} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <span style={{ width: 18, height: 18, borderRadius: '50%', background: i === 0 ? 'rgba(245,158,11,0.18)' : isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9', color: i === 0 ? '#f59e0b' : mutedClr, fontSize: 9, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</span>
                    <span style={{ fontSize: 11, color: headingClr, fontWeight: 700, flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.name}</span>
                    <span style={{ fontSize: 11, color: d.completion >= 85 ? '#22c55e' : '#f59e0b', fontWeight: 800 }}>{d.completion}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Driver roster table */}
      <div style={{ background: panelBg, border: `1px solid ${cardBorder}`, borderRadius: 10, overflow: 'hidden' }}>
        <div style={{ padding: '9px 14px', borderBottom: `1px solid ${border2}`, background: panelBg2, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11, fontWeight: 800, color: bodyClr, letterSpacing: '0.5px' }}>DRIVER ROSTER — {new Date().toLocaleDateString('en-IN')}</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name / ward…" style={{ background: inputBg, border: `1px solid ${inputBorder}`, borderRadius: 4, padding: '3px 10px', color: headingClr, fontSize: 11, outline: 'none', marginLeft: 'auto' }} />
          {['all','on_duty','checked_in','absent'].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{ background: filter === f ? 'rgba(56,189,248,0.15)' : 'transparent', border: `1px solid ${filter === f ? '#38bdf8' : inputBorder}`, color: filter === f ? '#38bdf8' : mutedClr, borderRadius: 4, padding: '3px 10px', fontSize: 10, fontWeight: 700, cursor: 'pointer' }}>
              {f === 'all' ? 'All' : STATUS_CFG[f].label}
            </button>
          ))}
        </div>
        <div style={{ overflowX: 'auto', maxHeight: 320, overflowY: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
            <thead style={{ position: 'sticky', top: 0, background: panelBg3 }}>
              <tr>{['ID','Name','Ward','Role','Status','Check-In','Trips','Completion'].map(h => (
                <th key={h} style={{ padding: '7px 12px', textAlign: 'left', color: labelClr, fontWeight: 800, fontSize: 10, borderBottom: `1px solid ${border2}`, whiteSpace: 'nowrap' }}>{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {filtered.map(d => {
                const cfg = STATUS_CFG[d.status];
                return (
                  <tr key={d.id} onClick={() => setSelected(d)} style={{ borderBottom: `1px solid ${border2}`, cursor: 'pointer', background: selected?.id === d.id ? 'rgba(56,189,248,0.06)' : 'transparent' }}>
                    <td style={{ padding: '8px 12px', color: mutedClr, fontFamily: 'monospace' }}>{d.id}</td>
                    <td style={{ padding: '8px 12px', color: headingClr, fontWeight: 700 }}>{d.name}</td>
                    <td style={{ padding: '8px 12px', color: bodyClr }}>{d.ward}</td>
                    <td style={{ padding: '8px 12px', color: bodyClr }}>{d.role}</td>
                    <td style={{ padding: '8px 12px' }}>
                      <span style={{ background: `${cfg.color}18`, color: cfg.color, borderRadius: 4, padding: '2px 8px', fontSize: 10, fontWeight: 800 }}>{cfg.label}</span>
                    </td>
                    <td style={{ padding: '8px 12px', color: bodyClr, fontFamily: 'monospace' }}>{d.checkIn}</td>
                    <td style={{ padding: '8px 12px', color: '#f97316', fontWeight: 700 }}>{d.trips}</td>
                    <td style={{ padding: '8px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ width: 50, height: 5, background: isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ width: `${d.completion}%`, height: '100%', background: d.completion >= 85 ? '#22c55e' : d.completion >= 70 ? '#f59e0b' : '#ef4444', borderRadius: 3 }} />
                        </div>
                        <span style={{ color: bodyClr }}>{d.completion}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── KPI Slide-over Drawer ── */}
      {selectedKpi && (() => {
        const panelBg     = isDark ? 'rgba(10,16,32,0.98)' : '#ffffff';
        const panelBorder = isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0';
        const secBg       = isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc';
        const secBorder   = isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0';
        const labelClr    = isDark ? '#475569' : '#64748b';
        const headingClr  = isDark ? '#f8fafc' : '#0f172a';
        const bodyClr     = isDark ? '#94a3b8' : '#334155';
        const mutedClr    = isDark ? '#64748b' : '#475569';
        const gridLine    = isDark ? 'rgba(255,255,255,0.07)' : '#e2e8f0';
        const lastDot     = isDark ? '#f8fafc' : '#0f172a';
        return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1200, display: 'flex', justifyContent: 'flex-end' }}>
          <div onClick={() => setSelectedKpi(null)} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }} />
          <div style={{ position: 'relative', width: 420, maxWidth: '95vw', height: '100%', background: panelBg, borderLeft: `1px solid ${panelBorder}`, overflowY: 'auto', padding: '28px 24px', display: 'flex', flexDirection: 'column', gap: 20, boxShadow: '-8px 0 40px rgba(0,0,0,0.7)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 10, color: labelClr, fontWeight: 800, letterSpacing: '0.7px', marginBottom: 4 }}>WORKFORCE KPI</div>
                <div style={{ fontSize: 17, fontWeight: 800, color: headingClr }}>{selectedKpi.label}</div>
              </div>
              <button onClick={() => setSelectedKpi(null)} style={{ background: 'none', border: 'none', color: labelClr, fontSize: 22, cursor: 'pointer', lineHeight: 1, padding: 0 }}>×</button>
            </div>

            <div style={{ background: secBg, borderRadius: 8, padding: '16px' }}>
              <div style={{ fontSize: 9, color: labelClr, fontWeight: 800, letterSpacing: '0.6px', marginBottom: 6 }}>DESCRIPTION</div>
              <div style={{ fontSize: 12, color: bodyClr, lineHeight: 1.7 }}>{selectedKpi.description}</div>
            </div>

            <div style={{ background: secBg, borderRadius: 8, padding: '16px' }}>
              <div style={{ fontSize: 9, color: labelClr, fontWeight: 800, letterSpacing: '0.6px', marginBottom: 10 }}>7-DAY TREND</div>
              {selectedKpi.chartConfig?.data && (() => {
                const d = selectedKpi.chartConfig.data;
                const vals = d.map(p => p.y);
                const minV = Math.min(...vals) * 0.95;
                const maxV = Math.max(...vals) * 1.05 || 1;
                const W = 340, H = 110, pad = { l: 36, r: 10, t: 10, b: 28 };
                const iW = W - pad.l - pad.r, iH = H - pad.t - pad.b;
                const xs = d.map((_, i) => pad.l + (i / (d.length - 1)) * iW);
                const ys = d.map(p => pad.t + iH - ((p.y - minV) / (maxV - minV || 1)) * iH);
                const path = xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
                const area = `${path} L${xs[xs.length-1].toFixed(1)},${(pad.t+iH).toFixed(1)} L${xs[0].toFixed(1)},${(pad.t+iH).toFixed(1)} Z`;
                const yTicks = [0, 0.5, 1].map(t => ({ v: (minV + t * (maxV - minV)).toFixed(0), y: pad.t + iH - t * iH }));
                return (
                  <svg width={W} height={H} style={{ overflow: 'visible', maxWidth: '100%' }}>
                    <defs><linearGradient id="wf-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#94a3b8" stopOpacity="0.25" /><stop offset="100%" stopColor="#94a3b8" stopOpacity="0" /></linearGradient></defs>
                    {yTicks.map((t, i) => (
                      <g key={i}>
                        <line x1={pad.l} y1={t.y} x2={pad.l + iW} y2={t.y} stroke={gridLine} strokeWidth="1" />
                        <text x={pad.l - 5} y={t.y + 4} fill={mutedClr} fontSize="9" fontWeight="700" textAnchor="end">{t.v}{selectedKpi.chartConfig.yUnit}</text>
                      </g>
                    ))}
                    {d.map((p, i) => (
                      <text key={i} x={xs[i]} y={H - 6} fill={mutedClr} fontSize="9" fontWeight="700" textAnchor="middle">{p.x}</text>
                    ))}
                    <text x={pad.l - 28} y={pad.t + iH / 2} fill={bodyClr} fontSize="9" fontWeight="700" textAnchor="middle" transform={`rotate(-90,${pad.l - 28},${pad.t + iH / 2})`}>{selectedKpi.chartConfig.yLabel}</text>
                    <path d={area} fill="url(#wf-area)" />
                    <path d={path} fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinejoin="round" />
                    {d.map((p, i) => <circle key={i} cx={xs[i]} cy={ys[i]} r={i === d.length - 1 ? 4 : 2.5} fill={i === d.length - 1 ? lastDot : '#94a3b8'} />)}
                  </svg>
                );
              })()}
              {selectedKpi.chartConfig?.xLabel && <div style={{ textAlign: 'center', fontSize: 9, color: mutedClr, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', marginTop: 4 }}>{selectedKpi.chartConfig.xLabel} →</div>}
              <div style={{ fontSize: 11, color: mutedClr, marginTop: 8 }}>{selectedKpi.trendSummary}</div>
            </div>

            <div style={{ background: secBg, borderRadius: 8, padding: '16px' }}>
              <div style={{ fontSize: 9, color: labelClr, fontWeight: 800, letterSpacing: '0.6px', marginBottom: 6 }}>OPERATIONAL INSIGHTS</div>
              <div style={{ fontSize: 12, color: bodyClr, lineHeight: 1.7 }}>{selectedKpi.insights}</div>
            </div>

            <div style={{ background: secBg, borderRadius: 8, padding: '16px' }}>
              <div style={{ fontSize: 9, color: labelClr, fontWeight: 800, letterSpacing: '0.6px', marginBottom: 6 }}>AI FORECAST & ROADMAP</div>
              <div style={{ fontSize: 12, color: bodyClr, lineHeight: 1.7, marginBottom: 10 }}>{selectedKpi.aiPrediction}</div>
              <div style={{ borderTop: `1px solid ${secBorder}`, paddingTop: 10, fontSize: 12, color: mutedClr, lineHeight: 1.7 }}>{selectedKpi.futurePlans}</div>
            </div>
          </div>
        </div>
        );
      })()}
    </div>
  );
}
