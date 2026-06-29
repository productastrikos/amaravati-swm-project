// frontend/src/components/FleetMap.jsx
// GIS Mapping Engine — Operational Layer
//
// Renders a react-leaflet map with:
//   • Real-time vehicle markers (colour-coded by status, live GPS via Socket.IO)
//   • Complaint markers (Pending=red, In Progress=amber, Resolved=green)
//   • Time-scale slider to filter historical complaint incidents
//   • Exception overlays for route-deviation alerts
//
// Props:
//   vehicles        array of vehicle objects (updated live by parent hook)
//   complaints      GeoJSON FeatureCollection from complaints_spatial
//   deviations      array of deviation objects (from exception:deviation socket event)
//   height          CSS height string (default '520px')

import React, { useState, useMemo, useCallback } from 'react';
import {
    MapContainer,
    TileLayer,
    CircleMarker,
    Marker,
    Polyline,
    Popup,
    Tooltip,
    useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Truck, MapPin, AlertTriangle, Route } from 'lucide-react';

// ── Map centre for Amaravati capital region ────────────────────────
const AMARAVATI_CENTER = [16.5193, 80.5033];
const DEFAULT_ZOOM     = 12;

// ── Status → visual config ─────────────────────────────────────────
const VEHICLE_CONFIG = {
    active:      { color: '#22c55e', label: 'Active',      radius: 9 },
    idle:        { color: '#f59e0b', label: 'Idle',        radius: 7 },
    maintenance: { color: '#ef4444', label: 'Maintenance', radius: 7 },
    offline:     { color: '#64748b', label: 'Offline',     radius: 6 },
};

const COMPLAINT_CONFIG = {
    Pending:     { color: '#ef4444', label: 'Pending',     radius: 7 },
    'In Progress':{ color: '#f59e0b', label: 'In Progress', radius: 7 },
    Resolved:    { color: '#22c55e', label: 'Resolved',    radius: 6 },
};

