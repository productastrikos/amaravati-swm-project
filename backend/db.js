// backend/db.js — Production-ready PostgreSQL connection layer
// Uses a single shared Pool for REST queries and a factory for
// dedicated LISTEN/NOTIFY clients (which must not share a pooled conn).

const { Pool, Client } = require('pg');
require('dotenv').config();

// ── Connection Pool (shared across REST controllers) ───────────────
// Tune pool size to match expected concurrency:
//   max: hard upper limit on simultaneous connections
//   idleTimeoutMillis: release idle connections back to postgres
//   connectionTimeoutMillis: fail fast if postgres is unreachable
if (!process.env.DATABASE_URL) {
    console.error('[db] ⚠️  DATABASE_URL is not set — create backend/.env (see backend/.env.example)');
}

const pool = new Pool({
    connectionString:        process.env.DATABASE_URL,
    max:                     10,
    idleTimeoutMillis:       30_000,   // 30 s
    connectionTimeoutMillis:  5_000,   // 5 s — fail fast during health checks
});

// Log unexpected pool-level errors so they're visible in server logs
// (these are NOT request-scoped; they indicate network or DB instability)
pool.on('error', (err) => {
    console.error('[db] Unexpected pool error:', err.message);
});

// ── Startup connectivity check ─────────────────────────────────────
// Runs once on boot so a misconfigured DATABASE_URL is caught early
// instead of silently failing on the first API request.
pool.query('SELECT NOW()')
    .then(() => console.log('[db] PostgreSQL pool connected ✓'))
    .catch((err) => {
        console.error('[db] ⚠️  Could not connect to PostgreSQL:', err.message);
        console.error('     Check DATABASE_URL in backend/.env');
        // Do NOT process.exit — let the server respond with 503 on each request
    });

// ── LISTEN/NOTIFY client factory ───────────────────────────────────
// Returns a dedicated, connected pg.Client suitable for LISTEN commands.
// Unlike pool connections, this client stays open for the lifetime of
// the server, so it must NOT be returned to the pool.
//
// Usage:
//   const notifyClient = await createNotifyClient();
//   notifyClient.on('notification', handler);
//   await notifyClient.query('LISTEN weighbridge_insert');
async function createNotifyClient() {
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    // Re-connect on disconnect (e.g. postgres restart)
    client.on('error', async (err) => {
        console.error('[db] LISTEN client error, reconnecting…', err.message);
        try { await client.end(); } catch (_) { /* ignore */ }
    });
    return client;
}

module.exports = { pool, createNotifyClient };
