import React, { useEffect, useRef, useState } from 'react';

const W = 820, H = 500;

const ROADS = [
  { x1:0.04,y1:0.12, x2:0.96,y2:0.12, w:2.5, dash:false },
  { x1:0.04,y1:0.28, x2:0.96,y2:0.28, w:2,   dash:false },
  { x1:0.04,y1:0.44, x2:0.96,y2:0.44, w:2,   dash:false },
  { x1:0.04,y1:0.60, x2:0.96,y2:0.60, w:1.5, dash:false },
  { x1:0.04,y1:0.76, x2:0.80,y2:0.76, w:1.5, dash:false },
  { x1:0.10,y1:0.05, x2:0.10,y2:0.82, w:2.5, dash:false },
  { x1:0.28,y1:0.05, x2:0.28,y2:0.82, w:2,   dash:false },
  { x1:0.46,y1:0.05, x2:0.46,y2:0.82, w:2,   dash:false },
  { x1:0.64,y1:0.05, x2:0.64,y2:0.82, w:2,   dash:false },
  { x1:0.82,y1:0.05, x2:0.82,y2:0.82, w:1.5, dash:false },
  { x1:0.10,y1:0.20, x2:0.28,y2:0.28, w:1, dash:true },
  { x1:0.28,y1:0.20, x2:0.46,y2:0.28, w:1, dash:true },
  { x1:0.46,y1:0.36, x2:0.64,y2:0.44, w:1, dash:true },
  { x1:0.64,y1:0.20, x2:0.82,y2:0.28, w:1, dash:true },
  { x1:0.10,y1:0.52, x2:0.28,y2:0.60, w:1, dash:true },
  { x1:0.28,y1:0.52, x2:0.46,y2:0.60, w:1, dash:true },
  { x1:0.46,y1:0.52, x2:0.64,y2:0.60, w:1, dash:true },
  { x1:0.64,y1:0.52, x2:0.82,y2:0.60, w:1, dash:true },
  { x1:0.10,y1:0.68, x2:0.28,y2:0.76, w:1, dash:true },
  { x1:0.46,y1:0.68, x2:0.64,y2:0.76, w:1, dash:true },
];

const RIVER_PATH = 'M 0,490 C 80,470 160,475 250,465 C 340,455 380,460 450,450 C 520,440 580,448 650,442 C 720,436 780,440 820,435 L 820,500 Z';

const LANDMARKS = [
  { label: 'SECRETARIAT', x: 0.28, y: 0.22, type: 'govt' },
  { label: 'HIGH COURT', x: 0.46, y: 0.22, type: 'govt' },
  { label: 'ASSEMBLY', x: 0.64, y: 0.22, type: 'govt' },
  { label: 'CBD ZONE', x: 0.46, y: 0.36, type: 'commercial' },
  { label: 'CIVIC HUB', x: 0.10, y: 0.36, type: 'civic' },
  { label: 'MEDICAL CITY', x: 0.82, y: 0.36, type: 'medical' },
  { label: 'UNIVERSITY', x: 0.82, y: 0.52, type: 'edu' },
  { label: 'TOWN CENTRE', x: 0.28, y: 0.52, type: 'commercial' },
  { label: 'TRANSFER STN A', x: 0.10, y: 0.68, type: 'swm' },
  { label: 'TRANSFER STN B', x: 0.64, y: 0.52, type: 'swm' },
  { label: 'COMPOST PLANT', x: 0.82, y: 0.68, type: 'swm' },
];

