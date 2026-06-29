// backend/routes/api.js
// Central REST router — all /api/* endpoints are mounted here.
//
// Analytics:
//   GET  /api/analytics/tonnage          — daily waste tonnage
//   GET  /api/analytics/fleet            — fleet utilization
//   GET  /api/analytics/incidents        — complaint resolution  ?days=7
//   GET  /api/analytics/deviations       — ST_DWithin ward deviations ?threshold_m=2000
//   GET  /api/analytics/missed-transfers — missed weighbridge crossings ?hours=4
// Ward reports:
//   GET  /api/analytics/wards            — per-ward incident + vehicle summary ?days=7
//   GET  /api/analytics/wards/series     — daily incident series per ward ?days=30&ward=
// Attendance:
//   GET  /api/attendance/today           — GPS-derived driver attendance
//   GET  /api/attendance/history         — rolling N-day activity ?days=7

const { Router } = require('express');
const router = Router();

// ── Analytics controller ──────────────────────────────────────────
const {
    getDailyTonnage,
    getFleetUtilization,
    getIncidentResolution,
    getWardDeviations,
    getMissedTransfers,
} = require('../controllers/analyticsController');

router.get('/analytics/tonnage',           getDailyTonnage);
router.get('/analytics/fleet',             getFleetUtilization);
router.get('/analytics/incidents',         getIncidentResolution);    // ?days=7
router.get('/analytics/deviations',        getWardDeviations);        // ?threshold_m=2000
router.get('/analytics/missed-transfers',  getMissedTransfers);       // ?hours=4

// ── Ward / zone reports ───────────────────────────────────────────
const { getWardReport, getZoneTimeSeries } = require('../controllers/wardController');

router.get('/analytics/wards',         getWardReport);      // ?days=7
router.get('/analytics/wards/series',  getZoneTimeSeries);  // ?days=30&ward=

// ── Attendance ────────────────────────────────────────────────────
const { getTodayAttendance, getAttendanceHistory } = require('../controllers/attendanceController');

router.get('/attendance/today',   getTodayAttendance);
router.get('/attendance/history', getAttendanceHistory);  // ?days=7

// ── Unified data controller (new canonical endpoints) ─────────────
const {
    getVehicles,
    getWeighbridgeStats,
    getComplaints,
} = require('../controllers/dataController');

router.get('/data/vehicles',    getVehicles);
router.get('/data/weighbridge', getWeighbridgeStats);
router.get('/data/complaints',  getComplaints);

// ── Existing individual controllers (kept for backward-compat) ─────
const { getAllVehicles }                        = require('../controllers/vehicleController');
const { getSummary }                            = require('../controllers/weighbridgeController');
const { getSpatialComplaints, createComplaint } = require('../controllers/complaintController');

router.get('/vehicles',            getAllVehicles);
router.get('/weighbridge/summary', getSummary);
router.get('/complaints/spatial',  getSpatialComplaints);
router.post('/complaints',         createComplaint);

