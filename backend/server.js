// backend/server.js — Amaravati SWM API Gateway + WebSocket Server
const express      = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const cors       = require('cors');
require('dotenv').config();

const { pool, createNotifyClient } = require('./db'); 

// ── Ensure tables exist ──────────────────────────────────────────
async function ensureTablesExist() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS vehicle_route_history (
                id          BIGSERIAL PRIMARY KEY,
                vehicle_id  INTEGER NOT NULL,
                latitude    DOUBLE PRECISION NOT NULL,
                longitude   DOUBLE PRECISION NOT NULL,
                speed_kmph  NUMERIC(6,2),
                fuel_pct    NUMERIC(5,1),
                recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);
        await pool.query(`
            CREATE TABLE IF NOT EXISTS scan_logs (
                id SERIAL PRIMARY KEY,
                vehicle_id INTEGER,
                scanner_id VARCHAR(50),
                scanner_type VARCHAR(20),
                location_name VARCHAR(100),
                driver_id INTEGER,
                created_at TIMESTAMPTZ DEFAULT NOW()
            )
        `);
        console.log('[DB] Tables verified: vehicle_route_history, scan_logs');
    } catch (err) {
        console.error('[DB] Setup error:', err.message);
    }
}

const ALLOWED_ORIGINS = ['http://localhost:3000', 'http://localhost:3001'];
const app    = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: { origin: ALLOWED_ORIGINS, methods: ['GET', 'POST'] },
});
module.exports.io = io;

app.use(cors({ origin: ALLOWED_ORIGINS, credentials: true }));
app.use(express.json());

// ── NEW: Unified Scanner Endpoint ────────────────────────────────
app.post('/api/scanner/ingest', async (req, res) => {
    const { vehicle_id, scanner_id, scanner_type, location_name, driver_id } = req.body;
    try {
        await pool.query(
            `INSERT INTO scan_logs (vehicle_id, scanner_id, scanner_type, location_name, driver_id) 
             VALUES ($1, $2, $3, $4, $5)`,
            [vehicle_id, scanner_id, scanner_type, location_name, driver_id]
        );
        io.emit('data-update', { type: 'scanner', data: req.body });
        res.status(201).json({ message: 'Ingested successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.use('/api', require('./routes/api'));

// ── Existing Monitor Functions ───────────────────────────────────

async function startNotifyListener() {
    try {
        const client = await createNotifyClient();
        await client.query('LISTEN weighbridge_insert');
        await client.query('LISTEN complaint_insert').catch(() => {});
        client.on('notification', (msg) => {
            const payload = JSON.parse(msg.payload);
            io.emit('data-update', { type: msg.channel === 'weighbridge_insert' ? 'weighbridge' : 'complaint', data: payload });
        });
    } catch (err) { console.error('[NOTIFY] Setup failed:', err.message); }
}

// Emits 'exception:deviation' only when the SET of violating vehicles
// changes (not every poll), so the live alert feed doesn't get spammed with
// the same ongoing deviation every 30s. Mirrors analyticsController's
// getWardDeviations query.
async function startDeviationMonitor() {
    const POLL_MS = 30_000;
    const THRESHOLD_M = 2000;
    let lastViolatingIds = new Set();

    setInterval(async () => {
        try {
            const tableCheck = await pool.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables
                    WHERE table_schema = 'public' AND table_name = 'wards'
                ) AS exists
            `);
            if (!tableCheck.rows[0].exists) return;

            const { rows } = await pool.query(`
                WITH latest_pos AS (
                    SELECT DISTINCT ON (vehicle_id) vehicle_id, latitude, longitude
                    FROM vehicle_route_history
                    ORDER BY vehicle_id, recorded_at DESC
                )
                SELECT v.id, v.registration_no, v.assigned_ward,
                       ROUND(ST_Distance(
                           ST_SetSRID(ST_MakePoint(lp.longitude, lp.latitude), 4326)::geography,
                           w.centroid
                       )::numeric, 0) AS deviation_metres
                FROM vehicles v
                JOIN latest_pos lp ON lp.vehicle_id = v.id
                JOIN wards w ON w.ward_name = v.assigned_ward
                WHERE v.status = 'active'
                  AND NOT ST_DWithin(
                        ST_SetSRID(ST_MakePoint(lp.longitude, lp.latitude), 4326)::geography,
                        w.centroid, $1
                  )
            `, [THRESHOLD_M]);

            const currentIds = new Set(rows.map(r => r.id));
            const isNew = rows.some(r => !lastViolatingIds.has(r.id));
            if (isNew && rows.length > 0) {
                io.emit('exception:deviation', {
                    threshold: THRESHOLD_M,
                    violations: rows.map(r => ({
                        vehicleId:       r.id,
                        registrationNo:  r.registration_no,
                        assignedWard:    r.assigned_ward,
                        deviationMetres: parseInt(r.deviation_metres, 10),
                    })),
                });
            }
            lastViolatingIds = currentIds;
        } catch (err) {
            console.error('[DeviationMonitor] error:', err.message);
        }
    }, POLL_MS);
}

// Emits 'exception:missed-transfer' only when the SET of flagged vehicles
// changes. Mirrors analyticsController's getMissedTransfers query.
async function startMissedTransferMonitor() {
    const POLL_MS = 5 * 60 * 1000;
    const HOURS = 4;
    let lastFlaggedIds = new Set();

    setInterval(async () => {
        try {
            const { rows } = await pool.query(`
                SELECT v.id, v.registration_no, v.assigned_ward AS ward, v.status
                FROM vehicles v
                LEFT JOIN LATERAL (
                    SELECT MAX(entry_time) AS last_crossing
                    FROM weighbridge_logs
                    WHERE vehicle_id = v.id AND entry_time >= NOW() - ($1 || ' hours')::interval
                ) last_wb ON true
                WHERE v.status IN ('active', 'idle')
                  AND last_wb.last_crossing IS NULL
            `, [HOURS]);

            const currentIds = new Set(rows.map(r => r.id));
            const isNew = rows.some(r => !lastFlaggedIds.has(r.id));
            if (isNew && rows.length > 0) {
                io.emit('exception:missed-transfer', {
                    hours: HOURS,
                    vehicles: rows.map(r => ({
                        vehicleId:      r.id,
                        registrationNo: r.registration_no,
                        ward:           r.ward || '—',
                        status:         r.status,
                    })),
                });
            }
            lastFlaggedIds = currentIds;
        } catch (err) {
            console.error('[MissedTransferMonitor] error:', err.message);
        }
    }, POLL_MS);
}

// ── Start Server ──────────────────────────────────────────────────
io.on('connection', (socket) => {
    socket.on('subscribe:vehicle', (id) => socket.join(`vehicle:${id}`));
    socket.on('subscribe:fleet', () => socket.join('fleet'));
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, async () => {
    console.log(`✅ Amaravati SWM API running on port ${PORT}`);
    await ensureTablesExist();
    await startNotifyListener();
    startDeviationMonitor();
    startMissedTransferMonitor();
    require('./simulator');
});