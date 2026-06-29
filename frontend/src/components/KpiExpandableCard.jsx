import React, { useState, useRef, useCallback } from 'react';

/* ─────────────────────────────────────────────────────────
   Mini SVG chart with draggable / hover scrub line
   ───────────────────────────────────────────────────────── */
function MiniScrubChart({ data, xLabel, yLabel, yUnit, color, accentColor }) {
  const svgRef   = useRef(null);
  const [scrubPx, setScrubPx]   = useState(null);
  const [isDragging, setIsDrag] = useState(false);
  const [hoverPx, setHoverPx]   = useState(null);

  const W = 268, H = 100;
  const PAD = { top: 10, right: 10, bottom: 22, left: 42 };
  const chartW = W - PAD.left - PAD.right;
  const chartH = H - PAD.top  - PAD.bottom;
  const n = data.length;

  const rawMin = Math.min(...data.map(d => d.y));
  const rawMax = Math.max(...data.map(d => d.y));
  const spread = rawMax - rawMin || 1;
  const yMin   = rawMin - spread * 0.15;
  const yMax   = rawMax + spread * 0.15;

  const xScale = i => PAD.left + (i / (n - 1)) * chartW;
  const yScale = v => PAD.top  + chartH - ((v - yMin) / (yMax - yMin)) * chartH;

  const pathD = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xScale(i).toFixed(1)} ${yScale(d.y).toFixed(1)}`)
    .join(' ');

  const getInterp = useCallback((px) => {
    const relX   = Math.max(0, Math.min(chartW, px - PAD.left));
    const t      = relX / chartW;
    const rawIdx = t * (n - 1);
    const i0     = Math.floor(rawIdx);
    const i1     = Math.min(i0 + 1, n - 1);
    const frac   = rawIdx - i0;
    const yVal   = data[i0].y * (1 - frac) + data[i1].y * frac;
    const xi     = PAD.left + relX;
    const ni     = Math.min(Math.round(rawIdx), n - 1);
    return { xi, yVal, xTick: data[ni].x };
  }, [data, chartW, n]); // eslint-disable-line react-hooks/exhaustive-deps

  const activePx = isDragging ? scrubPx : (scrubPx ?? hoverPx);
  const interp   = activePx != null ? getInterp(activePx) : null;

  const toSvgX = (clientX) => {
    if (!svgRef.current) return clientX;
    const rect = svgRef.current.getBoundingClientRect();
    return (clientX - rect.left) * (W / rect.width);
  };

  const onMove  = useCallback((e) => {
    const px = toSvgX(e.clientX);
    if (isDragging) setScrubPx(px); else setHoverPx(px);
  }, [isDragging]); // eslint-disable-line react-hooks/exhaustive-deps

  const onDown  = useCallback((e) => {
    e.preventDefault();
    setScrubPx(toSvgX(e.clientX));
    setIsDrag(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onUp    = useCallback(() => setIsDrag(false), []);
  const onLeave = useCallback(() => { setIsDrag(false); setHoverPx(null); }, []);

  // Y-axis ticks: 3 evenly spaced
  const yTicks  = [yMin, (yMin + yMax) / 2, yMax];
  // X-axis: first, mid, last
  const xIdxs   = [0, Math.floor((n - 1) / 2), n - 1];

  return (
    <div style={{ width: '100%' }}>
      {/* Scrub readout row */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginBottom: '2px', minHeight: '14px' }}>
        {interp
          ? <span style={{ fontSize: '10px', color: accentColor, fontWeight: '700', fontFamily: 'monospace' }}>
              {interp.xTick} → {interp.yVal.toFixed(1)}{yUnit}
            </span>
          : <span style={{ fontSize: '9px', color: '#334155', fontStyle: 'italic' }}>drag to scrub</span>
        }
      </div>

      {/* Chart row: Y-label | SVG */}
      <div style={{ display: 'flex', alignItems: 'stretch', gap: '2px' }}>
        {/* Y-axis label rotated via CSS */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '12px', flexShrink: 0 }}>
          <span style={{
            fontSize: '8px', color: accentColor, fontWeight: '800',
            writingMode: 'vertical-rl', transform: 'rotate(180deg)',
            letterSpacing: '0.5px', whiteSpace: 'nowrap', lineHeight: 1,
            textTransform: 'uppercase',
          }}>
            {yLabel}{yUnit ? ` (${yUnit})` : ''}
          </span>
        </div>

        <svg
          ref={svgRef}
          width="100%"
          viewBox={`0 0 ${W} ${H}`}
          style={{ overflow: 'visible', cursor: isDragging ? 'ew-resize' : 'crosshair', userSelect: 'none', display: 'block' }}
          onMouseMove={onMove}
          onMouseDown={onDown}
          onMouseUp={onUp}
          onMouseLeave={onLeave}
        >
          <defs>
            <linearGradient id={`areaGrad-${yLabel}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.35" />
              <stop offset="100%" stopColor={color} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Y grid lines + labels */}
          {yTicks.map((v, i) => (
            <g key={i}>
              <line
                x1={PAD.left} x2={W - PAD.right}
                y1={yScale(v)} y2={yScale(v)}
                stroke="rgba(255,255,255,0.08)" strokeDasharray="4 3"
              />
              <text
                x={PAD.left - 6} y={yScale(v) + 3.5}
                textAnchor="end" fontSize="9" fill="#94a3b8" fontFamily="monospace" fontWeight="700"
              >
                {v.toFixed(0)}{yUnit}
              </text>
            </g>
          ))}

          {/* X-axis baseline */}
          <line
            x1={PAD.left} x2={W - PAD.right}
            y1={PAD.top + chartH} y2={PAD.top + chartH}
            stroke="rgba(255,255,255,0.12)" strokeWidth="1"
          />

          {/* X tick labels */}
          {xIdxs.map(idx => (
            <text key={idx} x={xScale(idx)} y={PAD.top + chartH + 14} textAnchor="middle" fontSize="9" fill="#94a3b8" fontWeight="700">
              {data[idx].x}
            </text>
          ))}

          {/* Area fill — gradient */}
          <path
            d={`${pathD} L ${xScale(n - 1).toFixed(1)} ${(PAD.top + chartH).toFixed(1)} L ${xScale(0).toFixed(1)} ${(PAD.top + chartH).toFixed(1)} Z`}
            fill={`url(#areaGrad-${yLabel})`}
          />

          {/* Main line — thicker with glow */}
          <path d={pathD} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
            style={{ filter: `drop-shadow(0 0 4px ${color}80)` }} />

          {/* Data-point dots — last point highlighted */}
          {data.map((d, i) => (
            <circle key={i} cx={xScale(i)} cy={yScale(d.y)}
              r={i === n - 1 ? 4 : 2.5}
              fill={i === n - 1 ? color : `${color}cc`}
              stroke={i === n - 1 ? '#0f172a' : 'none'} strokeWidth="1.5"
            />
          ))}

          {/* Scrub / hover overlay */}
          {interp && (
            <g>
              <line x1={interp.xi} x2={interp.xi} y1={PAD.top - 4} y2={PAD.top + chartH + 6} stroke={accentColor} strokeWidth="1.5" strokeDasharray="4 2" />
              <line x1={PAD.left} x2={interp.xi} y1={yScale(interp.yVal)} y2={yScale(interp.yVal)} stroke={accentColor} strokeWidth="0.8" strokeDasharray="2 2" opacity="0.5" />
              <circle cx={interp.xi} cy={yScale(interp.yVal)} r="4.5" fill={accentColor} stroke="#0f172a" strokeWidth="1.5" />
              <rect x={interp.xi - 6} y={PAD.top + chartH + 4} width="12" height="7" rx="2" fill={accentColor} opacity="0.85" style={{ cursor: 'ew-resize' }} />
              <line x1={interp.xi - 2} x2={interp.xi - 2} y1={PAD.top + chartH + 5.5} y2={PAD.top + chartH + 9.5} stroke="#0f172a" strokeWidth="1" />
              <line x1={interp.xi + 2} x2={interp.xi + 2} y1={PAD.top + chartH + 5.5} y2={PAD.top + chartH + 9.5} stroke="#0f172a" strokeWidth="1" />
            </g>
          )}
        </svg>
      </div>

      {/* X-axis title below chart */}
      <div style={{ textAlign: 'center', fontSize: '9px', color: '#94a3b8', fontWeight: '800', letterSpacing: '0.8px', textTransform: 'uppercase', marginTop: '4px', paddingLeft: '14px' }}>
        {xLabel} →
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   Named export so App.js can reuse the chart in the drawer
   ───────────────────────────────────────────────────────── */