const BASE_ROUTES = [
  { id: 'RT-42', label: 'RT-42 Seed Capital-CBD',   baseCompletion: 62,   status: 'critical',
    path: [{x:0.10,y:0.44},{x:0.28,y:0.44},{x:0.28,y:0.28},{x:0.46,y:0.28},{x:0.46,y:0.44}] },
  { id: 'RT-07', label: 'RT-07 Capital Blvd North', baseCompletion: 94,   status: 'good',
    path: [{x:0.10,y:0.12},{x:0.28,y:0.12},{x:0.46,y:0.12},{x:0.64,y:0.12}] },
  { id: 'RT-11', label: 'RT-11 Justice City Loop',  baseCompletion: 91,   status: 'good',
    path: [{x:0.64,y:0.12},{x:0.82,y:0.12},{x:0.82,y:0.28},{x:0.64,y:0.28}] },
  { id: 'RT-18', label: 'RT-18 Civic Hub Circuit',  baseCompletion: 88,   status: 'good',
    path: [{x:0.10,y:0.28},{x:0.10,y:0.44},{x:0.28,y:0.60},{x:0.46,y:0.60}] },
  { id: 'RT-23', label: 'RT-23 Secretariat Zone',   baseCompletion: 80.3, status: 'warning',
    path: [{x:0.46,y:0.44},{x:0.64,y:0.44},{x:0.64,y:0.60},{x:0.82,y:0.60}] },
  { id: 'RT-31', label: 'RT-31 Legislative Quad',   baseCompletion: 96,   status: 'good',
    path: [{x:0.64,y:0.12},{x:0.64,y:0.28},{x:0.64,y:0.44},{x:0.82,y:0.44}] },
  { id: 'RT-35', label: 'RT-35 Riverside Sector',   baseCompletion: 87,   status: 'good',
    path: [{x:0.28,y:0.60},{x:0.28,y:0.76},{x:0.46,y:0.76},{x:0.64,y:0.76}] },
  { id: 'RT-39', label: 'RT-39 Eastern Medical Zn', baseCompletion: 93,   status: 'good',
    path: [{x:0.82,y:0.44},{x:0.82,y:0.60},{x:0.82,y:0.76}] },
];

const TRUCK_DEFS = [
  { id: 14, routeId: 'RT-42', t: 0.45, status: 'critical' },
  { id: 15, routeId: 'RT-42', t: 0.72, status: 'critical' },
  { id: 3,  routeId: 'RT-07', t: 0.30, status: 'good' },
  { id: 4,  routeId: 'RT-07', t: 0.75, status: 'good' },
  { id: 7,  routeId: 'RT-11', t: 0.40, status: 'good' },
  { id: 8,  routeId: 'RT-11', t: 0.80, status: 'good' },
  { id: 1,  routeId: 'RT-18', t: 0.25, status: 'good' },
  { id: 2,  routeId: 'RT-18', t: 0.65, status: 'good' },
  { id: 12, routeId: 'RT-23', t: 0.50, status: 'warning' },
  { id: 13, routeId: 'RT-23', t: 0.85, status: 'warning' },
  { id: 9,  routeId: 'RT-31', t: 0.35, status: 'good' },
  { id: 10, routeId: 'RT-31', t: 0.70, status: 'good' },
  { id: 5,  routeId: 'RT-35', t: 0.20, status: 'good' },
  { id: 6,  routeId: 'RT-35', t: 0.60, status: 'good' },
  { id: 16, routeId: 'RT-39', t: 0.55, status: 'good' },
];

const INTERVENTION_STEPS = [
  { time: '14:08', done: true,  label: 'Bottleneck detected on RT-42 via GPS deviation' },
  { time: '14:11', done: true,  label: 'AI rerouting algorithm triggered' },
  { time: '14:15', done: false, label: 'Relief Vehicle #21 dispatched via Civic Hub Blvd' },
  { time: '14:22', done: false, label: 'RT-42 trucks rerouted — new ETA computed' },
  { time: '14:35', done: false, label: 'Predicted recovery: completion >= 85%' },
];

function interpolatePath(path, t) {
  if (!path || path.length < 2) return { x: (path?.[0]?.x ?? 0.5) * W, y: (path?.[0]?.y ?? 0.5) * H };
  const segs = path.length - 1;
  const seg = Math.min(Math.floor(t * segs), segs - 1);
  const local = (t * segs) - seg;
  const a = path[seg], b = path[seg + 1];
  return { x: (a.x + (b.x - a.x) * local) * W, y: (a.y + (b.y - a.y) * local) * H };
}

function pathToD(path) {
  return path.map((p, i) => (i === 0 ? 'M' : 'L') + (p.x * W).toFixed(1) + ',' + (p.y * H).toFixed(1)).join(' ');
}

