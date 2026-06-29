const { pool } = require('../db');

// GET /api/weighbridge/summary
// Returns today's total net tonnage and trip count
async function getSummary(req, res) {
    try {
        const result = await pool.query(`
            SELECT
                COALESCE(SUM(net_weight_tons), 0)  AS total_tonnage,
                COUNT(*)                           AS trips_completed,
                COALESCE(MAX(entry_time), NOW())   AS last_crossing
            FROM weighbridge_logs
            WHERE DATE(entry_time) = CURRENT_DATE
        `);
        const row = result.rows[0];
        res.json({
            totalTonnage:    parseFloat(row.total_tonnage).toFixed(2),
            tripsCompleted:  parseInt(row.trips_completed),
            lastCrossing:    row.last_crossing,
        });
    } catch (err) {
        console.error('[weighbridgeController] getSummary:', err.message);
        res.status(500).json({ error: 'Failed to fetch weighbridge summary' });
    }
}

module.exports = { getSummary };
