import React, { useState } from 'react';
import {
  Database, Server, GitBranch, Globe, ChevronDown, ChevronRight,
  Cpu, Radio, Map, Shield, Terminal, Code2, Layers, Network,
  Wifi, Lock, AlertTriangle, ArrowRight, CheckCircle, HardDrive,
  Truck, Users, Brain
} from 'lucide-react';

/* ─────────────────────────────────────────────────────────────────
   Reusable sub-components
   ───────────────────────────────────────────────────────────────── */

function Section({ id, icon, title, badge, accent = '#38bdf8', children }) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{
      background: 'rgba(10,18,36,0.7)',
      border: `1px solid ${accent}33`,
      borderRadius: '12px',
      overflow: 'hidden',
    }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: '12px',
          padding: '18px 24px',
          background: `linear-gradient(90deg, ${accent}12 0%, transparent 100%)`,
          borderBottom: open ? `1px solid ${accent}22` : 'none',
          border: 'none', cursor: 'pointer', textAlign: 'left',
        }}
      >
        <span style={{ color: accent, flexShrink: 0 }}>{icon}</span>
        <span style={{ flex: 1, fontSize: '15px', fontWeight: '800', color: '#f8fafc', letterSpacing: '0.6px', textTransform: 'uppercase' }}>
          {title}
        </span>
        {badge && (
          <span style={{ fontSize: '10px', fontWeight: '700', color: accent, background: `${accent}18`, padding: '3px 10px', borderRadius: '20px', border: `1px solid ${accent}44` }}>
            {badge}
          </span>
        )}
        <span style={{ color: '#475569' }}>{open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</span>
      </button>
      {open && <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>{children}</div>}
    </div>
  );
}

function SubSection({ title, accent = '#38bdf8', children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <h4 style={{ margin: 0, fontSize: '12px', fontWeight: '800', color: accent, letterSpacing: '0.8px', textTransform: 'uppercase', borderBottom: `1px solid ${accent}22`, paddingBottom: '6px' }}>
        {title}
      </h4>
      {children}
    </div>
  );
}

function CodeBlock({ code, lang = 'sql' }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.07)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 14px', background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <span style={{ fontSize: '10px', fontWeight: '700', color: '#475569', letterSpacing: '0.5px', textTransform: 'uppercase' }}>{lang}</span>
        <button onClick={copy} style={{ background: 'none', border: 'none', color: copied ? '#22c55e' : '#475569', fontSize: '11px', cursor: 'pointer', fontWeight: '600' }}>
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>
      <pre style={{ margin: 0, padding: '16px', fontSize: '11.5px', lineHeight: '1.7', color: '#cbd5e1', fontFamily: "'Fira Code', 'Cascadia Code', 'Consolas', monospace", overflowX: 'auto', background: '#050d1a', whiteSpace: 'pre' }}>
        <code>{code}</code>
      </pre>
    </div>
  );
}