// GET /api/complaints/ward/:wardName — drill-down: all complaints for a specific ward
// Ward is stored as "Ward: Ward X" inside the description field
router.get('/complaints/ward/:wardName', async (req, res) => {
    const { pool } = require('../db');
    const ward = decodeURIComponent(req.params.wardName); // e.g. "Ward 6"
    try {
        const { rows } = await pool.query(
            `SELECT id, title, description, status, created_at,
                    ST_Y(location::geometry) AS latitude,
                    ST_X(location::geometry) AS longitude
             FROM complaints
             WHERE description ILIKE $1
             ORDER BY created_at DESC`,
            [`%Ward: ${ward}%`]
        );
        res.json({ ward, total: rows.length, complaints: rows });
    } catch (err) {
        console.error('[GET complaints/ward] error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/complaints/:id/status — update status of a single complaint
router.patch('/complaints/:id/status', async (req, res) => {
    const { pool } = require('../db');
    const id = parseInt(req.params.id, 10);
    const { status } = req.body;
    const allowed = ['open', 'pending', 'in_progress', 'resolved'];
    if (!id || !allowed.includes(status)) {
        return res.status(400).json({ error: 'Invalid id or status. Allowed: open, pending, in_progress, resolved' });
    }
    try {
        const { rows } = await pool.query(
            `UPDATE grievances SET status = $1 WHERE id = $2 RETURNING id, status`,
            [status, id]
        );
        if (rows.length === 0) return res.status(404).json({ error: `Grievance ${id} not found` });
        res.json({ ok: true, id: rows[0].id, status: rows[0].status });
    } catch (err) {
        console.error('[PATCH complaints] error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ── Route History (GPS track playback — 1h to 1yr windows) ───────
//   GET /api/vehicles/route-history?vehicleId=1&hours=24
router.get('/vehicles/route-history', async (req, res) => {
    const { pool } = require('../db');
    const vehicleId = parseInt(req.query.vehicleId, 10) || null;
    const hours     = Math.min(8760, Math.max(1, parseInt(req.query.hours, 10) || 24));
    try {
        let query, params;
        if (vehicleId) {
            query  = `SELECT vehicle_id, latitude, longitude, speed_kmph, fuel_pct, recorded_at
                      FROM vehicle_route_history
                      WHERE vehicle_id = $1 AND recorded_at > NOW() - INTERVAL '1 hour' * $2
                      ORDER BY recorded_at ASC LIMIT 5000`;
            params = [vehicleId, hours];
        } else {
            // Return last N points per vehicle (for fleet-wide trail overlay)
            query  = `SELECT DISTINCT ON (vehicle_id) vehicle_id, latitude, longitude, speed_kmph, fuel_pct, recorded_at
                      FROM vehicle_route_history
                      WHERE recorded_at > NOW() - INTERVAL '1 hour' * $1
                      ORDER BY vehicle_id, recorded_at DESC LIMIT 2000`;
            params = [hours];
        }
        const { rows } = await pool.query(query, params);
        res.json({ hours, vehicleId: vehicleId || 'all', points: rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ── Health probe ───────────────────────────────────────────────────
router.get('/health', (_req, res) =>
    res.json({ status: 'ok', ts: new Date().toISOString() })
);

// ── Dashboard Hub — single endpoint for Executive Overview KPIs ───
// Aggregates live DB values: tonnage, fleet, grievances, route, plants.
// Frontend polls this every 5 s to keep all KPI states in sync.
router.get('/dashboard-hub', async (req, res) => {
    console.log("Request received at /api/dashboard-hub");
    const { pool } = require('../db');
    try {
        // Run all queries in parallel for speed
        const [grievanceRes, vehicleRes, weighbridgeRes, wardRes] = await Promise.allSettled([
            pool.query(`
                SELECT
                  COUNT(*)                                                               AS total_complaints,
                  COUNT(*) FILTER (WHERE LOWER(status) IN ('open','pending'))           AS open_grievances,
                  COUNT(*) FILTER (WHERE LOWER(status) = 'resolved')                   AS resolved_grievances
                FROM grievances
            `),
            pool.query(`
                SELECT
                  COUNT(*)                                                         AS total_vehicles,
                  COUNT(*) FILTER (WHERE LOWER(status) = 'active')                AS active_vehicles,
                  COUNT(*) FILTER (WHERE LOWER(status) IN ('maintenance','offline')) AS offline_vehicles
                FROM vehicles
            `),
            pool.query(`
                SELECT
                  COALESCE(SUM(net_weight_tons), 0)::NUMERIC(10,2) AS total_tonnage,
                  COUNT(*)                                          AS trip_count
                FROM weighbridge_logs
                WHERE entry_time > NOW() - INTERVAL '24 hours'
            `),
            pool.query(`
                SELECT
                  COUNT(*)                                          AS total_wards,
                  ROUND(AVG(completion_rate)::NUMERIC, 1)           AS avg_completion_rate,
                  SUM(total_routes)                                 AS total_routes,
                  SUM(completed_routes)                             AS completed_routes
                FROM ward_performance
            `),
        ]);

        const g = grievanceRes.status  === 'fulfilled' ? grievanceRes.value.rows[0]  : null;
        const v = vehicleRes.status    === 'fulfilled' ? vehicleRes.value.rows[0]    : null;
        const w = weighbridgeRes.status === 'fulfilled' ? weighbridgeRes.value.rows[0] : null;
        const wr = wardRes.status      === 'fulfilled' ? wardRes.value.rows[0]       : null;

        res.json({
            ts:                    new Date().toISOString(),
            // Grievances
            total_complaints:      g ? parseInt(g.total_complaints)  : null,
            open_grievances:       g ? parseInt(g.open_grievances)   : null,
            resolved_grievances:   g ? parseInt(g.resolved_grievances) : null,
            // Fleet
            total_vehicles:        v ? parseInt(v.total_vehicles)    : null,
            active_vehicles:       v ? parseInt(v.active_vehicles)   : null,
            offline_vehicles:      v ? parseInt(v.offline_vehicles)  : null,
            // Weighbridge
            daily_tonnage:         w ? parseFloat(w.total_tonnage)   : null,
            trip_count:            w ? parseInt(w.trip_count)        : null,
            // Ward performance
            total_wards:           wr ? parseInt(wr.total_wards)           : null,
            avg_completion_rate:   wr ? parseFloat(wr.avg_completion_rate) : null,
            total_routes:          wr ? parseInt(wr.total_routes)          : null,
            completed_routes:      wr ? parseInt(wr.completed_routes)      : null,
        });
    } catch (err) {
        console.error('[dashboard-hub] error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/grievances — grievances joined with scan_logs for location/driver context
router.get('/grievances', async (req, res) => {
    const { pool } = require('../db');
    try {
        const query = `
            SELECT g.*, s.location_name, s.driver_id
            FROM grievances g
            LEFT JOIN LATERAL (
                SELECT location_name, driver_id
                FROM scan_logs
                WHERE vehicle_id = g.vehicle_id
                ORDER BY created_at DESC
                LIMIT 1
            ) s ON true
            ORDER BY g.id
        `;
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (err) {
        console.error('[api] GET /grievances:', err.message);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
