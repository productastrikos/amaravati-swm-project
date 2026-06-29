// frontend/src/components/StaffAttendance.jsx
// GPS-Based Staff / Driver Attendance Tracker
//
// Single source of truth: masterStaffDirectory.js (22 drivers)
// API enriches with live GPS. Fallback ensures all 22 are always shown.
// Absent drivers trigger a DPR-compliance alert banner.

import React, { useState, useEffect, useCallback } from 'react';
import { Users, CheckCircle, AlertTriangle, RefreshCw, Wifi, WifiOff, UserX } from 'lucide-react';
import api from '../services/api';
import { buildAttendanceFallback, MASTER_SUMMARY } from '../data/masterStaffDirectory';

// ── Status config ──────────────────────────────────────────────────
const STATUS_CFG = {
    'On Duty':            { color: '#22c55e', bg: 'rgba(34,197,94,0.10)',   dot: '#22c55e',  badge: 'ON DUTY'     },
    'Checked In':         { color: '#38bdf8', bg: 'rgba(56,189,248,0.08)',  dot: '#38bdf8',  badge: 'CHECKED IN'  },
    'Absent / No Signal': { color: '#ef4444', bg: 'rgba(239,68,68,0.07)',   dot: '#334155',  badge: 'ABSENT'      },
};

// ── Mini bar chart ─────────────────────────────────────────────────
function HistoryBar({ series }) {
    if (!series?.length) return null;
    const maxV = Math.max(...series.map(d => d.vehiclesActive || 0), 1);
    return (
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '40px' }}>
            {series.map((d, i) => {
                const pct = ((d.vehiclesActive || 0) / maxV) * 100;
                return (
                    <div key={i} title={`${d.day}: ${d.vehiclesActive} active`} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div style={{ width: '100%', background: '#38bdf8', height: `${pct}%`, minHeight: 2, borderRadius: '2px 2px 0 0', opacity: 0.5 + (i / series.length) * 0.5 }} />
                    </div>
                );
            })}
        </div>
    );
}

// ── Completion mini-bar ────────────────────────────────────────────
function CompletionBar({ pct, isDark = true }) {
    const c = pct >= 85 ? '#22c55e' : pct >= 60 ? '#f59e0b' : '#ef4444';
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ flex: 1, height: 4, background: isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: c, borderRadius: 2 }} />
            </div>
            <span style={{ fontSize: 10, fontWeight: 700, color: c, width: 30, textAlign: 'right' }}>{pct}%</span>
        </div>
    );
}

