const { pool } = require('../db');

// GET /api/vehicles
// Returns real-time location, status, and telemetry for all trucks
async function getAllVehicles(req, res) {
    try {
        const result = await pool.query(`
            SELECT
                id, registration_no, status,
                driver_id
            FROM vehicles
            ORDER BY id ASC
        `);
        res.json(result.rows);
    } catch (err) {
        console.error('[vehicleController] getAllVehicles:', err.message);
        res.status(500).json({ error: 'Failed to fetch vehicles' });
    }
}

module.exports = { getAllVehicles };
