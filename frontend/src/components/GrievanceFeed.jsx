// frontend/src/components/GrievanceFeed.jsx
// Real-Time Telemetry & Alert Feed — Command & Control Layer
//
// Displays a live scrolling feed of:
//   • New grievance / complaint events (via Socket.IO 'data-update' complaint events)
//   • Route deviation exception alerts ('exception:deviation')
//   • Weighbridge crossing notifications ('data-update' weighbridge)
//
// Also shows the three analytical KPI cards:
//   • Daily Waste Tonnage
//   • Fleet Utilization
//   • Incident Resolution Rate
//
// Props:
//   socket          connected Socket.IO client instance (or null)
//   analytics       { tonnage, fleet, incidents } from useFleetController hook
//   deviations      current deviation array for badge count

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AlertTriangle, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react';

// ── Constants ──────────────────────────────────────────────────────
const MAX_FEED_ITEMS = 50;   // cap the feed so DOM doesn't grow unbounded

// ── Severity config ────────────────────────────────────────────────
const SEV = {
  deviation:   { color: '#f97316', bg: 'rgba(249,115,22,0.1)',  icon: null,  label: 'ROUTE DEVIATION' },
  grievance:   { color: '#ef4444', bg: 'rgba(239,68,68,0.1)',   icon: null,  label: 'GRIEVANCE' },
    weighbridge: { color: '#38bdf8', bg: 'rgba(56,189,248,0.08)', icon: '⚖️',  label: 'WEIGHBRIDGE' },
    info:        { color: '#94a3b8', bg: 'rgba(148,163,184,0.06)', icon: 'ℹ️', label: 'INFO' },
};

// ── Mini KPI Card ─────────────────────────────────────────────────
function KpiMiniCard({ icon, label, value, sub, color = '#38bdf8', loading }) {
    return (
        <div style={{
            flex: '1 1 160px',
            background: 'rgba(15,23,42,0.6)',
            border:     `1px solid ${color}33`,
            borderRadius: '8px', padding: '14px 16px',
            display: 'flex', flexDirection: 'column', gap: '6px',
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color }}>{icon}</span>
                <span style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', letterSpacing: '0.7px' }}>
                    {label}
                </span>
            </div>
            {loading ? (
                <div style={{ height: '22px', background: 'rgba(255,255,255,0.06)', borderRadius: '4px', animation: 'pulse 1.5s infinite' }} />
            ) : (
                <div style={{ fontSize: '22px', fontWeight: '800', color, lineHeight: 1 }}>{value ?? '—'}</div>
            )}
            {sub && (
                <div style={{ fontSize: '11px', color: '#475569' }}>{sub}</div>
            )}
        </div>
    );
}

// ── Feed Item ─────────────────────────────────────────────────────
function FeedItem({ item, onDismiss, isDark = true }) {
    const sev = SEV[item.type] || SEV.info;
    const bg = isDark ? sev.bg : sev.bg.replace(/0\.\d+\)/, '0.12)');
    return (
        <div style={{
            display: 'flex', alignItems: 'flex-start', gap: '10px',
            padding: '10px 14px',
            background: bg,
            borderLeft: `3px solid ${sev.color}`,
            borderRadius: '6px',
            animation: 'slideIn 0.25s ease',
        }}>
            <span style={{ fontSize: '16px', flexShrink: 0, marginTop: '1px' }}>{sev.icon}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                    <span style={{ fontSize: '10px', fontWeight: '800', color: sev.color, letterSpacing: '0.6px' }}>
                        {sev.label}
                    </span>
                    <span style={{ fontSize: '10px', color: isDark ? '#475569' : '#334155', flexShrink: 0, marginLeft: '8px' }}>
                        {new Date(item.ts).toLocaleTimeString()}
                    </span>
                </div>
                <div style={{ fontSize: '12px', color: isDark ? '#cbd5e1' : '#1e293b', lineHeight: 1.5 }}>
                    {item.message}
                </div>
                {item.detail && (
                    <div style={{ fontSize: '11px', color: isDark ? '#64748b' : '#334155', marginTop: '2px' }}>
                        {item.detail}
                    </div>
                )}
            </div>
            <button
                onClick={() => onDismiss(item.id)}
                style={{
                    background: 'none', border: 'none', color: isDark ? '#475569' : '#64748b',
                    cursor: 'pointer', fontSize: '14px', flexShrink: 0, lineHeight: 1,
                }}
                title="Dismiss"
            >×</button>
        </div>
    );
}

