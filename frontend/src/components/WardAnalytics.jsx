// frontend/src/components/WardAnalytics.jsx
// Ward-wise and Zone-wise Analytical Layer
//
// Features:
//   • Time-scale selector (1h → 1yr) linked to live DB queries
//   • Per-ward incident table (total / pending / resolved / resolution %)
//   • Vehicle deployment breakdown per ward
//   • Missed transfer alerts (vehicles with no weighbridge crossing)
//   • Colour-coded severity rows

import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, AlertTriangle, CheckCircle, Truck, MapPin, Clock, BarChart3 } from 'lucide-react';
import api from '../services/api';

// ── Time-window options — 1 hour to 1 year ──────────────────────────
// Each option maps to `days` for the backend (min 1/24 day shown as hours)
const TIME_WINDOWS = [
    { label: '1 h',    days: 1,   displayUnit: '1 hour' },
    { label: '6 h',    days: 1,   displayUnit: '6 hours' },
    { label: '12 h',   days: 1,   displayUnit: '12 hours' },
    { label: '1 d',    days: 1,   displayUnit: '1 day' },
    { label: '3 d',    days: 3,   displayUnit: '3 days' },
    { label: '1 wk',   days: 7,   displayUnit: '1 week' },
    { label: '2 wk',   days: 14,  displayUnit: '2 weeks' },
    { label: '1 mo',   days: 30,  displayUnit: '1 month' },
    { label: '3 mo',   days: 90,  displayUnit: '3 months' },
    { label: '6 mo',   days: 180, displayUnit: '6 months' },
    { label: '1 yr',   days: 365, displayUnit: '1 year' },
];

// ── Status badge ─────────────────────────────────────────────────────
function Badge({ pct }) {
    const color = pct >= 80 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444';
    return (
        <span style={{
            background: `${color}22`, color, border: `1px solid ${color}44`,
            borderRadius: '4px', padding: '1px 7px', fontSize: '11px', fontWeight: '800',
        }}>
            {pct.toFixed(0)}%
        </span>
    );
}

