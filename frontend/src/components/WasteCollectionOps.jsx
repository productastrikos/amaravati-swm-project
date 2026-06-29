// WasteCollectionOps.jsx â€” Door-to-Door & Community Collection Monitoring
import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import KpiExpandableCard from './KpiExpandableCard';
import { useKpiThresholdToasts } from './KpiThresholdToasts';

const CENTER = [16.5193, 80.5033];

// Palette â€” minimal: one accent blue, white text, semantic status only
const BLUE   = '#38bdf8';
const MUTED  = '#475569';

const STATUS_CFG = {
  on_track: { color: '#22c55e', label: 'On Track'  },
  delayed:  { color: '#f59e0b', label: 'Delayed'   },
  critical: { color: '#ef4444', label: 'Critical'  },
};

const WARDS_DATA = [
  { ward: 'Ward 1',  d2d: 94, community: 88, totalTons: 18.4, bins: 42, binsOnline: 40, vehicles: 2, status: 'on_track'  },
  { ward: 'Ward 2',  d2d: 87, community: 91, totalTons: 22.1, bins: 38, binsOnline: 37, vehicles: 2, status: 'on_track'  },
  { ward: 'Ward 3',  d2d: 71, community: 65, totalTons: 14.8, bins: 35, binsOnline: 30, vehicles: 1, status: 'delayed'   },
  { ward: 'Ward 4',  d2d: 96, community: 94, totalTons: 26.3, bins: 48, binsOnline: 47, vehicles: 3, status: 'on_track'  },
  { ward: 'Ward 5',  d2d: 83, community: 78, totalTons: 19.7, bins: 44, binsOnline: 41, vehicles: 2, status: 'on_track'  },
  { ward: 'Ward 6',  d2d: 60, community: 55, totalTons: 11.2, bins: 30, binsOnline: 24, vehicles: 1, status: 'critical'  },
  { ward: 'Ward 7',  d2d: 91, community: 89, totalTons: 24.5, bins: 51, binsOnline: 50, vehicles: 3, status: 'on_track'  },
  { ward: 'Ward 8',  d2d: 77, community: 72, totalTons: 16.9, bins: 36, binsOnline: 33, vehicles: 2, status: 'delayed'   },
  { ward: 'Ward 9',  d2d: 89, community: 85, totalTons: 21.3, bins: 40, binsOnline: 39, vehicles: 2, status: 'on_track'  },
  { ward: 'Ward 10', d2d: 55, community: 50, totalTons: 10.4, bins: 28, binsOnline: 20, vehicles: 1, status: 'critical'  },
  { ward: 'Ward 11', d2d: 88, community: 82, totalTons: 20.8, bins: 45, binsOnline: 44, vehicles: 2, status: 'on_track'  },
  { ward: 'Ward 12', d2d: 66, community: 61, totalTons: 13.6, bins: 33, binsOnline: 28, vehicles: 1, status: 'delayed'   },
];

const BIN_LOCATIONS = Array.from({ length: 30 }, (_, i) => ({
  id:     `BIN-${100 + i}`,
  lat:    16.495 + Math.random() * 0.055,
  lng:    80.485 + Math.random() * 0.04,
  fill:   Math.floor(Math.random() * 100),
  status: Math.random() > 0.15 ? 'online' : 'offline',
  ward:   `Ward ${Math.ceil(Math.random() * 12)}`,
}));

const WASTE_STREAMS = [
  { key: 'organic',    label: 'Organic',     tons: 84.2, pct: 45, status: 'ok'       },
  { key: 'cdwaste',    label: 'C&D Waste',   tons: 33.7, pct: 18, status: 'warning'  },
  { key: 'plastic',    label: 'Plastic',     tons: 32.1, pct: 17, status: 'warning'  },
  { key: 'recyclable', label: 'Recyclables', tons: 24.5, pct: 13, status: 'ok'       },
  { key: 'biomedical', label: 'Biomedical',  tons:  6.8, pct:  4, status: 'critical' },
  { key: 'ewaste',     label: 'E-Waste',     tons:  3.2, pct:  2, status: 'ok'       },
  { key: 'inert',      label: 'Inert/Other', tons:  1.4, pct:  1, status: 'ok'       },
];
const TOTAL_TONS = WASTE_STREAMS.reduce((s, w) => s + w.tons, 0);