function statusColor(s) {
  return s === 'critical' ? '#ef4444' : s === 'warning' ? '#f59e0b' : '#22c55e';
}

function fluctuate(base, range) {
  return Math.max(0, Math.min(100, base + (Math.random() - 0.5) * (range || 1.2)));
}

export default function LiveRouteMap() {
  const [routes, setRoutes]         = useState(BASE_ROUTES);
  const [truckPos, setTruckPos]     = useState(TRUCK_DEFS.map(t => ({ ...t, pos: { x: 0, y: 0 } })));
  const [pulse, setPulse]           = useState(0);
  const [ring, setRing]             = useState(0);
  const [liveTime, setLiveTime]     = useState('');
  const [avgCompletion, setAvgCompletion] = useState(82.5);
  const [activeVehicles, setActiveVehicles] = useState(16);
  const [showPrediction, setShowPrediction] = useState(true);
  const truckT  = useRef(TRUCK_DEFS.map(t => t.t));
  const lastTs  = useRef(null);

  useEffect(() => {
    const tick = () => setLiveTime(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let raf;
    let start;
    const step = (ts) => {
      if (!start) start = ts;
      const t = ((ts - start) % 1200) / 1200;
      setPulse(t);
      setRing(t);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    let raf;
    const step = (ts) => {
      if (!lastTs.current) lastTs.current = ts;
      const dt = Math.min((ts - lastTs.current) / 1000, 0.05);
      lastTs.current = ts;
      truckT.current = truckT.current.map((t, i) => {
        const def = TRUCK_DEFS[i];
        const speed = def.status === 'critical' ? 0.012 : def.status === 'warning' ? 0.025 : 0.038;
        return (t + dt * speed) % 1;
      });
      setTruckPos(TRUCK_DEFS.map((def, i) => {
        const route = BASE_ROUTES.find(r => r.id === def.routeId);
        return { ...def, pos: interpolatePath(route.path, truckT.current[i]) };
      }));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setRoutes(prev => prev.map(r => ({
        ...r,
        completion: fluctuate(r.baseCompletion, r.status === 'critical' ? 3 : 1.5),
      })));
      setAvgCompletion(prev => fluctuate(prev, 0.8));
      setActiveVehicles(prev => Math.min(24, Math.max(14, prev + (Math.random() > 0.7 ? (Math.random() > 0.5 ? 1 : -1) : 0))));
    }, 3000);
    return () => clearInterval(id);
  }, []);

  const ringR  = 8 + ring * 22;
  const ringOp = (1 - ring) * 0.7;
  const rt42   = routes.find(r => r.id === 'RT-42');
  const rt23   = routes.find(r => r.id === 'RT-23');

  return (
    <section style={{ background:'rgba(4,8,20,0.97)', border:'1px solid rgba(56,189,248,0.18)', borderRadius:'16px', overflow:'hidden', boxShadow:'0 12px 60px rgba(0,0,0,0.7)' }}>

      {/* ── HEADER ── */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 20px', background:'linear-gradient(90deg,rgba(56,189,248,0.07),rgba(4,8,20,0.5))', borderBottom:'1px solid rgba(56,189,248,0.12)', flexWrap:'wrap', gap:'8px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
          <span style={{ width:'8px',height:'8px',borderRadius:'50%',background:'#22c55e',boxShadow:'0 0 10px #22c55e',display:'inline-block',animation:'telemetryPulse 1.4s infinite' }} />
          <span style={{ fontSize:'13px',fontWeight:'800',color:'#38bdf8',letterSpacing:'1.5px',textTransform:'uppercase' }}>Live Route Efficiency Digital Twin — Amaravati Capital Region</span>
          <span style={{ fontSize:'10px',color:'#475569',fontWeight:'600',fontFamily:'monospace' }}>{liveTime} IST</span>
        </div>
        <div style={{ display:'flex', gap:'14px', alignItems:'center' }}>
          {[['#22c55e','≥90% On Track'],['#f59e0b','Warning ≤82%'],['#ef4444','Critical Bottleneck']].map(([c,l]) => (
            <div key={l} style={{ display:'flex',alignItems:'center',gap:'5px' }}>
              <div style={{ width:'12px',height:'3px',background:c,borderRadius:'2px' }} />
              <span style={{ fontSize:'9px',color:'#64748b',fontWeight:'700' }}>{l}</span>
            </div>
          ))}
              <div style={{ fontSize:'9px',color:'#ef4444',fontWeight:'800',background:'rgba(239,68,68,0.1)',border:'1px solid rgba(239,68,68,0.3)',padding:'3px 8px',borderRadius:'4px' }}>RT-42 BOTTLENECK ACTIVE</div>
        </div>
      </div>

      {/* ── BODY ── */}
      <div style={{ display:'flex' }}>

        {/* ═══ SVG MAP ═══ */}
        <div style={{ flex:1, position:'relative', overflow:'hidden', minWidth:0 }}>
          <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display:'block' }}>
            <defs>
              <pattern id="amrgrid" width="32" height="32" patternUnits="userSpaceOnUse">
                <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(56,189,248,0.05)" strokeWidth="0.5"/>
              </pattern>
              <radialGradient id="critHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%"   stopColor="#ef4444" stopOpacity={0.08 + pulse * 0.18} />
                <stop offset="70%"  stopColor="#ef4444" stopOpacity={0.02 + pulse * 0.04} />
                <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="warnHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%"   stopColor="#f59e0b" stopOpacity={0.05 + pulse * 0.12} />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="riverGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor="#0ea5e9" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#0369a1" stopOpacity="0.08" />
              </linearGradient>
              <linearGradient id="linkGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%"   stopColor="#38bdf8" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#ef4444" stopOpacity="0.6" />
              </linearGradient>
              <filter id="fglow">
                <feGaussianBlur stdDeviation="2.5" result="blur"/>
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
              <filter id="fglow2">
                <feGaussianBlur stdDeviation="5" result="blur"/>
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>

            {/* Grid */}
            <rect width={W} height={H} fill="url(#amrgrid)" />

            {/* Krishna River */}
            <path d="M 0,490 C 80,470 160,475 250,465 C 340,455 380,460 450,450 C 520,440 580,448 650,442 C 720,436 780,440 820,435 L 820,500 Z" fill="url(#riverGrad)" />
            <text x={W*0.46} y={H-10} textAnchor="middle" fontSize="8" fontWeight="700" fill="rgba(14,165,233,0.55)" fontFamily="'Inter',monospace" letterSpacing="1.5">KRISHNA RIVER — SOUTHERN BOUNDARY</text>

            {/* City blocks */}
            {[[0.10,0.12,0.18,0.14],[0.28,0.12,0.18,0.14],[0.46,0.12,0.18,0.14],[0.64,0.12,0.18,0.14],
              [0.10,0.28,0.18,0.14],[0.28,0.28,0.18,0.14],[0.64,0.28,0.18,0.14],[0.82,0.28,0.18,0.14],
              [0.10,0.44,0.18,0.14],[0.64,0.44,0.18,0.14],[0.82,0.44,0.18,0.14],
              [0.10,0.60,0.18,0.14],[0.28,0.60,0.18,0.14],[0.46,0.60,0.18,0.14],[0.82,0.60,0.18,0.14],
            ].map(([fx,fy,fw,fh],i) => (
              <rect key={i} x={fx*W+2} y={fy*H+2} width={fw*W-4} height={fh*H-4}
                fill="rgba(56,189,248,0.018)" stroke="rgba(56,189,248,0.06)" strokeWidth="0.6" rx="3"/>
            ))}

            {/* Govt building tint */}
            {[[0.28,0.12],[0.46,0.12],[0.64,0.12]].map(([fx,fy],i) => (
              <rect key={`gb${i}`} x={fx*W+8} y={fy*H+8} width={0.18*W-16} height={0.14*H-16}
                fill="rgba(168,85,247,0.05)" stroke="rgba(168,85,247,0.12)" strokeWidth="0.8" rx="2"/>
            ))}

            {/* Roads */}
            {ROADS.map((r,i) => (
              <line key={i} x1={r.x1*W} y1={r.y1*H} x2={r.x2*W} y2={r.y2*H}
                stroke={r.dash ? 'rgba(71,85,105,0.25)' : 'rgba(100,116,139,0.38)'}
                strokeWidth={r.w||1.5} strokeDasharray={r.dash ? '5 6' : 'none'} />
            ))}
            {/* Road centre dashes */}
            {ROADS.filter(r=>!r.dash&&r.w>=2).map((r,i) => (
              <line key={`c${i}`} x1={r.x1*W} y1={r.y1*H} x2={r.x2*W} y2={r.y2*H}
                stroke="rgba(100,116,139,0.12)" strokeWidth="0.6" strokeDasharray="10 10"/>
            ))}

            {/* Road labels */}
            {[
              { r:ROADS[0], t:'CAPITAL BLVD (E)',   vert:false, off:-5 },
              { r:ROADS[1], t:'JUSTICE CITY AVE',   vert:false, off:-5 },
              { r:ROADS[2], t:'SEED CAPITAL RD',    vert:false, off:-5 },
              { r:ROADS[5], t:'NH-16',              vert:true,  off:10 },
              { r:ROADS[6], t:'CENTRAL SPINE',      vert:true,  off:10 },
              { r:ROADS[7], t:'HIGH COURT RD',      vert:true,  off:10 },
            ].map((item,i) => {
              const mx = ((item.r.x1+item.r.x2)/2)*W, my = ((item.r.y1+item.r.y2)/2)*H;
              return <text key={i} x={mx} y={my+(item.off||0)} textAnchor="middle" dominantBaseline="middle"
                fontSize="7" fontWeight="600" fill="rgba(56,189,248,0.38)" fontFamily="'Inter',monospace" letterSpacing="0.8"
                transform={item.vert ? `rotate(-90,${mx},${my+(item.off||0)})` : undefined}>{item.t}</text>;
            })}

            {/* RT-42 critical halo */}
            <ellipse cx={0.28*W} cy={0.42*H} rx={95} ry={70} fill="url(#critHalo)" />
            <ellipse cx={0.28*W} cy={0.42*H} rx={95} ry={70} fill="none"
              stroke={`rgba(239,68,68,${0.3+pulse*0.5})`} strokeWidth={1+pulse} strokeDasharray="8 4"/>

            {/* RT-23 warning halo */}
            <ellipse cx={0.64*W} cy={0.52*H} rx={70} ry={60} fill="url(#warnHalo)"/>

            {/* Route paths */}
            {routes.map(route => {
              const col = statusColor(route.status);
              return (
                <g key={route.id}>
                  <path d={pathToD(route.path)} fill="none" stroke={col} strokeWidth="8" strokeOpacity="0.08"
                    strokeLinecap="round" strokeLinejoin="round"/>
                  <path d={pathToD(route.path)} fill="none"
                    stroke={col} strokeWidth={route.status==='critical' ? 2 : 2.5}
                    strokeLinecap="round" strokeLinejoin="round"
                    strokeDasharray={route.status!=='good' ? (pulse>0.5 ? '10 5' : '6 8') : 'none'}
                    strokeOpacity={route.status==='critical' ? (0.4+pulse*0.5) : 0.85}
                    filter="url(#fglow)"/>
                </g>
              );
            })}

            {/* Logic connector: Route Completion KPI → RT-42 */}
            <line x1={0} y1={0.28*H} x2={0.28*W} y2={0.38*H}
              stroke="url(#linkGrad)" strokeWidth="1.5" strokeDasharray="6 4"
              strokeOpacity={0.4+pulse*0.3}/>
            <text x={8} y={0.28*H-8} fontSize="7.5" fontWeight="700" fill="#38bdf8" fontFamily="monospace" opacity="0.7">← ROUTE COMPLETION KPI</text>

            {/* Landmark labels */}
            {LANDMARKS.map((lm,i) => {
              const col = lm.type==='swm' ? '#22c55e' : lm.type==='govt' ? '#a78bfa' : lm.type==='medical' ? '#f43f5e' : '#38bdf8';
              return (
                <g key={i}>
                  <rect x={lm.x*W-28} y={lm.y*H-8} width={56} height={14} rx="2"
                    fill="rgba(4,8,20,0.7)" stroke={`${col}30`} strokeWidth="0.6"/>
                  <text x={lm.x*W} y={lm.y*H+2} textAnchor="middle" dominantBaseline="middle"
                    fontSize="6.5" fontWeight="700" fill={`${col}88`} fontFamily="'Inter',monospace" letterSpacing="0.4">
                    {lm.label}
                  </text>
                </g>
              );
            })}

            {/* Wireframe Trucks with pulse rings */}
            {truckPos.map(truck => {
              const col = statusColor(truck.status);
              const isCrit = truck.status==='critical';
              const isWarn = truck.status==='warning';
              const {x,y} = truck.pos;
              return (
                <g key={truck.id} transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}>
                  {(isCrit||isWarn) && <circle r={ringR} fill="none" stroke={col} strokeWidth={isCrit?1.5:1} strokeOpacity={ringOp}/>}
                  {isCrit && <circle r={8+((ring+0.5)%1)*22} fill="none" stroke={col} strokeWidth="1" strokeOpacity={Math.max(0,(1-((ring+0.5)%1))*0.5)}/>}
                  <circle r="10" fill={col} fillOpacity={isCrit?0.1:0.05} stroke={col} strokeWidth="0.5" strokeOpacity="0.4"/>
                  {/* Wireframe body */}
                  <rect x="-7" y="-4" width="14" height="7" rx="1.5" fill="none" stroke={col} strokeWidth={isCrit?1.5:1.2}/>
                  <rect x="4" y="-4" width="5" height="7" rx="1" fill={col} fillOpacity="0.25" stroke={col} strokeWidth="0.8"/>
                  <line x1="-5" y1="4" x2="7" y2="4" stroke={col} strokeWidth="0.8" strokeOpacity="0.6"/>
                  <circle cx="-3" cy="5.5" r="2.2" fill="none" stroke={col} strokeWidth="1"/>
                  <circle cx="5"  cy="5.5" r="2.2" fill="none" stroke={col} strokeWidth="1"/>
                  <text x="0" y="-9" textAnchor="middle" fontSize="6.5" fontWeight="800" fill={col} fontFamily="monospace">{truck.id}</text>
                  {isCrit && <circle cx="0" cy="0" r="3" fill={col} fillOpacity={0.5+pulse*0.5}/>}
                </g>
              );
            })}

            {/* RT-42 callout */}
            <line x1={0.28*W} y1={0.35*H} x2={0.16*W} y2={0.22*H}
              stroke="#ef4444" strokeWidth="1.2" strokeDasharray="5 3" strokeOpacity="0.8"/>
            <polygon points={`${0.28*W},${0.35*H} ${0.28*W-5},${0.33*H} ${0.28*W+5},${0.33*H}`}
              fill="#ef4444" fillOpacity="0.8"/>
            <g>
              <rect x={0.03*W} y={0.13*H} width={130} height={48} rx="5"
                fill="rgba(8,4,16,0.93)" stroke="rgba(239,68,68,0.6)" strokeWidth="1" filter="url(#fglow2)"/>
              <text x={0.03*W+8} y={0.13*H+14} fontSize="7.5" fontWeight="800" fill="#ef4444" fontFamily="'Inter',monospace">RT-42 BOTTLENECK</text>
              <text x={0.03*W+8} y={0.13*H+26} fontSize="7"   fill="#fca5a5" fontFamily="monospace">Delay: 45 min</text>
              <text x={0.03*W+8} y={0.13*H+37} fontSize="6.5" fill="#94a3b8" fontFamily="monospace">Construction: Seed Capital Rd</text>
              <text x={0.03*W+8} y={0.13*H+47} fontSize="6.5" fill="#64748b" fontFamily="monospace">Trucks 14 &amp; 15 affected</text>
            </g>

            {/* RT-23 callout */}
            <g>
              <rect x={0.64*W+5} y={0.32*H} width={120} height={42} rx="5"
                fill="rgba(8,4,16,0.93)" stroke="rgba(245,158,11,0.5)" strokeWidth="1"/>
              <text x={0.64*W+13} y={0.32*H+14} fontSize="7.5" fontWeight="800" fill="#f59e0b" fontFamily="'Inter',monospace">RT-23 WARNING</text>
              <text x={0.64*W+13} y={0.32*H+26} fontSize="7"   fill="#fcd34d" fontFamily="monospace">{parseFloat(rt23?.completion ?? rt23?.baseCompletion ?? 80.3).toFixed(1)}% complete</text>
              <text x={0.64*W+13} y={0.32*H+36} fontSize="6.5" fill="#94a3b8" fontFamily="monospace">Threshold: 80%</text>
            </g>
          </svg>
        </div>

        {/* ═══ SIDE PANEL ═══ */}
        <div style={{ width:'224px', flexShrink:0, background:'rgba(3,6,18,0.92)', borderLeft:'1px solid rgba(56,189,248,0.1)', display:'flex', flexDirection:'column', overflowY:'auto', maxHeight:`${H}px` }}>

          {/* Live fleet summary */}
          <div style={{ padding:'12px 14px', borderBottom:'1px solid rgba(56,189,248,0.08)' }}>
            <div style={{ fontSize:'8.5px',fontWeight:'800',color:'#38bdf8',letterSpacing:'1.2px',textTransform:'uppercase',marginBottom:'8px' }}>Live Fleet Status</div>
            {[
              ['Active Vehicles',  `${activeVehicles} / 24`,       '#38bdf8'],
              ['Routes On Track',  `${routes.filter(r=>r.status==='good').length} / ${routes.length}`, '#22c55e'],
              ['Critical Routes',  '1  (RT-42)',                    '#ef4444'],
              ['Warning Routes',   '1  (RT-23)',                    '#f59e0b'],
              ['Avg Completion',   `${avgCompletion.toFixed(1)}%`,  '#a78bfa'],
              ['RT-42 Delay',      '45 min',                        '#ef4444'],
              ['Waste Collected',  `${(avgCompletion*1.94).toFixed(0)} T`, '#22c55e'],
            ].map(([label,val,col]) => (
              <div key={label} style={{ display:'flex',justifyContent:'space-between',alignItems:'center',padding:'4px 0',borderBottom:'1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ fontSize:'9.5px',color:'#64748b',fontWeight:'600' }}>{label}</span>
                <span style={{ fontSize:'10.5px',fontWeight:'800',color:col,fontFamily:'monospace' }}>{val}</span>
              </div>
            ))}
          </div>

          {/* Route completion bars */}
          <div style={{ padding:'10px 14px', borderBottom:'1px solid rgba(56,189,248,0.08)' }}>
            <div style={{ fontSize:'8.5px',fontWeight:'800',color:'#38bdf8',letterSpacing:'1.2px',textTransform:'uppercase',marginBottom:'6px' }}>Route Completion · Live</div>
            {routes.map(r => {
              const val = r.completion ?? r.baseCompletion;
              const col = statusColor(r.status);
              return (
                <div key={r.id} style={{ display:'flex',alignItems:'center',gap:'5px',marginBottom:'4px' }}>
                  <span style={{ fontSize:'9px',fontWeight:'800',color:col,minWidth:'36px',fontFamily:'monospace' }}>{r.id}</span>
                  <div style={{ flex:1,height:'4px',background:'rgba(255,255,255,0.06)',borderRadius:'2px',overflow:'hidden' }}>
                    <div style={{ width:`${Math.min(100,parseFloat(val))}%`,height:'100%',background:col,borderRadius:'2px',transition:'width 1s ease',boxShadow:`0 0 4px ${col}` }}/>
                  </div>
                  <span style={{ fontSize:'9px',color:col,fontWeight:'800',minWidth:'34px',textAlign:'right',fontFamily:'monospace' }}>{parseFloat(val).toFixed(1)}%</span>
                </div>
              );
            })}
          </div>

          {/* Predictive Analysis */}
          <div style={{ padding:'10px 14px' }}>
            <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'8px' }}>
              <div style={{ fontSize:'8.5px',fontWeight:'800',color:'#ef4444',letterSpacing:'1px',textTransform:'uppercase' }}>Predictive Analysis</div>
              <button onClick={() => setShowPrediction(p=>!p)}
                style={{ fontSize:'8px',color:'#475569',background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'3px',cursor:'pointer',padding:'2px 6px' }}>
                {showPrediction ? '▲' : '▼'}
              </button>
            </div>
            {showPrediction && (<>
              <div style={{ fontSize:'9.5px',fontWeight:'800',color:'#fca5a5',marginBottom:'4px',fontFamily:'monospace' }}>RT-ROUTE-42 (BOTTLENECK)</div>
              <div style={{ fontSize:'8.5px',color:'#94a3b8',lineHeight:1.55,marginBottom:'8px' }}>
                Unexpected construction on Seed Capital Rd. Trucks 14 &amp; 15 stalled at ~{parseFloat(rt42?.completion ?? rt42?.baseCompletion ?? 62).toFixed(1)}%.
              </div>
              <div style={{ background:'rgba(168,85,247,0.07)',border:'1px solid rgba(168,85,247,0.2)',borderRadius:'6px',padding:'8px',marginBottom:'8px' }}>
                <div style={{ fontSize:'8px',fontWeight:'800',color:'#a855f7',letterSpacing:'0.5px',marginBottom:'4px' }}>🤖 AI-SUGGESTED INTERVENTION</div>
                <div style={{ fontSize:'8.5px',color:'#c084fc',lineHeight:1.55 }}>
                  Dispatch Relief Vehicle #21 via Civic Hub Blvd. Reroute Trucks 14–15 via NH-16 Connector. Predicted recovery: <span style={{ color:'#22c55e',fontWeight:'800' }}>≥85% by 14:35</span>
                </div>
              </div>
              <div style={{ fontSize:'8px',fontWeight:'800',color:'#64748b',letterSpacing:'0.8px',marginBottom:'6px' }}>SIMULATION TIMELINE</div>
              {INTERVENTION_STEPS.map((step,i) => (
                <div key={i} style={{ display:'flex',gap:'6px',marginBottom:'5px',alignItems:'flex-start' }}>
                  <div style={{ width:'8px',height:'8px',borderRadius:'50%',marginTop:'1px',flexShrink:0,
                    background:step.done?'#22c55e':'transparent',
                    border:`1.5px solid ${step.done?'#22c55e':'#475569'}`,
                    boxShadow:step.done?'0 0 5px #22c55e':'none' }}/>
                  <div>
                    <span style={{ fontSize:'8px',fontWeight:'800',color:step.done?'#22c55e':'#475569',fontFamily:'monospace' }}>{step.time} — </span>
                    <span style={{ fontSize:'8px',color:step.done?'#94a3b8':'#475569',lineHeight:1.4 }}>{step.label}</span>
                  </div>
                </div>
              ))}
              <div style={{ marginTop:'8px' }}>
                <div style={{ display:'flex',justifyContent:'space-between',marginBottom:'3px' }}>
                  <span style={{ fontSize:'8px',color:'#64748b',fontWeight:'700' }}>RT-42 Recovery Progress</span>
                  <span style={{ fontSize:'8px',color:'#22c55e',fontWeight:'800',fontFamily:'monospace' }}>85% @ 14:35</span>
                </div>
                <div style={{ height:'5px',background:'rgba(255,255,255,0.06)',borderRadius:'3px',overflow:'hidden' }}>
                  <div style={{ width:`${Math.min(100,parseFloat(rt42?.completion??rt42?.baseCompletion??62))}%`,height:'100%',background:'linear-gradient(90deg,#ef4444,#f59e0b,#22c55e)',borderRadius:'3px',transition:'width 1.5s ease' }}/>
                </div>
              </div>
            </>)}
          </div>

        </div>
      </div>
    </section>
  );
}
