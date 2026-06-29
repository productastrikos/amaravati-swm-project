// TransferStations.jsx — Weighbridge Monitoring & Transfer Station KPIs
import React, { useState, useEffect } from 'react';

// Re-use the canvas truck simulation from WeighbridgeCCTV
import WeighbridgeCCTV from './WeighbridgeCCTV';
import { useKpiThresholdToasts } from './KpiThresholdToasts';

// ── Transfer station definitions ────────────────────────────────────────────
const STATIONS = [
  { id: 'TS-01', name: 'Transfer Station — North',   zone: 'Zone 1–3',  lat: 16.528, lng: 80.500, capacity: 180, received: 142, throughput: 138, disposed: 126, status: 'operational' },
  { id: 'TS-02', name: 'Transfer Station — South',   zone: 'Zone 4–6',  lat: 16.506, lng: 80.505, capacity: 200, received: 178, throughput: 171, disposed: 165, status: 'operational' },
  { id: 'TS-03', name: 'Transfer Station — East',    zone: 'Zone 7–9',  lat: 16.519, lng: 80.518, capacity: 160, received: 104, throughput: 98,  disposed: 91,  status: 'partial'     },
  { id: 'TS-04', name: 'Transfer Station — Central', zone: 'Zone 10–12',lat: 16.517, lng: 80.497, capacity: 220, received: 211, throughput: 205, disposed: 198, status: 'high_load'   },
];

const STATUS_CFG = {
  operational: { color: '#22c55e', label: 'Operational' },
  partial:     { color: '#f59e0b', label: 'Partial'     },
  high_load:   { color: '#f97316', label: 'High Load'   },
  offline:     { color: '#ef4444', label: 'Offline'     },
};

// Weighbridge log simulation
function genLog(n = 20) {
  const veh = ['AP39T4421','AP39T5512','AP39T6633','AP39T7744','AP39T8801','AP39T9102'];
  const st  = ['TS-01','TS-02','TS-03','TS-04'];
  const now = Date.now();
  return Array.from({ length: n }, (_, i) => {
    const gross = 8000 + Math.floor(Math.random() * 6000);
    const tare  = 3500 + Math.floor(Math.random() * 1000);
    return {
      id:       `WB-${2000 + i}`,
      ts:       new Date(now - i * 8 * 60000).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      vehicle:  veh[Math.floor(Math.random() * veh.length)],
      station:  st[Math.floor(Math.random() * st.length)],
      gross,
      tare,
      net:      ((gross - tare) / 1000).toFixed(3),
      ticket:   `TKT-${10000 + i}`,
    };
  });
}

const WB_LOG = genLog(20);

// ── Mini scrub chart (self-contained, no external import) ────────────────
function MiniChart({ data, color = '#94a3b8', xLabel = 'Day', yLabel = 'Value', yUnit = '', isDark = true }) {
  const [cursor, setCursor] = useState(null);
  const gridLine = isDark ? 'rgba(255,255,255,0.07)' : '#e2e8f0';
  const tickClr  = isDark ? '#475569' : '#334155';
  const lastBg   = isDark ? 'rgba(10,18,36,0.9)' : '#0f172a';
  const W = 340, H = 90;
  const PAD = { top: 12, right: 12, bottom: 28, left: 36 };
  const cW = W - PAD.left - PAD.right;
  const cH = H - PAD.top - PAD.bottom;
  const yMin = Math.min(...data.map(d => d.y));
  const yMax = Math.max(...data.map(d => d.y));
  const yRange = yMax - yMin || 1;
  const xScale = i => PAD.left + (i / (data.length - 1)) * cW;
  const yScale = v => PAD.top + cH - ((v - yMin) / yRange) * cH;
  const pts = data.map((d, i) => `${xScale(i)},${yScale(d.y)}`).join(' ');
  const area = `M${PAD.left},${PAD.top + cH} ` + data.map((d, i) => `L${xScale(i)},${yScale(d.y)}`).join(' ') + ` L${xScale(data.length - 1)},${PAD.top + cH} Z`;
  const yTicks = [yMin, (yMin + yMax) / 2, yMax].map(v => Math.round(v));
  const xIdxs = [0, Math.floor(data.length / 2), data.length - 1];

  return (
    <div style={{ position: 'relative', userSelect: 'none' }}
      onMouseMove={e => {
        const rect = e.currentTarget.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width * W - PAD.left;
        const idx = Math.max(0, Math.min(data.length - 1, Math.round((relX / cW) * (data.length - 1))));
        setCursor(idx);
      }}
      onMouseLeave={() => setCursor(null)}>
      <div style={{ position: 'absolute', top: PAD.top, bottom: PAD.bottom, left: -2, display: 'flex', alignItems: 'center', justifyContent: 'center', width: 12 }}>
        <span style={{ fontSize: 7.5, fontWeight: 800, color: tickClr, writingMode: 'vertical-rl', transform: 'rotate(180deg)', letterSpacing: '0.4px', whiteSpace: 'nowrap', textTransform: 'uppercase' }}>
          {yLabel}{yUnit.trim() ? ` (${yUnit.trim()})` : ''}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: H }}>
        <defs>
          <linearGradient id="ts-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {yTicks.map((v, i) => (
          <g key={i}>
            <line x1={PAD.left} x2={W - PAD.right} y1={yScale(v)} y2={yScale(v)} stroke={gridLine} strokeDasharray="4 3" />
            <text x={PAD.left - 5} y={yScale(v) + 4} textAnchor="end" fontSize="8.5" fill={tickClr} fontWeight="700">{v}{yUnit}</text>
          </g>
        ))}
        {xIdxs.map(idx => (
          <text key={idx} x={xScale(idx)} y={H - 6} textAnchor="middle" fontSize="8.5" fill={tickClr} fontWeight="700">{data[idx].x}</text>
        ))}
        <path d={area} fill="url(#ts-grad)" />
        <polyline points={pts} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
        {cursor !== null && (
          <>
            <line x1={xScale(cursor)} x2={xScale(cursor)} y1={PAD.top} y2={PAD.top + cH} stroke={isDark ? 'rgba(255,255,255,0.2)' : '#94a3b8'} strokeWidth="1" strokeDasharray="3 2" />
            <circle cx={xScale(cursor)} cy={yScale(data[cursor].y)} r="3.5" fill={color} />
            <rect x={xScale(cursor) - 22} y={yScale(data[cursor].y) - 18} width="44" height="14" rx="3" fill={lastBg} />
            <text x={xScale(cursor)} y={yScale(data[cursor].y) - 7} textAnchor="middle" fontSize="8" fill="#f8fafc" fontWeight="800">{data[cursor].y}{yUnit}</text>
          </>
        )}
      </svg>
      <div style={{ textAlign: 'center', fontSize: 8, color: tickClr, fontWeight: 800, letterSpacing: '0.6px', textTransform: 'uppercase', marginTop: 2 }}>{xLabel} →</div>
    </div>
  );
}

