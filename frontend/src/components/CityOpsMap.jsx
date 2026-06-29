// frontend/src/components/CityOpsMap.jsx
// City Operations Map — Amaravati Capital Region
// Shows live fleet positions, ward coverage zones, complaint hotspots,
// and smart-bin fill levels using react-leaflet + CartoDB Dark tiles.
// Falls back to a rich deterministic simulation when backend is offline.

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  MapContainer, TileLayer, Marker, CircleMarker,
  Popup, Tooltip, Polyline, useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// ── Amaravati geographic centre ────────────────────────────────────
const CENTER = [16.5193, 80.5033];

// ── Simulated fleet — fully synced with WorkforceDrivers data ─────
// Driver IDs, names, phones, truck types, plate numbers, capacities,
// routes and GPS coordinates all mirror the WorkforceDrivers DRIVERS array.
const BASE_FLEET = [
  // DRV-001
  { id: 'VM-001', driverId: 'DRV-001', driverName: 'Ravi Kumar',      phone: '+91 94400 11201', truckNo: 'AP 39 AB 0101',
    type: 'Compactor Truck', capacity: '8 T',  route: 'Ward 1–3',   checkpoints: 12, status: 'active',
    lat: 16.5120, lng: 80.5010, speed: 28.4, fuel: 72, ward: 'Ward 1',  trips: 4, completion: 92 },
  // DRV-002
  { id: 'VM-002', driverId: 'DRV-002', driverName: 'Suresh Babu',     phone: '+91 94400 11202', truckNo: 'AP 39 AB 0202',
    type: 'Tipper Truck',    capacity: '6 T',  route: 'Ward 2–4',   checkpoints: 10, status: 'active',
    lat: 16.5180, lng: 80.5060, speed: 32.1, fuel: 58, ward: 'Ward 2',  trips: 5, completion: 88 },
  // DRV-004
  { id: 'VM-003', driverId: 'DRV-004', driverName: 'Prasad Rao',      phone: '+91 94400 11204', truckNo: 'AP 39 AB 0404',
    type: 'Dumper Truck',    capacity: '10 T', route: 'Ward 4–5',   checkpoints: 9,  status: 'active',
    lat: 16.5300, lng: 80.5070, speed: 18.7, fuel: 85, ward: 'Ward 4',  trips: 3, completion: 95 },
  // DRV-006
  { id: 'VM-004', driverId: 'DRV-006', driverName: 'Srinivas Murthy', phone: '+91 94400 11206', truckNo: 'AP 39 AB 0606',
    type: 'Compactor Truck', capacity: '8 T',  route: 'Ward 6',     checkpoints: 11, status: 'active',
    lat: 16.5090, lng: 80.5090, speed: 24.6, fuel: 44, ward: 'Ward 6',  trips: 4, completion: 91 },
  // DRV-007
  { id: 'VM-005', driverId: 'DRV-007', driverName: 'Venkat Raju',     phone: '+91 94400 11207', truckNo: 'AP 39 AB 0707',
    type: 'Tipper Truck',    capacity: '6 T',  route: 'Ward 7–8',   checkpoints: 10, status: 'active',
    lat: 16.5260, lng: 80.4980, speed: 5.0,  fuel: 63, ward: 'Ward 7',  trips: 5, completion: 84, trafficNote: 'Heavy — NH-16 junction' },
  // DRV-009
  { id: 'VM-006', driverId: 'DRV-009', driverName: 'Rajesh Patil',    phone: '+91 94400 11209', truckNo: 'AP 39 AB 0909',
    type: 'Dumper Truck',    capacity: '10 T', route: 'Ward 9–10',  checkpoints: 8,  status: 'active',
    lat: 16.5140, lng: 80.5150, speed: 36.8, fuel: 77, ward: 'Ward 9',  trips: 3, completion: 89 },
  // DRV-011 (checked_in → idle)
  { id: 'VM-007', driverId: 'DRV-011', driverName: 'Deepak Nair',     phone: '+91 94400 11211', truckNo: 'AP 39 AB 1111',
    type: 'Compactor Truck', capacity: '8 T',  route: 'Ward 11',    checkpoints: 9,  status: 'idle',
    lat: 16.5070, lng: 80.5040, speed: 0.0,  fuel: 88, ward: 'Ward 11', trips: 2, completion: 60 },
  // DRV-013
  { id: 'VM-008', driverId: 'DRV-013', driverName: 'Santosh Kumar',   phone: '+91 94400 11213', truckNo: 'AP 39 AB 1313',
    type: 'Compactor Truck', capacity: '8 T',  route: 'Ward 13–14', checkpoints: 12, status: 'active',
    lat: 16.5190, lng: 80.4950, speed: 29.2, fuel: 42, ward: 'Ward 13', trips: 5, completion: 98 },
  // DRV-016
  { id: 'VM-009', driverId: 'DRV-016', driverName: 'Mahesh Yadav',    phone: '+91 94400 11216', truckNo: 'AP 39 AB 1616',
    type: 'Compactor Truck', capacity: '8 T',  route: 'Ward 16–17', checkpoints: 10, status: 'active',
    lat: 16.5380, lng: 80.4990, speed: 22.3, fuel: 68, ward: 'Ward 16', trips: 4, completion: 82 },
  // DRV-018 (absent → maintenance)
  { id: 'VM-010', driverId: 'DRV-018', driverName: 'Sai Prasad',      phone: '+91 94400 11218', truckNo: 'AP 39 AB 1818',
    type: 'Compactor Truck', capacity: '8 T',  route: 'Ward 18 (reassigned)', checkpoints: 5, status: 'maintenance',
    lat: 16.5230, lng: 80.4930, speed: 0.0,  fuel: 30, ward: 'Ward 18', trips: 0, completion: 0 },
  // DRV-019
  { id: 'VM-011', driverId: 'DRV-019', driverName: 'Nagaraju P.',     phone: '+91 94400 11219', truckNo: 'AP 39 AB 1919',
    type: 'Dumper Truck',    capacity: '10 T', route: 'Ward 19–20', checkpoints: 8,  status: 'active',
    lat: 16.5160, lng: 80.5180, speed: 14.9, fuel: 55, ward: 'Ward 19', trips: 3, completion: 94 },
  // DRV-022
  { id: 'VM-012', driverId: 'DRV-022', driverName: 'Balaji Rao',      phone: '+91 94400 11222', truckNo: 'AP 39 AB 2222',
    type: 'Tipper Truck',    capacity: '6 T',  route: 'Ward 22',    checkpoints: 8,  status: 'active',
    lat: 16.5200, lng: 80.5080, speed: 29.2, fuel: 42, ward: 'Ward 22', trips: 4, completion: 91 },
];