// ── Main Component ─────────────────────────────────────────────────
export default function StaffAttendance({ socket, isDark = true }) {
    const [data,    setData]    = useState(null);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sortKey, setSortKey] = useState('attendanceStatus');
    const [sortDir, setSortDir] = useState('asc');
    const [filter,  setFilter]  = useState('all');
    const [search,  setSearch]  = useState('');
    const [liveIds, setLiveIds] = useState(new Set());

    // Theme tokens — light mode uses near-black greys for legibility
    const panelBg    = isDark ? 'rgba(15,23,42,0.6)' : '#ffffff';
    const panelBg2   = isDark ? 'rgba(15,23,42,0.5)' : '#ffffff';
    const panelBg3   = isDark ? 'rgba(15,23,42,0.8)' : '#f1f5f9';
    const cardBorder = isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0';
    const border2    = isDark ? 'rgba(255,255,255,0.03)' : '#f0f4f8';
    const headingClr = isDark ? '#f8fafc' : '#0f172a';
    const bodyClr    = isDark ? '#94a3b8' : '#1e293b';
    const labelClr   = isDark ? '#475569' : '#334155';
    const mutedClr   = isDark ? '#64748b' : '#334155';
    const inputBg    = isDark ? 'rgba(255,255,255,0.05)' : '#ffffff';
    const inputBorder= isDark ? 'rgba(255,255,255,0.1)'  : '#cbd5e1';

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [att, hist] = await Promise.all([
                api.getAttendanceToday(),
                api.getAttendanceHistory(7),
            ]);
            // If API returns fewer than 22 records (DB offline), use fallback
            const useData = (att?.records?.length >= 22) ? att : buildAttendanceFallback();
            setData(useData);
            setHistory(hist?.series?.length ? hist.series : buildHistoryFallback());
        } catch {
            setData(buildAttendanceFallback());
            setHistory(buildHistoryFallback());
        } finally {
            setLoading(false);
        }
    }, []);

    function buildHistoryFallback() {
        return Array.from({ length: 7 }, (_, i) => {
            const d = new Date(Date.now() - (6 - i) * 86400000);
            const base = MASTER_SUMMARY.onDuty;
            return { day: d.toISOString().slice(0, 10), vehiclesActive: base - Math.floor(Math.random() * 3) };
        });
    }

    useEffect(() => { fetchData(); }, [fetchData]);

    useEffect(() => {
        if (!socket) return;
        const handle = (ping) => {
            setLiveIds(prev => new Set([...prev, ping.vehicleId]));
            setTimeout(() => setLiveIds(prev => { const n = new Set(prev); n.delete(ping.vehicleId); return n; }), 3000);
        };
        socket.on('vehicle:update', handle);
        return () => socket.off('vehicle:update', handle);
    }, [socket]);

    const records = data?.records || [];
    const absentDrivers = records.filter(r => r.attendanceStatus === 'Absent / No Signal');

    const filtered = records.filter(r => {
        if (filter !== 'all' && r.attendanceStatus !== filter) return false;
        if (search) {
            const s = search.toLowerCase();
            return (r.driverName || '').toLowerCase().includes(s) ||
                   (r.ward || '').toLowerCase().includes(s) ||
                   (r.registrationNo || '').toLowerCase().includes(s) ||
                   (r.driverId || '').toLowerCase().includes(s);
        }
        return true;
    });

    const sorted = [...filtered].sort((a, b) => {
        const va = a[sortKey] ?? '', vb = b[sortKey] ?? '';
        if (typeof va === 'number') return sortDir === 'asc' ? va - vb : vb - va;
        return sortDir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });

    const toggleSort = (key) => {
        if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        else { setSortKey(key); setSortDir('asc'); }
    };

    const TH = ({ label, k }) => (
        <th onClick={() => toggleSort(k)} style={{
            padding: '9px 10px', fontSize: '9.5px', fontWeight: '800',
            color: sortKey === k ? '#38bdf8' : labelClr,
            textAlign: 'left', cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap',
            borderBottom: `1px solid ${cardBorder}`, letterSpacing: '0.5px',
            background: panelBg3,
        }}>
            {label} {sortKey === k ? (sortDir === 'asc' ? '▲' : '▼') : '⇅'}
        </th>
    );

    const { summary } = data || {};
    const totalRegistered = MASTER_SUMMARY.total; // always 22

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* ── DPR Compliance Alert for absent drivers ──────────── */}
            {!loading && absentDrivers.length > 0 && (
                <div style={{ background: isDark ? 'rgba(239,68,68,0.07)' : 'rgba(254,226,226,0.6)', border: '1px solid rgba(239,68,68,0.3)', borderLeft: '4px solid #ef4444', borderRadius: 8, padding: '10px 14px', display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <AlertTriangle size={15} style={{ color: '#ef4444', flexShrink: 0, marginTop: 1 }} />
                    <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 10, fontWeight: 800, color: isDark ? '#ef4444' : '#b91c1c', letterSpacing: '0.5px', marginBottom: 3 }}>
                            DPR COMPLIANCE ALERT — {absentDrivers.length} DRIVER{absentDrivers.length > 1 ? 'S' : ''} ABSENT / UNACCOUNTED
                        </div>
                        <div style={{ fontSize: 11, color: isDark ? '#fca5a5' : '#b91c1c', lineHeight: 1.5 }}>
                            {absentDrivers.map(d => `${d.driverName || d.registrationNo} (${d.ward})`).join(' · ')}
                        </div>
                        <div style={{ fontSize: 10, color: bodyClr, marginTop: 4 }}>
                            Per DPR Field Staff Monitoring mandate — missing attendance entry triggers supervisor escalation. Verify status immediately.
                        </div>
                    </div>
                </div>
            )}

            {/* ── Summary KPIs ─────────────────────────────────── */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {[
                    { label: 'TOTAL REGISTERED', value: totalRegistered,          color: headingClr, icon: <Users size={14} />,         filterVal: 'all' },
                    { label: 'ON DUTY',           value: summary?.onDuty    ?? 0,  color: '#22c55e', icon: <CheckCircle size={14} />,    filterVal: 'On Duty' },
                    { label: 'CHECKED IN',        value: summary?.checkedIn ?? 0,  color: '#38bdf8', icon: <Wifi size={14} />,           filterVal: 'Checked In' },
                    { label: 'ABSENT',            value: summary?.absent    ?? 0,  color: '#ef4444', icon: <UserX size={14} />,          filterVal: 'Absent / No Signal' },
                ].map(({ label, value, color, icon, filterVal }) => (
                    <div key={label} onClick={() => setFilter(f => f === filterVal ? 'all' : filterVal)}
                        style={{ flex: '1 1 110px', background: panelBg, border: `1px solid ${color}22`, borderRadius: 8, padding: '12px 14px', cursor: 'pointer', transition: 'border-color 0.15s', borderColor: filter === filterVal ? `${color}66` : `${color}22` }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6, color }}>
                            {icon}
                            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.5px' }}>{label}</span>
                        </div>
                        <div style={{ fontSize: 24, fontWeight: 800, color }}>{loading ? '—' : value}</div>
                        {label === 'TOTAL REGISTERED' && (
                            <div style={{ fontSize: 9, color: labelClr, marginTop: 2 }}>Master directory · 22 wards</div>
                        )}
                    </div>
                ))}

                {/* 7-day history sparkbar */}
                <div style={{ flex: '2 1 180px', background: panelBg, border: '1px solid rgba(56,189,248,0.15)', borderRadius: 8, padding: '12px 14px' }}>
                    <div style={{ fontSize: 10, fontWeight: 800, color: labelClr, marginBottom: 8, letterSpacing: '0.5px' }}>7-DAY ACTIVITY</div>
                    <HistoryBar series={history} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                        {history.map(d => (
                            <span key={d.day} style={{ fontSize: 9, color: mutedClr }}>{String(d.day).slice(5)}</span>
                        ))}
                    </div>
                </div>
            </div>

            {/* ── Unified headcount note ───────────────────────────── */}
            {data?.simulated && (
                <div style={{ background: isDark ? 'rgba(56,189,248,0.06)' : 'rgba(224,242,254,0.6)', border: '1px solid rgba(56,189,248,0.25)', borderRadius: 6, padding: '7px 12px', fontSize: 11, color: isDark ? '#38bdf8' : '#0284c7', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Wifi size={12} />
                    Showing simulated attendance for all {totalRegistered} registered drivers. Connect backend for live GPS data.
                </div>
            )}

            {/* ── Toolbar ─────────────────────────────────────── */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11, color: labelClr, fontWeight: 700 }}>
                    {data?.date} — showing {sorted.length} of {records.length} drivers
                    {filter !== 'all' && <span style={{ color: '#38bdf8' }}> · {filter}</span>}
                </span>
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name / ward / plate…"
                    style={{ background: inputBg, border: `1px solid ${inputBorder}`, borderRadius: 4, padding: '4px 10px', color: headingClr, fontSize: 11, outline: 'none', width: 180 }} />
                <button onClick={fetchData} style={{ marginLeft: 'auto', background: 'none', border: '1px solid rgba(56,189,248,0.2)', color: '#38bdf8', borderRadius: 5, padding: '4px 10px', cursor: 'pointer', fontSize: 11, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <RefreshCw size={11} /> Refresh
                </button>
            </div>

            {/* ── Roster table ─────────────────────────────────── */}
            <div style={{ background: panelBg2, border: `1px solid ${cardBorder}`, borderRadius: 8, overflow: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 780 }}>
                    <thead>
                        <tr>
                            <TH label="DRIVER ID"   k="driverId" />
                            <TH label="NAME"         k="driverName" />
                            <TH label="PLATE / TRUCK" k="registrationNo" />
                            <TH label="WARD"         k="ward" />
                            <TH label="STATUS"       k="attendanceStatus" />
                            <TH label="CHECK-IN"     k="checkIn" />
                            <TH label="TRIPS"        k="trips" />
                            <TH label="COMPLETION"   k="completion" />
                            <TH label="GPS PING"     k="minsSincePing" />
                            <th style={{ padding: '9px 10px', fontSize: '9.5px', color: labelClr, fontWeight: '800', borderBottom: `1px solid ${cardBorder}`, background: panelBg3, letterSpacing: '0.5px' }}>LIVE</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            Array.from({ length: 8 }).map((_, i) => (
                                <tr key={i}>
                                    {Array.from({ length: 10 }).map((_, j) => (
                                        <td key={j} style={{ padding: '10px 10px' }}>
                                            <div style={{ height: 11, background: isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0', borderRadius: 3, animation: 'pulse 1.5s infinite' }} />
                                        </td>
                                    ))}
                                </tr>
                            ))
                        ) : sorted.length === 0 ? (
                            <tr><td colSpan={10} style={{ padding: 32, textAlign: 'center', color: mutedClr, fontSize: 13 }}>No records match the current filter.</td></tr>
                        ) : sorted.map(r => {
                            const cfg = STATUS_CFG[r.attendanceStatus] || STATUS_CFG['Absent / No Signal'];
                            const isLive = liveIds.has(r.vehicleId);
                            const isAbsent = r.attendanceStatus === 'Absent / No Signal';
                            const rowBg = isDark ? cfg.bg : (isAbsent ? 'rgba(254,226,226,0.4)' : r.attendanceStatus === 'On Duty' ? 'rgba(220,252,231,0.4)' : 'rgba(224,242,254,0.4)');
                            return (
                                <tr key={r.driverId || r.vehicleId} style={{ background: rowBg, borderBottom: `1px solid ${border2}`, transition: 'background 0.3s', opacity: isAbsent ? 0.85 : 1 }}>
                                    <td style={{ padding: '9px 10px', fontSize: 11, fontWeight: 700, color: mutedClr, fontFamily: 'monospace' }}>{r.driverId || '—'}</td>
                                    <td style={{ padding: '9px 10px', fontSize: 12, fontWeight: 700, color: headingClr, whiteSpace: 'nowrap' }}>
                                        {r.driverName || '—'}
                                        <div style={{ fontSize: 9.5, color: labelClr, fontWeight: 400, marginTop: 1 }}>{r.role || ''}</div>
                                    </td>
                                    <td style={{ padding: '9px 10px' }}>
                                        <div style={{ fontSize: 11, fontWeight: 700, color: headingClr, fontFamily: 'monospace' }}>{r.registrationNo || '—'}</div>
                                        <div style={{ fontSize: 9.5, color: labelClr, marginTop: 1 }}>{r.truckType || ''}</div>
                                    </td>
                                    <td style={{ padding: '9px 10px', fontSize: 12, color: bodyClr }}>{r.ward}</td>
                                    <td style={{ padding: '9px 10px' }}>
                                        <span style={{ background: `${cfg.color}18`, color: cfg.color, border: `1px solid ${cfg.color}33`, borderRadius: 4, padding: '2px 8px', fontSize: 10, fontWeight: 800 }}>
                                            {cfg.badge}
                                        </span>
                                    </td>
                                    <td style={{ padding: '9px 10px', fontSize: 11, color: isAbsent ? '#ef4444' : '#22c55e', fontWeight: 700 }}>{r.checkIn || '—'}</td>
                                    <td style={{ padding: '9px 10px', fontSize: 12, color: '#f97316', fontWeight: 700 }}>{r.trips ?? 0}</td>
                                    <td style={{ padding: '9px 10px', minWidth: 100 }}>
                                        {isAbsent
                                            ? <span style={{ fontSize: 10, color: mutedClr }}>—</span>
                                            : <CompletionBar pct={r.completion || 0} isDark={isDark} />}
                                    </td>
                                    <td style={{ padding: '9px 10px', fontSize: 11, color: r.minsSincePing > 120 ? '#ef4444' : r.minsSincePing > 30 ? '#f59e0b' : '#22c55e' }}>
                                        {r.minsSincePing} min
                                    </td>
                                    <td style={{ padding: '9px 10px' }}>
                                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: isLive ? '#22c55e' : (isDark ? '#1e293b' : '#cbd5e1'), boxShadow: isLive ? '0 0 8px #22c55e' : 'none', transition: 'all 0.3s' }} title={isLive ? 'Live GPS ping' : 'No recent ping'} />
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <style>{`@keyframes pulse { 0%,100%{opacity:.4} 50%{opacity:.8} }`}</style>
        </div>
    );
}
