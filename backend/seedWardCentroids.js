// backend/seedWardCentroids.js — provisions the `wards` table that
// getWardDeviations() needs for its ST_DWithin check. This is a different
// table from `ward_performance` (which only tracks route-completion counts,
// not geometry) — `wards` exists purely to give each ward a centroid point
// so a vehicle's live GPS position can be compared against it.
const { pool } = require('./db');

const CENTER = { lat: 16.5193, lng: 80.5033 };

// 12 ward centroids spread ~1-3km around the city centre, matching the
// 'Ward 1'..'Ward 12' naming already used by vehicles.assigned_ward and by
// the complaints data (descriptions contain "Ward: Ward N").
const WARDS = Array.from({ length: 12 }, (_, i) => {
    const n = i + 1;
    const angle = (n / 12) * 2 * Math.PI;
    const radiusDeg = 0.012 + (n % 3) * 0.004; // ~1.3km-2.7km out
    return {
        ward_name: `Ward ${n}`,
        lat: +(CENTER.lat + radiusDeg * Math.sin(angle)).toFixed(6),
        lng: +(CENTER.lng + radiusDeg * Math.cos(angle)).toFixed(6),
    };
});

async function seed() {
    await pool.query(`CREATE EXTENSION IF NOT EXISTS postgis`);
    await pool.query(`
        CREATE TABLE IF NOT EXISTS wards (
            id        SERIAL PRIMARY KEY,
            ward_name VARCHAR(50) UNIQUE NOT NULL,
            centroid  GEOGRAPHY(Point, 4326) NOT NULL
        )
    `);

    for (const w of WARDS) {
        await pool.query(
            `INSERT INTO wards (ward_name, centroid)
             VALUES ($1, ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography)
             ON CONFLICT (ward_name) DO UPDATE SET centroid = EXCLUDED.centroid`,
            [w.ward_name, w.lng, w.lat]
        );
    }

    const { rows } = await pool.query('SELECT COUNT(*) FROM wards');
    console.log(`Seeded OK — wards table now has ${rows[0].count} rows.`);
    process.exit(0);
}

seed().catch(err => { console.error('[seedWardCentroids] failed:', err.message); process.exit(1); });