const HOURLY_DATA = [
  { hour: '05', tons: 4.2,  efficiency: 62 },
  { hour: '06', tons: 12.8, efficiency: 78 },
  { hour: '07', tons: 24.5, efficiency: 91 },
  { hour: '08', tons: 31.2, efficiency: 96 },
  { hour: '09', tons: 28.7, efficiency: 94 },
  { hour: '10', tons: 22.1, efficiency: 88 },
  { hour: '11', tons: 18.4, efficiency: 82 },
  { hour: '12', tons:  9.6, efficiency: 65 },
  { hour: '13', tons:  7.2, efficiency: 58 },
  { hour: '14', tons: 15.3, efficiency: 76 },
  { hour: '15', tons: 19.8, efficiency: 85 },
  { hour: '16', tons: 22.4, efficiency: 89 },
  { hour: '17', tons: 11.6, efficiency: 72 },
  { hour: '18', tons:  4.8, efficiency: 54 },
];

const WEEKLY_DATA = [
  { day: 'Mon', collected: 187.4, target: 200, d2d: 88.1, community: 84.2 },
  { day: 'Tue', collected: 193.2, target: 200, d2d: 91.3, community: 88.6 },
  { day: 'Wed', collected: 172.8, target: 200, d2d: 79.4, community: 74.1 },
  { day: 'Thu', collected: 198.5, target: 200, d2d: 93.7, community: 90.8 },
  { day: 'Fri', collected: 191.3, target: 200, d2d: 89.6, community: 86.4 },
  { day: 'Sat', collected: 164.7, target: 200, d2d: 74.2, community: 68.9 },
  { day: 'Today', collected: TOTAL_TONS, target: 200, d2d: 83.0, community: 78.6 },
];

