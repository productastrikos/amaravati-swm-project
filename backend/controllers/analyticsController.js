// backend/controllers/analyticsController.js
// Aggregated KPI endpoints for the Fleet Controller Command Center.
//
// Endpoints:
//   GET /api/analytics/tonnage          — daily waste tonnage
//   GET /api/analytics/fleet            — fleet utilization breakdown
//   GET /api/analytics/incidents        — complaint resolution rate + history
//   GET /api/analytics/ward-deviation   — vehicles outside assigned ward via ST_DWithin

const { pool } = require('../db');

// ── getDailyTonnage ─────────────────────────────────────────────────
// Returns today's total net_weight_tons plus an hourly histogram so
// the frontend can render a bar chart showing collection cadence.
async function getDailyTonnage(req, res) {
    try {
        const [summaryResult, hourlyResult] = await Promise.all([
            pool.query(`
                SELECT
                    COALESCE(SUM(net_weight_tons), 0)   AS total_tonnage,
                    COUNT(*)                            AS total_trips,
                    COALESCE(AVG(net_weight_tons), 0)   AS avg_per_trip,
                    COALESCE(MAX(net_weight_tons), 0)   AS max_per_trip,
                    COALESCE(MAX(entry_time), NOW())    AS last_entry
                FROM weighbridge_logs
                WHERE DATE(entry_time) = CURRENT_DATE
            `),
            // Hourly buckets for sparkline (last 12 hours)
            pool.query(`
                SELECT
                    EXTRACT(HOUR FROM entry_time)::int   AS hour,
                    COALESCE(SUM(net_weight_tons), 0)    AS tonnage,
                    COUNT(*)                             AS trips
                FROM weighbridge_logs
                WHERE entry_time >= NOW() - INTERVAL '12 hours'
                GROUP BY hour
                ORDER BY hour ASC
            `),
        ]);

        const s = summaryResult.rows[0];
        res.json({
            totalTonnage:  parseFloat(s.total_tonnage).toFixed(2),
            totalTrips:    parseInt(s.total_trips, 10),
            avgPerTrip:    parseFloat(s.avg_per_trip).toFixed(2),
            maxPerTrip:    parseFloat(s.max_per_trip).toFixed(2),
            lastEntry:     s.last_entry,
            hourlySeries:  hourlyResult.rows.map(r => ({
                hour:    r.hour,
                tonnage: parseFloat(r.tonnage).toFixed(2),
                trips:   parseInt(r.trips, 10),
            })),
        });
    } catch (err) {
        console.error('[analyticsController] getDailyTonnage:', err.message);
        res.status(500).json({ error: 'Failed to aggregate tonnage data' });
    }
}

// ── getFleetUtilization ────────────────────────────────────────────
// Returns count per status (active / idle / maintenance / offline)
// plus the utilization ratio as a percentage.
async function getFleetUtilization(req, res) {
    try {
        const { rows } = await pool.query(`
            SELECT
                status,
                COUNT(*) AS count
            FROM vehicles
            GROUP BY status
            ORDER BY status
        `);

        const totalResult = await pool.query('SELECT COUNT(*) AS total FROM vehicles');
        const total = parseInt(totalResult.rows[0].total, 10);
        const active = rows.find(r => r.status === 'active');
        const activeCount = active ? parseInt(active.count, 10) : 0;

        res.json({
            total,
            utilizationPct: total > 0 ? +((activeCount / total) * 100).toFixed(1) : 0,
            breakdown: rows.map(r => ({
                status: r.status,
                count:  parseInt(r.count, 10),
            })),
        });
    } catch (err) {
        console.error('[analyticsController] getFleetUtilization:', err.message);
        res.status(500).json({ error: 'Failed to aggregate fleet utilization' });
    }
}

// ── getIncidentResolution ──────────────────────────────────────────
// Returns grievance totals and resolution rate. grievances has no
// created_at column, so the rolling-window/daily-series breakdown isn't
// possible — totals reflect the whole table and dailySeries is empty.
// Query param: ?days=7  (kept for API compatibility, currently unused)
async function getIncidentResolution(req, res) {
    try {
        const days = Math.min(365, Math.max(1, parseInt(req.query.days, 10) || 7));

        const { rows } = await pool.query(`
            SELECT
                COUNT(*)                                                    AS total_reported,
                COUNT(*) FILTER (WHERE LOWER(status) = 'resolved')        AS resolved,
                COUNT(*) FILTER (WHERE LOWER(status) = 'pending')         AS pending,
                COUNT(*) FILTER (WHERE LOWER(status) = 'in_progress')     AS in_progress,
                ROUND(
                    100.0 * COUNT(*) FILTER (WHERE LOWER(status) = 'resolved')
                    / NULLIF(COUNT(*), 0), 1
                )                                                          AS resolution_rate_pct
            FROM grievances
        `);

        const t = rows[0];
        res.json({
            windowDays:        days,
            totalReported:     parseInt(t.total_reported, 10),
            resolved:          parseInt(t.resolved, 10),
            pending:           parseInt(t.pending, 10),
            inProgress:        parseInt(t.in_progress, 10),
            resolutionRatePct: parseFloat(t.resolution_rate_pct) || 0,
            dailySeries: [],
        });
    } catch (err) {
        console.error('[analyticsController] getIncidentResolution:', err.message);
        res.status(500).json({ error: 'Failed to aggregate incident data' });
    }
}

