// frontend/src/services/api.js
// Centralized API service layer.  All fetch calls go through here so
// that base-URL changes, auth headers, and error handling live in one
// place instead of being scattered across components and hooks.
//
// Usage:
//   import api from '../services/api';
//   const vehicles = await api.getVehicles();

const BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// ── Internal helper ────────────────────────────────────────────────
// Wraps fetch with timeout, JSON parsing, and a normalized error.
async function request(path, options = {}) {
    const controller = new AbortController();
    const timeoutId  = setTimeout(() => controller.abort(), 15_000);   // 15 s timeout

    try {
        const res = await fetch(`${BASE}${path}`, {
            ...options,
            signal: controller.signal,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
            },
        });
        if (!res.ok) {
            const body = await res.text().catch(() => '');
            throw new Error(`API ${res.status} ${res.statusText} — ${path}: ${body}`);
        }
        return res.json();
    } catch (err) {
        if (err.name === 'AbortError') throw new Error(`Request timed out: ${path}`);
        throw err;
    } finally {
        clearTimeout(timeoutId);
    }
}

// ── Vehicles ───────────────────────────────────────────────────────
const getVehicles = ()               => request('/api/data/vehicles');

// ── Weighbridge ────────────────────────────────────────────────────
const getWeighbridgeSummary = ()     => request('/api/data/weighbridge');

// ── Complaints ─────────────────────────────────────────────────────
const getComplaints = ()             => request('/api/data/complaints');

// ── Analytics ─────────────────────────────────────────────────────
const getDailyTonnage = ()           => request('/api/analytics/tonnage');
const getFleetUtilization = ()       => request('/api/analytics/fleet');

/**
 * getIncidentResolution
 * @param {number} days  Rolling window size (1–365). Default 7.
 */
const getIncidentResolution = (days = 7) =>
    request(`/api/analytics/incidents?days=${days}`);

/**
 * getWardDeviations
 * @param {number} thresholdM  Deviation threshold in metres. Default 2000.
 */
const getWardDeviations = (thresholdM = 2000) =>
    request(`/api/analytics/deviations?threshold_m=${thresholdM}`);

// ── Complaints CRUD ────────────────────────────────────────────────
/**
 * createComplaint
 * @param {{ title, description, latitude, longitude, status }} payload
 */
const createComplaint = (payload) =>
    request('/api/complaints', {
        method: 'POST',
        body:   JSON.stringify(payload),
    });

/**
 * updateComplaintStatus
 * @param {number|string} id      Complaint ID (numeric part of 'API-{id}')
 * @param {string}        status  'open' | 'in_progress' | 'resolved'
 */
const updateComplaintStatus = (id, status) =>
    request(`/api/complaints/${id}/status`, {
        method: 'PATCH',
        body:   JSON.stringify({ status }),
    });

// ── Dashboard Hub ──────────────────────────────────────────────────
const getDashboardHub = () => request('/api/dashboard-hub');

// ── Health probe ───────────────────────────────────────────────────
const getHealth = () => request('/api/health');

// ── Missed transfers / stalled vehicles ───────────────────────────
const getMissedTransfers = (hours = 4) =>
    request(`/api/analytics/missed-transfers?hours=${hours}`);

// ── Ward / zone reports ────────────────────────────────────────────
const getWardReport      = (days = 7)              => request(`/api/analytics/wards?days=${days}`);
const getZoneTimeSeries  = (days = 30, ward = null) =>
    request(`/api/analytics/wards/series?days=${days}${ward ? `&ward=${encodeURIComponent(ward)}` : ''}`);

// ── Attendance ─────────────────────────────────────────────────────
const getAttendanceToday   = ()         => request('/api/attendance/today');
const getAttendanceHistory = (days = 7) => request(`/api/attendance/history?days=${days}`);

// ── Vehicle Route History (GPS playback) ──────────────────────────
const getRouteHistory = (vehicleId = null, hours = 24) => {
    const params = `hours=${hours}${vehicleId ? `&vehicleId=${vehicleId}` : ''}`;
    return request(`/api/vehicles/route-history?${params}`);
};

const api = {
    getVehicles,
    getWeighbridgeSummary,
    getComplaints,
    getDailyTonnage,
    getFleetUtilization,
    getIncidentResolution,
    getWardDeviations,
    getMissedTransfers,
    getWardReport,
    getZoneTimeSeries,
    getAttendanceToday,
    getAttendanceHistory,
    getRouteHistory,
    createComplaint,
    updateComplaintStatus,
    getDashboardHub,
    getHealth,
};

export default api;
