// backend/simulator.js  — GPS + Weighbridge live telemetry emitter
const { pool } = require('./db');

function moveCoordinate(currentVal) {
    const floatVal = parseFloat(currentVal);
    const variance = (Math.random() - 0.5) * 0.001;
    return (floatVal + variance).toFixed(8);
}

async function simulateMovement() {
    // Lazy-require io after server.js has set it up
    const { io } = require('./server');

    try {
        // Fetch vehicles — only columns that actually exist
        const res = await pool.query('SELECT id, status, registration_no FROM vehicles');
        if (res.rows.length === 0) return;

        // Simulate GPS movement in memory (vehicles table has no lat/lon/fuel columns)
        for (const vehicle of res.rows) {
            const baseLat  = 16.5193 + ((vehicle.id * 17) % 100) * 0.001;
            const baseLng  = 80.5033 + ((vehicle.id * 13) % 100) * 0.001;
            const newLat   = +(baseLat + (Math.random() - 0.5) * 0.001).toFixed(8);
            const newLng   = +(baseLng + (Math.random() - 0.5) * 0.001).toFixed(8);
            const newFuel  = +(60 + Math.random() * 30).toFixed(1);
            const newSpeed = vehicle.status === 'active' ? +(Math.random() * 15 + 20).toFixed(1) : 0;

            // Persist route history for playback
            await pool.query(
                `INSERT INTO vehicle_route_history (vehicle_id, latitude, longitude, speed_kmph, fuel_pct)
                 VALUES ($1, $2, $3, $4, $5)`,
                [vehicle.id, newLat, newLng, newSpeed, newFuel]
            ).catch(err => console.error('[SIMULATOR] route history insert failed:', err.message));

            // Broadcast live GPS ping to Socket.IO fleet room
            const ping = {
                vehicleId: vehicle.id,
                lat:       newLat,
                lng:       newLng,
                fuel:      newFuel,
                speed:     newSpeed,
                status:    vehicle.status,
                ts:        Date.now(),
            };
            io.to('fleet').emit('vehicle:update', ping);
            io.to(`vehicle:${vehicle.id}`).emit('vehicle:update', ping);
        }

        // Occasional weighbridge crossing simulation — pick a random vehicle
        // from this tick's fleet to attribute the crossing to. (Previously
        // referenced `vehicle` from the for-loop above, which is out of
        // scope here — that threw ReferenceError on every attempt, silently
        // swallowed by an empty .catch(), so no crossing was ever recorded.)
        if (Math.random() > 0.85 && res.rows.length > 0) {
            const crossingVehicle = res.rows[Math.floor(Math.random() * res.rows.length)];
            const tare    = +(7000 + Math.random() * 2000).toFixed(2);
            const gross   = +(tare + Math.random() * 6000 + 2000).toFixed(2);
            const netTons = +((gross - tare) / 1000).toFixed(3);
            // Only broadcast the crossing if it actually persisted — emitting
            // regardless of insert success was making the live UI (tonnage
            // KPI + crossing log) drift further and further from the real
            // weighbridge_logs table every time the insert failed.
            try {
                await pool.query(
                    `INSERT INTO weighbridge_logs (net_weight_tons, entry_time) VALUES ($1, NOW())`,
                    [netTons]
                );
                io.to('fleet').emit('weighbridge:crossing', {
                    tare, gross, netTons,
                    vehicleId: crossingVehicle.id,
                    plate: crossingVehicle.registration_no,
                });
            } catch (err) {
                console.error('[SIMULATOR] weighbridge insert failed:', err.message);
            }
        }

        console.log(`📡 [SIMULATOR] Telemetry broadcast: ${new Date().toLocaleTimeString()}`);
    } catch (err) {
        console.error('[SIMULATOR] Error:', err.message);
    }
}

setInterval(simulateMovement, 2000);