// backend/seedVehicles.js — seed a realistic fleet across the 12 collection
// wards. The `vehicles` table started with only 1 row and no ward
// assignment column, which is why Route Intelligence / Fleet pages only
// ever showed a single vehicle with Ward "—". This adds `assigned_ward`
// (needed by the ward-deviation query) and inserts 12 more vehicles.
const { pool } = require('./db');

const TYPES = ['Compactor', 'Tipper', 'Mini-Truck', 'Dumper'];
const STATUSES = ['active', 'active', 'active', 'idle', 'idle', 'maintenance'];

async function seed() {
    await pool.query(`ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS assigned_ward VARCHAR(50)`);
    await pool.query(`ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS vehicle_type VARCHAR(30)`);

    for (let i = 1; i <= 12; i++) {
        const reg    = `AP39T${4400 + i * 11}`;
        const ward   = `Ward ${i}`;
        const type   = TYPES[i % TYPES.length];
        const status = STATUSES[i % STATUSES.length];
        await pool.query(
            `INSERT INTO vehicles (registration_no, status, assigned_ward, vehicle_type)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (registration_no) DO UPDATE
               SET assigned_ward = EXCLUDED.assigned_ward, vehicle_type = EXCLUDED.vehicle_type`,
            [reg, status, ward, type]
        );
    }

    // Backfill the original seed vehicle (AP39TC5501) with a ward too, so it
    // isn't the odd one out with Ward "—".
    await pool.query(
        `UPDATE vehicles SET assigned_ward = 'Ward 1', vehicle_type = 'Compactor'
         WHERE registration_no = 'AP39TC5501' AND assigned_ward IS NULL`
    );

    const { rows } = await pool.query('SELECT COUNT(*) FROM vehicles');
    console.log(`Seeded OK — vehicles table now has ${rows[0].count} rows.`);
    process.exit(0);
}

seed().catch(err => { console.error('[seedVehicles] failed:', err.message); process.exit(1); });