// â”€â”€ Panel header helper â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function PanelHeader({ title, right, isDark = true }) {
  return (
    <div style={{ padding: '10px 16px', borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0'}`, background: isDark ? 'rgba(15,23,42,0.7)' : '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <span style={{ fontSize: 11, fontWeight: 800, color: isDark ? '#64748b' : '#334155', letterSpacing: '0.6px', textTransform: 'uppercase' }}>{title}</span>
      {right && <span style={{ fontSize: 10, color: isDark ? '#334155' : '#475569' }}>{right}</span>}
    </div>
  );
}

// â”€â”€ Area sparkline (single metric) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function AreaSparkline({ data, valueKey, labelKey, color = BLUE, unit = '', targetLine = null, height = 160, isDark = true, xLabel = 'X axis', yLabel = 'Y axis' }) {
  const W = 680, H = height, PL = 42, PR = 16, PT = 12, PB = 32;
  const iW = W - PL - PR, iH = H - PT - PB;
  const vals = data.map(d => d[valueKey]);
  const maxV = Math.max(...vals, targetLine || 0) * 1.08;
  const minV = 0;
  const xs = data.map((_, i) => PL + (i / (data.length - 1)) * iW);
  const ys = vals.map(v => PT + iH - ((v - minV) / (maxV - minV)) * iH);
  const linePath = xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
  const areaPath = linePath + ` L${xs[xs.length-1].toFixed(1)},${PT + iH} L${PL},${PT + iH} Z`;
  const ticks = [0, 0.5, 1].map(f => ({ v: Math.round(minV + f * maxV), y: PT + iH - f * iH }));
  const gradId = `area-${valueKey}`;
  const mutedClr = isDark ? MUTED : '#334155';
  const gridLine = isDark ? 'rgba(255,255,255,0.04)' : '#e2e8f0';
  const lastDotClr = isDark ? '#f8fafc' : '#0f172a';
  const lastLabelClr = isDark ? '#94a3b8' : '#334155';
  return (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'stretch', gap: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 14, flexShrink: 0 }}>
          <span style={{ fontSize: 9, fontWeight: 800, color: mutedClr, writingMode: 'vertical-rl', transform: 'rotate(180deg)', letterSpacing: '0.5px', whiteSpace: 'nowrap', textTransform: 'uppercase' }}>
            {yLabel}{unit.trim() ? ` (${unit.trim()})` : ''}
          </span>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: H, flex: 1 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.18" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t, i) => (
            <g key={i}>
              <line x1={PL} x2={W - PR} y1={t.y} y2={t.y} stroke={gridLine} strokeWidth="1" />
              <text x={PL - 5} y={t.y + 4} textAnchor="end" fontSize="9" fill={mutedClr} fontWeight="600">{t.v}{unit}</text>
            </g>
          ))}
          {targetLine && (
            <>
              <line x1={PL} x2={W - PR} y1={PT + iH - ((targetLine - minV) / (maxV - minV)) * iH} y2={PT + iH - ((targetLine - minV) / (maxV - minV)) * iH}
                stroke="rgba(245,158,11,0.5)" strokeWidth="1" strokeDasharray="4 3" />
              <text x={W - PR + 2} y={PT + iH - ((targetLine - minV) / (maxV - minV)) * iH + 4} fontSize="8.5" fill="#f59e0b" fontWeight="700">{targetLine}</text>
            </>
          )}
          <path d={areaPath} fill={`url(#${gradId})`} />
          <path d={linePath} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          {data.map((d, i) => (
            <g key={i}>
              <circle cx={xs[i]} cy={ys[i]} r={i === data.length - 1 ? 4 : 2.5}
                fill={i === data.length - 1 ? lastDotClr : color} stroke={color} strokeWidth="1.2" />
              <text x={xs[i]} y={PT + H - PB + 14} textAnchor="middle" fontSize="9"
                fill={i === data.length - 1 ? lastLabelClr : mutedClr} fontWeight={i === data.length - 1 ? '800' : '500'}>
                {d[labelKey]}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <div style={{ textAlign: 'center', fontSize: 9, fontWeight: 800, color: mutedClr, letterSpacing: '0.6px', textTransform: 'uppercase', marginTop: 4, paddingLeft: 18 }}>{xLabel} →</div>
    </div>
  );
}

// â”€â”€ Horizontal stacked bar â€” waste composition â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function WasteCompositionBar({ streams, total, isDark = true }) {
  const [hovered, setHovered] = useState(null);
  // Monochrome-stepped palette â€” all blue family
  const TONES = ['#38bdf8','#7dd3fc','#bae6fd','#e0f2fe','#94a3b8','#64748b','#334155'];
  const mutedClr = isDark ? MUTED : '#334155';
  const headingClr = isDark ? '#f8fafc' : '#0f172a';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Stacked bar */}
      <div style={{ height: 32, display: 'flex', borderRadius: 4, overflow: 'hidden', gap: 1 }}>
        {streams.map((s, i) => (
          <div key={s.key}
            style={{ flex: s.pct, background: hovered === i ? TONES[i] : `${TONES[i]}cc`, transition: 'all 0.15s', cursor: 'default', position: 'relative' }}
            onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}
            title={`${s.label}: ${s.tons.toFixed(1)} T (${s.pct}%)`}
          />
        ))}
      </div>
      {/* Legend table */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1px', border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0'}`, borderRadius: 6, overflow: 'hidden' }}>
        {streams.map((s, i) => {
          const statusDot = s.status === 'critical' ? '#ef4444' : s.status === 'warning' ? '#f59e0b' : (isDark ? '#334155' : '#94a3b8');
          return (
            <div key={s.key}
              onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}
              style={{ padding: '10px 14px', background: hovered === i ? 'rgba(56,189,248,0.06)' : (isDark ? 'rgba(15,23,42,0.5)' : '#ffffff'), cursor: 'default', transition: 'background 0.12s' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 5 }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: TONES[i], flexShrink: 0 }} />
                <span style={{ fontSize: 10, fontWeight: 700, color: isDark ? '#94a3b8' : '#1e293b', letterSpacing: '0.3px' }}>{s.label}</span>
                <span style={{ marginLeft: 'auto', width: 6, height: 6, borderRadius: '50%', background: statusDot }} />
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 18, fontWeight: 800, color: headingClr }}>{s.tons.toFixed(1)}</span>
                <span style={{ fontSize: 10, color: mutedClr }}>T</span>
                <span style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 700, color: mutedClr }}>{s.pct}%</span>
              </div>
              {/* mini bar showing share */}
              <div style={{ marginTop: 6, height: 2, background: isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0', borderRadius: 1 }}>
                <div style={{ width: `${s.pct * 2}%`, height: '100%', background: TONES[i], borderRadius: 1 }} />
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', fontSize: 11, color: mutedClr }}>
        Total processed: <span style={{ fontWeight: 800, color: headingClr, marginLeft: 6 }}>{total.toFixed(1)} T</span>
      </div>
    </div>
  );
}

export default function WasteCollectionOps({ vehicles = [], socket, isDark = true }) {
  const [view,        setView]        = useState('wards');
  const [sortKey,     setSortKey]     = useState('totalTons');
  const [selectedKpi, setSelectedKpi] = useState(null);
  const [liveVehicles, setLiveVehicles] = useState(vehicles);

  useEffect(() => { setLiveVehicles(vehicles); }, [vehicles]);
  useEffect(() => {
    if (!socket) return;
    const h = (data) => {
      if (data.type === 'vehicle' || data.registration_no)
        setLiveVehicles(prev => prev.map(v => v.id === (data.id || data.data?.id) ? { ...v, ...data } : v));
    };
    socket.on('vehicle:update', h);
    return () => socket.off('vehicle:update', h);
  }, [socket]);

  const totalTons    = WARDS_DATA.reduce((s, w) => s + w.totalTons, 0).toFixed(1);
  const avgD2D       = Math.round(WARDS_DATA.reduce((s, w) => s + w.d2d, 0) / WARDS_DATA.length);
  const criticalCount= WARDS_DATA.filter(w => w.status === 'critical').length;
  const totalBins    = WARDS_DATA.reduce((s, w) => s + w.bins, 0);
  const onlineBins   = WARDS_DATA.reduce((s, w) => s + w.binsOnline, 0);
  const sorted       = [...WARDS_DATA].sort((a, b) => b[sortKey] - a[sortKey]);
  const maxTons      = Math.max(...WARDS_DATA.map(w => w.totalTons));

  useKpiThresholdToasts([
    { id: 'totalTons', label: 'Total Collected',  value: `${totalTons} t`, status: totalTons>=180?'ok':totalTons>=140?'warn':'critical' },
    { id: 'd2d',       label: 'D2D Completion',    value: `${avgD2D}%`,    status: avgD2D>=85?'ok':avgD2D>=70?'warn':'critical' },
    { id: 'critical',  label: 'Critical Wards',    value: String(criticalCount), status: criticalCount===0?'ok':criticalCount<=2?'warn':'critical' },
    { id: 'bins',      label: 'Bins Online',       value: `${onlineBins}/${totalBins}`, status: onlineBins/totalBins>=0.9?'ok':onlineBins/totalBins>=0.75?'warn':'critical' },
  ], 'Waste Collection Ops');

  // Theme tokens — light mode uses near-black greys for legibility
  const mutedClr    = isDark ? MUTED : '#334155';
  const bodyClr     = isDark ? '#94a3b8' : '#1e293b';
  const headingClr  = isDark ? '#f8fafc' : '#0f172a';
  const panelBg     = isDark ? 'rgba(10,16,28,0.7)' : '#ffffff';
  const cardBorder  = isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0';
  const trackBg     = isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        <KpiExpandableCard
          label="TOTAL COLLECTED" value={`${totalTons} t`}
          status={totalTons>=180?'ok':totalTons>=140?'warn':'critical'}
          trend={+(totalTons-178).toFixed(1)} trendSummary="All 12 wards combined today"
          description={`Total waste tonnage collected across all 12 wards today. Daily target: 200 t.`}
          insights={`Ward 4 top contributor at 26.3 t. Ward 10 (10.4 t) and Ward 6 (11.2 t) critical underperformers.`}
          aiPrediction={`At current pace, total will reach ~${(totalTons*1.12).toFixed(1)} t by end of shift.`}
          futurePlans="Deploy reserve vehicle to Ward 6 and 10."
          onSelect={setSelectedKpi}
          isDark={isDark}
          chartConfig={{ color: BLUE, xLabel:'Day', yLabel:'Tonnage', yUnit:' t', data:[{x:'Mon',y:172},{x:'Tue',y:184},{x:'Wed',y:169},{x:'Thu',y:191},{x:'Fri',y:183},{x:'Sat',y:165},{x:'Today',y:totalTons}] }}
        />
        <KpiExpandableCard
          label="D2D COMPLETION" value={`${avgD2D}%`}
          status={avgD2D>=85?'ok':avgD2D>=70?'warn':'critical'}
          trend={+(avgD2D-82).toFixed(1)} trendSummary="Door-to-door average across 12 wards"
          description="Average door-to-door completion across all 12 wards."
          insights={`Best: Ward 4 at 96%. Worst: Ward 10 at 55%.`}
          aiPrediction="D2D completion improves 8â€“12% with early dispatch before 07:00."
          futurePlans="Mandatory 06:30 dispatch for Ward 6, 8, 10."
          onSelect={setSelectedKpi}
          isDark={isDark}
          chartConfig={{ color:'#a855f7', xLabel:'Day', yLabel:'D2D %', yUnit:'%', data:[{x:'Mon',y:80},{x:'Tue',y:84},{x:'Wed',y:78},{x:'Thu',y:87},{x:'Fri',y:82},{x:'Sat',y:76},{x:'Today',y:avgD2D}] }}
        />
        <KpiExpandableCard
          label="CRITICAL WARDS" value={String(criticalCount)}
          status={criticalCount===0?'ok':criticalCount<=2?'warn':'critical'}
          trend={criticalCount-1} trendSummary="Wards below 65% collection rate"
          description="Count of wards with collection completion below 65%."
          insights={`Critical: ${WARDS_DATA.filter(w=>w.status==='critical').map(w=>w.ward).join(', ')}.`}
          aiPrediction="Critical ward count peaks on post-holiday Mondays."
          futurePlans="Escalation SMS to district supervisor."
          onSelect={setSelectedKpi}
          isDark={isDark}
          chartConfig={{ color:'#38bdf8', xLabel:'Day', yLabel:'Critical', yUnit:'', data:[{x:'Mon',y:3},{x:'Tue',y:1},{x:'Wed',y:2},{x:'Thu',y:1},{x:'Fri',y:2},{x:'Sat',y:3},{x:'Today',y:criticalCount}] }}
        />
        <KpiExpandableCard
          label="BINS ONLINE" value={`${onlineBins}/${totalBins}`}
          status={onlineBins/totalBins>=0.9?'ok':onlineBins/totalBins>=0.75?'warn':'critical'}
          trend={+(onlineBins-totalBins*0.87).toFixed(0)} trendSummary="Smart bin IoT connectivity"
          description="Smart sensor bins currently transmitting fill-level data."
          insights={`${totalBins-onlineBins} bins offline. Wards 6 and 10 highest offline count.`}
          aiPrediction="Bin connectivity degrades after rainfall."
          futurePlans="Field team to check offline bins."
          onSelect={setSelectedKpi}
          isDark={isDark}
          chartConfig={{ color:'#a855f7', xLabel:'Day', yLabel:'Online', yUnit:'', data:[{x:'Mon',y:totalBins-4},{x:'Tue',y:totalBins-2},{x:'Wed',y:totalBins-5},{x:'Thu',y:totalBins-1},{x:'Fri',y:totalBins-3},{x:'Sat',y:totalBins-6},{x:'Today',y:onlineBins}] }}
        />
      </div>


      {/* View toggle */}
      <div style={{ display: 'flex', gap: 6 }}>
        {['wards','map'].map(v => (
          <button key={v} onClick={() => setView(v)} style={{ background: view===v ? 'rgba(56,189,248,0.12)' : 'transparent', border: `1px solid ${view===v ? BLUE : cardBorder}`, color: view===v ? BLUE : mutedClr, borderRadius: 4, padding: '4px 14px', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
            {v === 'wards' ? 'Ward Analytics' : 'Live Map View'}
          </button>
        ))}
      </div>

      {view === 'wards' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 16 }}>

          {/* Ward tonnage â€” horizontal bar table */}
          <div style={{ background: panelBg, border: `1px solid ${cardBorder}`, borderRadius: 8, overflow: 'hidden' }}>
            <PanelHeader isDark={isDark} title="Ward-wise Collection" right={
              <div style={{ display: 'flex', gap: 4 }}>
                {['totalTons','d2d','community'].map(k => (
                  <button key={k} onClick={() => setSortKey(k)} style={{ background: sortKey===k ? 'rgba(56,189,248,0.12)' : 'transparent', border: `1px solid ${sortKey===k ? BLUE : cardBorder}`, color: sortKey===k ? BLUE : mutedClr, borderRadius: 3, padding: '2px 7px', fontSize: 9, fontWeight: 700, cursor: 'pointer' }}>
                    {k==='totalTons'?'Tons':k==='d2d'?'D2D':'Comm'}
                  </button>
                ))}
              </div>
            } />
            <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 9 }}>
              {sorted.map(w => {
                const cfg = STATUS_CFG[w.status];
                const pct = (w.totalTons / maxTons) * 100;
                const val = sortKey==='totalTons' ? `${w.totalTons} t` : sortKey==='d2d' ? `${w.d2d}%` : `${w.community}%`;
                const barPct = sortKey==='totalTons' ? pct : sortKey==='d2d' ? w.d2d : w.community;
                return (
                  <div key={w.ward} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: bodyClr, width: 50, flexShrink: 0 }}>{w.ward}</span>
                    <div style={{ flex: 1, height: 6, background: trackBg, borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ width: `${barPct}%`, height: '100%', background: cfg.color === '#22c55e' ? BLUE : cfg.color, borderRadius: 3, transition: 'width 0.4s' }} />
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 800, color: headingClr, width: 42, textAlign: 'right', flexShrink: 0 }}>{val}</span>
                    <span style={{ fontSize: 9, fontWeight: 700, color: cfg.color, width: 52, textAlign: 'right', flexShrink: 0, background: `${cfg.color}14`, borderRadius: 3, padding: '1px 5px' }}>{cfg.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* D2D vs Community side-by-side bars */}
          <div style={{ background: panelBg, border: `1px solid ${cardBorder}`, borderRadius: 8, overflow: 'hidden' }}>
            <PanelHeader isDark={isDark} title="D2D vs Community" />
            <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {WARDS_DATA.map(w => (
                <div key={w.ward} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 46, fontSize: 10, color: mutedClr, flexShrink: 0 }}>{w.ward}</span>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <div style={{ height: 4, background: trackBg, borderRadius: 2, overflow: 'hidden' }}>
                      <div style={{ width: `${w.d2d}%`, height: '100%', background: BLUE, borderRadius: 2 }} />
                    </div>
                    <div style={{ height: 4, background: trackBg, borderRadius: 2, overflow: 'hidden' }}>
                      <div style={{ width: `${w.community}%`, height: '100%', background: 'rgba(56,189,248,0.35)', borderRadius: 2 }} />
                    </div>
                  </div>
                  <span style={{ fontSize: 9, color: mutedClr, width: 28, textAlign: 'right', flexShrink: 0 }}>{w.d2d}%</span>
                </div>
              ))}
              <div style={{ display: 'flex', gap: 16, marginTop: 4, fontSize: 10 }}>
                <span style={{ color: BLUE, display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 12, height: 4, background: BLUE, borderRadius: 2, display: 'inline-block' }} />Door-to-Door</span>
                <span style={{ color: isDark ? 'rgba(56,189,248,0.6)' : '#0284c7', display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 12, height: 4, background: 'rgba(56,189,248,0.35)', borderRadius: 2, display: 'inline-block' }} />Community</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ background: panelBg, border: `1px solid ${cardBorder}`, borderRadius: 8, overflow: 'hidden' }}>
          <MapContainer center={CENTER} zoom={13} style={{ height: 420 }} zoomControl={false}>
            <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" attribution="Â© CartoDB" />
            {BIN_LOCATIONS.map(b => (
              <CircleMarker key={b.id} center={[b.lat, b.lng]} radius={5}
                pathOptions={{ color: b.fill>80?'#ef4444':b.fill>60?'#f59e0b':'#38bdf8', fillOpacity: 0.8, weight: 1 }}>
                <Tooltip direction="top" offset={[0,-6]} opacity={0.95}>
                  <span style={{ fontSize: 11 }}>{b.id}: {b.fill}% â€” {b.ward}</span>
                </Tooltip>
              </CircleMarker>
            ))}
            {/* Live collection vehicles — real positions from /api/vehicles + socket GPS updates */}
            {liveVehicles.filter(v => v.latitude && v.longitude).map(v => (
              <CircleMarker key={`veh-${v.id}`} center={[parseFloat(v.latitude), parseFloat(v.longitude)]} radius={6}
                pathOptions={{ color: '#22c55e', fillColor: '#22c55e', fillOpacity: 0.9, weight: 2 }}>
                <Tooltip direction="top" offset={[0,-8]} opacity={0.95}>
                  <span style={{ fontSize: 11 }}><strong>{v.registration_no}</strong> — {v.assigned_ward || 'Unassigned'} · {v.status}</span>
                </Tooltip>
              </CircleMarker>
            ))}
          </MapContainer>
          <div style={{ padding: '7px 14px', display: 'flex', gap: 16, background: isDark ? 'rgba(15,23,42,0.8)' : '#f1f5f9', fontSize: 10, flexWrap: 'wrap' }}>
            {[['#38bdf8','Bin <60%'],['#f59e0b','Bin 60â€“80%'],['#ef4444','Bin >80% (Alert)'],['#22c55e','Live Vehicle']].map(([c,l]) => (
              <span key={l} style={{ color: c, display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: c, display: 'inline-block' }} />{l}</span>
            ))}
          </div>
        </div>
      )}

      {/* Waste Composition */}
      <div style={{ background: panelBg, border: `1px solid ${cardBorder}`, borderRadius: 8, overflow: 'hidden' }}>
        <PanelHeader isDark={isDark} title="Waste Composition" right={<span style={{ color: headingClr, fontWeight: 800 }}>{TOTAL_TONS.toFixed(1)} T processed today</span>} />
        <div style={{ padding: 16 }}>
          <WasteCompositionBar streams={WASTE_STREAMS} total={TOTAL_TONS} isDark={isDark} />
        </div>
      </div>

      {/* Hourly efficiency â€” area chart */}
      <div style={{ background: panelBg, border: `1px solid ${cardBorder}`, borderRadius: 8, overflow: 'hidden' }}>
        <PanelHeader isDark={isDark} title="Hourly Collection Efficiency" right="Today Â· 05:00â€“18:00" />
        <div style={{ padding: '12px 16px 4px' }}>
          <AreaSparkline data={HOURLY_DATA} valueKey="efficiency" labelKey="hour" color={BLUE} unit="%" targetLine={80} height={150} isDark={isDark} xLabel="Hour of Day" yLabel="Efficiency" />
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingBottom: 8, borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.04)' : '#e2e8f0'}`, marginTop: 6, paddingTop: 8 }}>
            {HOURLY_DATA.filter(d => d.efficiency >= 88).map(d => (
              <span key={d.hour} style={{ fontSize: 10, fontWeight: 700, color: isDark ? BLUE : '#0284c7', background: isDark ? 'rgba(56,189,248,0.08)' : 'rgba(224,242,254,0.6)', border: '1px solid rgba(56,189,248,0.3)', padding: '2px 10px', borderRadius: 10 }}>
                {d.hour}:00 Â· {d.efficiency}% Â· {d.tons}T
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Weekly tonnage â€” area chart */}
      <div style={{ background: panelBg, border: `1px solid ${cardBorder}`, borderRadius: 8, overflow: 'hidden' }}>
        <PanelHeader isDark={isDark} title="Weekly Collection vs Target" right="7-day window Â· 200T daily target" />
        <div style={{ padding: '12px 16px 8px' }}>
          <AreaSparkline data={WEEKLY_DATA} valueKey="collected" labelKey="day" color={BLUE} unit=" T" targetLine={200} height={160} isDark={isDark} xLabel="Day of Week" yLabel="Tonnage" />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 4, marginTop: 10 }}>
            {WEEKLY_DATA.map(d => {
              const hit = d.collected >= d.target;
              return (
                <div key={d.day} style={{ textAlign: 'center', padding: '5px 2px', background: hit ? (isDark ? 'rgba(56,189,248,0.05)' : 'rgba(224,242,254,0.5)') : (isDark ? 'rgba(239,68,68,0.04)' : 'rgba(254,226,226,0.5)'), borderRadius: 4, border: `1px solid ${hit ? 'rgba(56,189,248,0.18)' : 'rgba(239,68,68,0.2)'}` }}>
                  <div style={{ fontSize: 9, color: mutedClr, marginBottom: 2 }}>{d.day}</div>
                  <div style={{ fontSize: 11, fontWeight: 800, color: hit ? headingClr : '#ef4444' }}>{d.collected.toFixed(0)}T</div>
                  <div style={{ fontSize: 8, color: mutedClr, marginTop: 1 }}>D2D {d.d2d}%</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {selectedKpi && <KpiSlideOver kpi={selectedKpi} onClose={() => setSelectedKpi(null)} title="COLLECTION KPI" isDark={isDark} />}
    </div>
  );
}

function KpiSlideOver({ kpi, onClose, title, isDark = true }) {
  const panelBg     = isDark ? 'rgba(10,16,32,0.98)' : '#ffffff';
  const panelBorder = isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0';
  const secBg       = isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc';
  const labelClr    = isDark ? MUTED : '#64748b';
  const headingClr  = isDark ? '#f8fafc' : '#0f172a';
  const bodyClr     = isDark ? '#94a3b8' : '#334155';
  const mutedClr    = isDark ? '#64748b' : '#475569';
  const gridLine    = isDark ? 'rgba(255,255,255,0.07)' : '#e2e8f0';
  const lastDot     = isDark ? '#f8fafc' : '#0f172a';
  return (
    <div style={{ position:'fixed', inset:0, zIndex:1200, display:'flex', justifyContent:'flex-end' }}>
      <div onClick={onClose} style={{ position:'absolute', inset:0, background:'rgba(0,0,0,0.45)' }} />
      <div style={{ position:'relative', width:420, maxWidth:'95vw', height:'100%', background:panelBg, borderLeft:`1px solid ${panelBorder}`, overflowY:'auto', padding:'28px 24px', display:'flex', flexDirection:'column', gap:20, boxShadow:'-8px 0 40px rgba(0,0,0,0.7)' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
          <div>
            <div style={{ fontSize:10, color:labelClr, fontWeight:800, letterSpacing:'0.7px', marginBottom:4 }}>{title}</div>
            <div style={{ fontSize:17, fontWeight:800, color:headingClr }}>{kpi.label}</div>
          </div>
          <button onClick={onClose} style={{ background:'none', border:'none', color:labelClr, fontSize:22, cursor:'pointer' }}>×</button>
        </div>
        <div style={{ background:secBg, borderRadius:8, padding:'16px' }}>
          <div style={{ fontSize:9, color:labelClr, fontWeight:800, letterSpacing:'0.6px', marginBottom:6 }}>DESCRIPTION</div>
          <div style={{ fontSize:12, color:bodyClr, lineHeight:1.7 }}>{kpi.description}</div>
        </div>
        {kpi.chartConfig?.data && (
          <div style={{ background:secBg, borderRadius:8, padding:'16px' }}>
            <div style={{ fontSize:9, color:labelClr, fontWeight:800, letterSpacing:'0.6px', marginBottom:10 }}>7-DAY TREND</div>
            {(() => {
              const d=kpi.chartConfig.data, vals=d.map(p=>p.y), minV=Math.min(...vals)*0.92, maxV=Math.max(...vals)*1.08||1;
              const W=340,H=110,pl=36,pr=10,pt=10,pb=28,iW=W-pl-pr,iH=H-pt-pb;
              const xs=d.map((_,i)=>pl+(i/(d.length-1))*iW);
              const ys=d.map(p=>pt+iH-((p.y-minV)/(maxV-minV||1))*iH);
              const path=xs.map((x,i)=>`${i===0?'M':'L'}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
              const area=`${path} L${xs[xs.length-1].toFixed(1)},${(pt+iH).toFixed(1)} L${xs[0].toFixed(1)},${(pt+iH).toFixed(1)} Z`;
              const ticks=[0,0.5,1].map(t=>({ v:(minV+t*(maxV-minV)).toFixed(0), y:pt+iH-t*iH }));
              return (
                <svg width={W} height={H} style={{ overflow:'visible', maxWidth:'100%' }}>
                  <defs><linearGradient id="wo-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#94a3b8" stopOpacity="0.25"/><stop offset="100%" stopColor="#94a3b8" stopOpacity="0"/></linearGradient></defs>
                  {ticks.map((t,i)=><g key={i}><line x1={pl} y1={t.y} x2={pl+iW} y2={t.y} stroke={gridLine} strokeWidth="1"/><text x={pl-5} y={t.y+4} fill={mutedClr} fontSize="9" fontWeight="700" textAnchor="end">{t.v}{kpi.chartConfig.yUnit}</text></g>)}
                  {d.map((p,i)=><text key={i} x={xs[i]} y={H-6} fill={mutedClr} fontSize="9" fontWeight="700" textAnchor="middle">{p.x}</text>)}
                  <text x={pl-28} y={pt+iH/2} fill={bodyClr} fontSize="9" fontWeight="700" textAnchor="middle" transform={`rotate(-90,${pl-28},${pt+iH/2})`}>{kpi.chartConfig.yLabel}</text>
                  <path d={area} fill="url(#wo-area)"/>
                  <path d={path} fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinejoin="round"/>
                  {d.map((p,i)=><circle key={i} cx={xs[i]} cy={ys[i]} r={i===d.length-1?4:2.5} fill={i===d.length-1?lastDot:'#94a3b8'}/>)}
                </svg>
              );
            })()}
            <div style={{ textAlign:'center', fontSize:9, color:mutedClr, fontWeight:700, letterSpacing:'0.5px', textTransform:'uppercase', marginTop:4 }}>{kpi.chartConfig.xLabel} →</div>
          </div>
        )}
        {[['OPERATIONAL INSIGHTS',kpi.insights],['AI FORECAST',kpi.aiPrediction],['PLANS',kpi.futurePlans]].map(([h,t])=>(
          <div key={h} style={{ background:secBg, borderRadius:6, padding:'14px' }}>
            <div style={{ fontSize:9, color:labelClr, fontWeight:800, letterSpacing:'0.6px', marginBottom:6 }}>{h}</div>
            <div style={{ fontSize:12, color:bodyClr, lineHeight:1.7 }}>{t}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