// ── Smart bin clusters (simulated) ────────────────────────────────
const SMART_BINS = [
  { id: 'BIN-A01', label: 'Vijayawada Gate',   lat: 16.5320, lng: 80.5220, fill: 87, wards: 'Ward 1-2' },
  { id: 'BIN-A02', label: 'Admin Core B12',    lat: 16.5160, lng: 80.5010, fill: 92, wards: 'Ward 4-5' },
  { id: 'BIN-B01', label: 'Secretariat Zone',  lat: 16.5250, lng: 80.4920, fill: 45, wards: 'Ward 13'  },
  { id: 'BIN-B02', label: 'Capital Blvd',      lat: 16.5400, lng: 80.5300, fill: 68, wards: 'Ward 7-8' },
  { id: 'BIN-C01', label: 'Amaravati Market',  lat: 16.5090, lng: 80.5430, fill: 78, wards: 'Ward 16'  },
  { id: 'BIN-C02', label: 'Undavalli Bridge',  lat: 16.5000, lng: 80.5260, fill: 31, wards: 'Ward 10'  },
  { id: 'BIN-D01', label: 'Thulluru Sector 5', lat: 16.5480, lng: 80.4800, fill: 56, wards: 'Ward 19'  },
  { id: 'BIN-D02', label: 'Nelapadu Junction', lat: 16.5560, lng: 80.5140, fill: 72, wards: 'Ward 9'   },
];