// ── Skeleton loader row ──────────────────────────────────────────────
function SkeletonRow({ cols, isDark = true }) {
    return (
        <tr>
            {Array.from({ length: cols }).map((_, i) => (
                <td key={i} style={{ padding: '10px 12px' }}>
                    <div style={{ height: '12px', background: isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0', borderRadius: '4px', animation: 'pulse 1.5s infinite' }} />
                </td>
            ))}
        </tr>
    );
}

// ── Main Component ────────────────────────────────────────────────────
export default function WardAnalytics({ missedTransfers = null, isDark = true }) {
    const [windowIdx,     setWindowIdx]    = useState(6);   // default: 1 week
    const [wardData,      setWardData]     = useState(null);
    const [loading,       setLoading]      = useState(true);
    const [error,         setError]        = useState(null);
    const [activeTab,     setActiveTab]    = useState('wards');  // 'wards' | 'missed'
    const [sortKey,       setSortKey]      = useState('total');
    const [sortDir,       setSortDir]      = useState('desc');

    // Theme tokens — light mode uses near-black greys for legibility
    const panelBg    = isDark ? 'rgba(15,23,42,0.6)' : '#ffffff';
    const panelBg2   = isDark ? 'rgba(15,23,42,0.5)' : '#ffffff';
    const panelBg3   = isDark ? 'rgba(15,23,42,0.8)' : '#f1f5f9';
    const cardBorder = isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0';
    const border2    = isDark ? 'rgba(255,255,255,0.04)' : '#f0f4f8';
    const headingClr = isDark ? '#f8fafc' : '#0f172a';
    const bodyClr    = isDark ? '#94a3b8' : '#1e293b';
    const labelClr   = isDark ? '#475569' : '#334155';
    const mutedClr   = isDark ? '#64748b' : '#334155';

    const selectedWindow = TIME_WINDOWS[windowIdx];

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await api.getWardReport(selectedWindow.days);
            setWardData(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [selectedWindow.days]);

    useEffect(() => { fetchData(); }, [fetchData]);

    // ── Sort wards table ───────────────────────────────────────────
    const sortedWards = wardData ? [...wardData.wards].sort((a, b) => {
        const va = sortKey === 'total'   ? a.incidents.total
                 : sortKey === 'pending' ? a.incidents.pending
                 : sortKey === 'pct'     ? a.incidents.resolutionPct
                 : sortKey === 'vehicles'? a.vehicles.active
                 : 0;
        const vb = sortKey === 'total'   ? b.incidents.total
                 : sortKey === 'pending' ? b.incidents.pending
                 : sortKey === 'pct'     ? b.incidents.resolutionPct
                 : sortKey === 'vehicles'? b.vehicles.active
                 : 0;
        return sortDir === 'desc' ? vb - va : va - vb;
    }) : [];

    const toggleSort = (key) => {
        if (sortKey === key) setSortDir(d => d === 'desc' ? 'asc' : 'desc');
        else { setSortKey(key); setSortDir('desc'); }
    };

    const SortIcon = ({ k }) => sortKey === k
        ? <span style={{ color: '#38bdf8', fontSize: '10px' }}>{sortDir === 'desc' ? ' ▼' : ' ▲'}</span>
        : <span style={{ color: isDark ? '#334155' : '#94a3b8', fontSize: '10px' }}> ⇅</span>;

    const TH = ({ label, k, style = {} }) => (
        <th
            onClick={() => toggleSort(k)}
            style={{
                padding: '10px 12px', textAlign: 'left', cursor: 'pointer',
                fontSize: '10px', fontWeight: '800', color: sortKey === k ? '#38bdf8' : labelClr,
                letterSpacing: '0.6px', userSelect: 'none', whiteSpace: 'nowrap',
                borderBottom: `1px solid ${cardBorder}`, ...style,
            }}
        >
            {label}<SortIcon k={k} />
        </th>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* ── Controls bar ────────────────────────────────── */}
            <div style={{
                display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px',
                background: panelBg, border: `1px solid ${cardBorder}`,
                borderRadius: '8px', padding: '12px 16px',
            }}>
                <MapPin size={14} color="#38bdf8" />
                <span style={{ fontSize: '12px', fontWeight: '800', color: headingClr, letterSpacing: '0.5px' }}>
                    WARD / ZONE ANALYTICS
                </span>

                {/* Time-scale slider — 1 hour to 1 year */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '8px' }}>
                    <Clock size={12} color={mutedClr} />
                    <span style={{ fontSize: '11px', color: mutedClr, fontWeight: '700' }}>WINDOW:</span>
                    <input
                        type="range"
                        min="0" max={TIME_WINDOWS.length - 1}
                        value={windowIdx}
                        onChange={e => setWindowIdx(+e.target.value)}
                        style={{ width: '120px', accentColor: '#38bdf8' }}
                    />
                    <span style={{ fontSize: '12px', fontWeight: '800', color: '#38bdf8', minWidth: '36px' }}>
                        {selectedWindow.label}
                    </span>
                </div>

                {/* Sub-tab selector */}
                <div style={{ display: 'flex', gap: '6px', marginLeft: 'auto' }}>
                    {[
                        { key: 'wards',  label: 'Ward Report',       Icon: BarChart3 },
                        { key: 'missed', label: 'Missed Transfers',  Icon: AlertTriangle },
                    ].map(({ key, label, Icon }) => (
                        <button key={key} onClick={() => setActiveTab(key)} style={{
                            background: activeTab === key ? 'rgba(56,189,248,0.15)' : (isDark ? 'rgba(255,255,255,0.04)' : '#f1f5f9'),
                            border:     `1px solid ${activeTab === key ? '#38bdf8' : cardBorder}`,
                            color:      activeTab === key ? '#38bdf8' : mutedClr,
                            borderRadius: '5px', padding: '5px 12px',
                            fontSize: '11px', fontWeight: '700', cursor: 'pointer',
                            display: 'flex', alignItems: 'center', gap: '6px',
                        }}><Icon size={12} strokeWidth={2.25} />{label}</button>
                    ))}
                </div>

                <button onClick={fetchData} style={{
                    background: 'none', border: '1px solid rgba(56,189,248,0.2)',
                    color: '#38bdf8', borderRadius: '5px', padding: '5px 8px',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px',
                    fontSize: '11px',
                }}>
                    <RefreshCw size={11} /> Refresh
                </button>
            </div>

            {error && (
                <div style={{ background: isDark ? 'rgba(239,68,68,0.1)' : 'rgba(254,226,226,0.7)', border: '1px solid #ef4444', borderRadius: '6px', padding: '12px 16px', fontSize: '12px', color: isDark ? '#fca5a5' : '#b91c1c' }}>
                    {error}
                </div>
            )}

            {/* ── Ward Report Table ────────────────────────────── */}
            {activeTab === 'wards' && (
                <div style={{ background: panelBg2, border: `1px solid ${cardBorder}`, borderRadius: '8px', overflow: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '640px' }}>
                        <thead>
                            <tr style={{ background: panelBg3 }}>
                                <TH label="WARD / ZONE"     k="ward"     />
                                <TH label="ROUTE COMPLETION" k="routes"  />
                                <TH label="TOTAL INCIDENTS" k="total"   />
                                <TH label="PENDING"        k="pending"  />
                                <TH label="IN PROGRESS"    k="ip"       />
                                <TH label="RESOLVED"       k="resolved" />
                                <TH label="RESOLUTION %"   k="pct"      />
                                <TH label="ACTIVE VEHICLES" k="vehicles" />
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} cols={8} isDark={isDark} />)
                            ) : sortedWards.length === 0 ? (
                                <tr><td colSpan={8} style={{ padding: '32px', textAlign: 'center', color: mutedClr, fontSize: '13px' }}>
                                    No ward data for this window — check database population.
                                </td></tr>
                            ) : sortedWards.map((w, i) => {
                                const rowBg = w.incidents.pending > 5  ? 'rgba(239,68,68,0.06)'
                                            : w.incidents.pending > 2  ? 'rgba(245,158,11,0.06)'
                                            : 'transparent';
                                return (
                                    <tr key={w.ward} style={{ background: rowBg, borderBottom: `1px solid ${border2}` }}>
                                        <td style={{ padding: '10px 12px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <span style={{
                                                    width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
                                                    background: w.incidents.pending > 5 ? '#ef4444' : w.incidents.pending > 2 ? '#f59e0b' : '#22c55e',
                                                }} />
                                                <span style={{ fontSize: '12px', fontWeight: '700', color: headingClr }}>{w.ward}</span>
                                            </div>
                                        </td>
                                        <td style={{ padding: '10px 12px' }}>
                                            {w.routes ? (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    <div style={{ flex: 1, height: 5, background: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0', borderRadius: 3, overflow: 'hidden', minWidth: 50 }}>
                                                        <div style={{ width: `${w.routes.rate}%`, height: '100%', background: w.routes.rate >= 80 ? '#22c55e' : w.routes.rate >= 60 ? '#f59e0b' : '#ef4444', borderRadius: 3, transition: 'width 0.5s' }} />
                                                    </div>
                                                    <span style={{ fontSize: 11, fontWeight: 700, color: w.routes.rate >= 80 ? '#22c55e' : w.routes.rate >= 60 ? '#f59e0b' : '#ef4444', minWidth: 34 }}>{w.routes.rate}%</span>
                                                </div>
                                            ) : <span style={{ color: mutedClr, fontSize: 11 }}>—</span>}
                                        </td>
                                        <td style={{ padding: '10px 12px', fontSize: '13px', fontWeight: '700', color: headingClr }}>{w.incidents.total}</td>
                                        <td style={{ padding: '10px 12px' }}>
                                            <span style={{ color: w.incidents.pending > 0 ? '#ef4444' : mutedClr, fontSize: '12px', fontWeight: '700' }}>
                                                {w.incidents.pending}
                                            </span>
                                        </td>
                                        <td style={{ padding: '10px 12px', fontSize: '12px', color: '#f59e0b' }}>{w.incidents.inProgress}</td>
                                        <td style={{ padding: '10px 12px', fontSize: '12px', color: '#22c55e' }}>{w.incidents.resolved}</td>
                                        <td style={{ padding: '10px 12px' }}>
                                            <Badge pct={w.incidents.resolutionPct} />
                                        </td>
                                        <td style={{ padding: '10px 12px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                <Truck size={11} color="#38bdf8" />
                                                <span style={{ fontSize: '12px', color: '#38bdf8', fontWeight: '700' }}>{w.vehicles.active}</span>
                                                <span style={{ fontSize: '11px', color: mutedClr }}>/ {w.vehicles.total}</span>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>

                    {/* Summary footer */}
                    {!loading && wardData && (
                        <div style={{
                            padding: '10px 16px', borderTop: `1px solid ${cardBorder}`,
                            display: 'flex', gap: '24px', flexWrap: 'wrap',
                        }}>
                            {[
                                { label: 'Total Wards', val: wardData.wards.length, color: '#38bdf8' },
                                { label: 'Total Incidents', val: wardData.wards.reduce((s, w) => s + w.incidents.total, 0), color: headingClr },
                                { label: 'Critical (Pending > 5)', val: wardData.wards.filter(w => w.incidents.pending > 5).length, color: '#ef4444' },
                                { label: 'Window', val: selectedWindow.displayUnit, color: mutedClr },
                            ].map(({ label, val, color }) => (
                                <div key={label} style={{ fontSize: '11px' }}>
                                    <span style={{ color: labelClr, fontWeight: '700' }}>{label}: </span>
                                    <span style={{ color, fontWeight: '800' }}>{val}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ── Missed Transfers Panel ───────────────────────── */}
            {activeTab === 'missed' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {(!missedTransfers || (missedTransfers.missedTransfers?.length === 0 && missedTransfers.stalledVehicles?.length === 0)) ? (
                        <div style={{ textAlign: 'center', padding: '32px', color: mutedClr }}>
                            <CheckCircle size={28} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.4 }} />
                            <span style={{ fontSize: '13px' }}>All vehicles recorded weighbridge crossings within the window</span>
                        </div>
                    ) : (
                        <>
                            {/* Missed weighbridge crossings */}
                            {missedTransfers?.missedTransfers?.length > 0 && (
                                <div style={{ background: isDark ? 'rgba(239,68,68,0.06)' : 'rgba(254,226,226,0.6)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px', overflow: 'hidden' }}>
                                    <div style={{ padding: '10px 14px', borderBottom: '1px solid rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <AlertTriangle size={13} color="#ef4444" />
                                        <span style={{ fontSize: '11px', fontWeight: '800', color: isDark ? '#ef4444' : '#b91c1c' }}>
                                            NO WEIGHBRIDGE CROSSING — {missedTransfers.missedTransfers.length} VEHICLE(S)
                                        </span>
                                        <span style={{ fontSize: '10px', color: mutedClr, marginLeft: 'auto' }}>
                                            Window: last {missedTransfers.windowHours}h
                                        </span>
                                    </div>
                                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                        <thead>
                                            <tr>
                                                {['VEHICLE', 'WARD', 'STATUS', 'GPS AGE', 'LAST CROSSING'].map(h => (
                                                    <th key={h} style={{ padding: '8px 12px', fontSize: '10px', fontWeight: '800', color: labelClr, textAlign: 'left', borderBottom: `1px solid ${border2}` }}>{h}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {missedTransfers.missedTransfers.map(r => (
                                                <tr key={r.vehicleId} style={{ borderBottom: `1px solid ${border2}` }}>
                                                    <td style={{ padding: '9px 12px', fontSize: '12px', fontWeight: '700', color: headingClr }}>{r.registrationNo}</td>
                                                    <td style={{ padding: '9px 12px', fontSize: '12px', color: bodyClr }}>{r.ward}</td>
                                                    <td style={{ padding: '9px 12px' }}>
                                                        <span style={{ color: r.status === 'active' ? '#22c55e' : '#f59e0b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>{r.status}</span>
                                                    </td>
                                                    <td style={{ padding: '9px 12px', fontSize: '12px', color: parseFloat(r.hoursSinceGps) > 2 ? '#ef4444' : bodyClr }}>
                                                        {r.hoursSinceGps}h ago
                                                    </td>
                                                    <td style={{ padding: '9px 12px', fontSize: '11px', color: mutedClr }}>{r.lastWeighbridgeCrossing === 'Never' ? <span style={{ color: '#ef4444' }}>Never</span> : r.lastWeighbridgeCrossing}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {/* Stalled / idle vehicles */}
                            {missedTransfers?.stalledVehicles?.length > 0 && (
                                <div style={{ background: isDark ? 'rgba(245,158,11,0.06)' : 'rgba(254,243,199,0.6)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '8px', overflow: 'hidden' }}>
                                    <div style={{ padding: '10px 14px', borderBottom: '1px solid rgba(245,158,11,0.15)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <AlertTriangle size={13} color="#f59e0b" />
                                        <span style={{ fontSize: '11px', fontWeight: '800', color: isDark ? '#f59e0b' : '#b45309' }}>
                                            STALLED ON ROUTE — {missedTransfers.stalledVehicles.length} VEHICLE(S) IDLE &gt; 30 MIN
                                        </span>
                                    </div>
                                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                        <thead>
                                            <tr>
                                                {['VEHICLE', 'WARD', 'IDLE TIME', 'SPEED'].map(h => (
                                                    <th key={h} style={{ padding: '8px 12px', fontSize: '10px', fontWeight: '800', color: labelClr, textAlign: 'left', borderBottom: `1px solid ${border2}` }}>{h}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {missedTransfers.stalledVehicles.map(r => (
                                                <tr key={r.vehicleId} style={{ borderBottom: `1px solid ${border2}` }}>
                                                    <td style={{ padding: '9px 12px', fontSize: '12px', fontWeight: '700', color: headingClr }}>{r.registrationNo}</td>
                                                    <td style={{ padding: '9px 12px', fontSize: '12px', color: bodyClr }}>{r.ward}</td>
                                                    <td style={{ padding: '9px 12px', fontSize: '12px', color: '#f59e0b', fontWeight: '700' }}>{r.idleMinutes} min</td>
                                                    <td style={{ padding: '9px 12px', fontSize: '12px', color: bodyClr }}>{r.speedKmph} km/h</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}

            <style>{`
                @keyframes pulse { 0%,100%{opacity:.4} 50%{opacity:.8} }
            `}</style>
        </div>
    );
}