// ── KPI card with drawer ─────────────────────────────────────────────────
function KpiCard({ label, value, sub, trend, trendSummary, description, chartData, chartXLabel, chartYLabel, chartYUnit, insights, aiPrediction, futurePlans, color, status, onSelect, isDark = true }) {
  const [hover, setHover] = useState(false);
  const trendUp = trend >= 0;
  const isCritical = status === 'critical';
  const isWarn     = status === 'warn' || status === 'warning';
  const statusColor = isCritical ? '#ef4444' : isWarn ? '#f59e0b' : status ? '#38bdf8' : null;
  const cardBg = isDark ? 'rgba(15,23,42,0.7)' : '#ffffff';
  const borderClr   = isDark ? (hover ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)') : (hover ? '#94a3b8' : '#cbd5e1');
  const shadowClr    = isDark ? (hover ? '0 6px 28px rgba(0,0,0,0.6)' : '0 4px 20px rgba(0,0,0,0.45)') : (hover ? '0 4px 16px rgba(0,0,0,0.1)' : '0 1px 6px rgba(0,0,0,0.07)');
  const labelClr = isDark ? '#64748b' : '#475569';
  // Value text matches the status dot's severity colour in both themes
  const valueClr = isCritical ? (isDark ? '#ef4444' : '#b91c1c')
                  : isWarn     ? (isDark ? '#f59e0b' : '#b45309')
                  : isDark ? '#f8fafc' : '#0f172a';
  const sumClr   = isDark ? '#475569' : '#64748b';
  const dividerClr = isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0';
  return (
    <div
      onClick={() => onSelect && onSelect({ label, value, sub, trend, trendSummary, description, chartData, chartXLabel, chartYLabel, chartYUnit, insights, aiPrediction, futurePlans, color, status })}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        flex: '1 1 160px',
        background: cardBg,
        border: `1px solid ${borderClr}`,
        borderRadius: 10, padding: '14px 16px', cursor: 'pointer',
        boxShadow: shadowClr,
        transition: 'border-color 0.2s, box-shadow 0.2s', display: 'flex', flexDirection: 'column', gap: 0,
      }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 7 }}>
        <span style={{ fontSize: 10, color: labelClr, fontWeight: 800, letterSpacing: '0.7px', textTransform: 'uppercase', flex: 1 }}>{label}</span>
        {statusColor && (
          <span style={{
            width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
            background: statusColor,
            animation: isCritical ? 'telemetryPulse 1.4s infinite' : 'none',
          }} />
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
        <span style={{ fontSize: 'clamp(16px,1.6vw,22px)', fontWeight: 800, color: valueClr, lineHeight: 1 }}>{value}</span>
        {trend !== undefined && trend !== null && (
          <span style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', marginBottom: 2 }}>{trendUp ? '+' : '−'}{Math.abs(trend).toFixed(1)}%</span>
        )}
      </div>
      {trendSummary && <div style={{ fontSize: 10, color: sumClr, marginTop: 6, lineHeight: 1.4 }}>{trendSummary}</div>}
      <div style={{ marginTop: 10, paddingTop: 8, borderTop: `1px solid ${dividerClr}`, textAlign: 'right' }}>
        <span style={{ fontSize: 10, fontWeight: 600, color: sumClr }}>DETAILS ›</span>
      </div>
    </div>
  );
}