export { MiniScrubChart };

/* ─────────────────────────────────────────────────────────
   KPI Card — compact face with trend + description + AI pill
   Click fires onSelect(kpiData) → parent shows right drawer
   ───────────────────────────────────────────────────────── */
export default function KpiExpandableCard({
  icon, label, value, chartConfig, insights, status, extra,
  description, trend, trendSummary, aiPrediction,
  pastPerformance, futurePlans,
  onSelect, isDark = true,
}) {
  const isCritical = status === 'critical';
  const isWarn     = status === 'warn' || status === 'warning';
  const statusColor = isCritical ? '#ef4444'
                    : isWarn     ? '#f59e0b'
                    : status === 'healthy'  ? '#38bdf8'
                    : status === 'ok'       ? '#38bdf8' : null;

  const cardBg       = isDark ? 'rgba(15,23,42,0.7)' : '#ffffff';
  const borderClr    = isDark ? 'rgba(255,255,255,0.08)' : '#cbd5e1';
  const borderHover   = isDark ? 'rgba(255,255,255,0.18)' : '#94a3b8';
  const shadowClr     = isDark ? '0 4px 20px rgba(0,0,0,0.45)' : '0 1px 6px rgba(0,0,0,0.07)';
  const shadowHover   = isDark ? '0 6px 28px rgba(0,0,0,0.6)' : '0 4px 16px rgba(0,0,0,0.1)';
  const labelClr     = isDark ? '#64748b' : '#334155';
  // Value text matches the status dot's severity colour (vivid in dark mode,
  // muted enough to stay legible on white in light mode).
  const valueClr     = isCritical ? (isDark ? '#ef4444' : '#b91c1c')
                      : isWarn     ? (isDark ? '#f59e0b' : '#b45309')
                      : isDark ? '#f8fafc' : '#0f172a';
  const trendSumClr  = isDark ? '#475569' : '#334155';
  const arrowClr     = isDark ? '#475569' : '#64748b';
  const dividerClr   = isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0';
  const detailsClr   = '#475569';

  const handleClick = () => {
    if (onSelect) onSelect({ icon, label, value, chartConfig, insights, status, extra, description, trendSummary, aiPrediction, trend, pastPerformance, futurePlans });
  };

  return (
    <div
      onClick={handleClick}
      className="kpi-lightning-card"
      style={{
        position: 'relative',
        background: cardBg,
        backdropFilter: 'blur(12px)',
        border: `1px solid ${borderClr}`,
        boxShadow: shadowClr,
        borderRadius: '10px',
        padding: '14px 16px',
        cursor: 'pointer',
        transition: 'border-color 0.2s, box-shadow 0.2s',
        display: 'flex',
        flexDirection: 'column',
        gap: '0',
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = borderHover; e.currentTarget.style.boxShadow = shadowHover; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = borderClr; e.currentTarget.style.boxShadow = shadowClr; }}
    >
      {/* Top row: icon + label + status dot */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '7px' }}>
        <span style={{ flexShrink: 0, opacity: 0.6 }}>{icon}</span>
        <span style={{ fontSize: '11px', color: labelClr, fontWeight: '700', letterSpacing: '0.7px', flex: 1, textTransform: 'uppercase' }}>
          {label}
        </span>
        {statusColor && (
          <span style={{
            width: '6px', height: '6px', borderRadius: '50%', flexShrink: 0,
            background: statusColor,
            animation: status === 'critical' ? 'telemetryPulse 1.4s infinite' : 'none',
          }} />
        )}
        <span style={{ fontSize: '10px', color: arrowClr, opacity: 0.7, flexShrink: 0 }}>↗</span>
      </div>

      {/* Value + trend */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
        <span className="kpi-value" style={{ fontSize: 'clamp(16px, 1.6vw, 22px)', fontWeight: '800', color: valueClr, lineHeight: 1 }}>
          {value}
        </span>
        {trend !== undefined && trend !== null && (
          <span style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8', marginBottom: '2px', lineHeight: 1 }}>
            {trend >= 0 ? '+' : '−'}{Math.abs(trend).toFixed(1)}%
          </span>
        )}
      </div>

      {/* Trend summary line */}
      {trendSummary && (
        <div style={{ marginTop: '6px', fontSize: '10px', color: trendSumClr, lineHeight: 1.4, letterSpacing: '0.2px' }}>
          {trendSummary}
        </div>
      )}

      {/* View more */}
      <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: `1px solid ${dividerClr}`, display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
        <span style={{ fontSize: '10px', fontWeight: '600', color: detailsClr, whiteSpace: 'nowrap', letterSpacing: '0.3px' }}>DETAILS ›</span>
      </div>
    </div>
  );
}