// ── getWardDeviations ──────────────────────────────────────────────
// Uses PostGIS ST_DWithin to find vehicles that have strayed more
// than `threshold_m` metres from their assigned ward centroid.
// This acts as the "route deviation" exception alert source.
//
// Requires a `wards` table with columns:
//   ward_name TEXT, centroid GEOGRAPHY(Point, 4326)
// If that table doesn't exist yet the query returns an empty array
// gracefully — the frontend shows "No deviations detected".
async function getWardDeviations(req, res) {
    try {
        const thresholdMetres = Math.min(
            10_000,
            Math.max(100, parseInt(req.query.threshold_m, 10) || 2000)
        );

        // Check if the wards table exists before attempting the spatial join
        const tableCheck = await pool.query(`
            SELECT EXISTS (
                SELECT FROM information_schema.tables
                WHERE table_schema = 'public'
                AND   table_name   = 'wards'
            ) AS exists
        `);

        if (!tableCheck.rows[0].exists) {
            return res.json({ deviations: [], message: 'wards table not yet provisioned' });
        }

        // vehicles has no lat/lng columns — live position lives in
        // vehicle_route_history (written by the GPS simulator). Pull each
        // vehicle's most recent point before comparing it to its ward centroid.
        const { rows } = await pool.query(`
            WITH latest_pos AS (
                SELECT DISTINCT ON (vehicle_id) vehicle_id, latitude, longitude, speed_kmph, recorded_at
                FROM vehicle_route_history
                ORDER BY vehicle_id, recorded_at DESC
            )
            SELECT
                v.id,
                v.registration_no,
                v.assigned_ward,
                v.status,
                lp.latitude,
                lp.longitude,
                lp.speed_kmph,
                w.ward_name,
                -- Distance from ward centroid in metres
                ROUND(
                    ST_Distance(
                        ST_SetSRID(ST_MakePoint(lp.longitude, lp.latitude), 4326)::geography,
                        w.centroid
                    )::numeric, 0
                ) AS deviation_metres
            FROM vehicles v
            JOIN latest_pos lp ON lp.vehicle_id = v.id
            JOIN wards w ON w.ward_name = v.assigned_ward
            WHERE v.status = 'active'
              AND NOT ST_DWithin(
                    ST_SetSRID(ST_MakePoint(lp.longitude, lp.latitude), 4326)::geography,
                    w.centroid,
                    $1           -- threshold in metres
                )
            ORDER BY deviation_metres DESC
        `, [thresholdMetres]);

        res.json({
            thresholdMetres,
            deviations: rows.map(r => ({
                vehicleId:       r.id,
                registrationNo:  r.registration_no,
                assignedWard:    r.assigned_ward,
                status:          r.status,
                lat:             parseFloat(r.latitude),
                lng:             parseFloat(r.longitude),
                speedKmph:       parseFloat(r.speed_kmph),
                deviationMetres: parseInt(r.deviation_metres, 10),
            })),
        });
    } catch (err) {
        console.error('[analyticsController] getWardDeviations:', err.message);
        res.status(500).json({ error: 'Failed to compute ward deviations' });
    }
}

module.exports = {
    getDailyTonnage,
    getFleetUtilization,
    getIncidentResolution,
    getWardDeviations,
    getMissedTransfers,
};

// ── getMissedTransfers ─────────────────────────────────────────────
// A "missed garbage transfer" is defined as a vehicle that:
//   • Has status = 'active' or 'idle'
//   • Has NOT recorded a weighbridge crossing in the last N hours
//   • Has GPS activity (updated_at is recent) — so it's on the road
//     but bypassed the weighbridge
//
// Also surfaces vehicles that are IDLE for too long (stalled routes).
// Query param: ?hours=4  (default 4 hours, max 24)
async function getMissedTransfers(req, res) {
    try {
        const hours = Math.min(24, Math.max(1, parseInt(req.query.hours, 10) || 4));

        // weighbridge_logs has no vehicle_id column, so a crossing can't be
        // attributed to a specific vehicle — only "did any crossing happen
        // system-wide in this window" is answerable. vehicles also has no
        // ward-assignment column, so ward is reported as unknown.
        const { rows: wbRows } = await pool.query(
            `SELECT COUNT(*) AS cnt FROM weighbridge_logs WHERE entry_time >= NOW() - ($1 || ' hours')::interval`,
            [hours]
        );
        const anyCrossingInWindow = parseInt(wbRows[0].cnt, 10) > 0;

        let noWeighbridge = [];
        if (!anyCrossingInWindow) {
            const { rows } = await pool.query(`
                SELECT
                    v.id,
                    v.registration_no,
                    v.status,
                    lp.latitude,
                    lp.longitude,
                    lp.recorded_at,
                    EXTRACT(EPOCH FROM (NOW() - lp.recorded_at)) / 3600.0 AS hours_since_gps
                FROM vehicles v
                LEFT JOIN LATERAL (
                    SELECT latitude, longitude, recorded_at
                    FROM vehicle_route_history
                    WHERE vehicle_id = v.id
                    ORDER BY recorded_at DESC
                    LIMIT 1
                ) lp ON true
                WHERE v.status IN ('active', 'idle')
                ORDER BY v.id
            `);
            noWeighbridge = rows;
        }

        res.json({
            windowHours: hours,
            missedTransfers: noWeighbridge.map(r => ({
                vehicleId:               r.id,
                registrationNo:          r.registration_no,
                ward:                    '—',
                status:                  r.status,
                lat:                     parseFloat(r.latitude) || null,
                lng:                     parseFloat(r.longitude) || null,
                hoursSinceGps:           r.hours_since_gps !== null ? parseFloat(r.hours_since_gps).toFixed(1) : null,
                lastWeighbridgeCrossing: 'Unknown — weighbridge_logs has no per-vehicle tracking',
            })),
            stalledVehicles: [],
        });
    } catch (err) {
        console.error('[analyticsController] getMissedTransfers:', err.message);
        res.status(500).json({ error: 'Failed to detect missed transfers' });
    }
}