// ── Main Component ─────────────────────────────────────────────────
export default function GrievanceFeed({ socket, analytics = {}, deviations = [], liveAlerts = [], isDark = true }) {
    const [feedItems, setFeedItems] = useState([]);
    const [collapsed, setCollapsed] = useState(false);
    const feedRef = useRef(null);
    const seenAlertIds = useRef(new Set());

    // ── Sync liveAlerts from hook into feed (deduplicated) ────────
    useEffect(() => {
        liveAlerts.forEach(alert => {
            if (!seenAlertIds.current.has(alert.id)) {
                seenAlertIds.current.add(alert.id);
                const typeMap = { deviation: 'deviation', weighbridge: 'weighbridge', grievance: 'grievance', 'missed-transfer': 'deviation', info: 'info' };
                setFeedItems(prev => [{
                    id:      alert.id,
                    type:    typeMap[alert.level] || 'info',
                    ts:      new Date(alert.ts).getTime(),
                    message: alert.message,
                    detail:  '',
                }, ...prev].slice(0, MAX_FEED_ITEMS));
            }
        });
    }, [liveAlerts]);

    // ── Push a new item to the top of the feed ────────────────────
    const pushFeedItem = useCallback((type, message, detail = '') => {
        const item = {
            id:      `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            type,
            ts:      Date.now(),
            message,
            detail,
        };
        setFeedItems(prev => [item, ...prev].slice(0, MAX_FEED_ITEMS));

        // Auto-scroll to top
        if (feedRef.current) feedRef.current.scrollTop = 0;
    }, []);

    // ── Socket listeners ──────────────────────────────────────────
    useEffect(() => {
        if (!socket) return;

        const handleDataUpdate = (msg) => {
            if (msg.type === 'weighbridge') {
                const d = msg.data;
                pushFeedItem(
                    'weighbridge',
                    `Weighbridge crossing recorded — Vehicle #${d.vehicle_id}`,
                    `Net weight: ${parseFloat(d.net_weight_tons || 0).toFixed(2)} t  |  ${new Date(d.entry_time || Date.now()).toLocaleDateString()}`
                );
            }
            if (msg.type === 'complaint') {
                pushFeedItem(
                    'grievance',
                    `New complaint filed: "${msg.data?.title || 'No title'}"`,
                    `Status: ${msg.data?.status || 'Pending'}`
                );
            }
        };

        const handleDeviation = (msg) => {
            if (!msg.violations?.length) return;
            msg.violations.forEach((v) => {
                pushFeedItem(
                    'deviation',
                    `${v.registrationNo} deviated from Ward ${v.assignedWard}`,
                    `Distance: ${v.deviationMetres} m outside boundary`
                );
            });
        };

        socket.on('data-update',         handleDataUpdate);
        socket.on('exception:deviation', handleDeviation);

        return () => {
            socket.off('data-update',         handleDataUpdate);
            socket.off('exception:deviation', handleDeviation);
        };
    }, [socket, pushFeedItem]);

    // ── Seed deviation feed items when prop changes ───────────────
    const prevDeviationsRef = useRef([]);
    useEffect(() => {
        const prev    = prevDeviationsRef.current;
        const prevIds = new Set(prev.map(d => d.vehicleId));
        deviations
            .filter(d => !prevIds.has(d.vehicleId))
            .forEach(d => pushFeedItem(
                'deviation',
                `${d.registrationNo} is ${d.deviationMetres} m outside Ward ${d.assignedWard}`,
                'Exception detected via ST_DWithin boundary check'
            ));
        prevDeviationsRef.current = deviations;
    }, [deviations, pushFeedItem]);

    const dismissItem = useCallback((id) => {
        setFeedItems(prev => prev.filter(item => item.id !== id));
    }, []);

    const clearAll = useCallback(() => setFeedItems([]), []);

    // ── Destructure analytics props ───────────────────────────────
    const { tonnage, fleet, incidents, loading } = analytics;

    const fleetPct = fleet?.utilizationPct ?? null;
    const fleetColor = fleetPct === null ? '#38bdf8'
        : fleetPct >= 85  ? '#22c55e'
        : fleetPct >= 70  ? '#f59e0b'
        : '#ef4444';

    const resPct  = incidents?.resolutionRatePct ?? null;
    const resColor = resPct === null ? '#38bdf8'
        : resPct >= 80 ? '#22c55e'
        : resPct >= 60 ? '#f59e0b'
        : '#ef4444';

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>

            {/* ── Live Alert Feed ─────────────────────────────── */}
            <div style={{
                background: isDark ? 'rgba(15,23,42,0.5)' : '#ffffff',
                border:     `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}`,
                borderRadius: collapsed ? '10px' : '10px 10px 10px 10px',
                overflow: 'hidden',
                marginBottom: collapsed ? 0 : '12px',
            }}>
                {/* Feed header */}
                <div style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '8px 14px',
                    borderBottom: collapsed ? 'none' : `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}`,
                    background: isDark ? 'rgba(15,23,42,0.7)' : '#f8fafc',
                    cursor: 'pointer',
                }} onClick={() => setCollapsed(c => !c)}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <AlertTriangle size={13} color="#f59e0b" />
                        <span style={{ fontSize: '11px', fontWeight: '800', color: isDark ? '#f8fafc' : '#0f172a', letterSpacing: '0.5px' }}>
                            LIVE ALERT FEED
                        </span>
                        {feedItems.length > 0 && (
                            <span style={{
                                background: '#ef4444', color: '#fff',
                                borderRadius: '10px', padding: '1px 6px',
                                fontSize: '10px', fontWeight: '800',
                            }}>
                                {feedItems.length}
                            </span>
                        )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {feedItems.length > 0 && !collapsed && (
                            <button
                                onClick={e => { e.stopPropagation(); clearAll(); }}
                                style={{
                                    background: 'none', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#cbd5e1'}`,
                                    color: isDark ? '#64748b' : '#334155', borderRadius: '5px', padding: '2px 8px',
                                    fontSize: '10px', cursor: 'pointer', fontWeight: '700',
                                }}
                            >
                                Clear All
                            </button>
                        )}
                        <span style={{ color: isDark ? '#475569' : '#334155', display: 'flex' }}>
                            {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                        </span>
                    </div>
                </div>
                {!collapsed && (
                <div
                    ref={feedRef}
                    style={{
                        maxHeight: '260px', overflowY: 'auto',
                        padding:   '8px',
                        display:   'flex', flexDirection: 'column', gap: '6px',
                    }}
                >
                    {feedItems.length === 0 ? (
                        <div style={{
                            textAlign: 'center', padding: '24px 20px',
                            color: isDark ? '#475569' : '#334155', fontSize: '12px',
                        }}>
                            <CheckCircle size={20} style={{ opacity: 0.3, marginBottom: '8px', display: 'block', margin: '0 auto 8px' }} />
                            No active alerts — all systems nominal
                        </div>
                    ) : (
                        feedItems.map(item => (
                            <FeedItem key={item.id} item={item} onDismiss={dismissItem} isDark={isDark} />
                        ))
                    )}
                </div>
                )}
            </div>

            <style>{`
                @keyframes slideIn {
                    from { opacity: 0; transform: translateY(-6px); }
                    to   { opacity: 1; transform: translateY(0);    }
                }
                @keyframes pulse {
                    0%, 100% { opacity: 0.4; }
                    50%       { opacity: 0.8; }
                }
            `}</style>
        </div>
    );
}
