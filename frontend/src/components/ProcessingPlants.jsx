// ProcessingPlants.jsx — CCTV Surveillance & Plant Processing KPIs
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Video, Factory } from 'lucide-react';
import KpiExpandableCard from './KpiExpandableCard';
import { useKpiThresholdToasts } from './KpiThresholdToasts';

// ── Plant definitions ───────────────────────────────────────────────────────
const PLANTS = [
  { id: 'PP-01', name: 'Compost Plant — North',    zone: 'Zone 1–4',  capacity: 300, received: 248, throughput: 236, output: 84,  outputType: 'Compost',  status: 'operational', utilPct: 82 },
  { id: 'PP-02', name: 'RDF Facility — South',     zone: 'Zone 5–8',  capacity: 250, received: 231, throughput: 218, output: 91,  outputType: 'RDF Pellets', status: 'high_load', utilPct: 92 },
  { id: 'PP-03', name: 'Inert Waste Facility',     zone: 'Zone 9–10', capacity: 180, received: 112, throughput: 106, output: 99,  outputType: 'Inerts',   status: 'partial',   utilPct: 62 },
  { id: 'PP-04', name: 'Biogas Plant — Central',   zone: 'Zone 11–12',capacity: 120, received: 118, throughput: 115, output: 72,  outputType: 'Biogas (m³)', status: 'high_load', utilPct: 98 },
];

const STATUS_CFG = {
  operational: { color: '#22c55e', label: 'Operational' },
  partial:     { color: '#f59e0b', label: 'Partial'     },
  high_load:   { color: '#f97316', label: 'High Load'   },
  offline:     { color: '#ef4444', label: 'Offline'     },
};

// ── Canvas CCTV — plant-scene variant ─────────────────────────────────────
const CCTV_CAMERAS = [
  {
    id: 1, cameraId: 'P01-A', label: 'Compost Plant — Feed Conveyor', scene: 'conveyor',
    youtubeId: 'wd8AEY_VD-0',
  },
  {
    id: 2, cameraId: 'P01-B', label: 'Compost Plant — Sorting Bay',   scene: 'sorting',
    youtubeId: 'wd8AEY_VD-0',
  },
  {
    id: 3, cameraId: 'P02-A', label: 'RDF Facility — Shredder Hall',  scene: 'shredder',
    youtubeId: 'n0pXZO7wXm8',
  },
  {
    id: 4, cameraId: 'P04-A', label: 'Biogas Plant — Inlet',          scene: 'biogas',
    youtubeId: 'n0pXZO7wXm8',
  },
];

// ── CCTV HUD overlay on top of YouTube iframe ─────────────────────────────
function CctvHud({ cameraId, label }) {
  const [time, setTime] = useState(() => new Date().toLocaleTimeString('en-IN', { hour12: false }));
  const [recOn, setRecOn] = useState(true);
  useEffect(() => {
    const t = setInterval(() => {
      setTime(new Date().toLocaleTimeString('en-IN', { hour12: false }));
      setRecOn(r => !r);
    }, 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <>
      {/* Scanlines */}
      <div style={{ position:'absolute', inset:0, pointerEvents:'none', backgroundImage:'repeating-linear-gradient(0deg,rgba(0,0,0,0.18) 0px,rgba(0,0,0,0.18) 1px,transparent 1px,transparent 3px)', zIndex:2 }} />
      {/* Vignette */}
      <div style={{ position:'absolute', inset:0, pointerEvents:'none', background:'radial-gradient(ellipse at center,transparent 42%,rgba(0,0,0,0.55) 100%)', zIndex:2 }} />
      {/* Top HUD */}
      <div style={{ position:'absolute', top:0, left:0, right:0, height:26, background:'rgba(0,0,0,0.65)', display:'flex', alignItems:'center', padding:'0 10px', gap:8, pointerEvents:'none', zIndex:3 }}>
        <span style={{ color:'#22c55e', fontFamily:'monospace', fontSize:10, fontWeight:700 }}>{cameraId}</span>
        <span style={{ color:'rgba(255,255,255,0.7)', fontFamily:'monospace', fontSize:9 }}>{label.toUpperCase()}</span>
        <span style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:5 }}>
          <span style={{ width:7, height:7, borderRadius:'50%', background: recOn ? '#ef4444' : 'rgba(239,68,68,0.28)', display:'inline-block' }} />
          <span style={{ color: recOn ? '#f8fafc' : '#64748b', fontFamily:'monospace', fontSize:9, fontWeight:700 }}>REC</span>
        </span>
      </div>
      {/* Bottom HUD */}
      <div style={{ position:'absolute', bottom:0, left:0, right:0, height:22, background:'rgba(0,0,0,0.65)', display:'flex', alignItems:'center', padding:'0 10px', gap:8, pointerEvents:'none', zIndex:3 }}>
        <span style={{ color:'rgba(255,255,255,0.65)', fontFamily:'monospace', fontSize:9 }}>{time}</span>
        <span style={{ color:'#334155', fontFamily:'monospace', fontSize:9, marginLeft:'auto' }}>AMARAVATI SWM · PLANT SURVEILLANCE</span>
      </div>
      {/* PLANT ACTIVE badge */}
      <div style={{ position:'absolute', top:32, right:8, background:'rgba(34,197,94,0.85)', padding:'2px 8px', borderRadius:3, pointerEvents:'none', zIndex:3 }}>
        <span style={{ color:'#fff', fontFamily:'monospace', fontSize:9, fontWeight:700 }}>⚙ PLANT ACTIVE</span>
      </div>
    </>
  );
}

