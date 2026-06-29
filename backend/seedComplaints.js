// backend/seedComplaints.js — seed 30 realistic complaints across 22 wards
const { pool } = require('./db');

const TYPES    = ['Missed Collection','Overflowing Bin','Illegal Dumping','Road Blockage','Drain Clogging','Odour Complaint','Bin Damage','Stray Animals'];
const STATUSES = ['Pending','Pending','Pending','In Progress','In Progress','Resolved'];
const WARDS    = Array.from({length: 12}, (_, i) => `Ward ${i + 1}`);

// Amaravati area coordinates spread
const BASE_LAT = 16.5193, BASE_LNG = 80.5033;

async function seed() {
    // Remove old seeded entries (keep real ones with id <= 3)
    await pool.query("DELETE FROM complaints WHERE id > 3 AND title != 'Real'");

    const now = Date.now();
    for (let i = 0; i < 28; i++) {
        const daysAgo    = Math.floor(Math.random() * 7);
        const hoursAgo   = Math.floor(Math.random() * 24);
        const created_at = new Date(now - (daysAgo * 86400 + hoursAgo * 3600) * 1000);
        const type       = TYPES[i % TYPES.length];
        const status     = STATUSES[i % STATUSES.length];
        const ward       = WARDS[i % WARDS.length];
        const lat        = +(BASE_LAT + (Math.random() - 0.5) * 0.08).toFixed(6);
        const lng        = +(BASE_LNG + (Math.random() - 0.5) * 0.10).toFixed(6);
        const priority   = i % 5 === 0 ? 'High' : i % 3 === 0 ? 'Medium' : 'Low';

        await pool.query(
            `INSERT INTO complaints (title, description, latitude, longitude, status, created_at)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [type, `${type} reported in ${ward}. Priority: ${priority}. Awaiting field team action.`, lat, lng, status, created_at]
        );
    }
    console.log('Seeded 28 complaints OK');
    process.exit(0);
}

seed().catch(err => { console.error(err.message); process.exit(1); });
