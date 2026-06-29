import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

const API = 'http://localhost:5000';
const MAX_ALERTS = 100;      // cap live alert queue
const MAX_TRAIL  = 60;       // GPS points kept per vehicle trail

/**
 * useDashboardData
 * ─────────────────
 * Fetches all REST API data and maintains a live Socket.IO connection.
 *
 * Returns:
 *   vehicles        – array of vehicle rows (updated live via socket)
 *   complaints      – GeoJSON FeatureCollection for map rendering
 *   weighbridge     – { totalTonnage, tripsCompleted, lastCrossing }
 *   liveAlerts      – unified alert queue: deviations, missed-transfers, weighbridge, complaints
 *   vehicleTrails   – { [vehicleId]: [[lat, lng], ...] } — GPS trail per vehicle
 *   loading         – true while initial REST calls are in flight
 *   error           – string | null
 *   refresh         – function to manually re-fetch all data
 *   socketConnected – boolean WebSocket connection state
 *   _socket         – raw Socket.IO client instance
 */
export default function useDashboardData() {
    const [vehicles,        setVehicles]        = useState([]);
    const [complaints,      setComplaints]      = useState(null);
    const [weighbridge,     setWeighbridge]      = useState(null);
    const [liveAlerts,      setLiveAlerts]      = useState([]);
    const [vehicleTrails,   setVehicleTrails]   = useState({});
    const [loading,         setLoading]         = useState(true);
    const [error,           setError]           = useState(null);
    const [socketConnected, setSocketConnected] = useState(false);

    const socketRef = useRef(null);

    // ── Helper: push a new alert into the queue ───────────────────
    const pushAlert = useCallback((alert) => {
        setLiveAlerts(prev => [
            { id: `${alert.level}-${Date.now()}-${Math.random()}`, ts: new Date().toISOString(), ...alert },
            ...prev,
        ].slice(0, MAX_ALERTS));
    }, []);

    // ── Initial REST Fetch ────────────────────────────────────────
    const fetchAll = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [vRes, cRes, wRes] = await Promise.all([
                fetch(`${API}/api/vehicles`),
                fetch(`${API}/api/data/complaints`),
                fetch(`${API}/api/weighbridge/summary`),
            ]);

            if (!vRes.ok) throw new Error(`Vehicles API: ${vRes.status}`);

            const vehicleData = await vRes.json();
            setVehicles(vehicleData);

            // Complaints — non-fatal if it fails
            if (cRes.ok) {
                const complaintData = await cRes.json();
                setComplaints(complaintData);
            }

            // Weighbridge — non-fatal if it fails
            if (wRes.ok) {
                const weighbridgeData = await wRes.json();
                setWeighbridge(weighbridgeData);
            }
        } catch (err) {
            console.error('[useDashboardData] fetch error:', err.message);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    // ── Socket.IO ─────────────────────────────────────────────────
    useEffect(() => {
        fetchAll();

        const socket = io(API, { transports: ['websocket', 'polling'], reconnectionDelay: 2000 });
        socketRef.current = socket;

        // Re-run the REST fetch whenever the socket (re)connects — this is what
        // recovers automatically if the backend wasn't up yet when the page first
        // loaded, or restarted later, instead of leaving a stale "Failed to fetch"
        // state until the user manually reloads the page.
        socket.on('connect',    () => { setSocketConnected(true); socket.emit('subscribe:fleet'); fetchAll(); });
        socket.on('disconnect', () =>   setSocketConnected(false));

        // ── Live GPS: update vehicle positions + accumulate trail ─
        socket.on('vehicle:update', (ping) => {
            setVehicles(prev => prev.map(v =>
                v.id === ping.vehicleId
                    ? { ...v, latitude: ping.lat, longitude: ping.lng,
                               fuel_level_pct: ping.fuel, speed_kmph: ping.speed,
                               status: ping.status }
                    : v
            ));
            // Append to per-vehicle trail ring-buffer
            setVehicleTrails(prev => {
                const trail = prev[ping.vehicleId] || [];
                const next  = [...trail, [ping.lat, ping.lng]];
                return { ...prev, [ping.vehicleId]: next.slice(-MAX_TRAIL) };
            });
        });

        // ── Weighbridge crossing ──────────────────────────────────
        // Re-fetch the real summary instead of incrementing a local counter —
        // a client-side running total drifts further from the DB with every
        // event (double-counts on reconnect, never corrects itself), so it's
        // re-pulled from the authoritative endpoint on every crossing.
        socket.on('weighbridge:crossing', (data) => {
            fetch(`${API}/api/weighbridge/summary`)
                .then(r => r.ok ? r.json() : null)
                .then(d => { if (d) setWeighbridge(d); })
                .catch(() => {});
            pushAlert({
                level:   'weighbridge',
                message: `Weighbridge crossing — ${data.netTons?.toFixed ? data.netTons.toFixed(3) : '—'} t net`,
                data,
            });
        });

        // ── data-update (PG NOTIFY relay) ────────────────────────
        socket.on('data-update', (msg) => {
            if (msg.type === 'weighbridge') {
                const d = msg.data;
                pushAlert({
                    level:   'weighbridge',
                    message: `Weighbridge DB insert — ${d.net_weight_tons || '—'} t (ticket ${d.id || '?'})`,
                    data:    d,
                });
            } else if (msg.type === 'complaint') {
                const d = msg.data;
                // Live-append to complaints GeoJSON
                if (d.latitude && d.longitude) {
                    setComplaints(prev => {
                        const newFeature = {
                            type: 'Feature',
                            geometry: { type: 'Point', coordinates: [d.longitude, d.latitude] },
                            properties: { id: d.id, title: d.title, status: d.status || 'Pending', created_at: new Date().toISOString() },
                        };
                        const existing = prev?.features || [];
                        return { type: 'FeatureCollection', features: [newFeature, ...existing] };
                    });
                }
                pushAlert({
                    level:   'grievance',
                    message: `New complaint: ${d.title || 'Unnamed'} — ${d.status || 'Pending'}`,
                    data:    d,
                });
            }
        });

        // ── Route deviation exception ─────────────────────────────
        socket.on('exception:deviation', (payload) => {
            const count = payload.violations?.length || 0;
            pushAlert({
                level:   'deviation',
                message: `${count} vehicle${count !== 1 ? 's' : ''} off assigned ward boundary (>${payload.threshold}m)`,
                data:    payload,
            });
        });

        // ── Missed transfer exception ─────────────────────────────
        socket.on('exception:missed-transfer', (payload) => {
            const count = payload.vehicles?.length || 0;
            pushAlert({
                level:   'missed-transfer',
                message: `${count} vehicle${count !== 1 ? 's' : ''} with no weighbridge crossing in ${payload.hours}h`,
                data:    payload,
            });
        });

        // ── Complaint alert (direct from PG NOTIFY relay) ────────
        socket.on('alert:complaint', (alert) => {
            pushAlert({ level: 'grievance', ...alert });
        });

        return () => socket.disconnect();
    }, [fetchAll, pushAlert]);

    return {
        vehicles,
        complaints,
        weighbridge,
        liveAlerts,
        vehicleTrails,
        loading,
        error,
        refresh:         fetchAll,
        socketConnected,
        _socket:         socketRef.current,
        addComplaint: useCallback((g) => {
            // Push to GeoJSON FeatureCollection used by FleetMap
            setComplaints(prev => {
                const newFeature = {
                    type: 'Feature',
                    geometry: { type: 'Point', coordinates: [g.lng, g.lat] },
                    properties: { id: g.id, title: g.type, status: g.status, ward: g.ward, created_at: g.createdAt.toISOString() },
                };
                const existing = prev?.features || [];
                return { type: 'FeatureCollection', features: [newFeature, ...existing] };
            });
        }, []),
    };
}

