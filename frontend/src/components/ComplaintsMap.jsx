import React, { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

// Amaravati city center
const AMARAVATI_CENTER = [16.5193, 80.5033];

const STATUS_COLOR = {
    'Pending':     '#ef4444',
    'In Progress': '#f59e0b',
    'Resolved':    '#22c55e',
};

// Recenter map if center prop changes
function RecenterControl({ center }) {
    const map = useMap();
    useEffect(() => { map.setView(center, map.getZoom()); }, [center, map]);
    return null;
}

/**
 * ComplaintsMap
 * Props:
 *   geojson  – GeoJSON FeatureCollection from /api/complaints/spatial
 *   height   – CSS height string, default '260px'
 */
export default function ComplaintsMap({ geojson, height = '260px' }) {
    const features = geojson?.features || [];

    return (
        <div style={{ height, borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)' }}>
            <MapContainer
                center={AMARAVATI_CENTER}
                zoom={13}
                style={{ height: '100%', width: '100%', background: '#0f172a' }}
                zoomControl={true}
                attributionControl={false}
            >
                {/* Dark basemap tile layer */}
                <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                    attribution="&copy; CartoDB"
                />

                <RecenterControl center={AMARAVATI_CENTER} />

                {features.map((feature) => {
                    const { id, title, description, status } = feature.properties;
                    const [lng, lat] = feature.geometry.coordinates;
                    const color = STATUS_COLOR[status] || '#94a3b8';

                    return (
                        <CircleMarker
                            key={id}
                            center={[lat, lng]}
                            radius={8}
                            pathOptions={{
                                color,
                                fillColor: color,
                                fillOpacity: 0.75,
                                weight: 2,
                            }}
                        >
                            <Popup>
                                <div style={{ minWidth: '160px', fontFamily: 'sans-serif' }}>
                                    <strong style={{ fontSize: '12px' }}>{title}</strong>
                                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                                        {description}
                                    </div>
                                    <div style={{
                                        display: 'inline-block',
                                        marginTop: '6px', fontSize: '10px',
                                        fontWeight: '700', padding: '2px 8px',
                                        borderRadius: '4px',
                                        background: `${color}22`, color,
                                    }}>
                                        {status}
                                    </div>
                                </div>
                            </Popup>
                        </CircleMarker>
                    );
                })}
            </MapContainer>

            {/* Legend */}
            <div style={{
                display: 'flex', gap: '12px', padding: '8px 12px',
                background: 'rgba(15,23,42,0.9)', flexWrap: 'wrap',
            }}>
                {Object.entries(STATUS_COLOR).map(([label, color]) => (
                    <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10px', color: '#94a3b8' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: color, display: 'inline-block' }} />
                        {label}
                    </div>
                ))}
                <span style={{ marginLeft: 'auto', fontSize: '10px', color: '#334155' }}>
                    {features.length} complaint{features.length !== 1 ? 's' : ''} plotted
                </span>
            </div>
        </div>
    );
}
