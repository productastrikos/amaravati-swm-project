// frontend/src/hooks/useSwmDashboard.js
// Custom React hook — single source of truth for all live SWM data.
//
// What it does:
//   1. Fetches vehicles, weighbridge stats, and complaints on mount
//      (and any time refresh() is called)
//   2. Opens a Socket.IO connection and listens for:
//        'vehicle:update'  — GPS ping from simulator  → merges into vehicles array
//        'data-update'     — PostgreSQL NOTIFY relay   → re-fetches weighbridge stats
//   3. Exposes a socketConnected boolean for the UI status indicator

import { useState, useEffect, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// ── Internal helpers ───────────────────────────────────────────────

async function fetchJson(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${url}`);
    return res.json();
}

// ── Hook ───────────────────────────────────────────────────────────

export function useSwmDashboard() {
    const [vehicles,         setVehicles]         = useState([]);
    const [weighbridge,      setWeighbridge]       = useState(null);
    const [complaints,       setComplaints]        = useState(null);   // GeoJSON
    const [loading,          setLoading]           = useState(true);
    const [error,            setError]             = useState(null);
    const [socketConnected,  setSocketConnected]   = useState(false);

    // Stable socket ref so socket is NOT recreated on every render
    const socketRef = useRef(null);

    // ── Fetch weighbridge stats (also called on NOTIFY event) ──────
    const refreshWeighbridge = useCallback(async () => {
        try {
            const data = await fetchJson(`${API}/api/data/weighbridge`);
            setWeighbridge(data);
        } catch (err) {
            console.warn('[useSwmDashboard] weighbridge refresh failed:', err.message);
        }
    }, []);

    // ── Initial parallel fetch of all three data sources ──────────
    const refreshAll = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [vehicleData, wbData, complaintData] = await Promise.all([
                fetchJson(`${API}/api/data/vehicles`),
                fetchJson(`${API}/api/data/weighbridge`),
                fetchJson(`${API}/api/data/complaints`),
            ]);
            setVehicles(vehicleData);
            setWeighbridge(wbData);
            setComplaints(complaintData);
        } catch (err) {
            console.error('[useSwmDashboard] initial fetch failed:', err.message);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    // ── Mount: fetch data + connect socket ─────────────────────────
    useEffect(() => {
        refreshAll();

        // One persistent socket connection per hook mount
        const socket = io(API, {
            transports:          ['websocket', 'polling'],
            reconnectionAttempts: 10,
            reconnectionDelay:    2_000,
        });
        socketRef.current = socket;

        socket.on('connect', () => {
            setSocketConnected(true);
            socket.emit('subscribe:fleet');   // join the fleet room
            console.log('[useSwmDashboard] Socket connected:', socket.id);
        });

        socket.on('disconnect', () => {
            setSocketConnected(false);
            console.warn('[useSwmDashboard] Socket disconnected');
        });

        // ── GPS telemetry ping from simulator ──────────────────────
        // Merges updated lat/lng/status into the vehicles array in-place
        // so only the changed vehicle causes a re-render.
        socket.on('vehicle:update', (ping) => {
            setVehicles((prev) =>
                prev.map((v) =>
                    v.id === ping.vehicleId
                        ? {
                              ...v,
                              latitude:       ping.latitude,
                              longitude:      ping.longitude,
                              fuel_level_pct: ping.fuelLevel,
                              speed_kmph:     ping.speed,
                              status:         ping.status,
                              updated_at:     ping.timestamp,
                          }
                        : v
                )
            );
        });

        // ── PostgreSQL NOTIFY relay from server ───────────────────
        // Triggered when a new row is inserted into weighbridge_logs.
        // Re-fetch the summary so the KPI card shows the latest total.
        socket.on('data-update', (msg) => {
            if (msg.type === 'weighbridge') {
                refreshWeighbridge();
            }
        });

        // Cleanup on unmount
        return () => {
            socket.disconnect();
            socketRef.current = null;
        };
    }, [refreshAll, refreshWeighbridge]);

    // ── Derived counts (convenience for dashboard cards) ──────────
    const activeVehicleCount  = vehicles.filter((v) => v.status === 'active').length;
    const totalVehicleCount   = vehicles.length;

    return {
        // Raw data
        vehicles,
        weighbridge,
        complaints,       // GeoJSON FeatureCollection

        // Loading / error state
        loading,
        error,

        // Socket status indicator
        socketConnected,

        // Manual refresh trigger
        refresh: refreshAll,

        // Derived helpers
        activeVehicleCount,
        totalVehicleCount,
    };
}

export default useSwmDashboard;