function PlantCctvYT({ camera, startSecs = 0 }) {
  const src = `https://www.youtube-nocookie.com/embed/${camera.youtubeId}?autoplay=1&mute=1&loop=1&playlist=${camera.youtubeId}&controls=0&modestbranding=1&rel=0&start=${startSecs}&enablejsapi=0`;
  return (
    <div style={{ position:'relative', width:'100%', height:'100%', background:'#000', overflow:'hidden' }}>
      <iframe
        src={src}
        title={camera.label}
        allow="autoplay; encrypted-media"
        allowFullScreen={false}
        style={{ position:'absolute', top:'-10%', left:'-10%', width:'120%', height:'120%', border:'none', pointerEvents:'none' }}
      />
      <CctvHud cameraId={camera.cameraId} label={camera.label} />
    </div>
  );
}

function CctvModal({ camera, onClose }) {
  return (
    <div style={{ position:'fixed', inset:0, zIndex:9999, background:'rgba(0,0,0,0.88)', backdropFilter:'blur(5px)', display:'flex', alignItems:'center', justifyContent:'center' }} onClick={onClose}>
      <div style={{ background:'#0b1120', border:'1px solid rgba(34,197,94,0.25)', borderRadius:12, overflow:'hidden', width:800, maxWidth:'96vw' }} onClick={e=>e.stopPropagation()}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'11px 16px', borderBottom:'1px solid rgba(255,255,255,0.06)', background:'#0b1120' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <Video size={13} color="#22c55e" />
            <span style={{ fontSize:13, fontWeight:800, color:'#f8fafc' }}>{camera.label}</span>
            <span style={{ background:'rgba(239,68,68,0.15)', color:'#ef4444', fontSize:10, fontWeight:800, padding:'1px 7px', borderRadius:3 }}>● LIVE</span>
          </div>
          <button onClick={onClose} style={{ background:'none', border:'none', color:'#475569', cursor:'pointer' }}><X size={16}/></button>
        </div>
        <div style={{ background:'#000', aspectRatio:'16/9', overflow:'hidden', position:'relative' }}>
          <PlantCctvYT camera={camera} />
        </div>
        <div style={{ padding:'8px 16px', borderTop:'1px solid rgba(255,255,255,0.04)', background:'#0b1120', fontSize:10, color:'#334155', display:'flex', justifyContent:'space-between' }}>
          <span>{camera.cameraId} · youtube:{camera.youtubeId}</span>
          <span>{new Date().toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}

function CctvThumb({ camera, onClick }) {
  return (
    <button onClick={onClick} style={{ background:'#0b1120', border:'1px solid rgba(34,197,94,0.12)', borderRadius:7, overflow:'hidden', cursor:'pointer', padding:0, display:'flex', flexDirection:'column', transition:'border-color 0.15s' }}
      onMouseEnter={e=>e.currentTarget.style.borderColor='#22c55e'}
      onMouseLeave={e=>e.currentTarget.style.borderColor='rgba(34,197,94,0.12)'}
    >
      <div style={{ width:'100%', aspectRatio:'16/9', overflow:'hidden', position:'relative' }}>
        <PlantCctvYT camera={camera} startSecs={camera.id * 8} />
      </div>
      <div style={{ padding:'6px 10px', display:'flex', alignItems:'center', gap:6, background:'rgba(15,23,42,0.9)' }}>
        <span style={{ color:'#ef4444', fontSize:7 }}>●</span>
        <span style={{ fontSize:10, color:'#94a3b8', fontWeight:700, textAlign:'left' }}>{camera.label}</span>
        <span style={{ marginLeft:'auto', fontSize:9, color:'#22c55e', fontWeight:700 }}>LIVE</span>
      </div>
    </button>
  );
}

function KpiTile({ label, value, sub, color }) {
  return (
    <div style={{ flex:'1 1 130px', background:'rgba(15,23,42,0.6)', border:`1px solid ${color}22`, borderRadius:8, padding:'12px 16px' }}>
      <div style={{ fontSize:10, color:'#64748b', fontWeight:800, letterSpacing:'0.5px', marginBottom:4 }}>{label}</div>
      <div style={{ fontSize:22, fontWeight:800, color: '#f8fafc' }}>{value}</div>
      {sub && <div style={{ fontSize:10, color:'#475569', marginTop:2 }}>{sub}</div>}
    </div>
  );
}

export default function ProcessingPlants({ isDark = true }) {
  const [activeCam, setActiveCam] = useState(null);
  const [selectedKpi, setSelectedKpi] = useState(null);

  const totalReceived   = PLANTS.reduce((s,p)=>s+p.received,   0);
  const totalThroughput = PLANTS.reduce((s,p)=>s+p.throughput, 0);
  const totalOutput     = PLANTS.reduce((s,p)=>s+p.output,     0);
  const avgUtil         = Math.round(PLANTS.reduce((s,p)=>s+p.utilPct,0)/PLANTS.length);

  useKpiThresholdToasts([
    { id: 'received',   label: 'Waste Received',     value: `${totalReceived} t`, status: totalReceived>=650?'ok':totalReceived>=500?'warn':'critical' },
    { id: 'throughput', label: 'Processing Output',   value: `${totalThroughput} t`, status: (totalThroughput/totalReceived)>=0.92?'ok':(totalThroughput/totalReceived)>=0.80?'warn':'critical' },
    { id: 'util',       label: 'Avg Plant Util.',     value: `${avgUtil}%`,         status: avgUtil<=90?'ok':avgUtil<=96?'warn':'critical' },
  ], 'Processing Plants');

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>

      {/* KPI row */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(170px, 1fr))', gap:12 }}>
        <KpiExpandableCard
          label="WASTE RECEIVED" value={`${totalReceived} t`}
          status={totalReceived>=650?'ok':totalReceived>=500?'warn':'critical'}
          trend={+(totalReceived-640).toFixed(0)} trendSummary="All 4 plants today"
          description="Total waste tonnage received at all processing plants today. Includes Compost Plant, RDF Facility, Inert Waste Facility, and Biogas Plant combined intake."
          insights={`PP-04 (Biogas) at 98% capacity — receiving 118/120 t. PP-02 (RDF) at 92% load. PP-03 (Inert) has 68 t spare capacity available for overflow routing.`}
          aiPrediction={`Incoming tonnage projected to reach ${totalReceived+20} t by end-of-shift based on current intake rate. PP-04 will breach capacity limit — reroute overflow to PP-03.`}
          futurePlans="Short-term: overflow routing protocol to PP-03. Medium-term: PP-04 capacity expansion to 160 t. Long-term: 5th processing facility (Biogas-II) in Zone 6."
          onSelect={setSelectedKpi}
          isDark={isDark}
          chartConfig={{ color:'#a855f7', xLabel:'Day', yLabel:'Tonnage', yUnit:' t', data:[{x:'Mon',y:628},{x:'Tue',y:651},{x:'Wed',y:614},{x:'Thu',y:668},{x:'Fri',y:643},{x:'Sat',y:598},{x:'Today',y:totalReceived}] }}
        />
        <KpiExpandableCard
          label="PROCESSING OUTPUT" value={`${totalThroughput} t`}
          status={totalThroughput/totalReceived>=0.92?'ok':totalThroughput/totalReceived>=0.80?'warn':'critical'}
          trend={+(totalThroughput-totalReceived*0.94).toFixed(0)} trendSummary="Throughput processed today"
          description="Total waste successfully processed (sorted, shredded, composted, or digested) across all plants. Measures operational efficiency vs waste received."
          insights={`Processing efficiency: ${((totalThroughput/totalReceived)*100).toFixed(1)}% (target ≥92%). PP-01 Compost Plant performing at 95% of received. PP-03 Inert facility at 94.6%.`}
          aiPrediction="Processing throughput typically declines by 8% in afternoon due to sorting bay handover gap. Staggered shift change would improve daily throughput by ~12 t."
          futurePlans="Short-term: staggered shift handover at 13:00 instead of simultaneous. Medium-term: conveyor speed optimisation. Long-term: AI-controlled automated sorting line."
          onSelect={setSelectedKpi}
          isDark={isDark}
          chartConfig={{ color:'#38bdf8', xLabel:'Day', yLabel:'Throughput', yUnit:' t', data:[{x:'Mon',y:595},{x:'Tue',y:618},{x:'Wed',y:581},{x:'Thu',y:634},{x:'Fri',y:610},{x:'Sat',y:567},{x:'Today',y:totalThroughput}] }}
        />
        <KpiExpandableCard
          label="PRODUCT OUTPUT" value={`${totalOutput} units`}
          status="ok"
          trend={+(totalOutput-310).toFixed(0)} trendSummary="Compost / RDF / Biogas today"
          description="Total usable product generated today across all plants: compost bags (PP-01), RDF pellets (PP-02), inert recyclate (PP-03), and biogas m³ (PP-04)."
          insights={`Breakdown: Compost 84 bags · RDF Pellets 91 units · Recyclates 99 units · Biogas 72 m³. RDF pellets dispatched to cement kiln co-processing partner today.`}
          aiPrediction="Biogas output will plateau at current feedstock levels. Increasing organic input by 15 t/day would generate additional ~18 m³ biogas for grid injection."
          futurePlans="Short-term: optimise biogas input mix (C:N ratio). Medium-term: RDF quality upgrade for higher calorific value. Long-term: grid-connected biogas monetisation."
          onSelect={setSelectedKpi}
          isDark={isDark}
          chartConfig={{ color:'#a855f7', xLabel:'Day', yLabel:'Output', yUnit:' units', data:[{x:'Mon',y:298},{x:'Tue',y:321},{x:'Wed',y:285},{x:'Thu',y:334},{x:'Fri',y:312},{x:'Sat',y:276},{x:'Today',y:totalOutput}] }}
        />
        <KpiExpandableCard
          label="AVG PLANT UTIL." value={`${avgUtil}%`}
          status={avgUtil<=90?'ok':avgUtil<=96?'warn':'critical'}
          trend={+(avgUtil-83).toFixed(0)} trendSummary="Operational load average"
          description="Average operational utilisation across all 4 processing plants. Above 95% triggers high-load warnings and overflow rerouting. Optimal range: 75–90%."
          insights={`PP-04 at 98% — critical. PP-02 at 92% — high load. PP-01 at 82% — healthy. PP-03 at 62% — has 68 t spare capacity. Average ${avgUtil}% across all plants.`}
          aiPrediction={`If PP-04 remains at 98%, expect mechanical strain-related downtime within 3 days. Recommended immediate load shedding by rerouting 20 t organic to PP-01.`}
          futurePlans="Short-term: load balance PP-04 by routing 20 t to PP-01. Medium-term: PP-04 capacity expansion. Long-term: dynamic load-balancing algorithm."
          onSelect={setSelectedKpi}
          isDark={isDark}
          chartConfig={{ color:'#38bdf8', xLabel:'Day', yLabel:'Util %', yUnit:'%', data:[{x:'Mon',y:80},{x:'Tue',y:85},{x:'Wed',y:78},{x:'Thu',y:88},{x:'Fri',y:83},{x:'Sat',y:75},{x:'Today',y:avgUtil}] }}
        />
      </div>


      {/* Plant performance table */}
      <div style={{ background: isDark ? 'rgba(15,23,42,0.5)' : '#ffffff', border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}`, borderRadius:10, overflow:'hidden' }}>
        <div style={{ padding:'9px 14px', borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0'}`, background: isDark ? 'rgba(15,23,42,0.7)' : '#f8fafc', fontSize:11, fontWeight:800, color: isDark ? '#94a3b8' : '#334155' }}>
          PROCESSING PLANT STATUS
        </div>
        <div style={{ overflowX:'auto' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:11 }}>
            <thead>
              <tr>{['Plant ID','Name','Zone','Capacity','Received','Throughput','Output','Util%','Status'].map(h=>(
                <th key={h} style={{ padding:'7px 12px', textAlign:'left', color: isDark ? '#475569' : '#334155', fontWeight:800, fontSize:10, borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}`, whiteSpace:'nowrap' }}>{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {PLANTS.map(p=>{
                const cfg = STATUS_CFG[p.status];
                return (
                  <tr key={p.id} style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.03)' : '#f0f4f8'}` }}>
                    <td style={{ padding:'8px 12px', color: isDark ? '#f8fafc' : '#0f172a', fontFamily:'monospace', fontWeight:700 }}>{p.id}</td>
                    <td style={{ padding:'8px 12px', color: isDark ? '#f8fafc' : '#0f172a', fontWeight:700 }}>{p.name}</td>
                    <td style={{ padding:'8px 12px', color: isDark ? '#94a3b8' : '#1e293b', fontSize:10 }}>{p.zone}</td>
                    <td style={{ padding:'8px 12px', color: isDark ? '#64748b' : '#334155' }}>{p.capacity} t</td>
                    <td style={{ padding:'8px 12px', color:'#f97316', fontWeight:700 }}>{p.received} t</td>
                    <td style={{ padding:'8px 12px', color:'#38bdf8', fontWeight:700 }}>{p.throughput} t</td>
                    <td style={{ padding:'8px 12px', color:'#22c55e', fontWeight:700 }}>{p.output} — {p.outputType}</td>
                    <td style={{ padding:'8px 12px' }}>
                      <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                        <div style={{ width:50, height:5, background: isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0', borderRadius:3, overflow:'hidden' }}>
                          <div style={{ width:`${p.utilPct}%`, height:'100%', background: p.utilPct>90?'#f97316':p.utilPct>75?'#f59e0b':'#22c55e', borderRadius:3 }} />
                        </div>
                        <span style={{ color: isDark ? '#94a3b8' : '#1e293b', fontSize:10 }}>{p.utilPct}%</span>
                      </div>
                    </td>
                    <td style={{ padding:'8px 12px' }}>
                      <span style={{ fontSize:9, background:`${cfg.color}18`, color:cfg.color, borderRadius:3, padding:'2px 7px', fontWeight:800 }}>{cfg.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* CCTV surveillance grid */}
      <div>
        <div style={{ fontSize:11, fontWeight:800, color: isDark ? '#475569' : '#334155', letterSpacing:'0.6px', marginBottom:10, display:'flex', alignItems:'center', gap:8 }}>
          <Video size={12} color="#22c55e" />
          PLANT CCTV SURVEILLANCE — CLICK TO EXPAND
          <span style={{ fontWeight:400, color: isDark ? '#1e3a5f' : '#64748b', fontStyle:'italic', fontSize:10 }}>· simulated feeds active</span>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px, 1fr))', gap:10 }}>
          {CCTV_CAMERAS.map(cam=>(
            <CctvThumb key={cam.id} camera={cam} onClick={()=>setActiveCam(cam)} />
          ))}
        </div>
      </div>

      {activeCam && <CctvModal camera={activeCam} onClose={()=>setActiveCam(null)} />}
      {selectedKpi && <KpiSlideOver kpi={selectedKpi} onClose={() => setSelectedKpi(null)} title="PLANT KPI" isDark={isDark} />}
      <style>{`@keyframes cctvPulse{0%,100%{opacity:1}50%{opacity:0.3}}`}</style>
    </div>
  );
}

function KpiSlideOver({ kpi, onClose, title, isDark = true }) {
  const panelBg     = isDark ? 'rgba(10,16,32,0.98)' : '#ffffff';
  const panelBorder = isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0';
  const secBg       = isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc';
  const secBorder   = isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0';
  const labelClr    = isDark ? '#475569' : '#64748b';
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
          <button onClick={onClose} style={{ background:'none', border:'none', color:labelClr, fontSize:22, cursor:'pointer', lineHeight:1, padding:0 }}>×</button>
        </div>
        <div style={{ background:secBg, borderRadius:8, padding:'16px' }}>
          <div style={{ fontSize:9, color:labelClr, fontWeight:800, letterSpacing:'0.6px', marginBottom:6 }}>DESCRIPTION</div>
          <div style={{ fontSize:12, color:bodyClr, lineHeight:1.7 }}>{kpi.description}</div>
        </div>
        <div style={{ background:secBg, borderRadius:8, padding:'16px' }}>
          <div style={{ fontSize:9, color:labelClr, fontWeight:800, letterSpacing:'0.6px', marginBottom:10 }}>7-DAY TREND</div>
          {kpi.chartConfig?.data && (() => {
            const d=kpi.chartConfig.data, vals=d.map(p=>p.y), minV=Math.min(...vals)*0.92, maxV=Math.max(...vals)*1.08||1;
            const W=340,H=110,pl=36,pr=10,pt=10,pb=28,iW=W-pl-pr,iH=H-pt-pb;
            const xs=d.map((_,i)=>pl+(i/(d.length-1))*iW);
            const ys=d.map(p=>pt+iH-((p.y-minV)/(maxV-minV||1))*iH);
            const path=xs.map((x,i)=>`${i===0?'M':'L'}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
            const area=`${path} L${xs[xs.length-1].toFixed(1)},${(pt+iH).toFixed(1)} L${xs[0].toFixed(1)},${(pt+iH).toFixed(1)} Z`;
            const ticks=[0,0.5,1].map(t=>({ v:(minV+t*(maxV-minV)).toFixed(0), y:pt+iH-t*iH }));
            return (
              <svg width={W} height={H} style={{ overflow:'visible', maxWidth:'100%' }}>
                <defs><linearGradient id="pp-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#94a3b8" stopOpacity="0.25"/><stop offset="100%" stopColor="#94a3b8" stopOpacity="0"/></linearGradient></defs>
                {ticks.map((t,i)=><g key={i}><line x1={pl} y1={t.y} x2={pl+iW} y2={t.y} stroke={gridLine} strokeWidth="1"/><text x={pl-5} y={t.y+4} fill={mutedClr} fontSize="9" fontWeight="700" textAnchor="end">{t.v}{kpi.chartConfig.yUnit}</text></g>)}
                {d.map((p,i)=><text key={i} x={xs[i]} y={H-6} fill={mutedClr} fontSize="9" fontWeight="700" textAnchor="middle">{p.x}</text>)}
                <text x={pl-28} y={pt+iH/2} fill={bodyClr} fontSize="9" fontWeight="700" textAnchor="middle" transform={`rotate(-90,${pl-28},${pt+iH/2})`}>{kpi.chartConfig.yLabel}</text>
                <path d={area} fill="url(#pp-area)"/>
                <path d={path} fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinejoin="round"/>
                {d.map((p,i)=><circle key={i} cx={xs[i]} cy={ys[i]} r={i===d.length-1?4:2.5} fill={i===d.length-1?lastDot:'#94a3b8'}/>)}
              </svg>
            );
          })()}
          {kpi.chartConfig?.xLabel && <div style={{ textAlign:'center', fontSize:9, color:mutedClr, fontWeight:700, letterSpacing:'0.5px', textTransform:'uppercase', marginTop:4 }}>{kpi.chartConfig.xLabel} →</div>}
          <div style={{ fontSize:11, color:mutedClr, marginTop:8 }}>{kpi.trendSummary}</div>
        </div>
        <div style={{ background:secBg, borderRadius:8, padding:'16px' }}>
          <div style={{ fontSize:9, color:labelClr, fontWeight:800, letterSpacing:'0.6px', marginBottom:6 }}>OPERATIONAL INSIGHTS</div>
          <div style={{ fontSize:12, color:bodyClr, lineHeight:1.7 }}>{kpi.insights}</div>
        </div>
        <div style={{ background:secBg, borderRadius:8, padding:'16px' }}>
          <div style={{ fontSize:9, color:labelClr, fontWeight:800, letterSpacing:'0.6px', marginBottom:6 }}>AI FORECAST & ROADMAP</div>
          <div style={{ fontSize:12, color:bodyClr, lineHeight:1.7, marginBottom:10 }}>{kpi.aiPrediction}</div>
          <div style={{ borderTop:`1px solid ${secBorder}`, paddingTop:10, fontSize:12, color:mutedClr, lineHeight:1.7 }}>{kpi.futurePlans}</div>
        </div>
      </div>
    </div>
  );
}
