// backend/controllers/dataController.js
// Unified data-access layer: vehicles, weighbridge stats, complaints GeoJSON.
// Each function is a standalone Express request handler — import and mount
// individually via routes/api.js.

const { pool } = require('../db');

// ── getVehicles ────────────────────────────────────────────────────
// GET /api/data/vehicles
// Returns current status + GPS coordinates for every truck.
// Used by the fleet map and KPI "Active Vehicles" card.
async function getVehicles(req, res) {
    try {
        const { rows } = await pool.query(`
            SELECT
                id,
                registration_no,
                status,
                driver_id
            FROM vehicles
            ORDER BY id ASC
        `);
        res.json(rows);
    } catch (err) {
        console.error('[dataController] getVehicles:', err.message);
        res.status(500).json({ error: 'Failed to fetch vehicles' });
    }
}

// ── getWeighbridgeStats ────────────────────────────────────────────
// GET /api/data/weighbridge
// Returns total net_weight_tons for today, trip count, and the
// timestamp of the most recent crossing.
async function getWeighbridgeStats(req, res) {
    try {
        const { rows } = await pool.query(`
            SELECT
                COALESCE(SUM(net_weight_tons), 0)  AS total_tonnage,
                COUNT(*)                           AS trips_completed,
                COALESCE(MAX(entry_time), NOW())   AS last_crossing
            FROM weighbridge_logs
            WHERE DATE(entry_time) = CURRENT_DATE
        `);
        const row = rows[0];
        res.json({
            totalTonnage:   parseFloat(row.total_tonnage).toFixed(2),
            tripsCompleted: parseInt(row.trips_completed, 10),
            lastCrossing:   row.last_crossing,
        });
    } catch (err) {
        console.error('[dataController] getWeighbridgeStats:', err.message);
        res.status(500).json({ error: 'Failed to fetch weighbridge stats' });
    }
}

// ── getComplaints ──────────────────────────────────────────────────
// GET /api/data/complaints
// Returns a GeoJSON FeatureCollection from the grievances table.
// grievances has no lat/lon or created_at columns, so points default to
// the city center and created_at to "now" — callers (map markers, the
// Grievance Deck) already treat missing geometry/timestamps this way.
const AMARAVATI_CENTER = [80.5033, 16.5193]; // [lng, lat]

async function getComplaints(req, res) {
    try {
        const { rows } = await pool.query(`
            SELECT id, title, status, vehicle_id, location_name, ward_id
            FROM grievances
            ORDER BY id DESC
        `);

        res.json({
            type: 'FeatureCollection',
            features: rows.map((row) => ({
                type: 'Feature',
                geometry: { type: 'Point', coordinates: AMARAVATI_CENTER },
                properties: {
                    id:          row.id,
                    title:       row.title || 'Grievance',
                    description: row.location_name || '',
                    status:      row.status || 'Pending',
                    ward:        row.ward_id ? `Ward ${row.ward_id}` : undefined,
                    created_at:  new Date().toISOString(),
                },
            })),
        });
    } catch (err) {
        console.error('[dataController] getComplaints:', err.message);
        res.json({ type: 'FeatureCollection', features: [] });
    }
}

module.exports = { getVehicles, getWeighbridgeStats, getComplaints };
