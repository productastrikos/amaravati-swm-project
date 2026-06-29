const { pool } = require('../db');

// GET /api/complaints/spatial
// Returns GeoJSON FeatureCollection for react-leaflet map rendering
async function getSpatialComplaints(req, res) {
    try {
        const result = await pool.query(`
            SELECT
                id, title, description, status, created_at,
                ST_Y(geom::geometry) AS latitude,
                ST_X(geom::geometry) AS longitude
            FROM complaints_spatial
            ORDER BY created_at DESC
        `);

        // Build GeoJSON FeatureCollection
        const geojson = {
            type: 'FeatureCollection',
            features: result.rows.map(row => ({
                type: 'Feature',
                geometry: {
                    type:        'Point',
                    coordinates: [parseFloat(row.longitude), parseFloat(row.latitude)],
                },
                properties: {
                    id:          row.id,
                    title:       row.title,
                    description: row.description,
                    status:      row.status,
                    created_at:  row.created_at,
                },
            })),
        };

        res.json(geojson);
    } catch (err) {
        console.error('[complaintController] getSpatialComplaints:', err.message);
        res.status(500).json({ error: 'Failed to fetch spatial complaints' });
    }
}

// POST /api/complaints
// grievances has no description/latitude/longitude columns — only
// title and status are persisted; the richer form fields (ward, citizen,
// description) stay in the optimistic local state on the frontend.
async function createComplaint(req, res) {
    try {
        const { title, status } = req.body;
        if (!title)
            return res.status(400).json({ error: 'title is required' });

        const result = await pool.query(`
            INSERT INTO grievances (title, status)
            VALUES ($1, $2)
            RETURNING id, title, status
        `, [title, status || 'Pending']);

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('[complaintController] createComplaint:', err.message);
        res.status(500).json({ error: 'Failed to create complaint' });
    }
}

module.exports = { getSpatialComplaints, createComplaint };