// ── Truck SVG icon factory ─────────────────────────────────────────
function makeTruckIcon(color) {
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
          <circle cx="16" cy="16" r="14" fill="${color}" fill-opacity="0.25" stroke="${color}" stroke-width="2"/>
          <text x="16" y="21" text-anchor="middle" font-size="14" font-family="sans-serif">🚛</text>
        </svg>`;
    return L.divIcon({
        html:        svg,
        className:   '',
        iconSize:    [32, 32],
        iconAnchor:  [16, 16],
        popupAnchor: [0, -16],
    });
}

// ── Time-window slider labels ──────────────────────────────────────
const TIME_STEPS = [
    { label: '1 h',     hours: 1 },
    { label: '6 h',     hours: 6 },
    { label: '12 h',    hours: 12 },
    { label: '1 d',     hours: 24 },
    { label: '3 d',     hours: 72 },
    { label: '1 wk',    hours: 168 },
    { label: '1 mo',    hours: 720 },
    { label: '3 mo',    hours: 2160 },
    { label: '6 mo',    hours: 4320 },
    { label: '1 yr',    hours: 8760 },
];

// ── Helper: recenter control ───────────────────────────────────────
function RecenterButton() {
    const map = useMap();
    return (
        <button
            onClick={() => map.setView(AMARAVATI_CENTER, DEFAULT_ZOOM)}
            title="Re-centre map"
            style={{
                position:     'absolute', bottom: 90, right: 10, zIndex: 1000,
                background:   '#1e293b', border: '1px solid #38bdf8',
                color:        '#38bdf8', borderRadius: '6px', padding: '6px 10px',
                cursor:       'pointer', fontSize: '11px', fontWeight: '700',
            }}
        >
            ⌖ Reset
        </button>
    );
}

// ── Main component ─────────────────────────────────────────────────
export default function FleetMap({
    vehicles      = [],
    complaints    = null,
    deviations    = [],
    vehicleTrails = {},
    height        = '520px',
}) {
    const [timeStepIdx, setTimeStepIdx] = useState(3);
    const [showVehicles,   setShowVehicles]   = useState(true);
    const [showComplaints, setShowComplaints] = useState(true);
    const [showDeviations, setShowDeviations] = useState(true);
    const [showTrails,     setShowTrails]     = useState(true);

    const selectedStep = TIME_STEPS[timeStepIdx];
    const cutoffMs     = Date.now() - selectedStep.hours * 3_600_000;

    // ── Filter complaints by time window ──────────────────────────
    const filteredComplaints = useMemo(() => {
        if (!complaints?.features) return [];
        return complaints.features.filter((f) => {
            const ts = new Date(f.properties.created_at).getTime();
            return ts >= cutoffMs;
        });
    }, [complaints, cutoffMs]);

    const handleSliderChange = useCallback((e) => {
        setTimeStepIdx(parseInt(e.target.value, 10));
    }, []);

    // ── Legend rows ───────────────────────────────────────────────
    const legendItems = [
        { color: '#22c55e', label: 'Vehicle — Active' },
        { color: '#f59e0b', label: 'Vehicle — Idle' },
        { color: '#ef4444', label: 'Vehicle — Maintenance' },
        { color: '#64748b', label: 'Vehicle — Offline' },
        { color: '#ef4444', label: 'Complaint — Pending',     dash: true },
        { color: '#f59e0b', label: 'Complaint — In Progress', dash: true },
        { color: '#22c55e', label: 'Complaint — Resolved',    dash: true },
        { color: '#f97316', label: 'Route Deviation Alert',   star: true },
    ];

    return (
        <div style={{ position: 'relative', width: '100%', borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(56,189,248,0.2)' }}>

            {/* ── Map Controls Bar ─────────────────────────────── */}
            <div style={{
                background: 'rgba(15,23,42,0.92)', padding: '10px 16px',
                display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px',
                borderBottom: '1px solid rgba(56,189,248,0.15)',
            }}>
                {/* Layer toggles */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {[
                        { label: 'Vehicles',   Icon: Truck,         val: showVehicles,   set: setShowVehicles },
                        { label: 'Complaints', Icon: MapPin,        val: showComplaints, set: setShowComplaints },
                        { label: 'Deviations', Icon: AlertTriangle, val: showDeviations, set: setShowDeviations },
                        { label: 'Trails',     Icon: Route,         val: showTrails,     set: setShowTrails },
                    ].map(({ label, Icon, val, set }) => (
                        <button
                            key={label}
                            onClick={() => set(v => !v)}
                            style={{
                                background: val ? 'rgba(56,189,248,0.15)' : 'rgba(255,255,255,0.04)',
                                border:     `1px solid ${val ? '#38bdf8' : 'rgba(255,255,255,0.1)'}`,
                                color:      val ? '#38bdf8' : '#64748b',
                                borderRadius: '5px', padding: '4px 10px',
                                fontSize: '11px', fontWeight: '700', cursor: 'pointer',
                                display: 'flex', alignItems: 'center', gap: '6px',
                            }}
                        >
                            <Icon size={13} strokeWidth={2.25} />
                            {label}
                        </button>
                    ))}
                </div>

                {/* Time-scale slider */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto' }}>
                    <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '700', whiteSpace: 'nowrap' }}>
                        INCIDENT WINDOW:
                    </span>
                    <input
                        type="range"
                        min="0"
                        max={TIME_STEPS.length - 1}
                        value={timeStepIdx}
                        onChange={handleSliderChange}
                        style={{ width: '140px', accentColor: '#38bdf8' }}
                    />
                    <span style={{
                        fontSize: '12px', fontWeight: '800', color: '#38bdf8',
                        minWidth: '36px', textAlign: 'center',
                    }}>
                        {selectedStep.label}
                    </span>
                    <span style={{ fontSize: '11px', color: '#475569' }}>
                        ({filteredComplaints.length} incidents)
                    </span>
                </div>
            </div>

            {/* ── Leaflet Map ────────────────────────────────────── */}
            <MapContainer
                center={AMARAVATI_CENTER}
                zoom={DEFAULT_ZOOM}
                style={{ height, width: '100%' }}
                zoomControl={true}
                scrollWheelZoom={true}
            >
                <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                    attribution='&copy; <a href="https://carto.com/">CARTO</a>'
                    subdomains="abcd"
                    maxZoom={19}
                />

                {/* ── Vehicle GPS Trail Polylines ──────────────── */}
                {showTrails && Object.entries(vehicleTrails).map(([vehicleId, trail]) => {
                    if (trail.length < 2) return null;
                    const cfg = VEHICLE_CONFIG[
                        vehicles.find(v => v.id === parseInt(vehicleId, 10))?.status
                    ] || VEHICLE_CONFIG.active;
                    return (
                        <Polyline
                            key={`trail-${vehicleId}`}
                            positions={trail}
                            pathOptions={{ color: cfg.color, weight: 2, opacity: 0.5, dashArray: '4 6' }}
                        />
                    );
                })}

                {/* ── Vehicle Markers ───────────────────────────── */}
                {showVehicles && vehicles.map((v) => {
                    if (!v.latitude || !v.longitude) return null;
                    const cfg = VEHICLE_CONFIG[v.status] || VEHICLE_CONFIG.offline;
                    return (
                        <Marker
                            key={v.id}
                            position={[parseFloat(v.latitude), parseFloat(v.longitude)]}
                            icon={makeTruckIcon(cfg.color)}
                        >
                            <Tooltip permanent={false} direction="top">
                                {v.registration_no}
                            </Tooltip>
                            <Popup>
                                <div style={{ fontSize: '12px', lineHeight: '1.7' }}>
                                    <strong>{v.registration_no}</strong><br />
                                    Type:   {v.vehicle_type}<br />
                                    Status: <span style={{ color: cfg.color, fontWeight: 700 }}>{v.status?.toUpperCase()}</span><br />
                                    Ward:   {v.assigned_ward || '—'}<br />
                                    Speed:  {v.speed_kmph} km/h<br />
                                    Fuel:   {v.fuel_level_pct}%<br />
                                    <span style={{ color: '#94a3b8', fontSize: '11px' }}>
                                        Updated: {v.updated_at ? new Date(v.updated_at).toLocaleTimeString() : '—'}
                                    </span>
                                </div>
                            </Popup>
                        </Marker>
                    );
                })}

                {/* ── Complaint Markers ─────────────────────────── */}
                {showComplaints && filteredComplaints.map((f) => {
                    const [lng, lat] = f.geometry.coordinates;
                    const status     = f.properties.status || 'Pending';
                    const cfg        = COMPLAINT_CONFIG[status] || COMPLAINT_CONFIG.Pending;
                    return (
                        <CircleMarker
                            key={f.properties.id}
                            center={[lat, lng]}
                            radius={cfg.radius}
                            pathOptions={{
                                color:       cfg.color,
                                fillColor:   cfg.color,
                                fillOpacity: 0.55,
                                weight:      2,
                            }}
                        >
                            <Popup>
                                <div style={{ fontSize: '12px', lineHeight: '1.7' }}>
                                    <strong>{f.properties.title || 'Complaint'}</strong><br />
                                    {f.properties.description}<br />
                                    Status: <span style={{ color: cfg.color, fontWeight: 700 }}>{status}</span><br />
                                    <span style={{ color: '#94a3b8', fontSize: '11px' }}>
                                        {new Date(f.properties.created_at).toLocaleString()}
                                    </span>
                                </div>
                            </Popup>
                        </CircleMarker>
                    );
                })}

                {/* ── Deviation Alert Markers ───────────────────── */}
                {showDeviations && deviations.map((d) => (
                    <CircleMarker
                        key={`dev-${d.vehicleId}`}
                        center={[d.lat, d.lng]}
                        radius={14}
                        pathOptions={{
                            color:       '#f97316',
                            fillColor:   '#f97316',
                            fillOpacity: 0.2,
                            weight:      2.5,
                            dashArray:   '5, 4',
                        }}
                    >
                        <Popup>
                            <div style={{ fontSize: '12px', lineHeight: '1.7' }}>
                                <strong style={{ color: '#f97316' }}>ROUTE DEVIATION</strong><br />
                                Vehicle: {d.registrationNo}<br />
                                Ward:    {d.assignedWard}<br />
                                <span style={{ color: '#ef4444', fontWeight: 700 }}>
                                    {d.deviationMetres} m outside boundary
                                </span>
                            </div>
                        </Popup>
                    </CircleMarker>
                ))}

                <RecenterButton />
            </MapContainer>

            {/* ── Legend ─────────────────────────────────────────── */}
            <div style={{
                position: 'absolute', bottom: 12, left: 12, zIndex: 1000,
                background: 'rgba(15,23,42,0.88)', border: '1px solid rgba(56,189,248,0.15)',
                borderRadius: '8px', padding: '10px 14px',
                display: 'flex', flexDirection: 'column', gap: '5px',
            }}>
                {legendItems.map(({ color, label, dash, star }) => (
                    <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        {star ? (
                            <span style={{ color: '#f97316', fontSize: '12px' }}>⚠</span>
                        ) : (
                            <div style={{
                                width: 10, height: 10, borderRadius: dash ? '2px' : '50%',
                                background: color, border: `2px solid ${color}`,
                                opacity: dash ? 0.6 : 1,
                                flexShrink: 0,
                            }} />
                        )}
                        <span style={{ fontSize: '10px', color: '#94a3b8' }}>{label}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
