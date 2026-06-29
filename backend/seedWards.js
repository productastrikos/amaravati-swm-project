// backend/seedWards.js — seed 22 wards into ward_performance
const { pool } = require('./db');

const ZONES = ['Zone 1','Zone 1','Zone 1','Zone 1','Zone 2','Zone 2','Zone 2','Zone 2','Zone 3','Zone 3','Zone 3','Zone 3','Zone 4','Zone 4','Zone 4','Zone 4','Zone 5','Zone 5','Zone 5','Zone 5','Zone 5','Zone 5'];

async function seed() {
    await pool.query('DELETE FROM ward_performance');
    for (let i = 1; i <= 22; i++) {
        const name  = `Ward ${i} — ${ZONES[i - 1]}`;
        const total = 20 + ((i * 3) % 8) * 5;
        const done  = Math.floor(total * (0.58 + ((i * 7) % 5) * 0.07));
        const rate  = ((done / total) * 100).toFixed(2);
        await pool.query(
            'INSERT INTO ward_performance(ward_id, zone_name, total_routes, completed_routes) VALUES($1,$2,$3,$4)',
            [i, name, total, done]
        );
    }
    console.log('Seeded 22 wards OK');
    process.exit(0);
}

seed().catch(err => { console.error(err.message); process.exit(1); });