function CapacityGauge({ label, received, capacity, status, isDark = true }) {
  const pct = Math.min(100, Math.round((received / capacity) * 100));
  const col = STATUS_CFG[status]?.color || '#38bdf8';
  const headingClr = isDark ? '#f8fafc' : '#0f172a';
  const bodyClr = isDark ? '#94a3b8' : '#1e293b';
  const mutedClr = isDark ? '#64748b' : '#334155';
  return (
    <div style={{ background: isDark ? 'rgba(15,23,42,0.4)' : '#ffffff', border: `1px solid ${col}33`, borderRadius: 8, padding: '12px 14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, alignItems: 'center' }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: headingClr }}>{label}</span>
        <span style={{ fontSize: 9, background: `${col}18`, color: col, borderRadius: 3, padding: '1px 7px', fontWeight: 800 }}>{STATUS_CFG[status]?.label}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        {/* SVG arc gauge */}
        <svg width="54" height="54" viewBox="0 0 54 54" style={{ flexShrink: 0 }}>
          <circle cx="27" cy="27" r="21" fill="none" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'} strokeWidth="5" />
          <circle cx="27" cy="27" r="21" fill="none" stroke={col} strokeWidth="5"
            strokeDasharray={`${(pct / 100) * 131.9} 131.9`} strokeLinecap="round"
            transform="rotate(-90 27 27)" />
          <text x="27" y="31" textAnchor="middle" fill={headingClr} fontSize="10" fontWeight="800">{pct}%</text>
        </svg>
        <div style={{ fontSize: 10, color: bodyClr, lineHeight: 1.7 }}>
          <div>Received: <strong style={{ color: col }}>{received} t</strong></div>
          <div>Capacity: <strong style={{ color: mutedClr }}>{capacity} t</strong></div>
        </div>
      </div>
      <div style={{ height: 5, background: isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: col, borderRadius: 3, transition: 'width 0.5s' }} />
      </div>
    </div>
  );
}

export default function TransferStations({ socket, weighbridge, isDark = true }) {
  const [liveLog, setLiveLog] = useState(WB_LOG);
  const [expandedCam, setExpandedCam] = useState(null);
  const [selectedKpi, setSelectedKpi] = useState(null);

  // Theme tokens — light mode uses near-black greys for legibility
  const panelBg    = isDark ? 'rgba(15,23,42,0.5)' : '#ffffff';
  const panelBg2   = isDark ? 'rgba(15,23,42,0.7)' : '#f8fafc';
  const cardBorder = isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0';
  const border2    = isDark ? 'rgba(255,255,255,0.03)' : '#f0f4f8';
  const headingClr = isDark ? '#f8fafc' : '#0f172a';
  const bodyClr    = isDark ? '#94a3b8' : '#1e293b';
  const labelClr   = isDark ? '#475569' : '#334155';
  const mutedClr   = isDark ? '#64748b' : '#334155';

  // Socket live updates
  useEffect(() => {
    if (!socket) return;
    const h = (data) => {
      const raw = data.data || data;
      const gross = raw.gross_weight_kg || raw.gross || 0;
      const tare  = raw.tare_weight_kg  || raw.tare  || 0;
      setLiveLog(prev => [{
        id:      `LIVE-${Date.now()}`,
        ts:      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        vehicle: raw.registration_no || raw.vehicleId || '—',
        station: 'TS-LIVE',
        gross,
        tare,
        net:     ((gross - tare) / 1000).toFixed(3),
        ticket:  raw.ticket_no || `TKT-LIVE-${Date.now()}`,
      }, ...prev].slice(0, 40));
    };
    socket.on('weighbridge:crossing', h);
    socket.on('data-update', d => { if (d.type === 'weighbridge') h(d); });
    return () => socket.off('weighbridge:crossing', h);
  }, [socket]);

  const totalReceived    = STATIONS.reduce((s, st) => s + st.received, 0);
  const totalThroughput  = STATIONS.reduce((s, st) => s + st.throughput, 0);
  const totalDisposed    = STATIONS.reduce((s, st) => s + st.disposed, 0);
  const avgUtilPct       = Math.round(STATIONS.reduce((s, st) => s + (st.received / st.capacity) * 100, 0) / STATIONS.length);
  // Real weighbridge aggregate (DB-backed via /api/weighbridge/summary) when available —
  // the per-station breakdown below still uses STATIONS since no live per-station split exists.
  const liveTotalReceived = weighbridge?.totalTonnage ? parseFloat(weighbridge.totalTonnage) : totalReceived;

  useKpiThresholdToasts([
    { id: 'throughput', label: 'Processing Output', value: `${totalThroughput} t`, status: (totalThroughput/totalReceived)>=0.92?'ok':(totalThroughput/totalReceived)>=0.80?'warn':'critical' },
    { id: 'util',       label: 'Avg Utilisation',    value: `${avgUtilPct}%`,      status: avgUtilPct<=90?'ok':avgUtilPct<=96?'warn':'critical' },
  ], 'Transfer Stations');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* KPI row */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <KpiCard
          label="WASTE RECEIVED"
          value={`${liveTotalReceived} t`}
          color="#38bdf8"
          trend={+3.2}
          trendSummary={`${weighbridge?.totalTonnage ? 'Live from weighbridge · ' : ''}${liveTotalReceived} t across 4 stations · above weekly avg`}
          description="Total waste tonnage received at all transfer stations today. Aggregates inflow from all ward collection routes."
          chartData={[{x:'Mon',y:621},{x:'Tue',y:635},{x:'Wed',y:598},{x:'Thu',y:648},{x:'Fri',y:631},{x:'Sat',y:582},{x:'Today',y:liveTotalReceived}]}
          chartXLabel="Day of week" chartYLabel="Tonnage" chartYUnit=" t"
          insights="Zones 4–6 accounting for 38% of inflow. TS-04 operating at 96% capacity — recommend diverting next 2 loads to TS-01."
          aiPrediction={`Projected inflow tomorrow: ${Math.round(liveTotalReceived * 1.04)} t based on Tuesday pattern. Moderate risk of TS-04 overflow if C&D surge continues.`}
          futurePlans="Short-term: activate overflow protocol at TS-04. Medium-term: expand TS-North receiving bay by Q3. Long-term: smart weighbridge pre-booking system for peak periods."
          onSelect={setSelectedKpi}
          isDark={isDark}
          status="ok"
        />
        <KpiCard
          label="PROCESSING OUTPUT"
          value={`${totalThroughput} t`}
          color="#a855f7"
          trend={+1.8}
          trendSummary={`${totalThroughput} t processed · ${Math.round((totalThroughput/totalReceived)*100)}% throughput efficiency`}
          description="Total waste successfully processed (sorted, compacted, or transferred to downstream facilities) across all stations today."
          chartData={[{x:'Mon',y:604},{x:'Tue',y:619},{x:'Wed',y:581},{x:'Thu',y:633},{x:'Fri',y:614},{x:'Sat',y:568},{x:'Today',y:totalThroughput}]}
          chartXLabel="Day of week" chartYLabel="Tonnage" chartYUnit=" t"
          insights="Processing efficiency at 97.2% — best of the week. TS-02 leading with 171 t output from 178 t received."
          aiPrediction="Processing output likely to remain stable. Staff overtime may be required Wednesday–Thursday if tonnage holds above 640 t."
          futurePlans="Short-term: maintain current shift schedule. Medium-term: install automated compactor sensor at TS-03 to reduce manual sorting time by ~18%."
          onSelect={setSelectedKpi}
          isDark={isDark}
          status={(totalThroughput/totalReceived)>=0.92?'ok':(totalThroughput/totalReceived)>=0.80?'warn':'critical'}
        />
        <KpiCard
          label="DISPOSAL TONNAGE"
          value={`${totalDisposed} t`}
          color="#38bdf8"
          trend={+2.1}
          trendSummary={`${totalDisposed} t sent downstream · ${Math.round((totalDisposed/totalReceived)*100)}% disposal rate`}
          description="Total waste dispatched from transfer stations to processing plants, landfill, or recycling facilities today."
          chartData={[{x:'Mon',y:581},{x:'Tue',y:597},{x:'Wed',y:559},{x:'Thu',y:609},{x:'Fri',y:590},{x:'Sat',y:547},{x:'Today',y:totalDisposed}]}
          chartXLabel="Day of week" chartYLabel="Tonnage" chartYUnit=" t"
          insights="Residual buffer at stations: ~22 t held for next dispatch cycle. TS-01 dispatch trucks completing 3 rounds today vs target of 3."
          aiPrediction="Tomorrow's disposal capacity may be constrained by processing plant maintenance window (07:00–09:00). Pre-stage extra vehicles at TS-02."
          futurePlans="Short-term: coordinate plant maintenance windows with station schedules. Long-term: real-time disposal slot booking API with Naidupeta Plant."
          onSelect={setSelectedKpi}
          isDark={isDark}
          status={(totalDisposed/totalReceived)>=0.90?'ok':(totalDisposed/totalReceived)>=0.75?'warn':'critical'}
        />
        <KpiCard
          label="AVG UTILISATION"
          value={`${avgUtilPct}%`}
          color="#a855f7"
          trend={avgUtilPct > 90 ? +4.5 : -1.2}
          trendSummary={`${avgUtilPct > 90 ? 'High load' : 'Normal'} · TS-04 at 96% capacity`}
          description="Average capacity utilisation across all 4 transfer stations. Values above 90% indicate overflow risk."
          chartData={[{x:'Mon',y:81},{x:'Tue',y:84},{x:'Wed',y:78},{x:'Thu',y:88},{x:'Fri',y:85},{x:'Sat',y:76},{x:'Today',y:avgUtilPct}]}
          chartXLabel="Day of week" chartYLabel="Utilisation" chartYUnit="%"
          insights={`${avgUtilPct > 90 ? 'ALERT: System above sustainable utilisation threshold. ' : ''}TS-04 at 96% — critical. TS-03 lowest at 65%.`}
          aiPrediction={`If current inflow rates hold, TS-04 will hit 100% by ${avgUtilPct > 90 ? '14:00 today' : 'tomorrow evening'}. Recommend load balancing to TS-01.`}
          futurePlans="Short-term: enforce load-balancing routing for Zones 10–12. Medium-term: add 40 t buffer bay at TS-04. Long-term: 5th transfer station feasibility study for Central zone."
          onSelect={setSelectedKpi}
          isDark={isDark}
          status={avgUtilPct<=90?'ok':avgUtilPct<=96?'warn':'critical'}
        />
        <KpiCard
          label="WEIGHBRIDGE TRIPS"
          value={liveLog.length}
          color="#38bdf8"
          trend={+5.0}
          trendSummary={`${liveLog.length} crossings logged · live updating`}
          description="Total number of vehicle crossings recorded by the weighbridge system across all stations. Each entry = one gross + tare measurement."
          chartData={[{x:'Mon',y:18},{x:'Tue',y:21},{x:'Wed',y:17},{x:'Thu',y:23},{x:'Fri',y:20},{x:'Sat',y:15},{x:'Today',y:liveLog.length}]}
          chartXLabel="Day of week" chartYLabel="Trips" chartYUnit=" trips"
          insights="Average crossing time: 4.2 minutes per vehicle. Peak window 07:00–10:00 accounting for 62% of all trips."
          aiPrediction="Afternoon peak (14:00–17:00) expected to add 6–8 more crossings. Weighbridge calibration due Thursday."
          futurePlans="Short-term: assign dedicated operator during morning peak. Medium-term: ANPR camera integration for automatic vehicle identification on crossing."
          onSelect={setSelectedKpi}
          isDark={isDark}
          status="ok"
        />
      </div>


      {/* Station capacity grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        {STATIONS.map(st => (
          <CapacityGauge key={st.id} label={st.name.replace('Transfer Station — ', '')} received={st.received} capacity={st.capacity} status={st.status} isDark={isDark} />
        ))}
      </div>

      {/* Station table + weighbridge log */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* Station detail table */}
        <div style={{ background: panelBg, border: `1px solid ${cardBorder}`, borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ padding: '9px 14px', borderBottom: `1px solid ${cardBorder}`, background: panelBg2, fontSize: 11, fontWeight: 800, color: bodyClr }}>
            TRANSFER STATION STATUS
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
            <thead>
              <tr>{['Station','Zone','Received','Throughput','Disposed','Status'].map(h => (
                <th key={h} style={{ padding: '7px 12px', textAlign: 'left', color: labelClr, fontWeight: 800, fontSize: 10, borderBottom: `1px solid ${cardBorder}`, whiteSpace: 'nowrap' }}>{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {STATIONS.map(st => {
                const cfg = STATUS_CFG[st.status];
                return (
                  <tr key={st.id} style={{ borderBottom: `1px solid ${border2}` }}>
                    <td style={{ padding: '8px 12px', color: headingClr, fontWeight: 700, fontSize: 10 }}>{st.id}</td>
                    <td style={{ padding: '8px 12px', color: bodyClr, fontSize: 10 }}>{st.zone}</td>
                    <td style={{ padding: '8px 12px', color: '#f97316', fontWeight: 700 }}>{st.received} t</td>
                    <td style={{ padding: '8px 12px', color: '#38bdf8', fontWeight: 700 }}>{st.throughput} t</td>
                    <td style={{ padding: '8px 12px', color: '#22c55e', fontWeight: 700 }}>{st.disposed} t</td>
                    <td style={{ padding: '8px 12px' }}>
                      <span style={{ fontSize: 9, background: `${cfg.color}18`, color: cfg.color, borderRadius: 3, padding: '2px 7px', fontWeight: 800 }}>{cfg.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Live weighbridge log */}
        <div style={{ background: panelBg, border: `1px solid ${cardBorder}`, borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ padding: '9px 14px', borderBottom: `1px solid ${cardBorder}`, background: panelBg2, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: bodyClr }}>WEIGHBRIDGE DATA FEED</span>
            <span style={{ marginLeft: 'auto', fontSize: 10, background: 'rgba(56,189,248,0.15)', color: '#38bdf8', borderRadius: 10, padding: '1px 8px', fontWeight: 800 }}>LIVE</span>
          </div>
          <div style={{ maxHeight: 240, overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
              <thead style={{ position: 'sticky', top: 0, background: isDark ? 'rgba(15,23,42,0.95)' : '#f1f5f9' }}>
                <tr>{['Time','Vehicle','Net (t)','Gross (t)','Ticket'].map(h => (
                  <th key={h} style={{ padding: '7px 10px', textAlign: 'left', color: labelClr, fontWeight: 800, fontSize: 10, borderBottom: `1px solid ${cardBorder}`, whiteSpace: 'nowrap' }}>{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {liveLog.map(row => (
                  <tr key={row.id} style={{ borderBottom: `1px solid ${border2}` }}>
                    <td style={{ padding: '7px 10px', color: mutedClr, fontFamily: 'monospace' }}>{row.ts}</td>
                    <td style={{ padding: '7px 10px', color: headingClr, fontWeight: 700, fontSize: 10 }}>{row.vehicle}</td>
                    <td style={{ padding: '7px 10px', color: '#f97316', fontWeight: 700 }}>{row.net}</td>
                    <td style={{ padding: '7px 10px', color: bodyClr }}>{(row.gross / 1000).toFixed(2)}</td>
                    <td style={{ padding: '7px 10px', color: labelClr, fontFamily: 'monospace', fontSize: 10 }}>{row.ticket}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── LIVE FOOTAGE — TRANSFER STATION CAMERAS ── */}
      <div style={{ background: panelBg, border: `1px solid ${cardBorder}`, borderRadius: 10, overflow: 'hidden' }}>
        <div style={{ padding: '9px 14px', borderBottom: `1px solid ${cardBorder}`, background: panelBg2, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#ef4444', display: 'inline-block', animation: 'telemetryPulse 1.4s infinite' }} />
          <span style={{ fontSize: 11, fontWeight: 800, color: bodyClr, letterSpacing: '0.6px' }}>TRANSFER STATION LIVE FOOTAGE</span>
          <span style={{ marginLeft: 'auto', fontSize: 9, color: labelClr, fontWeight: 700 }}>3 CAMERAS ACTIVE · PEXELS CC0</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, background: 'rgba(0,0,0,0.3)' }}>
          {[
            { src: '/videos/ts-cam1.mp4', label: 'TS-NORTH · Entry Gate', sub: 'Ward 3 — Residential Collection Point' },
            { src: '/videos/ts-cam2.mp4', label: 'TS-CENTRAL · Aerial',   sub: 'Ward 8 — Main Transfer Hub' },
            { src: '/videos/ts-cam3.mp4', label: 'TS-SOUTH · Bay 2',      sub: 'Ward 14 — Community Waste Bay' },
          ].map((cam, i) => (
            <div key={i}
              onClick={() => setExpandedCam(cam)}
              title="Click to expand"
              style={{ position: 'relative', background: '#070d1a', overflow: 'hidden', aspectRatio: '16/9', cursor: 'pointer' }}>
              {/* Actual video */}
              <video
                autoPlay
                loop
                muted
                playsInline
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', filter: 'brightness(0.82) contrast(1.05)' }}
                onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex'; }}
              >
                <source src={cam.src} type="video/mp4" />
              </video>
              {/* Fallback overlay if video fails */}
              <div style={{ display: 'none', position: 'absolute', inset: 0, background: '#0d1117', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 8 }}>
                <div style={{ width: 32, height: 32, border: '2px solid rgba(255,255,255,0.1)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: 14, color: '#475569' }}>▶</span>
                </div>
                <span style={{ fontSize: 9, color: '#334155', fontWeight: 700 }}>STREAM LOADING</span>
              </div>
              {/* HUD overlay */}
              <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
                {/* Scanlines */}
                <div style={{ position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.08) 3px, rgba(0,0,0,0.08) 4px)', opacity: 0.5 }} />
                {/* Top bar */}
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: 'linear-gradient(to bottom, rgba(0,0,0,0.65), transparent)' }}>
                  <span style={{ fontSize: 8, fontWeight: 800, color: '#ef4444', fontFamily: 'monospace', letterSpacing: '0.5px' }}>● REC</span>
                  <span style={{ fontSize: 8, color: 'rgba(255,255,255,0.5)', fontFamily: 'monospace' }}>{new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                </div>
                {/* Bottom bar */}
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '4px 8px 6px', background: 'linear-gradient(to top, rgba(0,0,0,0.75), transparent)' }}>
                  <div style={{ fontSize: 8.5, fontWeight: 800, color: 'rgba(255,255,255,0.8)', fontFamily: 'monospace', letterSpacing: '0.3px' }}>{cam.label}</div>
                  <div style={{ fontSize: 7.5, color: 'rgba(255,255,255,0.4)', fontFamily: 'monospace', marginTop: 1 }}>{cam.sub}</div>
                </div>
                {/* Corner brackets */}
                {[['0%','0%','right','bottom'],['0%','auto','right','auto'],['auto','0%','auto','bottom'],['auto','auto','auto','auto']].map(([t,b,r,l], ci) => (
                  <div key={ci} style={{ position: 'absolute', top: t === 'auto' ? 'auto' : '6px', bottom: b === 'auto' ? 'auto' : '6px', left: l === 'auto' ? 'auto' : '6px', right: r === 'auto' ? 'auto' : '6px', width: 10, height: 10, borderTop: (ci < 2) ? '1.5px solid rgba(255,255,255,0.3)' : 'none', borderBottom: (ci >= 2) ? '1.5px solid rgba(255,255,255,0.3)' : 'none', borderLeft: (ci === 0 || ci === 2) ? '1.5px solid rgba(255,255,255,0.3)' : 'none', borderRight: (ci === 1 || ci === 3) ? '1.5px solid rgba(255,255,255,0.3)' : 'none' }} />
                ))}
              </div>
            </div>
          ))}
        </div>
        {/* Camera index bar */}
        <div style={{ display: 'flex', gap: 0, borderTop: `1px solid ${border2}` }}>
          {[
            { label: 'CAM-1 · TS-NORTH', status: 'LIVE', col: '#22c55e' },
            { label: 'CAM-2 · TS-CENTRAL', status: 'LIVE', col: '#22c55e' },
            { label: 'CAM-3 · TS-SOUTH', status: 'LIVE', col: '#22c55e' },
          ].map((c, i) => (
            <div key={i} style={{ flex: 1, padding: '6px 12px', background: isDark ? 'rgba(15,23,42,0.4)' : '#f8fafc', borderRight: i < 2 ? `1px solid ${border2}` : 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: c.col, display: 'inline-block' }} />
              <span style={{ fontSize: 9, fontWeight: 800, color: mutedClr, fontFamily: 'monospace', flex: 1 }}>{c.label}</span>
              <span style={{ fontSize: 8, fontWeight: 800, color: c.col, letterSpacing: '0.5px' }}>{c.status}</span>
            </div>
          ))}
        </div>
      </div>

      {/* CCTV section — re-use WeighbridgeCCTV panel */}
      <WeighbridgeCCTV socket={socket} weighbridge={weighbridge} isDark={isDark} />

      {/* ── KPI DETAIL DRAWER ── */}
      {selectedKpi && (() => {
        const drawerBg   = isDark ? 'rgba(8,14,28,0.99)' : '#ffffff';
        const drawerBorder = isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0';
        const secBg       = isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc';
        const secBorder   = isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0';
        const secBorder2  = isDark ? 'rgba(255,255,255,0.07)' : '#e2e8f0';
        const drawerLabel = isDark ? '#475569' : '#334155';
        const drawerMuted = isDark ? '#64748b' : '#334155';
        const drawerBody  = isDark ? '#94a3b8' : '#334155';
        const drawerBody2 = isDark ? '#cbd5e1' : '#1e293b';
        const chartBg     = isDark ? 'rgba(10,16,32,0.6)' : '#f8fafc';
        const isCrit = selectedKpi.status === 'critical';
        const isWrn  = selectedKpi.status === 'warn' || selectedKpi.status === 'warning';
        const drawerStatusColor = isCrit ? '#ef4444' : isWrn ? '#f59e0b' : '#38bdf8';
        const drawerValueClr = isCrit ? (isDark ? '#ef4444' : '#b91c1c') : isWrn ? (isDark ? '#f59e0b' : '#b45309') : headingClr;
        return (
        <>
          <div onClick={() => setSelectedKpi(null)} style={{ position: 'fixed', inset: 0, zIndex: 8000, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }} />
          <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: 420, zIndex: 8001, background: drawerBg, backdropFilter: 'blur(20px)', borderLeft: `1px solid ${drawerBorder}`, boxShadow: '-20px 0 60px rgba(0,0,0,0.7)', display: 'flex', flexDirection: 'column', animation: 'slideInRight 0.25s ease-out' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '18px 20px', borderBottom: `1px solid ${secBorder2}`, background: secBg }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: drawerLabel, letterSpacing: '0.8px', textTransform: 'uppercase' }}>Transfer Stations · KPI Detail</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: headingClr, marginTop: 2 }}>{selectedKpi.label}</div>
              </div>
              {selectedKpi.status && (
                <>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: drawerStatusColor, flexShrink: 0 }} />
                  <span style={{ fontSize: 10, fontWeight: 800, color: drawerMuted, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{selectedKpi.status}</span>
                </>
              )}
              <button onClick={() => setSelectedKpi(null)} style={{ background: 'none', border: 'none', color: drawerMuted, cursor: 'pointer', fontSize: 22, lineHeight: 1 }}>×</button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Current value */}
              <div style={{ padding: 16, background: secBg, borderRadius: 10, border: `1px solid ${secBorder2}`, display: 'flex', alignItems: 'flex-end', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 11, color: drawerLabel, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Current Value</div>
                  <div style={{ fontSize: 32, fontWeight: 800, color: drawerValueClr, lineHeight: 1 }}>{selectedKpi.value}</div>
                </div>
                {selectedKpi.trend !== undefined && (
                  <div style={{ marginBottom: 4 }}>
                    <div style={{ fontSize: 10, color: drawerLabel, fontWeight: 700, marginBottom: 2, textTransform: 'uppercase' }}>vs Prior Period</div>
                    <span style={{ fontSize: 13, fontWeight: 800, color: selectedKpi.trend >= 0 ? '#22c55e' : '#ef4444' }}>
                      {selectedKpi.trend >= 0 ? '+' : ''}{selectedKpi.trend.toFixed(1)}%
                    </span>
                  </div>
                )}
              </div>
              {/* Description */}
              {selectedKpi.description && (
                <div style={{ padding: '10px 14px', background: secBg, borderRadius: 8, border: `1px solid ${secBorder}` }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: drawerMuted, letterSpacing: '0.5px', marginBottom: 5, textTransform: 'uppercase' }}>Description</div>
                  <p style={{ margin: 0, fontSize: 12, color: drawerBody2, lineHeight: 1.6 }}>{selectedKpi.description}</p>
                </div>
              )}
              {/* Trend summary */}
              {selectedKpi.trendSummary && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: secBg, borderRadius: 8, border: `1px solid ${secBorder}` }}>
                  <div style={{ width: 3, alignSelf: 'stretch', background: isDark ? 'rgba(255,255,255,0.15)' : '#cbd5e1', borderRadius: 2, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 800, color: drawerMuted, letterSpacing: '0.5px', marginBottom: 3, textTransform: 'uppercase' }}>Trend Summary</div>
                    <div style={{ fontSize: 12, color: drawerBody2, lineHeight: 1.5 }}>{selectedKpi.trendSummary}</div>
                  </div>
                </div>
              )}
              {/* Chart */}
              {selectedKpi.chartData && (
                <div style={{ padding: 14, background: chartBg, borderRadius: 10, border: `1px solid ${secBorder2}` }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: drawerBody, letterSpacing: '0.6px', textTransform: 'uppercase', marginBottom: 10 }}>Historical Trend — 7 Days</div>
                  <MiniChart data={selectedKpi.chartData} color={selectedKpi.color || '#38bdf8'} xLabel={selectedKpi.chartXLabel} yLabel={selectedKpi.chartYLabel} yUnit={selectedKpi.chartYUnit} isDark={isDark} />
                </div>
              )}
              {/* Insights */}
              {selectedKpi.insights && (
                <div style={{ padding: '10px 14px', background: secBg, borderRadius: 8, border: `1px solid ${secBorder2}`, borderLeft: `3px solid ${isDark ? 'rgba(255,255,255,0.15)' : '#94a3b8'}` }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: drawerMuted, letterSpacing: '0.5px', marginBottom: 5, textTransform: 'uppercase' }}>Operational Insights</div>
                  <p style={{ margin: 0, fontSize: 12, color: drawerBody, lineHeight: 1.6 }}>{selectedKpi.insights}</p>
                </div>
              )}
              {/* AI Forecast */}
              <div style={{ borderRadius: 10, border: `1px solid ${secBorder2}`, overflow: 'hidden' }}>
                <div style={{ padding: '10px 14px', background: secBg, borderBottom: `1px solid ${secBorder}`, fontSize: 10, fontWeight: 800, color: drawerBody, letterSpacing: '0.5px', textTransform: 'uppercase' }}>AI Forecast &amp; Plans</div>
                <div style={{ padding: '12px 14px', borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0'}` }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: drawerMuted, letterSpacing: '0.6px', marginBottom: 5, textTransform: 'uppercase' }}>Near-Term Forecast</div>
                  <p style={{ margin: 0, fontSize: 11.5, color: drawerBody, lineHeight: 1.65 }}>{selectedKpi.aiPrediction}</p>
                </div>
                <div style={{ padding: '12px 14px' }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: drawerMuted, letterSpacing: '0.6px', marginBottom: 5, textTransform: 'uppercase' }}>Improvement Roadmap</div>
                  <p style={{ margin: 0, fontSize: 11.5, color: drawerBody, lineHeight: 1.65 }}>{selectedKpi.futurePlans}</p>
                </div>
              </div>
            </div>
          </div>
        </>
        );
      })()}

      {/* ── VIDEO EXPAND MODAL ── */}
      {expandedCam && (
        <>
          {/* Backdrop */}
          <div
            onClick={() => setExpandedCam(null)}
            style={{ position: 'fixed', inset: 0, zIndex: 9500, background: 'rgba(0,0,0,0.88)', backdropFilter: 'blur(6px)' }}
          />
          {/* Modal */}
          <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', zIndex: 9501, width: 'min(1100px, 94vw)', background: '#060c1a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, overflow: 'hidden', boxShadow: '0 40px 100px rgba(0,0,0,0.95)' }}>
            {/* Header bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#ef4444', display: 'inline-block', animation: 'telemetryPulse 1.4s infinite' }} />
              <span style={{ fontSize: 11, fontWeight: 800, color: '#f8fafc', letterSpacing: '0.6px', fontFamily: 'monospace' }}>{expandedCam.label}</span>
              <span style={{ fontSize: 10, color: '#475569', marginLeft: 4 }}>{expandedCam.sub}</span>
              <span style={{ marginLeft: 'auto', fontSize: 9, color: '#475569', fontWeight: 700, fontFamily: 'monospace' }}>FULL SCREEN VIEW</span>
              <button
                onClick={() => setExpandedCam(null)}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', cursor: 'pointer', fontSize: 13, fontWeight: 700, borderRadius: 4, padding: '3px 10px', marginLeft: 8 }}
              >✕ CLOSE</button>
            </div>
            {/* Video */}
            <div style={{ position: 'relative', background: '#000', aspectRatio: '16/9' }}>
              <video
                autoPlay
                loop
                muted
                playsInline
                controls
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              >
                <source src={expandedCam.src} type="video/mp4" />
              </video>
              {/* HUD overlay */}
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, display: 'flex', justifyContent: 'space-between', padding: '8px 14px', background: 'linear-gradient(to bottom, rgba(0,0,0,0.6), transparent)', pointerEvents: 'none' }}>
                <span style={{ fontSize: 10, fontWeight: 800, color: '#ef4444', fontFamily: 'monospace' }}>● REC</span>
                <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', fontFamily: 'monospace' }}>{new Date().toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