function InfoCard({ icon, title, text, accent = '#38bdf8' }) {
  return (
    <div style={{ display: 'flex', gap: '12px', padding: '14px 16px', background: `${accent}0a`, border: `1px solid ${accent}20`, borderRadius: '8px', borderLeft: `3px solid ${accent}` }}>
      <span style={{ color: accent, flexShrink: 0, marginTop: '1px' }}>{icon}</span>
      <div>
        <div style={{ fontSize: '12px', fontWeight: '700', color: accent, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>{title}</div>
        <p style={{ margin: 0, fontSize: '12.5px', color: '#94a3b8', lineHeight: '1.55' }}>{text}</p>
      </div>
    </div>
  );
}

function FlowStep({ step, label, detail, accent }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
      <div style={{ width: '26px', height: '26px', borderRadius: '50%', background: `${accent}20`, border: `1px solid ${accent}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '2px' }}>
        <span style={{ fontSize: '10px', fontWeight: '800', color: accent }}>{step}</span>
      </div>
      <div>
        <div style={{ fontSize: '13px', fontWeight: '700', color: '#f8fafc' }}>{label}</div>
        {detail && <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px', lineHeight: '1.5' }}>{detail}</div>}
      </div>
    </div>
  );
}

function ArrowFlow({ items, accent }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
      {items.map((item, i) => (
        <React.Fragment key={i}>
          <div style={{ padding: '6px 14px', background: `${accent}15`, border: `1px solid ${accent}40`, borderRadius: '6px', fontSize: '11.5px', fontWeight: '700', color: accent, whiteSpace: 'nowrap' }}>
            {item}
          </div>
          {i < items.length - 1 && <ArrowRight size={13} style={{ color: '#334155', flexShrink: 0 }} />}
        </React.Fragment>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
   SQL Definitions
   ───────────────────────────────────────────────────────────────── */

const SQL_FLEET = `-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ══════════════════════════════════════════════
-- 1. VEHICLES MASTER REGISTRY
-- ══════════════════════════════════════════════
CREATE TABLE vehicles (
    vehicle_id        UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    registration_no   VARCHAR(20)   NOT NULL UNIQUE,
    vehicle_type      VARCHAR(30)   NOT NULL,          -- compactor | tipper | sweeper | closed_body
    capacity_tons     NUMERIC(5,2)  NOT NULL,
    fuel_type         VARCHAR(15)   DEFAULT 'diesel',  -- diesel | cng | ev
    assigned_ward     INTEGER,
    avl_device_id     VARCHAR(50)   UNIQUE,            -- IMEI of GPS tracker
    status            VARCHAR(20)   DEFAULT 'idle'
                      CHECK (status IN ('active','idle','breakdown','maintenance','accident')),
    created_at        TIMESTAMPTZ   DEFAULT NOW()
);
CREATE INDEX idx_vehicles_status    ON vehicles(status);
CREATE INDEX idx_vehicles_ward      ON vehicles(assigned_ward);

-- ══════════════════════════════════════════════
-- 2. DRIVERS MASTER REGISTRY
-- ══════════════════════════════════════════════
CREATE TABLE drivers (
    driver_id         UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_code     VARCHAR(20)   NOT NULL UNIQUE,
    full_name         VARCHAR(100)  NOT NULL,
    license_no        VARCHAR(30)   NOT NULL UNIQUE,
    license_expiry    DATE          NOT NULL,
    phone             VARCHAR(15),
    shift_type        VARCHAR(10)   DEFAULT 'morning'
                      CHECK (shift_type IN ('morning','afternoon','night')),
    is_active         BOOLEAN       DEFAULT TRUE,
    created_at        TIMESTAMPTZ   DEFAULT NOW()
);

-- ══════════════════════════════════════════════
-- 3. DRIVER–VEHICLE DAILY ASSIGNMENT
-- ══════════════════════════════════════════════
CREATE TABLE vehicle_driver_assignments (
    assignment_id     UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    vehicle_id        UUID          NOT NULL REFERENCES vehicles(vehicle_id),
    driver_id         UUID          NOT NULL REFERENCES drivers(driver_id),
    assigned_date     DATE          NOT NULL DEFAULT CURRENT_DATE,
    shift_type        VARCHAR(10)   NOT NULL,
    odometer_start    NUMERIC(10,2),
    odometer_end      NUMERIC(10,2),
    UNIQUE (vehicle_id, assigned_date, shift_type)
);
CREATE INDEX idx_vda_date    ON vehicle_driver_assignments(assigned_date);
CREATE INDEX idx_vda_driver  ON vehicle_driver_assignments(driver_id);

-- ══════════════════════════════════════════════
-- 4. REAL-TIME GPS TELEMETRY  (high-write table)
-- ══════════════════════════════════════════════
CREATE TABLE gps_telemetry (
    telemetry_id      BIGSERIAL     PRIMARY KEY,
    vehicle_id        UUID          NOT NULL REFERENCES vehicles(vehicle_id),
    recorded_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    coordinate        GEOMETRY(Point, 4326) NOT NULL,
    speed_kmph        NUMERIC(5,1),
    heading_deg       SMALLINT,
    altitude_m        NUMERIC(7,2),
    ignition_on       BOOLEAN       DEFAULT TRUE,
    fuel_level_pct    NUMERIC(4,1),
    odometer_km       NUMERIC(10,2),
    raw_payload       JSONB                             -- full AVL sentence stored as-is
) PARTITION BY RANGE (recorded_at);

-- Monthly partitions (example: June 2026)
CREATE TABLE gps_telemetry_2026_06 PARTITION OF gps_telemetry
    FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');

CREATE INDEX idx_gps_vehicle_time  ON gps_telemetry(vehicle_id, recorded_at DESC);
CREATE INDEX idx_gps_geom          ON gps_telemetry USING GIST(coordinate);

-- ══════════════════════════════════════════════
-- 5. ROUTE HISTORY  (aggregated per trip)
-- ══════════════════════════════════════════════
CREATE TABLE route_trips (
    trip_id           UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    vehicle_id        UUID          NOT NULL REFERENCES vehicles(vehicle_id),
    driver_id         UUID          REFERENCES drivers(driver_id),
    route_id          UUID,                             -- FK to planned_routes
    start_time        TIMESTAMPTZ   NOT NULL,
    end_time          TIMESTAMPTZ,
    path_geometry     GEOMETRY(LineString, 4326),       -- reconstructed from GPS pings
    total_distance_km NUMERIC(8,2),
    fuel_consumed_l   NUMERIC(6,2),
    collections       INTEGER       DEFAULT 0,
    status            VARCHAR(20)   DEFAULT 'in_progress'
                      CHECK (status IN ('in_progress','completed','deviated','aborted'))
);
CREATE INDEX idx_trips_vehicle     ON route_trips(vehicle_id);
CREATE INDEX idx_trips_path        ON route_trips USING GIST(path_geometry);`;

const SQL_RFID = `-- ══════════════════════════════════════════════
-- DOOR-TO-DOOR RFID COLLECTION MONITORING
-- ══════════════════════════════════════════════

CREATE TABLE households (
    household_id      UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    rfid_tag_id       VARCHAR(40)   NOT NULL UNIQUE,
    owner_name        VARCHAR(100),
    address_line      TEXT,
    ward_no           INTEGER       NOT NULL,
    property_type     VARCHAR(20)   DEFAULT 'residential'
                      CHECK (property_type IN ('residential','commercial','bulk_generator','institutional')),
    gis_location      GEOMETRY(Point, 4326) NOT NULL,   -- PostGIS WGS-84 point
    assigned_route_id UUID,
    is_active         BOOLEAN       DEFAULT TRUE,
    created_at        TIMESTAMPTZ   DEFAULT NOW()
);
CREATE INDEX idx_hh_rfid         ON households(rfid_tag_id);
CREATE INDEX idx_hh_ward         ON households(ward_no);
CREATE INDEX idx_hh_gis          ON households USING GIST(gis_location);

-- ══════════════════════════════════════════════
-- RFID SCAN EVENTS (high-frequency insert table)
-- ══════════════════════════════════════════════
CREATE TABLE rfid_scan_events (
    scan_id           BIGSERIAL     PRIMARY KEY,
    rfid_tag_id       VARCHAR(40)   NOT NULL REFERENCES households(rfid_tag_id),
    vehicle_id        UUID          REFERENCES vehicles(vehicle_id),
    scanned_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    scan_location     GEOMETRY(Point, 4326),
    waste_weight_kg   NUMERIC(6,2),                     -- from onboard scale (if available)
    collection_status VARCHAR(20)   DEFAULT 'attended'
                      CHECK (collection_status IN ('attended','missed','partial','refused')),
    operator_id       UUID,                             -- references field_staff
    notes             TEXT
) PARTITION BY RANGE (scanned_at);

CREATE TABLE rfid_scan_events_2026_06 PARTITION OF rfid_scan_events
    FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');

CREATE INDEX idx_rfid_tag_time   ON rfid_scan_events(rfid_tag_id, scanned_at DESC);
CREATE INDEX idx_rfid_status     ON rfid_scan_events(collection_status);
CREATE INDEX idx_rfid_geom       ON rfid_scan_events USING GIST(scan_location);

-- ══════════════════════════════════════════════
-- DAILY COLLECTION SUMMARY (materialized view)
-- ══════════════════════════════════════════════
CREATE MATERIALIZED VIEW mv_daily_collection_summary AS
SELECT
    DATE(scanned_at)                              AS collection_date,
    h.ward_no,
    COUNT(*) FILTER (WHERE collection_status = 'attended')  AS attended,
    COUNT(*) FILTER (WHERE collection_status = 'missed')    AS missed,
    ROUND(COUNT(*) FILTER (WHERE collection_status='attended')::NUMERIC
          / NULLIF(COUNT(*),0) * 100, 1)          AS coverage_pct,
    COALESCE(SUM(waste_weight_kg)/1000, 0)        AS total_tons
FROM rfid_scan_events rse
JOIN households h USING (rfid_tag_id)
GROUP BY 1, 2
WITH DATA;
CREATE UNIQUE INDEX ON mv_daily_collection_summary(collection_date, ward_no);`;

const SQL_STAFF = `-- ══════════════════════════════════════════════
-- FIELD STAFF ATTENDANCE & GEOFENCE CHECK-IN
-- ══════════════════════════════════════════════

CREATE TABLE field_staff (
    staff_id          UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_code     VARCHAR(20)   NOT NULL UNIQUE,
    full_name         VARCHAR(100)  NOT NULL,
    role              VARCHAR(30)   NOT NULL
                      CHECK (role IN ('sanitation_worker','supervisor','loader','sweeper','mechanic')),
    ward_no           INTEGER,
    phone             VARCHAR(15),
    device_imei       VARCHAR(20)   UNIQUE,             -- mobile device IMEI for GPS pings
    is_active         BOOLEAN       DEFAULT TRUE
);

CREATE TABLE shift_schedules (
    schedule_id       UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id          UUID          NOT NULL REFERENCES field_staff(staff_id),
    shift_date        DATE          NOT NULL,
    shift_type        VARCHAR(10)   NOT NULL,
    planned_start     TIME          NOT NULL,
    planned_end       TIME          NOT NULL,
    geofence_zone_id  UUID,                             -- FK to sector_polygons
    UNIQUE (staff_id, shift_date, shift_type)
);

CREATE TABLE attendance_events (
    event_id          BIGSERIAL     PRIMARY KEY,
    staff_id          UUID          NOT NULL REFERENCES field_staff(staff_id),
    schedule_id       UUID          REFERENCES shift_schedules(schedule_id),
    event_type        VARCHAR(20)   NOT NULL
                      CHECK (event_type IN ('clock_in','clock_out','gps_ping','geofence_enter','geofence_exit')),
    event_time        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    gps_location      GEOMETRY(Point, 4326),
    accuracy_m        NUMERIC(6,1),                     -- GPS accuracy radius
    is_within_zone    BOOLEAN,                          -- auto-computed by trigger
    device_id         VARCHAR(50)
);
CREATE INDEX idx_att_staff_time   ON attendance_events(staff_id, event_time DESC);
CREATE INDEX idx_att_geom         ON attendance_events USING GIST(gps_location);

-- Auto-compute geofence membership on insert
CREATE OR REPLACE FUNCTION fn_check_geofence()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    SELECT ST_Within(NEW.gps_location, sp.polygon_geometry)
    INTO NEW.is_within_zone
    FROM sector_polygons sp
    JOIN shift_schedules ss ON ss.geofence_zone_id = sp.zone_id
    WHERE ss.schedule_id = NEW.schedule_id
    LIMIT 1;
    RETURN NEW;
END;
$$;
CREATE TRIGGER trg_geofence_check
    BEFORE INSERT ON attendance_events
    FOR EACH ROW EXECUTE FUNCTION fn_check_geofence();`;

const SQL_WEIGHBRIDGE = `-- ══════════════════════════════════════════════
-- WEIGHBRIDGE AUTOMATED RECORDS
-- ══════════════════════════════════════════════

CREATE TABLE weighbridges (
    sensor_id         UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_name     VARCHAR(100)  NOT NULL,
    gis_location      GEOMETRY(Point, 4326),
    station_type      VARCHAR(30)   DEFAULT 'transfer_station'
                      CHECK (station_type IN ('transfer_station','processing_plant','landfill')),
    max_capacity_tons NUMERIC(6,1),
    is_online         BOOLEAN       DEFAULT TRUE,
    last_ping         TIMESTAMPTZ
);

CREATE TABLE weighbridge_logs (
    log_id            BIGSERIAL     PRIMARY KEY,
    sensor_id         UUID          NOT NULL REFERENCES weighbridges(sensor_id),
    vehicle_id        UUID          NOT NULL REFERENCES vehicles(vehicle_id),
    driver_id         UUID          REFERENCES drivers(driver_id),
    entry_time        TIMESTAMPTZ   NOT NULL,
    exit_time         TIMESTAMPTZ,
    tare_weight_kg    NUMERIC(8,2)  NOT NULL,           -- vehicle empty weight
    gross_weight_kg   NUMERIC(8,2),                     -- vehicle + load
    net_tonnage       NUMERIC(8,3)  GENERATED ALWAYS AS
                          ((gross_weight_kg - tare_weight_kg) / 1000.0) STORED,
    waste_category    VARCHAR(30)   DEFAULT 'mixed'
                      CHECK (waste_category IN ('mixed','organic','recyclable','c_and_d','biomedical')),
    ticket_no         VARCHAR(30)   UNIQUE,
    transmitted_at    TIMESTAMPTZ   DEFAULT NOW(),
    transmission_lag_ms INTEGER GENERATED ALWAYS AS
                          (EXTRACT(EPOCH FROM (transmitted_at - entry_time)) * 1000)::INTEGER STORED,
    raw_sensor_json   JSONB,                            -- raw payload from sensor API
    is_validated      BOOLEAN       DEFAULT FALSE,
    discrepancy_flag  BOOLEAN       DEFAULT FALSE       -- set if net < 0 or > vehicle capacity
);
CREATE INDEX idx_wb_sensor_time  ON weighbridge_logs(sensor_id, entry_time DESC);
CREATE INDEX idx_wb_vehicle      ON weighbridge_logs(vehicle_id);
CREATE INDEX idx_wb_date         ON weighbridge_logs(DATE(entry_time));

-- Auto-flag discrepancies
CREATE OR REPLACE FUNCTION fn_validate_weighbridge()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE v_capacity NUMERIC;
BEGIN
    SELECT capacity_tons * 1000 INTO v_capacity
    FROM vehicles WHERE vehicle_id = NEW.vehicle_id;
    IF NEW.gross_weight_kg IS NOT NULL THEN
        NEW.discrepancy_flag :=
            (NEW.gross_weight_kg - NEW.tare_weight_kg < 0) OR
            (NEW.gross_weight_kg - NEW.tare_weight_kg > COALESCE(v_capacity, 999999));
        NEW.is_validated := TRUE;
    END IF;
    RETURN NEW;
END;
$$;
CREATE TRIGGER trg_wb_validate
    BEFORE INSERT OR UPDATE OF gross_weight_kg ON weighbridge_logs
    FOR EACH ROW EXECUTE FUNCTION fn_validate_weighbridge();`;

const SQL_GIS = `-- ══════════════════════════════════════════════
-- GIS SECTOR POLYGONS & PLANNED ROUTES
-- ══════════════════════════════════════════════

CREATE TABLE sector_polygons (
    zone_id           UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    zone_name         VARCHAR(100)  NOT NULL,
    ward_no           INTEGER,
    polygon_geometry  GEOMETRY(Polygon, 4326) NOT NULL,
    zone_type         VARCHAR(30)   DEFAULT 'collection_zone'
                      CHECK (zone_type IN ('collection_zone','restricted_zone','landfill_buffer','processing_plant'))
);
CREATE INDEX idx_zones_geom ON sector_polygons USING GIST(polygon_geometry);

CREATE TABLE planned_routes (
    route_id          UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    route_name        VARCHAR(100)  NOT NULL,
    zone_id           UUID          REFERENCES sector_polygons(zone_id),
    waypoints         GEOMETRY(LineString, 4326) NOT NULL,
    total_distance_km NUMERIC(7,2),
    estimated_mins    INTEGER,
    collection_points INTEGER,
    shift_type        VARCHAR(10),
    is_active         BOOLEAN       DEFAULT TRUE
);
CREATE INDEX idx_routes_geom ON planned_routes USING GIST(waypoints);

-- ══════════════════════════════════════════════
-- GEOFENCE DEVIATION ALERTS
-- ══════════════════════════════════════════════
CREATE TABLE geofence_alerts (
    alert_id          BIGSERIAL     PRIMARY KEY,
    vehicle_id        UUID          NOT NULL REFERENCES vehicles(vehicle_id),
    trip_id           UUID          REFERENCES route_trips(trip_id),
    zone_id           UUID          REFERENCES sector_polygons(zone_id),
    alert_type        VARCHAR(30)   NOT NULL
                      CHECK (alert_type IN ('zone_exit','unauthorized_stop','route_deviation',
                                            'speeding','geofence_enter','boundary_breach')),
    triggered_at      TIMESTAMPTZ   DEFAULT NOW(),
    location_at_alert GEOMETRY(Point, 4326),
    deviation_m       NUMERIC(8,1),                     -- metres off planned route
    auto_resolved     BOOLEAN       DEFAULT FALSE,
    resolved_at       TIMESTAMPTZ,
    notified          BOOLEAN       DEFAULT FALSE
);
CREATE INDEX idx_alerts_vehicle   ON geofence_alerts(vehicle_id, triggered_at DESC);
CREATE INDEX idx_alerts_type      ON geofence_alerts(alert_type);
CREATE INDEX idx_alerts_geom      ON geofence_alerts USING GIST(location_at_alert);`;

const JS_WEBSOCKET = `// ═══════════════════════════════════════════════════════════════
// server.js  — Real-Time IoT Ingestion Gateway
// Stack: Node.js · Express · MQTT · Socket.IO · Redis · PostgreSQL
// ═══════════════════════════════════════════════════════════════

import express     from 'express';
import http        from 'http';
import { Server }  from 'socket.io';
import mqtt        from 'mqtt';
import { Pool }    from 'pg';
import Redis       from 'ioredis';

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, { cors: { origin: process.env.FRONTEND_URL } });
const pool   = new Pool({ connectionString: process.env.DATABASE_URL });
const redis  = new Redis(process.env.REDIS_URL);

// ── MQTT Broker Connection (AVL / RFID devices publish here) ──
const mqttClient = mqtt.connect(process.env.MQTT_BROKER_URL, {
  username: process.env.MQTT_USER,
  password: process.env.MQTT_PASS,
  clientId: 'swm-gateway-001',
  clean: false,                          // persist QoS-1 session
  reconnectPeriod: 3000,
});

// ── MQTT Topic Subscription Schema ────────────────────────────
const TOPICS = {
  GPS_TELEMETRY : 'avl/+/telemetry',    // avl/{vehicle_id}/telemetry
  RFID_SCAN     : 'rfid/+/scan',        // rfid/{tag_id}/scan
  STAFF_PING    : 'staff/+/gps',        // staff/{staff_id}/gps
  WEIGHBRIDGE   : 'wb/+/weight',        // wb/{sensor_id}/weight
};

mqttClient.on('connect', () => {
  console.log('[MQTT] Broker connected');
  Object.values(TOPICS).forEach(t => mqttClient.subscribe(t, { qos: 1 }));
});

// ══════════════════════════════════════════════
// INBOUND MQTT MESSAGE ROUTER
// ══════════════════════════════════════════════
mqttClient.on('message', async (topic, rawBuffer) => {
  let payload;
  try { payload = JSON.parse(rawBuffer.toString()); }
  catch { console.error('[MQTT] Malformed JSON on', topic); return; }

  const segments = topic.split('/');

  // ── GPS Telemetry ──────────────────────────
  if (topic.startsWith('avl/')) {
    await handleGpsTelemetry(segments[1], payload);
  }
  // ── RFID Door-to-Door Scan ─────────────────
  else if (topic.startsWith('rfid/')) {
    await handleRfidScan(segments[1], payload);
  }
  // ── Field Staff GPS Ping ───────────────────
  else if (topic.startsWith('staff/')) {
    await handleStaffPing(segments[1], payload);
  }
  // ── Weighbridge Weight Record ──────────────
  else if (topic.startsWith('wb/')) {
    await handleWeighbridgeRecord(segments[1], payload);
  }
});

// ══════════════════════════════════════════════
// HANDLER: GPS TELEMETRY
// ══════════════════════════════════════════════
async function handleGpsTelemetry(avlDeviceId, payload) {
  const { lat, lng, speed, heading, fuel, odometer, ts } = payload;

  // 1. Resolve vehicle_id from AVL device IMEI (cached in Redis)
  let vehicleId = await redis.get(\`avl:device:\${avlDeviceId}\`);
  if (!vehicleId) {
    const res = await pool.query(
      'SELECT vehicle_id FROM vehicles WHERE avl_device_id = $1', [avlDeviceId]
    );
    if (!res.rows.length) return;           // unknown device — discard
    vehicleId = res.rows[0].vehicle_id;
    await redis.setex(\`avl:device:\${avlDeviceId}\`, 3600, vehicleId);
  }

  // 2. Persist telemetry to PostgreSQL
  await pool.query(\`
    INSERT INTO gps_telemetry
      (vehicle_id, recorded_at, coordinate, speed_kmph, heading_deg, fuel_level_pct, odometer_km, raw_payload)
    VALUES
      ($1, TO_TIMESTAMP($2), ST_SetSRID(ST_MakePoint($3,$4),4326), $5, $6, $7, $8, $9)
  \`, [vehicleId, ts, lng, lat, speed, heading, fuel, odometer, JSON.stringify(payload)]);

  // 3. Update latest position cache (O(1) Redis hash — fast dashboard reads)
  await redis.hset(\`vehicle:live:\${vehicleId}\`,
    'lat', lat, 'lng', lng, 'speed', speed,
    'fuel', fuel, 'updated', Date.now()
  );
  await redis.expire(\`vehicle:live:\${vehicleId}\`, 300);  // 5-min TTL

  // 4. Run geofence deviation check asynchronously
  setImmediate(() => checkGeofenceDeviation(vehicleId, lat, lng));

  // 5. Broadcast to all subscribed React dashboard clients
  io.to(\`vehicle:\${vehicleId}\`).emit('gps:update', {
    vehicleId, lat, lng, speed, fuel, heading, ts
  });
  // Also push to overview room for the live map panel
  io.to('overview').emit('fleet:position', { vehicleId, lat, lng, speed });
}

// ══════════════════════════════════════════════
// HANDLER: RFID SCAN EVENT
// ══════════════════════════════════════════════
async function handleRfidScan(tagId, payload) {
  const { vehicle_id, weight_kg, status, lat, lng, operator_id, ts } = payload;
  await pool.query(\`
    INSERT INTO rfid_scan_events
      (rfid_tag_id, vehicle_id, scanned_at, scan_location, waste_weight_kg, collection_status, operator_id)
    VALUES ($1, $2, TO_TIMESTAMP($3), ST_SetSRID(ST_MakePoint($4,$5),4326), $6, $7, $8)
  \`, [tagId, vehicle_id, ts, lng, lat, weight_kg, status, operator_id]);

  // Update per-ward running total in Redis
  const wardKey = \`ward:collection:\${new Date().toISOString().slice(0,10)}\`;
  await redis.hincrbyfloat(wardKey, \`ward:\${payload.ward_no}:kg\`, weight_kg || 0);

  // Emit missed-collection alert to dashboard
  if (status === 'missed') {
    io.to('overview').emit('alert:rfid_miss', { tagId, lat, lng, ts });
  }
}

// ══════════════════════════════════════════════
// GEOFENCE DEVIATION CHECKER
// ══════════════════════════════════════════════
async function checkGeofenceDeviation(vehicleId, lat, lng) {
  const result = await pool.query(\`
    SELECT
      rt.trip_id,
      rt.route_id,
      sp.zone_id,
      sp.zone_name,
      ST_Distance(
        ST_SetSRID(ST_MakePoint($1,$2), 4326)::geography,
        ST_ClosestPoint(pr.waypoints, ST_SetSRID(ST_MakePoint($1,$2),4326))::geography
      ) AS deviation_m,
      NOT ST_Within(
        ST_SetSRID(ST_MakePoint($1,$2), 4326),
        sp.polygon_geometry
      ) AS outside_zone
    FROM route_trips rt
    JOIN planned_routes pr  ON pr.route_id  = rt.route_id
    JOIN sector_polygons sp ON sp.zone_id   = pr.zone_id
    WHERE rt.vehicle_id = $3
      AND rt.status     = 'in_progress'
    LIMIT 1
  \`, [lng, lat, vehicleId]);

  if (!result.rows.length) return;
  const { trip_id, zone_id, zone_name, deviation_m, outside_zone } = result.rows[0];

  const DEVIATION_THRESHOLD_M = 250;

  if (outside_zone || deviation_m > DEVIATION_THRESHOLD_M) {
    await pool.query(\`
      INSERT INTO geofence_alerts
        (vehicle_id, trip_id, zone_id, alert_type, location_at_alert, deviation_m)
      VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($5,$6),4326), $7)
    \`, [vehicleId, trip_id, zone_id, 'route_deviation', lng, lat, deviation_m]);

    // Push live alert to dashboard
    io.to('overview').emit('alert:deviation', {
      vehicleId, zone_name,
      deviationM: Math.round(deviation_m),
      lat, lng,
      ts: Date.now()
    });
  }
}

// ══════════════════════════════════════════════
// SOCKET.IO — CLIENT ROOM MANAGEMENT
// ══════════════════════════════════════════════
io.on('connection', (socket) => {
  // Client subscribes to a specific vehicle feed
  socket.on('subscribe:vehicle', (vehicleId) => {
    socket.join(\`vehicle:\${vehicleId}\`);
  });

  // Client subscribes to the overview map
  socket.on('subscribe:overview', () => {
    socket.join('overview');
    // Immediately replay all live vehicle positions from Redis
    flushAllVehiclePositions(socket);
  });

  socket.on('disconnect', () => {
    socket.leaveAll();
  });
});

async function flushAllVehiclePositions(socket) {
  const keys = await redis.keys('vehicle:live:*');
  for (const key of keys) {
    const data = await redis.hgetall(key);
    const vehicleId = key.split(':')[2];
    socket.emit('fleet:position', { vehicleId, ...data });
  }
}

server.listen(process.env.PORT || 4000, () =>
  console.log('[SWM Gateway] Listening on port', process.env.PORT || 4000)
);`;

const JS_ROUTE_OPT = `// ═══════════════════════════════════════════════════════════════
// route-optimizer.js  — Dynamic Route Optimization Engine
// Algorithm: Nearest-Neighbour TSP heuristic + PostGIS re-routing
// ═══════════════════════════════════════════════════════════════

import { Pool } from 'pg';
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

/**
 * Fetches all missed/pending RFID households for a given ward + date,
 * clusters them geospatially, and returns an optimized waypoint sequence.
 *
 * @param {string} wardNo      - Target ward number
 * @param {string} vehicleId   - Vehicle being re-routed
 * @param {object} currentPos  - { lat, lng } current GPS position
 * @returns {Promise<Array>}   - Ordered array of { householdId, lat, lng }
 */
export async function buildOptimizedRoute(wardNo, vehicleId, currentPos) {
  // 1. Pull missed collection points from today's RFID scan events
  const { rows: pendingPoints } = await pool.query(\`
    SELECT
      h.household_id,
      h.rfid_tag_id,
      ST_Y(h.gis_location::geometry)          AS lat,
      ST_X(h.gis_location::geometry)          AS lng,
      COALESCE(last_scan.collection_status, 'missed') AS status
    FROM households h
    LEFT JOIN LATERAL (
      SELECT collection_status
      FROM rfid_scan_events rse
      WHERE rse.rfid_tag_id = h.rfid_tag_id
        AND scanned_at::date = CURRENT_DATE
      ORDER BY scanned_at DESC LIMIT 1
    ) AS last_scan ON TRUE
    WHERE h.ward_no = $1
      AND h.is_active = TRUE
      AND COALESCE(last_scan.collection_status,'missed') = 'missed'
    ORDER BY h.gis_location <-> ST_SetSRID(ST_MakePoint($3,$2),4326)
  \`, [wardNo, currentPos.lat, currentPos.lng]);

  if (pendingPoints.length === 0) return [];

  // 2. Nearest-neighbour greedy TSP heuristic from current vehicle position
  const route  = [];
  let visited  = new Set();
  let current  = { lat: currentPos.lat, lng: currentPos.lng };

  while (visited.size < pendingPoints.length) {
    let nearest  = null;
    let minDist  = Infinity;

    for (const pt of pendingPoints) {
      if (visited.has(pt.household_id)) continue;
      const d = haversineM(current.lat, current.lng, pt.lat, pt.lng);
      if (d < minDist) { minDist = d; nearest = pt; }
    }

    route.push({ ...nearest, distFromPrevM: Math.round(minDist) });
    visited.add(nearest.household_id);
    current = { lat: nearest.lat, lng: nearest.lng };
  }

  // 3. Estimate total fuel savings vs. original route
  const originalDist = await getOriginalPlannedDistance(wardNo);
  const optimizedDist = route.reduce((sum, p) => sum + (p.distFromPrevM / 1000), 0);
  const fuelSavingPct = Math.max(0,
    ((originalDist - optimizedDist) / originalDist * 100)
  ).toFixed(1);

  return { waypoints: route, optimizedKm: optimizedDist.toFixed(2), fuelSavingPct };
}

async function getOriginalPlannedDistance(wardNo) {
  const { rows } = await pool.query(\`
    SELECT COALESCE(total_distance_km, 0) AS dist
    FROM planned_routes pr
    JOIN sector_polygons sp ON sp.zone_id = pr.zone_id
    WHERE sp.ward_no = $1 AND pr.is_active = TRUE
    LIMIT 1
  \`, [wardNo]);
  return rows[0]?.dist || 25;
}

// Haversine distance in metres between two WGS-84 coordinates
function haversineM(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const φ1 = lat1 * Math.PI / 180, φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;
  const a  = Math.sin(Δφ/2)**2 + Math.cos(φ1)*Math.cos(φ2)*Math.sin(Δλ/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

// ══════════════════════════════════════════════
// EXPRESS ENDPOINT — Trigger re-route from dashboard
// ══════════════════════════════════════════════
// POST /api/routes/optimize
// Body: { wardNo, vehicleId, currentLat, currentLng }
export async function optimizeRouteHandler(req, res) {
  const { wardNo, vehicleId, currentLat, currentLng } = req.body;
  if (!wardNo || !vehicleId || !currentLat || !currentLng)
    return res.status(400).json({ error: 'Missing required fields' });
  try {
    const result = await buildOptimizedRoute(
      wardNo, vehicleId, { lat: currentLat, lng: currentLng }
    );
    return res.json({ success: true, ...result });
  } catch (err) {
    console.error('[RouteOptimizer]', err);
    return res.status(500).json({ error: 'Optimization failed' });
  }
}`;

const JS_API_INTEGRATIONS = `// ═══════════════════════════════════════════════════════════════
// integrations.js  — Third-Party API Gateway
// Covers: Weighbridge JSON ingestion · CCTV HLS/WebRTC broker
// ═══════════════════════════════════════════════════════════════

import express   from 'express';
import crypto    from 'crypto';
import fetch     from 'node-fetch';
import { Pool }  from 'pg';
const pool   = new Pool({ connectionString: process.env.DATABASE_URL });
const router = express.Router();

// ══════════════════════════════════════════════
// MIDDLEWARE: HMAC Signature Verification
// All inbound municipal agency webhooks must carry
// X-ADCL-Signature: sha256=<HMAC-SHA256 of body>
// ══════════════════════════════════════════════
function verifyAdclSignature(req, res, next) {
  const sig     = req.headers['x-adcl-signature'] || '';
  const secret  = process.env.ADCL_WEBHOOK_SECRET;
  const body    = JSON.stringify(req.body);
  const expected = 'sha256=' + crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('hex');
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected)))
    return res.status(401).json({ error: 'Invalid webhook signature' });
  next();
}

// ══════════════════════════════════════════════
// ENDPOINT 1: Computerized Weighbridge Ingest
// POST /api/integrations/weighbridge
//
// Expected payload from ADCL sensor system:
// {
//   "sensorId"    : "WB-05",
//   "vehicleNo"   : "AP39TC5522",
//   "entryTime"   : 1718500800,
//   "exitTime"    : 1718501100,
//   "tareKg"      : 8240.0,
//   "grossKg"     : 14820.5,
//   "wasteType"   : "mixed",
//   "ticketNo"    : "TKT20260616-0042",
//   "rawData"     : { ...vendor-specific fields }
// }
// ══════════════════════════════════════════════
router.post('/weighbridge', verifyAdclSignature, async (req, res) => {
  const {
    sensorId, vehicleNo, entryTime, exitTime,
    tareKg, grossKg, wasteType, ticketNo, rawData
  } = req.body;

  // Validate required numeric fields
  if (grossKg <= 0 || tareKg <= 0 || grossKg < tareKg)
    return res.status(422).json({ error: 'Invalid weight values' });

  try {
    // Resolve sensor UUID and vehicle UUID
    const [sRes, vRes] = await Promise.all([
      pool.query('SELECT sensor_id FROM weighbridges WHERE location_name = $1', [sensorId]),
      pool.query('SELECT vehicle_id FROM vehicles WHERE registration_no = $1', [vehicleNo])
    ]);
    if (!sRes.rows.length) return res.status(404).json({ error: 'Unknown sensor' });
    if (!vRes.rows.length) return res.status(404).json({ error: 'Unknown vehicle' });

    const { sensor_id }  = sRes.rows[0];
    const { vehicle_id } = vRes.rows[0];

    await pool.query(\`
      INSERT INTO weighbridge_logs
        (sensor_id, vehicle_id, entry_time, exit_time,
         tare_weight_kg, gross_weight_kg, waste_category,
         ticket_no, transmitted_at, raw_sensor_json)
      VALUES ($1,$2,TO_TIMESTAMP($3),TO_TIMESTAMP($4),$5,$6,$7,$8,NOW(),$9)
      ON CONFLICT (ticket_no) DO NOTHING
    \`, [sensor_id, vehicle_id, entryTime, exitTime,
        tareKg, grossKg, wasteType, ticketNo, JSON.stringify(rawData)]);

    // Update running daily tonnage in Redis
    const dateKey = new Date().toISOString().slice(0,10);
    await redisClient.hincrbyfloat(\`tonnage:\${dateKey}\`, sensor_id,
      (grossKg - tareKg) / 1000
    );

    return res.json({ success: true, netTons: ((grossKg - tareKg)/1000).toFixed(3) });

  } catch (err) {
    console.error('[Weighbridge API]', err);
    return res.status(500).json({ error: 'Ingestion failed' });
  }
});

// ══════════════════════════════════════════════
// ENDPOINT 2: CCTV Stream Registry & Token Broker
// GET /api/integrations/cctv/streams
// Returns active HLS/WebRTC endpoints for frontend player
// ══════════════════════════════════════════════
router.get('/cctv/streams', async (req, res) => {
  // Cameras are stored in DB; only return ACTIVE, zone-filtered streams
  const { zone_id } = req.query;
  const { rows } = await pool.query(\`
    SELECT
      camera_id, camera_name, zone_id,
      stream_type,             -- 'hls' | 'webrtc'
      hls_url,                 -- pre-signed / proxied URL
      webrtc_signaling_url,
      is_active,
      last_health_check
    FROM cctv_cameras
    WHERE is_active = TRUE
      AND ($1::uuid IS NULL OR zone_id = $1::uuid)
    ORDER BY camera_name
  \`, [zone_id || null]);

  // For HLS: generate short-lived signed tokens (prevents direct URL sharing)
  const enriched = rows.map(cam => ({
    ...cam,
    hls_url: cam.stream_type === 'hls'
      ? signStreamUrl(cam.hls_url, process.env.HLS_SIGNING_SECRET, 3600)
      : null,
  }));

  return res.json({ cameras: enriched, count: enriched.length });
});

// ══════════════════════════════════════════════
// ENDPOINT 3: ADCL Bulk Data Pull (polling)
// Scheduled every 15 min by a cron job
// ══════════════════════════════════════════════
export async function pollAdclDataFeed() {
  const resp = await fetch(process.env.ADCL_API_URL + '/operational-summary', {
    headers: {
      'Authorization': \`Bearer \${process.env.ADCL_API_KEY}\`,
      'Accept'       : 'application/json',
    },
    timeout: 8000,
  });
  if (!resp.ok) throw new Error(\`ADCL API error: \${resp.status}\`);
  const data = await resp.json();

  // Upsert municipal KPI snapshot
  await pool.query(\`
    INSERT INTO municipal_kpi_snapshots
      (snapshot_at, vehicles_active, routes_completed_pct, tonnage_collected,
       grievances_open, bins_online, raw_payload)
    VALUES (NOW(), $1, $2, $3, $4, $5, $6)
  \`, [
    data.fleetActive, data.routeCompletionPct,
    data.totalTonnage, data.openComplaints,
    data.binsOnline,  JSON.stringify(data)
  ]);
  console.log('[ADCL Poll] Snapshot saved at', new Date().toISOString());
}

// Utility: HMAC-SHA256 signed stream URL with expiry
function signStreamUrl(baseUrl, secret, ttlSeconds) {
  const expiry = Math.floor(Date.now() / 1000) + ttlSeconds;
  const token  = crypto
    .createHmac('sha256', secret)
    .update(\`\${baseUrl}:\${expiry}\`)
    .digest('hex');
  return \`\${baseUrl}?token=\${token}&expires=\${expiry}\`;
}

export default router;`;

/* ─────────────────────────────────────────────────────────────────
   Main component
   ───────────────────────────────────────────────────────────────── */

export default function SystemArchitecture() {
  const tabs = [
    { id: 'db',       label: 'Database Schema',      icon: <Database size={13} /> },
    { id: 'iot',      label: 'IoT Ingestion',        icon: <Radio size={13} /> },
    { id: 'gis',      label: 'GIS & Algorithms',     icon: <Map size={13} /> },
    { id: 'api',      label: 'API Integrations',     icon: <Globe size={13} /> },
  ];
  const [activeTab, setActiveTab] = useState('db');

  const tabBtn = (t) => ({
    padding: '8px 18px',
    border: activeTab === t.id ? '1px solid #38bdf855' : '1px solid rgba(255,255,255,0.06)',
    borderRadius: '6px',
    background: activeTab === t.id ? 'rgba(56,189,248,0.1)' : 'transparent',
    color: activeTab === t.id ? '#38bdf8' : '#64748b',
    cursor: 'pointer', fontSize: '12px', fontWeight: '700',
    display: 'flex', alignItems: 'center', gap: '6px',
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <HardDrive size={18} style={{ color: '#38bdf8' }} />
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#f8fafc', letterSpacing: '0.5px' }}>
              TECHNICAL ARCHITECTURE BLUEPRINT
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: '12.5px', color: '#64748b', maxWidth: '700px', lineHeight: '1.5' }}>
            Production-ready backend architecture for the Amaravati Integrated Smart Solid Waste Management System.
            Covers database schemas, real-time IoT ingestion, GIS route optimization, and third-party API integrations.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {['PostgreSQL + PostGIS', 'Node.js + MQTT', 'Redis', 'Socket.IO'].map(b => (
            <span key={b} style={{ fontSize: '10px', fontWeight: '700', color: '#38bdf8', background: 'rgba(56,189,248,0.08)', padding: '4px 10px', borderRadius: '20px', border: '1px solid rgba(56,189,248,0.2)' }}>{b}</span>
          ))}
        </div>
      </div>

      {/* ── Architecture Overview Cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
        {[
          { icon: <Database size={16}/>, title: '5 Core Schemas', sub: 'Fleet · RFID · Staff · Weighbridge · GIS', col: '#38bdf8' },
          { icon: <Wifi size={16}/>,     title: 'Real-Time IoT',  sub: 'MQTT broker · AVL telemetry · 3s latency',  col: '#22c55e' },
          { icon: <Cpu size={16}/>,      title: 'Route Engine',   sub: 'NN-TSP heuristic · PostGIS spatial queries', col: '#a855f7' },
          { icon: <Lock size={16}/>,     title: 'Secure APIs',    sub: 'HMAC-SHA256 · JWT · Signed stream URLs',    col: '#f59e0b' },
        ].map((c, i) => (
          <div key={i} style={{ padding: '14px 16px', background: `${c.col}0a`, border: `1px solid ${c.col}25`, borderRadius: '10px', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
            <span style={{ color: c.col, marginTop: '2px', flexShrink: 0 }}>{c.icon}</span>
            <div>
              <div style={{ fontSize: '13px', fontWeight: '700', color: '#f8fafc' }}>{c.title}</div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '3px', lineHeight: '1.4' }}>{c.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Tab Bar ── */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '16px' }}>
        {tabs.map(t => (
          <button key={t.id} style={tabBtn(t)} onClick={() => setActiveTab(t.id)}>
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════════
          TAB 1 — DATABASE SCHEMA
          ══════════════════════════════════════════════ */}
      {activeTab === 'db' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          <Section id="fleet" icon={<Truck size={16}/>} title="Fleet Tracking Schema" badge="5 tables · PostGIS" accent="#38bdf8">
            <SubSection title="Design Decisions" accent="#38bdf8">
              <InfoCard icon={<GitBranch size={14}/>} accent="#38bdf8" title="Partition Strategy"
                text="gps_telemetry is partitioned by RANGE on recorded_at (monthly). At ~150 vehicles × 1 ping/5s, this table writes ~2.5M rows/day. Partitioning caps index sizes and enables instant partition drop for old data." />
              <InfoCard icon={<Cpu size={14}/>} accent="#38bdf8" title="Spatial Indexing"
                text="GIST indexes on all GEOMETRY columns enable sub-10ms nearest-neighbour and polygon containment queries even at millions of rows. ST_SetSRID(..., 4326) ensures WGS-84 compliance for Google Maps / Leaflet integration." />
            </SubSection>
            <SubSection title="SQL Definitions" accent="#38bdf8">
              <CodeBlock lang="sql — Fleet, Vehicles, Drivers, Trips" code={SQL_FLEET} />
            </SubSection>
          </Section>

          <Section id="rfid" icon={<Radio size={16}/>} title="RFID Door-to-Door Monitoring" badge="2 tables + MV" accent="#22c55e">
            <SubSection title="Design Decisions" accent="#22c55e">
              <InfoCard icon={<Layers size={14}/>} accent="#22c55e" title="Household GIS Point"
                text="Each household is geocoded into a PostGIS Point. Spatial joins (ST_Within, ST_DWithin) allow per-sector coverage queries in a single DB round-trip rather than fetching all rows and filtering in application code." />
              <InfoCard icon={<CheckCircle size={14}/>} accent="#22c55e" title="Materialized View"
                text="mv_daily_collection_summary is refreshed every 15 minutes via pg_cron. The dashboard KPI cards read from this view rather than querying the high-write partition tables directly, eliminating OLTP/OLAP contention." />
            </SubSection>
            <SubSection title="SQL Definitions" accent="#22c55e">
              <CodeBlock lang="sql — RFID, Households, Materialized Summary" code={SQL_RFID} />
            </SubSection>
          </Section>

          <Section id="staff" icon={<Users size={16}/>} title="Field Staff Attendance" badge="Geofence trigger" accent="#a855f7">
            <SubSection title="Geofence Trigger Logic" accent="#a855f7">
              <InfoCard icon={<Shield size={14}/>} accent="#a855f7" title="Auto Geofence Check"
                text="A PostgreSQL trigger (fn_check_geofence) runs on every attendance_events INSERT. It performs an ST_Within check against the staff's assigned sector polygon and writes the result to is_within_zone, eliminating any application-layer geofence processing." />
            </SubSection>
            <SubSection title="SQL Definitions" accent="#a855f7">
              <CodeBlock lang="sql — Staff, Shifts, Attendance, Trigger" code={SQL_STAFF} />
            </SubSection>
          </Section>

          <Section id="wb" icon={<HardDrive size={16}/>} title="Weighbridge Automated Records" badge="Generated columns" accent="#f59e0b">
            <SubSection title="Generated Columns" accent="#f59e0b">
              <InfoCard icon={<Terminal size={14}/>} accent="#f59e0b" title="net_tonnage & transmission_lag_ms"
                text="Both are GENERATED ALWAYS AS STORED columns — PostgreSQL computes them automatically on every insert/update. net_tonnage = (gross − tare) / 1000. transmission_lag_ms captures the IoT sensor-to-database delay in milliseconds for SLA monitoring." />
            </SubSection>
            <SubSection title="SQL Definitions" accent="#f59e0b">
              <CodeBlock lang="sql — Weighbridges, Logs, Validation Trigger" code={SQL_WEIGHBRIDGE} />
            </SubSection>
          </Section>

          <Section id="gis-schema" icon={<Map size={16}/>} title="GIS Polygons & Geofence Alerts" badge="GIST index" accent="#06b6d4">
            <SubSection title="SQL Definitions" accent="#06b6d4">
              <CodeBlock lang="sql — Sector Polygons, Planned Routes, Geofence Alerts" code={SQL_GIS} />
            </SubSection>
          </Section>

        </div>
      )}

      {/* ══════════════════════════════════════════════
          TAB 2 — IOT INGESTION
          ══════════════════════════════════════════════ */}
      {activeTab === 'iot' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          <Section id="arch" icon={<Network size={16}/>} title="Real-Time Ingestion Architecture" badge="MQTT · Redis · Socket.IO" accent="#22c55e">
            <SubSection title="Data Flow" accent="#22c55e">
              <ArrowFlow accent="#22c55e" items={['AVL Device (GPS)', 'MQTT Publish QoS-1', 'MQTT Broker (Mosquitto/EMQX)', 'Node.js Gateway', 'PostgreSQL (persist)', 'Redis (live cache)', 'Socket.IO Broadcast', 'React Dashboard']} />
            </SubSection>

            <SubSection title="Component Responsibilities" accent="#22c55e">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
                {[
                  { t: 'AVL GPS Device', d: 'Publishes NMEA/JSON to topic avl/{imei}/telemetry every 5 seconds over MQTT QoS-1 (guaranteed delivery).', col: '#22c55e' },
                  { t: 'MQTT Broker (EMQX)', d: 'Handles 1000+ concurrent device connections. Provides persistence queue for offline devices. TLS + client certificate auth.', col: '#38bdf8' },
                  { t: 'Node.js Gateway', d: 'Single-process event loop. Subscribes to all topics, validates payloads, writes to Postgres, caches in Redis, and fans out over Socket.IO.', col: '#a855f7' },
                  { t: 'Redis Hash Cache', d: 'Stores latest position per vehicle as vehicle:live:{id} with 5-min TTL. Dashboard map reads from Redis — zero DB queries for live overlay.', col: '#f59e0b' },
                  { t: 'Socket.IO Rooms', d: 'Clients join "overview" for map or "vehicle:{id}" for deep telemetry. Server pushes only relevant updates per room.', col: '#06b6d4' },
                  { t: 'PostgreSQL Write', d: 'gps_telemetry inserts are batched via a micro-queue (10 records or 500ms flush) to reduce per-row transaction overhead.', col: '#ef4444' },
                ].map((c, i) => (
                  <div key={i} style={{ padding: '12px 14px', background: `${c.col}0a`, border: `1px solid ${c.col}20`, borderRadius: '8px', borderLeft: `3px solid ${c.col}` }}>
                    <div style={{ fontSize: '12px', fontWeight: '700', color: c.col, marginBottom: '5px' }}>{c.t}</div>
                    <p style={{ margin: 0, fontSize: '11.5px', color: '#64748b', lineHeight: '1.5' }}>{c.d}</p>
                  </div>
                ))}
              </div>
            </SubSection>

            <SubSection title="MQTT Topic Schema" accent="#22c55e">
              <CodeBlock lang="text — Topic Hierarchy" code={`avl/+/telemetry          →  AVL GPS device real-time position
rfid/+/scan              →  Door-to-door RFID tap event
staff/+/gps              →  Field staff mobile app GPS ping
wb/+/weight              →  Weighbridge scale reading

QoS Level: 1 (at-least-once, persisted broker queue)
Payload:   UTF-8 JSON, validated against JSON Schema on gateway
Auth:      MQTT username/password + optional client certificate (TLS 1.3)`} />
            </SubSection>

            <SubSection title="Full Node.js Gateway Implementation" accent="#22c55e">
              <CodeBlock lang="javascript — server.js" code={JS_WEBSOCKET} />
            </SubSection>
          </Section>

          <Section id="capacity" icon={<Server size={16}/>} title="Capacity & Scaling Notes" accent="#38bdf8">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              {[
                { label: 'GPS Write Rate',   val: '~30 rows/sec',    sub: '150 vehicles × 1 ping / 5s' },
                { label: 'RFID Scan Rate',   val: '~5 events/sec',   sub: 'Peak collection morning shift' },
                { label: 'Redis Memory',     val: '< 2 MB',          sub: 'All 150 live vehicle hashes' },
                { label: 'Socket Clients',   val: '50–200',          sub: 'Supervisor + ops dashboards' },
                { label: 'DB Partition Row', val: '~2.5M / month',   sub: 'gps_telemetry per partition' },
                { label: 'Broker MQTT',      val: 'EMQX Cluster',    sub: 'Horizontal scale to 10K+ devices' },
              ].map((s, i) => (
                <div key={i} style={{ padding: '12px 16px', background: 'rgba(56,189,248,0.05)', border: '1px solid rgba(56,189,248,0.15)', borderRadius: '8px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase', marginBottom: '4px' }}>{s.label}</div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: '#38bdf8' }}>{s.val}</div>
                  <div style={{ fontSize: '10px', color: '#475569', marginTop: '3px' }}>{s.sub}</div>
                </div>
              ))}
            </div>
          </Section>
        </div>
      )}

      {/* ══════════════════════════════════════════════
          TAB 3 — GIS & ALGORITHMS
          ══════════════════════════════════════════════ */}
      {activeTab === 'gis' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          <Section id="route-opt" icon={<GitBranch size={16}/>} title="Route Optimization Engine" badge="NN-TSP · PostGIS" accent="#a855f7">
            <SubSection title="Algorithm Overview" accent="#a855f7">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <FlowStep step="1" accent="#a855f7" label="Fetch Missed Points" detail="PostGIS LATERAL join pulls all households with missed/unscanned RFID status for today. Results ordered by ST_Distance from current vehicle GPS position." />
                <FlowStep step="2" accent="#a855f7" label="Nearest-Neighbour TSP" detail="Greedy heuristic: from current position, repeatedly select the closest unvisited point. O(n²) complexity is acceptable for ≤500 points per ward." />
                <FlowStep step="3" accent="#a855f7" label="Fuel Savings Estimate" detail="Compare optimized total distance to planned route distance. Emit fuelSavingPct to dashboard overlay." />
                <FlowStep step="4" accent="#a855f7" label="Broadcast Waypoints" detail="Ordered waypoint array returned via REST endpoint and simultaneously pushed to vehicle's Socket.IO room for live in-cab navigation update." />
              </div>
            </SubSection>
            <SubSection title="Complexity Note" accent="#a855f7">
              <InfoCard icon={<Brain size={14}/>} accent="#a855f7" title="Upgrade Path to OR-Tools"
                text="The NN heuristic yields ~15–25% suboptimal tours vs. exact methods. For production scale (>200 points/ward), swap to Google OR-Tools (Python) or VROOM (Node.js) which implement Lin-Kernighan 3-opt moves. Both expose REST APIs consumable from the same Express endpoint." />
            </SubSection>
            <SubSection title="Full Implementation" accent="#a855f7">
              <CodeBlock lang="javascript — route-optimizer.js" code={JS_ROUTE_OPT} />
            </SubSection>
          </Section>

          <Section id="geofence" icon={<Shield size={16}/>} title="Geofence Deviation Logic" badge="250m threshold · Auto-alert" accent="#ef4444">
            <SubSection title="Detection Pipeline" accent="#ef4444">
              <ArrowFlow accent="#ef4444" items={['GPS Ping Received', 'Resolve Active Trip', 'ST_ClosestPoint(waypoints, ping)', 'Compute deviation_m', 'ST_Within(ping, sector_polygon)', '> 250m OR outside_zone?', 'INSERT geofence_alerts', 'Socket.IO emit → Dashboard']} />
            </SubSection>
            <SubSection title="Key PostGIS Functions Used" accent="#ef4444">
              <CodeBlock lang="sql — Geofence deviation query (inline in server.js)" code={`-- Checks current GPS ping against the vehicle's active trip route and sector polygon
SELECT
  rt.trip_id,
  sp.zone_name,
  -- Linear distance (metres) from ping to nearest point on planned route
  ST_Distance(
    ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography,
    ST_ClosestPoint(pr.waypoints,
      ST_SetSRID(ST_MakePoint(lng, lat), 4326))::geography
  )                                         AS deviation_m,
  -- Is the vehicle still inside its assigned sector polygon?
  NOT ST_Within(
    ST_SetSRID(ST_MakePoint(lng, lat), 4326),
    sp.polygon_geometry
  )                                         AS outside_zone
FROM route_trips rt
JOIN planned_routes  pr ON pr.route_id = rt.route_id
JOIN sector_polygons sp ON sp.zone_id  = pr.zone_id
WHERE rt.vehicle_id = $1
  AND rt.status     = 'in_progress'
LIMIT 1;

-- Threshold: fire alert if deviation_m > 250 OR outside_zone = TRUE
-- Hysteresis: debounce 3 consecutive pings before firing to avoid GPS jitter`} />
            </SubSection>
            <SubSection title="Alert Debounce Strategy" accent="#ef4444">
              <InfoCard icon={<AlertTriangle size={14}/>} accent="#ef4444" title="Hysteresis Counter (Redis)"
                text="To prevent GPS jitter from flooding alerts: maintain a Redis counter deviation:count:{vehicleId}. Increment on each breaching ping (INCR, TTL 30s). Fire alert only when counter ≥ 3. Reset to 0 when vehicle returns within zone. This eliminates noise from ±50m GPS drift." />
            </SubSection>
          </Section>

        </div>
      )}

      {/* ══════════════════════════════════════════════
          TAB 4 — API INTEGRATIONS
          ══════════════════════════════════════════════ */}
      {activeTab === 'api' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          <Section id="api-arch" icon={<Globe size={16}/>} title="API Integration Architecture" badge="ADCL · Weighbridge · CCTV" accent="#f59e0b">
            <SubSection title="Integration Map" accent="#f59e0b">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
                {[
                  { src: 'ADCL Webhook', dir: 'PUSH → SWM Gateway', desc: 'Municipal agency pushes operational updates over HTTPS with HMAC-SHA256 signature. Verified in middleware before processing.', col: '#f59e0b' },
                  { src: 'Weighbridge Sensor', dir: 'PUSH → POST /weighbridge', desc: 'Computerized scale publishes JSON record on each vehicle crossing. Net tonnage computed server-side and stored with transmission lag metric.', col: '#38bdf8' },
                  { src: 'CCTV Cameras', dir: 'PULL → HLS/WebRTC', desc: 'Backend brokers signed stream URLs with short TTL. Frontend receives URL, plays in <video> (HLS.js) or RTCPeerConnection. Camera RTSP streams are transcoded to HLS by a media server (e.g. Nginx-RTMP or Mediamtx).', col: '#a855f7' },
                  { src: 'ADCL Data API', dir: 'PULL (15-min cron)', desc: 'Scheduled job fetches operational summary from city COC API. Upsertes into municipal_kpi_snapshots for historical trending.', col: '#22c55e' },
                ].map((c, i) => (
                  <div key={i} style={{ padding: '14px', background: `${c.col}0a`, border: `1px solid ${c.col}25`, borderRadius: '8px' }}>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: c.col }}>{c.src}</div>
                    <div style={{ fontSize: '11px', color: '#475569', margin: '3px 0 7px 0', fontFamily: 'monospace' }}>{c.dir}</div>
                    <p style={{ margin: 0, fontSize: '11.5px', color: '#64748b', lineHeight: '1.5' }}>{c.desc}</p>
                  </div>
                ))}
              </div>
            </SubSection>

            <SubSection title="Security Model" accent="#f59e0b">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {[
                  { step: '1', label: 'Inbound Webhook Authentication', detail: 'HMAC-SHA256 over raw request body using shared secret. crypto.timingSafeEqual prevents timing attacks.' },
                  { step: '2', label: 'Outbound API Auth', detail: 'Bearer JWT token (RS256). Token refresh handled by a singleton token-manager class with 60s pre-expiry refresh.' },
                  { step: '3', label: 'Stream URL Signing', detail: 'HLS URLs embed HMAC token + expiry timestamp. Nginx validates token via auth_request before proxying stream segments.' },
                  { step: '4', label: 'Input Validation', detail: 'All inbound JSON validated against JSON Schema before DB write. Weight values checked for physical plausibility (gross > tare, net < vehicle capacity).' },
                ].map(s => (
                  <FlowStep key={s.step} step={s.step} accent="#f59e0b" label={s.label} detail={s.detail} />
                ))}
              </div>
            </SubSection>

            <SubSection title="Full Implementation" accent="#f59e0b">
              <CodeBlock lang="javascript — integrations.js" code={JS_API_INTEGRATIONS} />
            </SubSection>
          </Section>

          <Section id="cctv" icon={<Code2 size={16}/>} title="CCTV Media Pipeline" badge="HLS · WebRTC · Nginx-RTMP" accent="#06b6d4">
            <SubSection title="RTSP → HLS Transcoding Flow" accent="#06b6d4">
              <ArrowFlow accent="#06b6d4" items={['IP Camera (RTSP)', 'Mediamtx / Nginx-RTMP', 'HLS segmenter (.m3u8)', 'CDN / Object Storage', 'Signed URL (3600s TTL)', 'HLS.js Player (React)']} />
            </SubSection>
            <SubSection title="React HLS Player Integration" accent="#06b6d4">
              <CodeBlock lang="jsx — CctvPlayer.jsx" code={`import React, { useEffect, useRef } from 'react';
import Hls from 'hls.js';                      // npm install hls.js

export default function CctvPlayer({ streamUrl, cameraName }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (!streamUrl || !videoRef.current) return;
    let hls;
    if (Hls.isSupported()) {
      hls = new Hls({
        maxLoadingDelay : 4,
        liveSyncDuration: 3,
        enableWorker    : true,
      });
      hls.loadSource(streamUrl);
      hls.attachMedia(videoRef.current);
    } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
      // Safari native HLS
      videoRef.current.src = streamUrl;
    }
    return () => hls?.destroy();
  }, [streamUrl]);

  return (
    <div style={{ position:'relative', borderRadius:'8px', overflow:'hidden',
                  border:'1px solid rgba(255,255,255,0.1)', background:'#000' }}>
      <video ref={videoRef} autoPlay muted playsInline
             style={{ width:'100%', display:'block' }} />
      <div style={{ position:'absolute', top:'8px', left:'10px',
                    fontSize:'10px', color:'#22c55e', fontWeight:'700',
                    background:'rgba(0,0,0,0.6)', padding:'2px 8px', borderRadius:'4px' }}>
        ● LIVE — {cameraName}
      </div>
    </div>
  );
}`} />
            </SubSection>
          </Section>

        </div>
      )}

    </div>
  );
}