// ── Status colour mapping ──────────────────────────────────────────
const STATUS_COLOR = {
  active:      '#22c55e',
  idle:        '#f59e0b',
  maintenance: '#ef4444',
  offline:     '#64748b',
};

// ── Truck SVG marker factory ───────────────────────────────────────
function makeTruckIcon(color, selected = false) {
  const size = selected ? 38 : 30;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="${size}" height="${size}">
    <circle cx="18" cy="18" r="16" fill="${color}" fill-opacity="${selected ? '0.45' : '0.2'}" stroke="${color}" stroke-width="${selected ? '2.5' : '1.8'}"/>
    <text x="18" y="23" text-anchor="middle" font-size="15" font-family="sans-serif">🚛</text>
  </svg>`;
  return L.divIcon({ html: svg, className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2], popupAnchor: [0, -size / 2] });
}

// ── Recenter control ───────────────────────────────────────────────
function RecenterBtn() {
  const map = useMap();
  return (
    <div className="leaflet-top leaflet-right" style={{ marginTop: '60px' }}>
      <div className="leaflet-control leaflet-bar">
        <a href="#" title="Recenter" role="button" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '30px', height: '30px', fontSize: '14px', textDecoration: 'none', color: '#1a1a2e' }}
          onClick={e => { e.preventDefault(); map.setView(CENTER, 12); }}>⌖</a>
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────
export default function CityOpsMap({ vehicles = [], height = '480px' }) {
  const [filter, setFilter] = useState('all'); // 'all' | 'active' | 'idle' | 'maintenance'
  const [showBins, setShowBins] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [tick, setTick] = useState(0);
  const fleetRef = useRef(BASE_FLEET.map(v => ({ ...v })));

  // ── Animate vehicle positions (simulated live movement) ──────────
  useEffect(() => {
    const interval = setInterval(() => {
      fleetRef.current = fleetRef.current.map(v => {
        if (v.status !== 'active') return v;
        const jitter = 0.0004;
        return {
          ...v,
          lat: v.lat + (Math.random() - 0.5) * jitter,
          lng: v.lng + (Math.random() - 0.5) * jitter,
          speed: Math.max(5, Math.min(45, v.speed + (Math.random() - 0.5) * 3)).toFixed(1),
        };
      });
      setTick(t => t + 1);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // ── Merge live backend vehicles when available ───────────────────
  const displayFleet = useMemo(() => {
    if (vehicles.length > 0) {
      const filtered = vehicles.filter(v => v.latitude && v.longitude);
      return filtered.map((v, idx) => {
          // Cosmetic demo-flavor lookup only (driver name, phone, etc. for the
          // first 12 seed vehicles) — never used to derive the React key, since
          // matching by array position (idx) collided with vehicles whose own
          // numericId also resolved to the same VM-0XX label.
          const regNo = v.registration_no || v.vehicle_no || '';
          const numericId = String(v.id || '');
          const base =
            BASE_FLEET.find(b => b.truckNo === regNo) ||
            BASE_FLEET.find(b => b.id === regNo || b.id === `VM-${numericId.padStart(3,'0')}`) ||
            {};
          // Always derive the id from the vehicle's own DB id — guarantees uniqueness.
          const vid = numericId ? `VM-${numericId.padStart(3,'0')}` : (regNo || `V-${idx+1}`);
          return {
            id:          vid,
            driverId:    base.driverId    || '—',
            driverName:  base.driverName  || v.driver_name || '—',
            phone:       base.phone       || v.phone       || '—',
            truckNo:     base.truckNo     || regNo         || '—',
            capacity:    base.capacity    || v.capacity    || '—',
            type:        base.type        || v.vehicle_type || v.type || 'Truck',
            route:       base.route       || v.route       || '—',
            checkpoints: base.checkpoints || v.checkpoints || 8,
            lat:         parseFloat(v.latitude),
            lng:         parseFloat(v.longitude),
            status:      v.status         || base.status   || 'active',
            speed:       parseFloat(v.speed_kmph || base.speed || 0).toFixed(1),
            fuel:        parseFloat(v.fuel_level_pct || base.fuel || 70).toFixed(0),
            ward:        base.ward        || v.assigned_ward || v.ward_zone || '—',
            trips:       base.trips       != null ? base.trips       : (v.trips       || 0),
            completion:  base.completion  != null ? base.completion  : (v.completion  || 0),
            trafficNote: base.trafficNote || null,
          };
        });
    }
    return fleetRef.current;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicles, tick]);

  const filtered = filter === 'all' ? displayFleet : displayFleet.filter(v => v.status === filter);

  const counts = useMemo(() => ({
    active:      displayFleet.filter(v => v.status === 'active').length,
    idle:        displayFleet.filter(v => v.status === 'idle').length,
    maintenance: displayFleet.filter(v => v.status === 'maintenance').length,
    bins_high:   SMART_BINS.filter(b => b.fill >= 75).length,
  }), [displayFleet]);

  const binFillColor = (fill) => fill >= 80 ? '#ef4444' : fill >= 60 ? '#f59e0b' : '#22c55e';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
      {/* ── Control bar ─────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', background: 'rgba(5,10,24,0.85)', borderBottom: '1px solid rgba(56,189,248,0.12)', flexWrap: 'wrap' }}>
        {/* Filter pills */}
        {[
          { key: 'all',         label: `All (${displayFleet.length})`,  color: '#94a3b8' },
          { key: 'active',      label: `Active (${counts.active})`,       color: '#22c55e' },
          { key: 'idle',        label: `Idle (${counts.idle})`,           color: '#f59e0b' },
          { key: 'maintenance', label: `Maint. (${counts.maintenance})`,  color: '#ef4444' },
        ].map(({ key, label, color }) => (
          <button key={key} onClick={() => setFilter(key)} style={{
            background: filter === key ? `${color}20` : 'transparent',
            border: `1px solid ${filter === key ? color : 'rgba(255,255,255,0.08)'}`,
            color: filter === key ? color : '#64748b',
            padding: '3px 10px', borderRadius: '20px', fontSize: '10px', fontWeight: '700',
            cursor: 'pointer', letterSpacing: '0.4px',
          }}>{label}</button>
        ))}
        <div style={{ flex: 1 }} />
        {/* Smart bins toggle */}
        <button onClick={() => setShowBins(v => !v)} style={{
          background: showBins ? 'rgba(99,102,241,0.12)' : 'transparent',
          border: `1px solid ${showBins ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.08)'}`,
          color: showBins ? '#818cf8' : '#64748b',
          padding: '3px 10px', borderRadius: '20px', fontSize: '10px', fontWeight: '700', cursor: 'pointer',
        }}>Smart Bins</button>
        {counts.bins_high > 0 && (
          <span style={{ fontSize: '9.5px', fontWeight: '700', color: '#ef4444', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', padding: '2px 8px', borderRadius: '10px' }}>
            ⚠ {counts.bins_high} bins &gt;75%
          </span>
        )}
        <span style={{ fontSize: '9px', color: '#334155', fontWeight: '600' }}>© OpenStreetMap contributors · Leaflet</span>
      </div>

      {/* ── Map canvas ──────────────────────────────────────────── */}
      <div style={{ height, position: 'relative' }}>
        <MapContainer center={CENTER} zoom={12} style={{ height: '100%', width: '100%', background: '#0a0f1e' }}
          zoomControl={true} attributionControl={false}>
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>'
            subdomains="abcd" maxZoom={20}
          />
          <RecenterBtn />

          {/* Smart bin fill levels */}
          {showBins && SMART_BINS.map(bin => (
            <CircleMarker key={bin.id}
              center={[bin.lat, bin.lng]}
              radius={bin.fill >= 75 ? 9 : 6}
              pathOptions={{
                color: binFillColor(bin.fill),
                fillColor: binFillColor(bin.fill),
                fillOpacity: 0.55,
                weight: bin.fill >= 80 ? 2 : 1,
              }}>
              <Tooltip direction="top" offset={[0, -6]} opacity={0.95}>
                <div style={{ fontSize: '11px', lineHeight: '1.5', minWidth: '130px' }}>
                  <strong style={{ color: binFillColor(bin.fill) }}>🗑 {bin.id}</strong><br />
                  <span>{bin.label}</span><br />
                  <span>Fill: <strong>{bin.fill}%</strong></span><br />
                  <span style={{ fontSize: '10px', color: '#888' }}>{bin.wards}</span>
                </div>
              </Tooltip>
              <Popup>
                <div style={{ fontSize: '12px', lineHeight: '1.7' }}>
                  <strong>{bin.id} — {bin.label}</strong><br />
                  Fill Level: <strong style={{ color: binFillColor(bin.fill) }}>{bin.fill}%</strong><br />
                  Zone: {bin.wards}<br />
                  {bin.fill >= 80 ? 'Overflow Risk' : bin.fill >= 60 ? 'Nearing Capacity' : 'Normal'}
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {/* Vehicle markers */}
          {filtered.map(v => (
            <Marker
              key={v.id}
              position={[v.lat, v.lng]}
              icon={makeTruckIcon(STATUS_COLOR[v.status] || '#94a3b8', selectedId === v.id)}
              eventHandlers={{ click: () => setSelectedId(prev => prev === v.id ? null : v.id) }}>
              <Tooltip direction="top" offset={[0, -14]} opacity={0.96} permanent={selectedId === v.id}>
                <div style={{ fontSize: '10px', fontWeight: '700', lineHeight: '1.5' }}>
                  <div>{v.id} · {v.type}</div>
                  <div style={{ fontWeight: '600', color: '#555' }}>{v.speed} km/h · {v.ward}</div>
                </div>
              </Tooltip>
              <Popup>
                <div style={{ fontSize: '12px', lineHeight: '1.8', minWidth: '200px' }}>
                  <div style={{ fontWeight: '800', fontSize: '13px', marginBottom: '6px', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>{v.id} — {v.type}</div>
                  {v.driverId && <div><strong>Driver ID:</strong> {v.driverId}</div>}
                  {v.driverName && <div><strong>Driver:</strong> {v.driverName}</div>}
                  {v.phone && <div><strong>Phone:</strong> {v.phone}</div>}
                  {v.truckNo && <div><strong>Plate No.:</strong> {v.truckNo}</div>}
                  {v.capacity && <div><strong>Capacity:</strong> {v.capacity}</div>}
                  <div><strong>Route:</strong> {v.route} · {v.checkpoints} checkpoints</div>
                  <div><strong>Ward Zone:</strong> {v.ward}</div>
                  <div><strong>Status:</strong> <span style={{ color: STATUS_COLOR[v.status], fontWeight: '700' }}>{v.status.charAt(0).toUpperCase() + v.status.slice(1)}</span></div>
                  <div><strong>Speed:</strong> {v.speed} km/h</div>
                  <div><strong>Fuel:</strong> {v.fuel}%</div>
                  {v.trips != null && <div><strong>Trips Today:</strong> {v.trips}</div>}
                  {v.completion != null && <div><strong>Completion:</strong> {v.completion}%</div>}
                  {v.trafficNote && <div style={{ marginTop: '4px', fontSize: '10px', color: '#f59e0b' }}>⚠ Traffic: {v.trafficNote}</div>}
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* ── Legend strip ────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: '16px', alignItems: 'center', padding: '8px 16px', background: 'rgba(5,10,24,0.85)', borderTop: '1px solid rgba(56,189,248,0.08)', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '9px', fontWeight: '700', color: '#334155', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Legend:</span>
        {Object.entries(STATUS_COLOR).map(([s, c]) => (
          <span key={s} style={{ fontSize: '9.5px', color: c, fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: c, display: 'inline-block' }} />
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </span>
        ))}
        <span style={{ fontSize: '9.5px', color: '#818cf8', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px', marginLeft: '8px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#6366f1', display: 'inline-block' }} />
          Smart Bin
        </span>
        <span style={{ fontSize: '9px', color: '#ef4444', fontWeight: '700' }}>● &gt;80% full</span>
        <span style={{ fontSize: '9px', color: '#f59e0b', fontWeight: '700' }}>● 60–80%</span>
        <span style={{ fontSize: '9px', color: '#22c55e', fontWeight: '700' }}>● &lt;60%</span>
      </div>
    </div>
  );
}
