import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, useNavigate, useLocation } from 'react-router-dom';
import { 
  BarChart3, Truck, Users, Layers, ShieldAlert, 
  Map, Activity, HardDrive, Factory,
  LineChart, Scale, Zap, CheckCircle, Target, 
  AlertTriangle, AlertOctagon, Bell, Brain, Sparkles,
  RefreshCw, Sun, Moon,
  Wind, Fuel, RotateCcw, Monitor
} from 'lucide-react';
import './App.css';
import KpiExpandableCard, { MiniScrubChart } from './components/KpiExpandableCard';
import SystemArchitecture from './components/SystemArchitecture';
import FleetMap from './components/FleetMap';
import GrievanceFeed from './components/GrievanceFeed';
import WardAnalytics from './components/WardAnalytics';
import WeighbridgeCCTV from './components/WeighbridgeCCTV';
import StaffAttendance from './components/StaffAttendance';
import FleetAnalytics from './components/FleetAnalytics';
import WorkforceDrivers from './components/WorkforceDrivers';
import GrievanceDeck from './components/GrievanceDeck';
import RouteIntelligence from './components/RouteIntelligence';
import WasteCollectionOps from './components/WasteCollectionOps';
import TransferStations from './components/TransferStations';
import ProcessingPlants from './components/ProcessingPlants';
import CityOpsMap from './components/CityOpsMap';
import { useKpiThresholdToasts } from './components/KpiThresholdToasts';
import { ThresholdAlertsProvider, useThresholdAlerts } from './context/ThresholdAlertsContext';
import useDashboardData from './hooks/useDashboardData';
import api from './services/api';

export default function App() {
  return <BrowserRouter><ThresholdAlertsProvider><AppShell /></ThresholdAlertsProvider></BrowserRouter>;
}

function AppShell() {
  const navigate   = useNavigate();
  const location   = useLocation();

  // Map URL path → tab name
  const pathToTab = {
    '/': 'overview', '/overview': 'overview',
    '/fleet': 'fleet', '/workforce': 'workforce',
    '/grievances': 'grievances', '/routes': 'routes',
    '/ops': 'ops', '/transfer': 'transfer', '/plants': 'plants',
  };
  const tabToPath = {
    overview: '/overview', fleet: '/fleet', workforce: '/workforce',
    grievances: '/grievances', routes: '/routes', ops: '/ops',
    transfer: '/transfer', plants: '/plants',
  };
  const currentTab = pathToTab[location.pathname] || 'overview';
  const setCurrentTab = (tab) => navigate(tabToPath[tab] || '/overview');

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showLoginForm,    setShowLoginForm]    = useState(false);
  const [loginUsername,    setLoginUsername]    = useState('');
  const [loginPassword,    setLoginPassword]    = useState('');
  const [loginError,       setLoginError]       = useState('');
  const [loginLoading,     setLoginLoading]     = useState(false);
  const [liveClock, setLiveClock] = useState(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }));

  // --- Dynamic Expansion & Telemetry States ---
  const [liveWasteTons, setLiveWasteTons] = useState(184.5);
  const [actualVsTargetPct, setActualVsTargetPct] = useState(92.2);

  // --- Live Operational KPI State ---
  const [activeVehicles, setActiveVehicles]       = useState(18);    // 75% fleet → WARNING
  const [activeDrivers, setActiveDrivers]         = useState(12);    // below 13 min → WARNING
  const [routeCompletion, setRouteCompletion]     = useState(78.4);  // below 80% → CRITICAL
  const [openGrievances, setOpenGrievances]       = useState(11);    // above 10 → WARNING
  const [binsOnline, setBinsOnline]               = useState(403);   // 89.6% → CRITICAL
  const [plantUtil, setPlantUtil]                 = useState(87.3);  // above 85% → WARNING
  const [recyclingYield, setRecyclingYield]       = useState(34.8);
  const [landfillDiversion, setLandfillDiversion] = useState(28.1);
  const [aiScore, setAiScore]                     = useState(94);
  const [dismissedAlerts, setDismissedAlerts]     = useState(new Set());
  const [selectedKpi,      setSelectedKpi]         = useState(null);
  const [selectedGraph,    setSelectedGraph]        = useState(null); // for expanded chart modal
  const [showNotifications, setShowNotifications] = useState(false);
  const [showThresholdAlerts, setShowThresholdAlerts] = useState(false);
  const { alerts: thresholdAlerts, dismissAlert: dismissThresholdAlert, clearAll: clearThresholdAlerts } = useThresholdAlerts();
  const [showAiAdvisory,   setShowAiAdvisory]     = useState(false);
  const [selectedAlert,    setSelectedAlert]       = useState(null); // for alert detail popup
  const [selectedAdvisory, setSelectedAdvisory]    = useState(null); // for AI advisory detail modal
  const [assignedOperator, setAssignedOperator]    = useState(null); // operator assigned for resolution
  const [isDarkTheme,      setIsDarkTheme]          = useState(true);  // theme toggle
  const [aiPanelOpen,      setAiPanelOpen]          = useState(true);  // AI advisory accordion
  const [alertTickerIdx,   setAlertTickerIdx]        = useState(0);     // attention ticker

  // ── Live backend data via REST + Socket.IO ──
  const {
    vehicles:   liveVehicles,
    complaints: liveComplaints,
    weighbridge: liveWeighbridge,
    liveAlerts,
    vehicleTrails,
    socketConnected,
    refresh:    refreshData,
    _socket,
    addComplaint,
  } = useDashboardData();

  // ── Fleet Controller analytics ─────────────────────────────────
  const [fleetAnalytics,  setFleetAnalytics]  = useState({ loading: true });
  const [deviations,      setDeviations]      = useState([]);
  const [missedTransfers, setMissedTransfers] = useState(null);
  const [fleetSubTab,     setFleetSubTab]     = useState('map');   // 'map'|'alerts'|'wards'|'weighbridge'|'attendance'

  // ── Page-scoped KPI threshold breaches — feed the bell-icon dropdown only ──
  useKpiThresholdToasts([
    { id: 'landfill',  label: 'Landfill Diversion', value: `${landfillDiversion.toFixed(1)}%`, status: landfillDiversion >= 30 ? 'ok' : landfillDiversion >= 20 ? 'warn' : 'critical' },
    { id: 'fuel',      label: 'Fuel Saved Today',   value: undefined, status: liveWasteTons > 150 ? 'ok' : 'warn' },
    { id: 'recycling', label: 'Recycling Yield',    value: `${recyclingYield.toFixed(1)}%`, status: recyclingYield >= 35 ? 'ok' : recyclingYield >= 25 ? 'warn' : 'critical' },
  ], 'Executive Overview');
  useKpiThresholdToasts([
    { id: 'deviations', label: 'Route Deviations',  value: String(deviations.length), status: deviations.length === 0 ? 'ok' : deviations.length <= 2 ? 'warn' : 'critical' },
    { id: 'missed',     label: 'Missed Transfers',  value: String(missedTransfers?.missedTransfers?.length || 0), status: !missedTransfers?.missedTransfers?.length ? 'ok' : 'critical' },
    { id: 'stalled',    label: 'Stalled Vehicles',  value: String(missedTransfers?.stalledVehicles?.length || 0), status: !missedTransfers?.stalledVehicles?.length ? 'ok' : 'warn' },
  ], 'Fleet & Vehicles');

  useEffect(() => {
    if (currentTab !== 'fleet') return;
    let cancelled = false;
    (async () => {
      try {
        const [tonnage, fleet, incidents] = await Promise.all([
          api.getDailyTonnage(),
          api.getFleetUtilization(),
          api.getIncidentResolution(7),
        ]);
        if (!cancelled) setFleetAnalytics({ tonnage, fleet, incidents, loading: false });
      } catch (err) {
        if (!cancelled) setFleetAnalytics({ loading: false, error: err.message });
      }
      try {
        const devData = await api.getWardDeviations();
        if (!cancelled) setDeviations(devData.deviations || []);
      } catch (_) { /* wards table may not exist yet — graceful skip */ }
      try {
        const mt = await api.getMissedTransfers(4);
        if (!cancelled) setMissedTransfers(mt);
      } catch (_) { /* graceful skip */ }
    })();
    return () => { cancelled = true; };
  }, [currentTab]);

  const activeVehicleCount = liveVehicles.filter(v => v.status === 'active').length;

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setLiveClock(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }));
    }, 1000);

    const liveDataLoop = setInterval(() => {
      setLiveWasteTons(prev => +(Math.max(160, Math.min(210, prev + (Math.random() * 0.6 - 0.3)))).toFixed(1));
      setActualVsTargetPct(prev => +(Math.max(89.5, Math.min(96.0, prev + (Math.random() * 0.6 - 0.3)))).toFixed(1));
      // Live operational KPI jitter
      setActiveVehicles(prev => Math.round(Math.max(15, Math.min(23, prev + (Math.random() > 0.65 ? (Math.random() > 0.5 ? 1 : -1) : 0)))));
      setActiveDrivers(prev => Math.round(Math.max(10, Math.min(15, prev + (Math.random() > 0.7 ? (Math.random() > 0.5 ? 1 : -1) : 0)))));
      setRouteCompletion(prev => +(Math.max(74, Math.min(88, prev + (Math.random() * 1.8 - 0.9))).toFixed(1)));
      setOpenGrievances(prev => Math.round(Math.max(7, Math.min(16, prev + (Math.random() > 0.72 ? (Math.random() > 0.5 ? 1 : -1) : 0)))));
      setBinsOnline(prev => Math.round(Math.max(388, Math.min(428, prev + (Math.random() * 5 - 2.5)))));
      setPlantUtil(prev => +(Math.max(81, Math.min(93, prev + (Math.random() * 1.2 - 0.6))).toFixed(1)));
      setRecyclingYield(prev => +(Math.max(33, Math.min(37, prev + (Math.random() * 0.4 - 0.2))).toFixed(1)));
      setLandfillDiversion(prev => +(Math.max(27, Math.min(30, prev + (Math.random() * 0.3 - 0.15))).toFixed(1)));
      setAiScore(prev => Math.round(Math.max(88, Math.min(97, prev + (Math.random() * 2 - 1)))));
    }, 3000);

    return () => {
      clearInterval(timer);
      clearInterval(liveDataLoop);
    };
  }, []);

  // ── Dashboard Hub polling — syncs KPI states from live DB every 5 s ──
  const fetchDashboardHub = useCallback(async () => {
    try {
      const data = await api.getDashboardHub();
      if (data.open_grievances   != null) setOpenGrievances(data.open_grievances);
      if (data.active_vehicles   != null) setActiveVehicles(data.active_vehicles);
      if (data.daily_tonnage     != null) {
        setLiveWasteTons(data.daily_tonnage);
        setActualVsTargetPct(+(Math.min(100, (data.daily_tonnage / 200) * 100).toFixed(1)));
      }
      if (data.avg_completion_rate != null) setRouteCompletion(data.avg_completion_rate);
    } catch {
      // Server offline — silently fall back to simulated jitter values
    }
  }, []);

  useEffect(() => {
    fetchDashboardHub();
    const interval = setInterval(fetchDashboardHub, 5000);
    return () => clearInterval(interval);
  }, [fetchDashboardHub]);

  // Close header dropdowns on outside click
  useEffect(() => {
    const handler = () => {
      setShowNotifications(false);
      setShowAiAdvisory(false);
      setShowThresholdAlerts(false);
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  // Auto-cycle attention ticker (uses dismissedAlerts size as proxy — kpiAlerts computed later)
  useEffect(() => {
    const t = setInterval(() => setAlertTickerIdx(i => i + 1), 5000);
    return () => clearInterval(t);
  }, []); // runs once; ticker index wraps in render via modulo

  const handleLogin = () => {
    setLoginLoading(true);
    setLoginError('');
    setTimeout(() => {
      if (loginUsername.trim() === 'admin' && loginPassword === 'Astrikos2026') {
        setIsAuthenticated(true);
      } else {
        setLoginError('Invalid credentials. Please check your username and password.');
      }
      setLoginLoading(false);
    }, 600); // short delay so it feels real
    // legacy instant login removed
  };

  const logoAssetPath = "/Astrikos Logo Transparent perfect 1.png";

  if (!isAuthenticated) {
    return (
      <div style={{
        position: 'relative',
        height: '100vh',
        width: '100vw',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily: 'sans-serif',
        overflow: 'hidden',
        backgroundColor: '#0f172a'
      }} className="login-page-bg">
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundImage: 'url("/image_9f288a.jpg")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          opacity: 0.5,
          zIndex: 1
        }} />
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'linear-gradient(to bottom, rgba(15, 23, 42, 0.3), rgba(15, 23, 42, 0.5))',
          zIndex: 2
        }} />
        <div style={{
          position: 'relative',
          zIndex: 3,
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          padding: '40px',
          borderRadius: '16px',
          width: '450px',
          textAlign: 'center',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6)'
        }} className="login-card-glass">
          <div className="brand-header-group" style={{ marginBottom: '32px' }}>
            <div className="astrikos-logo-flex" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
              <img src={logoAssetPath} alt="Astrikos Logo" style={{ height: '56px', width: 'auto', objectFit: 'contain' }} />
            </div>
            <h3 style={{ color: '#38bdf8', fontSize: '22px', fontWeight: '800', letterSpacing: '0.3px', margin: '0 0 6px 0', lineHeight: 1.2 }}>SOLID WASTE MANAGEMENT SYSTEM</h3>
            <p className="access-subtitle" style={{ color: '#64748b', fontSize: '11px', fontWeight: '600', letterSpacing: '3px', margin: 0, textTransform: 'uppercase' }}>ACCESS SYSTEM</p>
          </div>
          <div className="login-interactive-panel" style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid rgba(255, 255, 255, 0.05)', padding: '32px 24px', borderRadius: '12px', marginBottom: '24px' }}>
            <div className="shield-icon-wrapper" style={{ width: '48px', height: '48px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '0 auto 16px auto', boxShadow: 'inset 0 0 12px rgba(56,189,248,0.2)' }}>
              <div className="shield-inner-glow" style={{ width: '16px', height: '20px', background: '#38bdf8', clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }} />
            </div>
            <h4 style={{ color: '#f8fafc', fontSize: '16px', fontWeight: '700', margin: '0 0 4px 0', letterSpacing: '2px' }}>ADMINISTRATOR</h4>
            <p style={{ color: '#64748b', fontSize: '11.5px', fontWeight: '400', margin: '0 0 20px 0', letterSpacing: '0.2px' }}>Full system access with control center overview</p>

            {!showLoginForm ? (
              <button
                className="login-submit-action-btn"
                onClick={() => { setShowLoginForm(true); setLoginError(''); }}
                style={{ background: 'transparent', border: '1px solid #38bdf8', padding: '10px 24px', borderRadius: '4px', color: '#38bdf8', fontWeight: '600', fontSize: '13px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
              >
                ACCESS LOGIN <span>›</span>
              </button>
            ) : (
              <form
                onSubmit={e => { e.preventDefault(); handleLogin(); }}
                style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'left' }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', letterSpacing: '0.8px' }}>USERNAME</label>
                  <input
                    type="text"
                    autoFocus
                    value={loginUsername}
                    onChange={e => { setLoginUsername(e.target.value); setLoginError(''); }}
                    placeholder="Enter username"
                    style={{
                      background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(56,189,248,0.25)',
                      borderRadius: '6px', padding: '9px 14px', color: '#f8fafc', fontSize: '13px',
                      outline: 'none', width: '100%', boxSizing: 'border-box',
                    }}
                    onFocus={e => e.target.style.borderColor = '#38bdf8'}
                    onBlur={e => e.target.style.borderColor = 'rgba(56,189,248,0.25)'}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', letterSpacing: '0.8px' }}>PASSWORD</label>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={e => { setLoginPassword(e.target.value); setLoginError(''); }}
                    placeholder="Enter password"
                    style={{
                      background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(56,189,248,0.25)',
                      borderRadius: '6px', padding: '9px 14px', color: '#f8fafc', fontSize: '13px',
                      outline: 'none', width: '100%', boxSizing: 'border-box',
                    }}
                    onFocus={e => e.target.style.borderColor = '#38bdf8'}
                    onBlur={e => e.target.style.borderColor = 'rgba(56,189,248,0.25)'}
                  />
                </div>
                {loginError && (
                  <div style={{ fontSize: '12px', color: '#ef4444', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '6px', padding: '8px 12px' }}>
                    {loginError}
                  </div>
                )}
                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <button
                    type="button"
                    onClick={() => { setShowLoginForm(false); setLoginError(''); setLoginUsername(''); setLoginPassword(''); }}
                    style={{ flex: 1, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', fontSize: '12px', fontWeight: '600', padding: '9px 0', borderRadius: '6px', cursor: 'pointer' }}
                  >Cancel</button>
                  <button
                    type="submit"
                    disabled={loginLoading}
                    style={{ flex: 2, background: loginLoading ? 'rgba(56,189,248,0.1)' : 'rgba(56,189,248,0.12)', border: '1px solid #38bdf8', color: '#38bdf8', fontSize: '13px', fontWeight: '700', padding: '9px 0', borderRadius: '6px', cursor: loginLoading ? 'default' : 'pointer', letterSpacing: '0.5px' }}
                  >{loginLoading ? 'Verifying…' : 'SIGN IN ›'}</button>
                </div>
              </form>
            )}
          </div>
          <p className="security-footer-notice" style={{ color: '#94a3b8', fontSize: '11px', margin: 0, padding: '0 20px', lineHeight: '1.5' }}>
            Authorized personnel only. All access attempts are logged and monitored.
          </p>
        </div>
      </div>
    );
  }

  // ── KPI threshold helpers ──────────────────────────────────────
  const kpiStatus = (val, warnT, critT, dir = 'below') => {
    if (dir === 'below') {
      if (val < critT) return 'critical';
      if (val < warnT) return 'warning';
    } else {
      if (val > critT) return 'critical';
      if (val > warnT) return 'warning';
    }
    return 'healthy';
  };

  const totalVehicles = liveVehicles.length > 0 ? liveVehicles.length : 24;
  const fleetPct  = (activeVehicleCount / totalVehicles) * 100;
  const binsPct   = (binsOnline / 450) * 100;
  const kpiAlerts = (() => {
    const a = [];
    // CRITICAL checks
    if (routeCompletion < 80)
      a.push({ id: 'route-crit', level: 'critical', kpi: 'Route Completion', impact: 'HIGH',
        msg: `Route completion critical at ${routeCompletion.toFixed(1)}% — Zone 4 reporting ${(routeCompletion - 4.1).toFixed(1)}%.`,
        action: 'Deploy backup collection vehicle to Zone 4 immediately.' });
    if (binsPct < 90)
      a.push({ id: 'bins-crit', level: 'critical', kpi: 'Smart Bins', impact: 'HIGH',
        msg: `Bin connectivity at ${binsPct.toFixed(1)}% (${450 - binsOnline} offline) — Cluster B12 predicted to overflow within 4 hours.`,
        action: 'Schedule emergency collection for Cluster B12.' });
    if (fleetPct < 70)
      a.push({ id: 'fleet-crit', level: 'critical', kpi: 'Fleet Availability', impact: 'CRITICAL',
        msg: `Fleet critically low at ${fleetPct.toFixed(1)}% — only ${activeVehicles}/24 vehicles operational.`,
        action: 'Activate reserve fleet assets immediately.' });
    if (plantUtil > 95)
      a.push({ id: 'plant-crit', level: 'critical', kpi: 'Plant Utilization', impact: 'HIGH',
        msg: `Processing plant overloaded at ${plantUtil.toFixed(1)}% — breakdown risk imminent.`,
        action: 'Divert inbound loads to Transfer Station 2.' });
    if (actualVsTargetPct < 80)
      a.push({ id: 'waste-crit', level: 'critical', kpi: 'Waste Collection', impact: 'HIGH',
        msg: `Collection achievement critically low at ${actualVsTargetPct.toFixed(1)}% of daily target.`,
        action: 'Emergency dispatch additional collection units.' });
    if (openGrievances > 15)
      a.push({ id: 'griev-crit', level: 'critical', kpi: 'Grievances', impact: 'HIGH',
        msg: `Critical complaint backlog: ${openGrievances} unresolved tickets — SLA breach imminent.`,
        action: 'Immediate supervisor review; escalate all Priority-1 tickets.' });
    if (aiScore < 75)
      a.push({ id: 'ai-crit', level: 'critical', kpi: 'AI Operational Score', impact: 'HIGH',
        msg: `AI operational score at ${aiScore} — multiple system failures degrading performance.`,
        action: 'Initiate system diagnostic; escalate to operations lead.' });
    // WARNING checks
    if (fleetPct >= 70 && fleetPct < 85)
      a.push({ id: 'fleet-warn', level: 'warning', kpi: 'Fleet Availability', impact: 'MEDIUM',
        msg: `Fleet availability at ${fleetPct.toFixed(1)}% (${activeVehicles}/24) — below 85% operational threshold.`,
        action: 'Review maintenance scheduling; defer non-urgent repairs to off-shift hours.' });
    if (activeDrivers < 13)
      a.push({ id: 'driver-warn', level: 'warning', kpi: 'Active Drivers', impact: 'MEDIUM',
        msg: `Only ${activeDrivers} drivers on shift — below minimum coverage requirement of 13 operators.`,
        action: 'Contact standby crew; reassign drivers from low-density routes.' });
    if (routeCompletion >= 80 && routeCompletion < 90)
      a.push({ id: 'route-warn', level: 'warning', kpi: 'Route Completion', impact: 'MEDIUM',
        msg: `Route completion at ${routeCompletion.toFixed(1)}% — approaching critical 80% threshold.`,
        action: 'Prioritize incomplete routes in Sectors 3 and 7.' });
    if (openGrievances > 10 && openGrievances <= 15)
      a.push({ id: 'griev-warn', level: 'warning', kpi: 'Grievances', impact: 'MEDIUM',
        msg: `${openGrievances} unresolved complaints — SLA target breached; backlog increased ~15%.`,
        action: 'Allocate additional response teams; resolve high-priority tickets first.' });
    if (binsPct >= 90 && binsPct < 95)
      a.push({ id: 'bins-warn', level: 'warning', kpi: 'Smart Bins', impact: 'MEDIUM',
        msg: `Bin connectivity at ${binsPct.toFixed(1)}% — ${450 - binsOnline} bins offline.`,
        action: 'Dispatch field technician to Sector 7 cellular gateway.' });
    if (plantUtil > 85 && plantUtil <= 95)
      a.push({ id: 'plant-warn', level: 'warning', kpi: 'Plant Utilization', impact: 'MEDIUM',
        msg: `Plant running at ${plantUtil.toFixed(1)}% — approaching processing bottleneck.`,
        action: 'Activate Line C standby capacity; schedule load balancing.' });
    if (actualVsTargetPct >= 80 && actualVsTargetPct < 90)
      a.push({ id: 'waste-warn', level: 'warning', kpi: 'Waste Collection', impact: 'LOW',
        msg: `Collection at ${actualVsTargetPct.toFixed(1)}% of daily target — trending below 90% threshold.`,
        action: 'Accelerate afternoon shift dispatch; add compactor to Ward 4 route.' });
    if (aiScore >= 75 && aiScore < 85)
      a.push({ id: 'ai-warn', level: 'warning', kpi: 'AI Operational Score', impact: 'MEDIUM',
        msg: `AI operational score at ${aiScore} — degraded performance detected.`,
        action: 'Review flagged operational exceptions in system log.' });
    if (recyclingYield < 32)
      a.push({ id: 'recycle-warn', level: 'warning', kpi: 'Recycling Yield', impact: 'LOW',
        msg: `Recycling yield at ${recyclingYield.toFixed(1)}% — below monthly target of 32%.`,
        action: 'Audit source segregation compliance at collection points.' });
    if (landfillDiversion < 25)
      a.push({ id: 'landfill-warn', level: 'warning', kpi: 'Landfill Diversion', impact: 'LOW',
        msg: `Diversion rate at ${landfillDiversion.toFixed(1)}% — below 25% sustainability target.`,
        action: 'Increase composting capacity; activate Zone 5 composting yard.' });
    return a.sort((a, b) => (a.level === 'critical' ? -1 : 0) - (b.level === 'critical' ? -1 : 0));
  })();

  return (
    <div className={`app-layout${isDarkTheme ? '' : ' theme-light'}`}>
      <aside className="sidebar-panel" style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '12px' }}>
        <div className="sidebar-brand-centered" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', gap: '8px', paddingBottom: '14px', marginBottom: '0px', borderBottom: '1px solid var(--border-color)' }}>
          <div className="astrikos-logo-flex" style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
            <img src={logoAssetPath} alt="Astrikos Logo" style={{ height: '36px', width: 'auto', objectFit: 'contain' }} />
          </div>
          <div className="sidebar-title-group" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '3px' }}>
            <h2 style={{ fontSize: '17px', fontWeight: '800', color: '#f8fafc', margin: 0, letterSpacing: '0.3px' }}>Amaravati SWM</h2>
            <span style={{ fontSize: '9.5px', fontWeight: '600', color: '#38bdf8', letterSpacing: '1.8px', textTransform: 'uppercase' }}>INTEGRATED COMMAND HUB</span>
          </div>
        </div>

        <nav className="sidebar-nav" style={{ marginTop: '5px' }}>
          <button className={`nav-link ${currentTab === 'overview' ? 'active' : ''}`} onClick={() => setCurrentTab('overview')}><BarChart3 size={16} /> Executive Overview</button>
          <button className={`nav-link ${currentTab === 'fleet' ? 'active' : ''}`} onClick={() => setCurrentTab('fleet')}><Truck size={16} /> Fleet & Vehicles</button>
          <button className={`nav-link ${currentTab === 'workforce' ? 'active' : ''}`} onClick={() => setCurrentTab('workforce')}><Users size={16} /> Workforce & Drivers</button>
          <button className={`nav-link ${currentTab === 'grievances' ? 'active' : ''}`} onClick={() => setCurrentTab('grievances')}><ShieldAlert size={16} /> Grievance Deck</button>
          <button className={`nav-link ${currentTab === 'routes' ? 'active' : ''}`} onClick={() => setCurrentTab('routes')}><Map size={16} /> Route Intelligence</button>
          <button className={`nav-link ${currentTab === 'ops' ? 'active' : ''}`} onClick={() => setCurrentTab('ops')}><Activity size={16} /> Waste Collection Ops</button>
          <button className={`nav-link ${currentTab === 'transfer' ? 'active' : ''}`} onClick={() => setCurrentTab('transfer')}><HardDrive size={16} /> Transfer Stations</button>
          <button className={`nav-link ${currentTab === 'plants' ? 'active' : ''}`} onClick={() => setCurrentTab('plants')}><Factory size={16} /> Processing Plants</button>
        </nav>

        <button className="logout-btn" onClick={() => setIsAuthenticated(false)} style={{ marginTop: 'auto', marginBottom: '10px' }}>
          [→ Close Session
        </button>
      </aside>

      <main className="main-workspace">
        <header className="workspace-header-premium">
          <div className="header-left-greeting">
            <h1>AMARAVATI SMART SOLID WASTE MANAGEMENT SYSTEM</h1>
            <div className="admin-welcome-meta">
              <span>Good Morning, <strong>System Administrator</strong></span>
              <div className="location-badge">GIS Node Active</div>
            </div>
          </div>
          <div className="header-right-clock" style={{ display: 'flex', alignItems: 'center', gap: '10px', position: 'relative' }}>
            {/* Theme toggle — removed from here, placed beside bell below */}

            {/* Bell notification button */}
            <div style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
              <button
                onClick={() => { setShowNotifications(v => !v); setShowThresholdAlerts(false); setShowAiAdvisory(false); }}
                style={{ background: 'none', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', color: '#94a3b8', position: 'relative' }}
                title="Notifications"
              >
                <Bell size={16} style={{ color: kpiAlerts.length > 0 ? '#f59e0b' : '#64748b' }} />
                {kpiAlerts.filter(a => !dismissedAlerts.has(a.id)).length > 0 && (
                  <span style={{ position: 'absolute', top: '-4px', right: '-4px', width: '16px', height: '16px', background: '#ef4444', borderRadius: '50%', fontSize: '9px', fontWeight: '800', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #0f172a' }}>
                    {kpiAlerts.filter(a => !dismissedAlerts.has(a.id)).length}
                  </span>
                )}
              </button>
              {/* Notification dropdown */}
              {showNotifications && (
                <div
                  style={{ position: 'absolute', top: '110%', right: 0, zIndex: 9999, width: '360px', background: 'rgba(10,18,36,0.98)', backdropFilter: 'blur(18px)', border: '1px solid rgba(56,189,248,0.2)', borderRadius: '12px', boxShadow: '0 20px 60px rgba(0,0,0,0.8)', overflow: 'hidden' }}
                  onClick={e => e.stopPropagation()}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.03)' }}>
                    <Bell size={14} style={{ color: '#f59e0b' }} />
                    <span style={{ fontSize: '12px', fontWeight: '800', color: '#f8fafc', letterSpacing: '0.5px', flex: 1 }}>NOTIFICATIONS</span>
                    <span style={{ fontSize: '10px', color: '#64748b' }}>Priority-sorted</span>
                    <button onClick={() => setShowNotifications(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '16px', lineHeight: 1 }}>×</button>
                  </div>
                  <div style={{ maxHeight: '420px', overflowY: 'auto' }}>
                    {kpiAlerts.filter(a => !dismissedAlerts.has(a.id)).length === 0 ? (
                      <div style={{ padding: '20px 16px', textAlign: 'center', fontSize: '12px', color: '#475569' }}>✓ No active notifications</div>
                    ) : (
                      kpiAlerts.filter(a => !dismissedAlerts.has(a.id)).map((alert, i) => {
                        const isCrit = alert.level === 'critical';
                        return (
                          <div key={alert.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.04)', borderLeft: `3px solid ${isCrit ? '#ef4444' : '#f59e0b'}`, background: i === 0 && isCrit ? 'rgba(239,68,68,0.04)' : 'transparent' }}>
                            <span style={{ fontSize: '13px', flexShrink: 0, marginTop: '1px' }}>
                              <span style={{ width: 8, height: 8, borderRadius: '50%', background: isCrit ? '#ef4444' : '#f59e0b', display: 'inline-block' }} />
                            </span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: '10px', fontWeight: '800', color: isCrit ? '#ef4444' : '#f59e0b', letterSpacing: '0.4px', marginBottom: '2px' }}>
                                {isCrit ? 'CRITICAL' : 'WARNING'} · {alert.kpi}
                              </div>
                              <div style={{ fontSize: '11.5px', color: '#cbd5e1', lineHeight: 1.4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {alert.msg}
                              </div>
                            </div>
                            <button onClick={() => { setDismissedAlerts(prev => new Set([...prev, alert.id])); }} style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: '14px', flexShrink: 0, lineHeight: 1 }}>×</button>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div style={{ padding: '8px 16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    <button onClick={() => { setDismissedAlerts(new Set(kpiAlerts.map(a => a.id))); setShowNotifications(false); }} style={{ background: 'none', border: '1px solid rgba(255,255,255,0.07)', color: '#64748b', fontSize: '10px', padding: '4px 12px', borderRadius: '4px', cursor: 'pointer', width: '100%', fontWeight: '600' }}>Dismiss All</button>
                  </div>
                </div>
              )}
            </div>

            {/* Threshold alerts button — next to bell */}
            <div style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
              <button
                onClick={() => { setShowThresholdAlerts(v => !v); setShowNotifications(false); setShowAiAdvisory(false); }}
                style={{ background: 'none', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', color: '#94a3b8', position: 'relative' }}
                title="Threshold Alerts"
              >
                <AlertOctagon size={16} style={{ color: thresholdAlerts.length === 0 ? '#64748b' : thresholdAlerts.some(a => a.status === 'critical') ? '#ef4444' : '#f59e0b' }} />
                {thresholdAlerts.length > 0 && (
                  <span style={{ position: 'absolute', top: '-4px', right: '-4px', width: '16px', height: '16px', background: thresholdAlerts.some(a => a.status === 'critical') ? '#ef4444' : '#f59e0b', borderRadius: '50%', fontSize: '9px', fontWeight: '800', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #0f172a' }}>
                    {thresholdAlerts.length}
                  </span>
                )}
              </button>
              {/* Threshold alerts dropdown */}
              {showThresholdAlerts && (
                <div
                  style={{ position: 'absolute', top: '110%', right: 0, zIndex: 9999, width: '360px', background: 'rgba(10,18,36,0.98)', backdropFilter: 'blur(18px)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '12px', boxShadow: '0 20px 60px rgba(0,0,0,0.8)', overflow: 'hidden' }}
                  onClick={e => e.stopPropagation()}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.03)' }}>
                    <AlertOctagon size={14} style={{ color: '#f59e0b' }} />
                    <span style={{ fontSize: '12px', fontWeight: '800', color: '#f8fafc', letterSpacing: '0.5px', flex: 1 }}>THRESHOLD ALERTS</span>
                    <span style={{ fontSize: '10px', color: '#64748b' }}>Across all pages</span>
                    <button onClick={() => setShowThresholdAlerts(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '16px', lineHeight: 1 }}>×</button>
                  </div>
                  <div style={{ maxHeight: '420px', overflowY: 'auto' }}>
                    {thresholdAlerts.length === 0 ? (
                      <div style={{ padding: '20px 16px', textAlign: 'center', fontSize: '12px', color: '#475569' }}>✓ No KPIs currently breaching threshold</div>
                    ) : (
                      thresholdAlerts.map((alert, i) => {
                        const isCrit = alert.status === 'critical';
                        return (
                          <div key={alert.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.04)', borderLeft: `3px solid ${isCrit ? '#ef4444' : '#f59e0b'}`, background: i === 0 && isCrit ? 'rgba(239,68,68,0.04)' : 'transparent' }}>
                            <span style={{ fontSize: '13px', flexShrink: 0, marginTop: '1px' }}>
                              <span style={{ width: 8, height: 8, borderRadius: '50%', background: isCrit ? '#ef4444' : '#f59e0b', display: 'inline-block' }} />
                            </span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: '10px', fontWeight: '800', color: isCrit ? '#ef4444' : '#f59e0b', letterSpacing: '0.4px', marginBottom: '2px' }}>
                                {isCrit ? 'CRITICAL' : 'WARNING'} · {alert.page}
                              </div>
                              <div style={{ fontSize: '11.5px', color: '#cbd5e1', lineHeight: 1.4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {alert.label}{alert.value !== undefined && alert.value !== null ? ` — ${alert.value}` : ''}
                              </div>
                              <div style={{ fontSize: '10px', color: '#475569', marginTop: '2px' }}>{new Date(alert.ts).toLocaleTimeString()}</div>
                            </div>
                            <button onClick={() => dismissThresholdAlert(alert.id)} style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: '14px', flexShrink: 0, lineHeight: 1 }}>×</button>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div style={{ padding: '8px 16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    <button onClick={() => { clearThresholdAlerts(); setShowThresholdAlerts(false); }} style={{ background: 'none', border: '1px solid rgba(255,255,255,0.07)', color: '#64748b', fontSize: '10px', padding: '4px 12px', borderRadius: '4px', cursor: 'pointer', width: '100%', fontWeight: '600' }}>Dismiss All</button>
                  </div>
                </div>
              )}
            </div>

            {/* Theme toggle — beside bell */}
            <button
              onClick={() => setIsDarkTheme(v => !v)}
              title={isDarkTheme ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              style={{ background: isDarkTheme ? 'rgba(245,158,11,0.1)' : 'rgba(129,140,248,0.1)', border: `1px solid ${isDarkTheme ? 'rgba(245,158,11,0.4)' : 'rgba(129,140,248,0.4)'}`, borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', transition: 'all 0.2s', flexShrink: 0 }}
            >
              {isDarkTheme
                ? <><Sun size={15} style={{ color: '#f59e0b' }} /><span style={{ fontSize: '11px', fontWeight: '700', color: '#f59e0b' }}>Light</span></>
                : <><Moon size={15} style={{ color: '#818cf8' }} /><span style={{ fontSize: '11px', fontWeight: '700', color: '#818cf8' }}>Dark</span></>}
            </button>

            {/* ── AI Advisory button ── */}
            <div style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
              <button
                onClick={() => { setShowAiAdvisory(v => !v); setShowNotifications(false); setShowThresholdAlerts(false); }}
                style={{
                  background: showAiAdvisory ? 'rgba(99,102,241,0.15)' : 'none',
                  border: `1px solid ${showAiAdvisory ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.08)'}`,
                  borderRadius: '8px', padding: '6px 12px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '6px', color: '#94a3b8',
                  transition: 'all 0.2s',
                }}
                title="AI Advisory"
              >
                <Brain size={15} style={{ color: '#818cf8' }} />
                <span style={{ fontSize: '11px', fontWeight: '700', color: '#818cf8', letterSpacing: '0.4px' }}>AI</span>
              </button>

              {/* AI Advisory dropdown */}
              {showAiAdvisory && (
                <div
                  onClick={e => e.stopPropagation()}
                  style={{ position: 'absolute', top: '110%', right: 0, zIndex: 9999, width: '400px', background: 'rgba(8,15,30,0.98)', backdropFilter: 'blur(20px)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: '14px', boxShadow: '0 24px 64px rgba(0,0,0,0.85)', overflow: 'hidden' }}
                >
                  {/* Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 18px', borderBottom: '1px solid rgba(99,102,241,0.15)', background: 'rgba(99,102,241,0.06)' }}>
                    <Brain size={15} style={{ color: '#818cf8', flexShrink: 0 }} />
                    <span style={{ fontSize: '12px', fontWeight: '800', color: '#f8fafc', letterSpacing: '0.6px', flex: 1 }}>AI OPERATIONAL ADVISORY</span>
                    <span style={{ fontSize: '9px', fontWeight: '700', color: '#818cf8', background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', padding: '2px 8px', borderRadius: '10px' }}>LIVE</span>
                    <button onClick={() => setShowAiAdvisory(false)} style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: '16px', lineHeight: 1, padding: 0 }}>×</button>
                  </div>

                  {/* Advisory items derived from live KPI data */}
                  <div style={{ maxHeight: '480px', overflowY: 'auto', padding: '10px 0' }}>
                    {/* System score badge */}
                    <div style={{ margin: '6px 14px 10px', display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', background: aiScore >= 85 ? 'rgba(34,197,94,0.06)' : aiScore >= 75 ? 'rgba(245,158,11,0.06)' : 'rgba(239,68,68,0.06)', border: `1px solid ${aiScore >= 85 ? 'rgba(34,197,94,0.2)' : aiScore >= 75 ? 'rgba(245,158,11,0.2)' : 'rgba(239,68,68,0.2)'}`, borderRadius: '10px' }}>
                      <Zap size={16} style={{ color: aiScore >= 85 ? '#22c55e' : aiScore >= 75 ? '#f59e0b' : '#ef4444', flexShrink: 0 }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '10px', color: '#64748b', fontWeight: '700' }}>SYSTEM HEALTH INDEX</div>
                        <div style={{ fontSize: '20px', fontWeight: '800', color: '#f8fafc', lineHeight: 1.1 }}>{aiScore}<span style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>/100</span></div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '10px', fontWeight: '700', color: aiScore >= 85 ? '#22c55e' : aiScore >= 75 ? '#f59e0b' : '#ef4444' }}>{aiScore >= 85 ? 'OPTIMAL' : aiScore >= 75 ? 'DEGRADED' : 'CRITICAL'}</div>
                        <div style={{ fontSize: '9px', color: '#475569', marginTop: '2px' }}>Updated {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                      </div>
                    </div>

                    {/* Live advisory bullets — click for detail modal */}
                    {[
                      routeCompletion < 80 && { icon: 'route', color: '#ef4444', tag: 'CRITICAL', title: 'Route Completion Below Threshold',
                        body: `Zone 4 at ${(routeCompletion - 4.1).toFixed(1)}%. AI recommends NH-16 bypass route — saves ~18 min per trip. Deploy backup unit immediately.`,
                        detail: `Route completion in Zone 4 has dropped to ${(routeCompletion - 4.1).toFixed(1)}%, pulling the overall fleet average to ${routeCompletion.toFixed(1)}% against the 90% DPR target. The primary cause is a combination of NH-16 congestion and a single vehicle breakdown reported at 09:42. AI trajectory modelling suggests the completion rate will not self-recover without active intervention.`,
                        action: 'Deploy backup collection vehicle KL-09 to Zone 4 immediately. Enable NH-16 service road bypass on the route model. Contact Zone 4 supervisor — escalation code SR-204.',
                        operators: ['Supervisor Ravi Kumar (Zone 4)', 'Driver Prasad (Vehicle KL-09)', 'Dispatch Controller Meena'],
                      },
                      openGrievances > 10 && { icon: 'grievance', color: openGrievances > 15 ? '#ef4444' : '#f59e0b', tag: openGrievances > 15 ? 'CRITICAL' : 'WARNING', title: 'Grievance Backlog Escalating',
                        body: `${openGrievances} open tickets. Ward 6 is highest density. Proactive SMS dispatch to affected citizens will reduce new ticket volume by ~40%.`,
                        detail: `The current ${openGrievances} open grievance tickets exceed the SLA target of 10 open tickets at any time. Ward 6 accounts for 4 of these, all linked to missed collections on Tuesday and Thursday routes. Average resolution time this week is 6.2 hrs vs the 4 hr SLA. If unresolved within 2 hrs, escalation to the Municipal Commissioner's office is triggered automatically.`,
                        action: 'Assign grievance desk officer to Ward 6 tickets immediately. Initiate proactive SMS to all Ward 6 residents with expected collection time. Prioritise tickets #G-1042 and #G-1048 (marked Priority-1).',
                        operators: ['Grievance Officer Sunitha', 'Ward 6 Supervisor Bhaskar', 'Public Relations Officer Kavya'],
                      },
                      plantUtil > 85 && { icon: 'plant', color: plantUtil > 95 ? '#ef4444' : '#f59e0b', tag: plantUtil > 95 ? 'OVERLOAD' : 'CAUTION', title: 'Processing Plant Load Elevated',
                        body: `Plant at ${plantUtil.toFixed(1)}%. Activate Line C standby. Shift Line B start to 05:30 to distribute morning load. Risk of throughput bottleneck in ~2 hrs.`,
                        detail: `Plant utilisation at ${plantUtil.toFixed(1)}% exceeds the 85% warning threshold. Current inbound load projection for the next 2 hours is 42 MT/hr against a rated throughput of 48 MT/hr — leaving only a 14% buffer. Line C is on hot-standby and can be activated within 12 minutes. Historical data shows that utilisation above 90% for more than 90 minutes leads to conveyor backpressure and unplanned downtime.`,
                        action: 'Activate Line C standby capacity now. Notify Plant Manager Srinivas to reschedule Line B start to 05:30 from tomorrow. Divert next 2 inbound loads to Transfer Station 2 to reduce immediate pressure.',
                        operators: ['Plant Manager Srinivas', 'Line C Operator Venkat', 'Transfer Station 2 Supervisor Deepa'],
                      },
                      landfillDiversion < 28 && { icon: 'recycle', color: '#f59e0b', tag: 'ADVISORY', title: 'Landfill Diversion Below Target',
                        body: `${landfillDiversion.toFixed(1)}% vs 30% target. Zone 5 composting yard activation will recover ~3% diversion by next cycle.`,
                        detail: `Landfill diversion stands at ${landfillDiversion.toFixed(1)}%, below the AMRUT 30% target and DPR Q2 benchmark. The gap is primarily driven by Zone 5 composting yard remaining idle due to a pending operational clearance. Activating Zone 5 is estimated to add 8–10 MT/day of composting capacity, recovering ~3% diversion rate within one collection cycle. CO₂ avoidance benefit: +${(0.03 * liveWasteTons * 0.58).toFixed(1)} T CO₂e/day.`,
                        action: 'Expedite operational clearance for Zone 5 composting yard. Assign composting officer to initiate feed preparation. Report status to AMRUT node coordinator by 15:00 today.',
                        operators: ['Zone 5 Composting Officer Lakshmi', 'Environmental Compliance Officer Rao', 'AMRUT Coordinator Priya'],
                      },
                      actualVsTargetPct < 92 && { icon: 'velocity', color: '#38bdf8', tag: 'INSIGHT', title: 'Collection Velocity Optimisation',
                        body: `Running at ${actualVsTargetPct.toFixed(1)}% of 200T target. AI model predicts ${(liveWasteTons * 1.08).toFixed(1)}T by 18:00 if afternoon shift deploys on schedule.`,
                        detail: `Current collection stands at ${liveWasteTons} T (${actualVsTargetPct.toFixed(1)}% of daily 200T target). The AI velocity model forecasts ${(liveWasteTons * 1.08).toFixed(1)}T by 18:00 assuming standard afternoon shift deployment. The Ward 12 backlog of approximately ${(200 - liveWasteTons).toFixed(0)} T is the primary gap driver. Redeploying a compactor from Ward 3 (which is at 103% today) would close the gap within 90 minutes.`,
                        action: 'Confirm afternoon shift deployment is on schedule. Redeploy Ward 3 compactor KL-14 to Ward 12 for the 13:00–16:00 window. Monitor real-time collection feed for progress.',
                        operators: ['Afternoon Shift Supervisor Arjun', 'Driver KL-14 Operator Naresh', 'Ward 12 Sanitation Officer Geetha'],
                      },
                      { icon: 'fuel', color: '#22c55e', tag: 'EFFICIENCY', title: 'Fuel Optimisation Active',
                        body: `AI route model saved ~${((activeVehicles / 24) * 0.074 * 240).toFixed(0)}L fuel today via dynamic re-routing.`,
                        detail: `The AI route optimisation model has saved approximately ${((activeVehicles / 24) * 0.074 * 240).toFixed(0)} litres of diesel today by dynamically recalculating collection routes based on real-time bin fill-level data and traffic conditions. This translates to ₹${Math.round(((activeVehicles / 24) * 0.074 * 240) * 92).toLocaleString('en-IN')} in operational savings and avoidance of ~${(((activeVehicles / 24) * 0.074 * 240) * 0.00268).toFixed(1)} T CO₂e. Activating real-time traffic API integration (currently pending IT clearance) would improve savings by an estimated 12%.`,
                        action: 'Submit IT clearance request for real-time traffic API integration (Ref: IT-REQ-2026-084). Schedule route model re-calibration for next Monday at 06:00.',
                        operators: ['IT Officer Suresh', 'Route Model Analyst Divya', 'Fleet Operations Manager Kumar'],
                      },
                    ].filter(Boolean).map((item, i) => (
                      <button
                        key={i}
                        onClick={() => { setSelectedAdvisory(item); setShowAiAdvisory(false); }}
                        style={{ display: 'flex', gap: '12px', padding: '10px 18px', borderBottom: '1px solid rgba(255,255,255,0.04)', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', width: '100%', transition: 'background 0.15s' }}
                        onMouseEnter={e => e.currentTarget.style.background = `${item.color}08`}
                        onMouseLeave={e => e.currentTarget.style.background = 'none'}
                      >
                        <span style={{ flexShrink: 0, marginTop: '2px', color: item.color, opacity: 0.8 }}>
                          {item.icon === 'route'    && <Map size={14} />}
                          {item.icon === 'grievance' && <AlertTriangle size={14} />}
                          {item.icon === 'plant'     && <Factory size={14} />}
                          {item.icon === 'recycle'   && <RotateCcw size={14} />}
                          {item.icon === 'velocity'  && <Zap size={14} />}
                          {item.icon === 'fuel'      && <Fuel size={14} />}
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                            <span style={{ fontSize: '9px', fontWeight: '800', color: item.color, background: `${item.color}18`, padding: '1px 7px', borderRadius: '8px', border: `1px solid ${item.color}30` }}>{item.tag}</span>
                            <span style={{ fontSize: '11px', fontWeight: '700', color: '#e2e8f0' }}>{item.title}</span>
                            <span style={{ fontSize: '10px', color: '#334155', marginLeft: 'auto', flexShrink: 0 }}>›</span>
                          </div>
                          <p style={{ margin: 0, fontSize: '11px', color: '#64748b', lineHeight: 1.5 }}>{item.body}</p>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Footer */}
                  <div style={{ padding: '10px 18px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Sparkles size={11} style={{ color: '#818cf8' }} />
                    <span style={{ fontSize: '10px', color: '#475569' }}>Analysis based on live telemetry — refreshes every 3 seconds</span>
                  </div>
                </div>
              )}
            </div>

            <span className="live-timestamp-text">{new Date().toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })} | {liveClock}</span>
          </div>
        </header>

        <div className="workspace-scroll-tunnel" style={{ padding: '24px', paddingBottom: '80px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {currentTab === 'overview' && (
            <div className="animate-fade-in" style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>

              {/* ── LEFT COLUMN: KPI Grid + Sections ── */}
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '32px' }}>

              {/* POSITION 1: KPI DISPLAY GRID — 5 Executive KPIs */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingBottom: '10px', borderBottom: '1px solid rgba(56,189,248,0.15)', flexWrap: 'wrap' }}>
                <div style={{ fontSize: '20px', fontWeight: '700', color: '#f8fafc', letterSpacing: '1px', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <Target size={16} /> Executive Performance KPIs
                </div>
                {/* Inline attention ticker */}
                <div style={{ flex: 1, minWidth: 0 }}>
                {(() => {
                  const visible = kpiAlerts.filter(a => !dismissedAlerts.has(a.id));
                  if (visible.length === 0) return (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: '8px', padding: '5px 12px' }}>
                      <CheckCircle size={12} style={{ color: '#22c55e' }} />
                      <span style={{ fontSize: '11px', color: '#22c55e', fontWeight: '700' }}>All thresholds normal</span>
                    </div>
                  );
                  const idx = alertTickerIdx % visible.length;
                  const alert = visible[idx];
                  const isCrit = alert.level === 'critical';
                  const col = isCrit ? '#ef4444' : '#f59e0b';
                  return (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: `${col}10`, border: `1px solid ${col}40`, borderLeft: `4px solid ${col}`, borderRadius: '8px', padding: '5px 12px', overflow: 'hidden' }}>
                      <AlertTriangle size={13} style={{ color: col, flexShrink: 0, filter: `drop-shadow(0 0 4px ${col})` }} />
                      <span style={{ fontSize: '9px', fontWeight: '800', color: col, textTransform: 'uppercase', letterSpacing: '0.8px', flexShrink: 0 }}>ATTENTION</span>
                      <span style={{ fontSize: '9px', fontWeight: '700', color: col, flexShrink: 0, width: 8, height: 8, borderRadius: '50%', background: col, display: 'inline-block' }} />
                      <button onClick={() => setSelectedAlert(alert)} style={{ background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', padding: 0, flex: 1, overflow: 'hidden', minWidth: 0 }}>
                        <span style={{ fontSize: '11px', fontWeight: '600', color: '#f1f5f9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>{alert.kpi} — {alert.msg}</span>
                      </button>
                      <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                        <span style={{ fontSize: '10px', color: '#475569', fontFamily: 'monospace' }}>{idx+1}/{visible.length}</span>
                        <button onClick={() => setAlertTickerIdx(i => (i-1+visible.length)%visible.length)} style={{ background: 'none', border: `1px solid ${col}40`, borderRadius: '4px', padding: '2px 7px', fontSize: '12px', color: col, cursor: 'pointer' }}>‹</button>
                        <button onClick={() => setAlertTickerIdx(i => (i+1)%visible.length)} style={{ background: 'none', border: `1px solid ${col}40`, borderRadius: '4px', padding: '2px 7px', fontSize: '12px', color: col, cursor: 'pointer' }}>›</button>
                        <button onClick={() => setDismissedAlerts(prev => new Set([...prev, alert.id]))} style={{ background: 'none', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', fontSize: '10px', color: '#64748b', cursor: 'pointer', padding: '2px 6px' }}>✕</button>
                      </div>
                    </div>
                  );
                })()}
                </div>
              </div>
              <section style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '12px',
                width: '100%'
              }}>

                {/* ── COLLECTION TARGET ACHIEVEMENT ── */}
                <KpiExpandableCard
                  icon={<Target style={{ color: '#475569', flexShrink: 0 }} size={20} />}
                  label="COLLECTION TARGET"
                  value={`${actualVsTargetPct.toFixed(1)}%`}
                  status={kpiStatus(actualVsTargetPct, 90, 80)}
                  description="Measures how much of the city's 200-tonne daily waste collection target has been achieved so far today, aggregated across all 22 wards. A value above 90% indicates the shift is on track; below 80% triggers an escalation to deploy additional vehicles."
                  trend={+(actualVsTargetPct - 91.2).toFixed(1)}
                  trendSummary="vs 91.2% Mon avg · 7-day rolling window"
                  aiPrediction="98% probability of crossing 90% if afternoon shifts deploy on schedule."
                  onSelect={setSelectedKpi}
                  chartConfig={{
                    color: '#38bdf8',
                    xLabel: 'Day', yLabel: 'Target %', yUnit: '%',
                    data: [
                      { x: 'Mon', y: 91.2 }, { x: 'Tue', y: 93.5 }, { x: 'Wed', y: 89.8 },
                      { x: 'Thu', y: 95.1 }, { x: 'Fri', y: 92.7 }, { x: 'Sat', y: 90.4 },
                      { x: 'Today', y: actualVsTargetPct }
                    ]
                  }}
                  extra={
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: '800' }}>
                        <span style={{ color: '#64748b' }}>COLLECTED vs 200T TARGET</span>
                        <span style={{ color: actualVsTargetPct < 80 ? '#ef4444' : actualVsTargetPct < 90 ? '#eab308' : '#e2e8f0' }}>{liveWasteTons} T</span>
                      </div>
                      <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.06)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.min(actualVsTargetPct, 100)}%`, height: '100%', background: actualVsTargetPct < 80 ? '#ef4444' : actualVsTargetPct < 90 ? '#eab308' : '#cbd5e1', borderRadius: '3px', transition: 'width 0.5s ease' }} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8' }}>
                        <span>High: <strong style={{ color: '#e2e8f0' }}>Ward 4 &amp; 7</strong></span>
                        <span>Backlog: <strong style={{ color: '#ef4444' }}>Ward 12</strong></span>
                      </div>
                    </div>
                  }
                  insights="Daily target dips on Wed & Sat correlate with reduced morning-shift deployments. Ward 12 backlog requires immediate route augmentation to meet the 200T daily target."
                />

                {/* ── ROUTE COMPLETION RATE ── */}
                <KpiExpandableCard
                  icon={<CheckCircle style={{ color: '#475569', flexShrink: 0 }} size={20} />}
                  label="ROUTE COMPLETION"
                  value={`${routeCompletion.toFixed(1)}%`}
                  status={kpiStatus(routeCompletion, 90, 80)}
                  description="Tracks the share of GPS waypoints along each assigned collection route that have been confirmed as visited by the vehicle fleet in the current shift. Low completion in any zone signals a delay, breakdown or route deviation that requires immediate dispatcher attention."
                  trend={+(routeCompletion - 91.7).toFixed(1)}
                  trendSummary="Zone 4 at ~61% — primary drag on overall rate"
                  aiPrediction="NH-16 service road bypass saves 18 min; Zone 4 hits 85% by 16:00."
                  onSelect={setSelectedKpi}
                  chartConfig={{
                      color: '#38bdf8',
                      xLabel: 'Day', yLabel: 'Completion %', yUnit: '%',
                    data: [
                      { x: 'Mon', y: 90.1 }, { x: 'Tue', y: 93.8 }, { x: 'Wed', y: 88.5 },
                      { x: 'Thu', y: 94.2 }, { x: 'Fri', y: 91.7 }, { x: 'Sat', y: 89.3 },
                      { x: 'Today', y: routeCompletion }
                    ]
                  }}
                  insights="Zone 4 is the primary bottleneck at 61%. Alternate routing via NH-16 service road recovers ~18 min per trip. Remaining zones are above the 90% target."
                />

                {/* ── PLANT UTILIZATION RATE ── */}
                <KpiExpandableCard
                  icon={<Factory style={{ color: '#475569', flexShrink: 0 }} size={20} />}
                  label="PLANT UTILIZATION"
                  value={`${plantUtil.toFixed(1)}%`}
                  status={kpiStatus(plantUtil, 85, 95, 'above')}
                  description="Represents the combined live throughput of all active processing lines — compost, RDF, inert waste and biogas — expressed as a percentage of their combined rated capacity. Values above 85% indicate high load and may trigger standby line activation; values above 95% risk unplanned downtime."
                  trend={+(plantUtil - 83.0).toFixed(1)}
                  trendSummary="↑ +4.3% vs last week · Line C idle & available"
                  aiPrediction="Activating Line C standby keeps load below 90% through peak hours."
                  onSelect={setSelectedKpi}
                  chartConfig={{
                    color: '#38bdf8',
                    xLabel: 'Hour', yLabel: 'Utilization %', yUnit: '%',
                    data: [
                      { x: '06:00', y: 62 }, { x: '08:00', y: 78 }, { x: '10:00', y: 80 },
                      { x: '12:00', y: 72 }, { x: '14:00', y: 79 }, { x: '16:00', y: 73 },
                      { x: 'Now', y: plantUtil }
                    ]
                  }}
                  insights="Utilization above 85% warning threshold. Activating Line C standby and shifting Line B start time to 05:30 will reduce peak bottleneck risk significantly."
                />

                {/* ── OPEN GRIEVANCES ── */}
                <KpiExpandableCard
                  icon={<ShieldAlert style={{ color: '#475569', flexShrink: 0 }} size={20} />}
                  label="GRIEVANCES OPEN"
                  value={`${openGrievances} Pending`}
                  status={openGrievances > 15 ? 'critical' : openGrievances > 10 ? 'warning' : 'healthy'}
                  description="Total number of citizen-raised complaints currently open in the grievance portal, spanning missed collections, overflowing bins and sanitation hygiene issues. Each ticket has a 24-hour SLA; tickets pending beyond that automatically escalate to the ward supervisor and are flagged here."
                  trend={+(openGrievances - 8).toFixed(0)}
                  trendSummary="+3 since yesterday · Ward 6 complaint hotspot"
                  aiPrediction="Proactive SMS alerts reduce new ticket creation by ~40% — deploy now."
                  onSelect={setSelectedKpi}
                  chartConfig={{
                      color: '#38bdf8',
                      xLabel: 'Day', yLabel: 'Tickets', yUnit: '',
                    data: [
                      { x: 'Mon', y: 12 }, { x: 'Tue', y: 9 }, { x: 'Wed', y: 14 },
                      { x: 'Thu', y: 11 }, { x: 'Fri', y: 7 }, { x: 'Sat', y: 5 },
                      { x: 'Today', y: openGrievances }
                    ]
                  }}
                  insights="Grievance spike linked to missed collections in Ward 6. Proactive citizen notification 30 min before delays can reduce new ticket creation by ~40%."
                />

                {/* ── AVG FLEET UTILIZATION RATE ── */}
                <KpiExpandableCard
                  icon={<Truck style={{ color: '#475569', flexShrink: 0 }} size={20} />}
                  label="FLEET UTILIZATION"
                  value={`${fleetPct.toFixed(1)}%`}
                  status={fleetPct < 70 ? 'critical' : fleetPct < 85 ? 'warning' : 'healthy'}
                  description="Average fleet utilization rate measures what percentage of the sanctioned vehicle fleet is operationally active in the current shift. A value above 85% meets the AMRUT 2.0 fleet availability KPI. Values below 70% trigger escalation to the depot manager for emergency dispatch of reserve units."
                  trend={+(fleetPct - 83.3).toFixed(1)}
                  trendSummary={`${activeVehicleCount}/${totalVehicles} vehicles active · data from vehicles table`}
                  aiPrediction={`Activating 2 reserve units raises utilization to ${((activeVehicleCount + 2) / totalVehicles * 100).toFixed(1)}% — above 85% AMRUT threshold.`}
                  onSelect={setSelectedKpi}
                  chartConfig={{
                    color: '#38bdf8',
                    xLabel: 'Day', yLabel: 'Utilization %', yUnit: '%',
                    data: [
                      { x: 'Mon', y: 87.5 }, { x: 'Tue', y: 91.7 }, { x: 'Wed', y: 79.2 },
                      { x: 'Thu', y: 83.3 }, { x: 'Fri', y: 88.0 }, { x: 'Sat', y: 75.0 },
                      { x: 'Today', y: fleetPct }
                    ]
                  }}
                  extra={
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: '800' }}>
                        <span style={{ color: '#64748b' }}>ACTIVE / TOTAL</span>
                        <span style={{ color: fleetPct < 70 ? '#ef4444' : fleetPct < 85 ? '#eab308' : '#e2e8f0' }}>{activeVehicleCount} / {totalVehicles}</span>
                      </div>
                      <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.06)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.min(fleetPct, 100)}%`, height: '100%', background: fleetPct < 70 ? '#ef4444' : fleetPct < 85 ? '#eab308' : '#cbd5e1', borderRadius: '3px', transition: 'width 0.5s ease' }} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8' }}>
                        <span>In maintenance: <strong style={{ color: '#e2e8f0' }}>{Math.max(totalVehicles - activeVehicleCount - (liveVehicles.filter(v=>v.status==='offline').length||0), 0)} units</strong></span>
                        <span>Offline: <strong style={{ color: '#e2e8f0' }}>{liveVehicles.filter(v=>v.status==='offline'||v.status==='inactive').length} units</strong></span>
                      </div>
                    </div>
                  }
                  insights="Assets #07 and #18 are in scheduled maintenance. Fleet utilization dips on Wednesdays and Saturdays correlate with reduced morning-shift deployments. Reserve pool activation takes ~20 min."
                />

                {/* ── WEIGHBRIDGE MONITORING ── */}
                <KpiExpandableCard
                  icon={<Scale style={{ color: '#475569', flexShrink: 0 }} size={20} />}
                  label="WEIGHBRIDGE OPS"
                  value={liveWeighbridge ? `${liveWeighbridge.totalTonnage} T` : `${liveWasteTons.toFixed(1)} T`}
                  status={liveWeighbridge && liveWeighbridge.tripsCompleted > 0 ? 'healthy' : 'warning'}
                  description="Weighbridge monitoring tracks the total verified inbound tonnage at the transfer station, cross-referenced with the GPS trip log to detect unweighed loads and ghost trips. Each vehicle must log a weighbridge crossing per shift; missing crossings within 4 hours trigger a 'missed-transfer' exception."
                  trend={+(liveWasteTons - 185.4).toFixed(1)}
                  trendSummary={liveWeighbridge ? `${liveWeighbridge.tripsCompleted} trips logged · Last: ${new Date(liveWeighbridge.lastCrossing).toLocaleTimeString()}` : 'Socket offline — using estimated tonnage'}
                  aiPrediction="2 weighbridge timeouts detected — worth ~3 pts each on AI Operational Score. Resolve connectivity to restore real-time crossing validation."
                  onSelect={setSelectedKpi}
                  chartConfig={{
                      color: '#38bdf8',
                      xLabel: 'Hour', yLabel: 'Tonnage (T)', yUnit: 'T',
                    data: [
                      { x: '06:00', y: 18.2 }, { x: '08:00', y: 42.5 }, { x: '10:00', y: 87.3 },
                      { x: '12:00', y: 128.6 }, { x: '14:00', y: 163.1 }, { x: '16:00', y: 191.4 },
                      { x: 'Now', y: liveWasteTons }
                    ]
                  }}
                  extra={
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: '800' }}>
                        <span style={{ color: '#64748b' }}>TRIPS LOGGED TODAY</span>
                        <span style={{ color: '#e2e8f0' }}>{liveWeighbridge ? liveWeighbridge.tripsCompleted : '—'}</span>
                      </div>
                      <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.06)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.min((liveWasteTons / 200) * 100, 100)}%`, height: '100%', background: '#38bdf8', borderRadius: '3px', transition: 'width 0.5s ease' }} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8' }}>
                        <span>Target: <strong style={{ color: '#e2e8f0' }}>200 T/day</strong></span>
                        <span>Unweighed: <strong style={{ color: '#f59e0b' }}>2 loads</strong></span>
                      </div>
                    </div>
                  }
                  insights="2 weighbridge timeout events today — likely connectivity dropout on Terminal 2. Resolving this raises AI Operational Score by ~6 pts. Historical average: 0.4 timeouts/day."
                />

                {/* ── SMART SENSOR BINS ── */}
                <KpiExpandableCard
                  icon={<Monitor style={{ color: '#475569', flexShrink: 0 }} size={20} />}
                  label="SMART SENSOR BINS"
                  value="8 / 10 Online"
                  status="warning"
                  description="Smart IoT bins are equipped with ultrasonic fill-level sensors that transmit real-time capacity data every 15 minutes. This KPI tracks the number of sensor-equipped bins that are actively reporting versus offline. High fill-level alerts (>80%) automatically create a priority dispatch request in the fleet management system."
                  trend={-2}
                  trendSummary="2 sensor dropouts · Cluster B12 at 92% fill — dispatch queued"
                  aiPrediction="Cluster B12 Admin Core projected to overflow in 90 min — pre-emptive dispatch active."
                  onSelect={setSelectedKpi}
                  chartConfig={{
                    color: '#38bdf8',
                    xLabel: 'Hour', yLabel: 'Avg Fill %', yUnit: '%',
                    data: [
                      { x: '06:00', y: 22 }, { x: '08:00', y: 38 }, { x: '10:00', y: 55 },
                      { x: '12:00', y: 74 }, { x: '14:00', y: 81 }, { x: '16:00', y: 68 },
                      { x: 'Now', y: 72 }
                    ]
                  }}
                  extra={
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                      {[{label:'B12 — Admin Core', fill:92, color:'#ef4444'},{label:'A01 — Vijayawada Gate', fill:87, color:'#ef4444'},{label:'C01 — Amaravati Mkt', fill:78, color:'#f59e0b'},{label:'D02 — Nelapadu Jn', fill:72, color:'#f59e0b'}].map(b => (
                        <div key={b.label}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', fontWeight: '700', marginBottom: '3px' }}>
                            <span style={{ color: '#64748b' }}>{b.label}</span><span style={{ color: b.color }}>{b.fill}%</span>
                          </div>
                          <div style={{ height: '3px', background: 'rgba(255,255,255,0.06)', borderRadius: '2px', overflow: 'hidden' }}>
                            <div style={{ width: `${b.fill}%`, height: '100%', background: b.color, borderRadius: '2px' }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  }
                  insights="Lunchtime commercial activity drives fill-rate spikes in the Admin Core cluster every Tuesday and Thursday. Adding 2 intermediate compaction vehicles to the core route reduces overflow by ~78%."
                />

                {/* ── RFID BIN TAG COVERAGE ── */}
                <KpiExpandableCard
                  icon={<Zap style={{ color: '#475569', flexShrink: 0 }} size={20} />}
                  label="RFID TAG COVERAGE"
                  value="94.2%"
                  status="healthy"
                  description="Tracks the percentage of designated bin collection points that have been confirmed as visited by an RFID reader-equipped vehicle in the current shift. Each vehicle carries a mounted RFID reader that logs a tag read when the truck passes within 1.5 m of a bin, providing tamper-proof proof-of-service and eliminating manual trip logs."
                  trend={+1.8}
                  trendSummary="326 / 346 bin tags read this shift · 20 missed in Ward 12 & 17"
                  aiPrediction="Deploying 1 additional reader-equipped vehicle in Ward 12 closes the coverage gap by end of shift."
                  onSelect={setSelectedKpi}
                  chartConfig={{
                    color: '#a855f7',
                    xLabel: 'Day', yLabel: 'Coverage %', yUnit: '%',
                    data: [
                      { x: 'Mon', y: 91.5 }, { x: 'Tue', y: 93.8 }, { x: 'Wed', y: 89.1 },
                      { x: 'Thu', y: 95.3 }, { x: 'Fri', y: 92.4 }, { x: 'Sat', y: 88.7 },
                      { x: 'Today', y: 94.2 }
                    ]
                  }}
                  extra={
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: '800' }}>
                        <span style={{ color: '#64748b' }}>TAGS READ / TOTAL</span>
                        <span style={{ color: '#e2e8f0' }}>326 / 346</span>
                      </div>
                      <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.06)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ width: '94.2%', height: '100%', background: '#38bdf8', borderRadius: '3px' }} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8' }}>
                        <span>Missed: <strong style={{ color: '#e2e8f0' }}>Ward 12 &amp; 17</strong></span>
                        <span>Readers: <strong style={{ color: '#e2e8f0' }}>18 vehicles</strong></span>
                      </div>
                    </div>
                  }
                  insights="RFID coverage gaps consistently occur in Wards 12 and 17 due to narrow access roads. Installing fixed RFID readers at ward entry checkpoints would boost coverage to 99.1% without vehicle modification."
                />

              </section>

              </div>


          {/* ── ALERT DETAIL POPUP ── */}
          {selectedAlert && (() => {
            const al = selectedAlert;
            const isCrit = al.level === 'critical';
            const col = isCrit ? '#ef4444' : '#f59e0b';
            const bg  = isCrit ? 'rgba(239,68,68,0.07)' : 'rgba(245,158,11,0.05)';
            // Derive contextual insights per KPI
            const insightMap = {
              'Route Completion':      [`Zone 4 currently at ${(routeCompletion - 4.1).toFixed(1)}% — lowest in network.`, `NH-16 bypass saves ~18 min per trip through the sector.`, `2 vehicles are awaiting dispatch that could plug the gap immediately.`],
              'Smart Bins':            [`Sector 7 cellular gateway is the root cause of the offline cluster.`, `Cluster B12 fill-level is at 94% — overflow risk within ~90 min.`, `OTA firmware patch is queued; field dispatch would restore connectivity faster.`],
              'Fleet Availability':    [`Assets #07 and #18 are in scheduled maintenance — ETA back 14:30.`, `Remaining fleet running at ${fleetPct.toFixed(0)}% utilization against 85% target.`, `Reserve pool has 3 units available — activation takes ~20 min.`],
              'Plant Utilization':     [`Line B is running at rated capacity; Line C is on hot-standby.`, `Peak throughput window is 09:00–13:00; scheduling additional load now risks bottleneck.`, `Shifting Line C activation forward by 30 min adds 18 MT/hr buffer capacity.`],
              'Waste Collection':      [`Ward 12 backlog accounts for ~${(200 - liveWasteTons).toFixed(0)}T gap against daily target.`, `Afternoon shift deployment ETA is on schedule — target achievable by 18:00.`, `Compactor redeployment from Ward 3 (low density today) to Ward 12 would close the gap.`],
              'Grievances':            [`Ward 6 has 4 active tickets — all linked to missed collections on Tue & Thu.`, `Average resolution time this week is 6.2 hrs vs 4 hr SLA target.`, `Proactive SMS dispatch to Ward 6 residents showed 38% ticket reduction in the May pilot.`],
              'AI Operational Score':  [`2 weighbridge timeouts are the primary score drag — worth ~3 pts each.`, `Sensor dropout events in Sector 5 account for the remaining gap.`, `Resolving connectivity issues raises projected score to 97 by EOD.`],
              'Active Drivers':        [`${13 - activeDrivers} operators below minimum shift coverage requirement.`, `Standby crew can be mobilised in ~35 min if dispatched now.`, `Reassigning 1 driver from the low-density Ward 2 route covers the gap immediately.`],
            };
            const insights = insightMap[al.kpi] || [`${al.msg}`, al.action, `Impact level: ${al.impact}`];
            return (
              <>
                {/* Backdrop */}
                <div
                  onClick={() => setSelectedAlert(null)}
                  style={{ position: 'fixed', inset: 0, zIndex: 9100, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}
                />
                {/* Popup card — centred */}
                <div style={{
                  position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                  zIndex: 9101, width: '460px', maxWidth: '94vw',
                  background: 'rgba(8,14,28,0.98)', backdropFilter: 'blur(24px)',
                  border: `1px solid ${col}44`, borderRadius: '16px',
                  boxShadow: `0 32px 80px rgba(0,0,0,0.9), 0 0 0 1px ${col}18`,
                  animation: 'slideInRight 0.2s ease-out',
                  overflow: 'hidden',
                }}>
                  {/* Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px 20px', background: bg, borderBottom: `1px solid ${col}22` }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: `${col}15`, border: `1px solid ${col}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <AlertTriangle size={16} style={{ color: col }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '10px', fontWeight: '800', color: col, letterSpacing: '0.6px', textTransform: 'uppercase' }}>{isCrit ? 'Critical Alert' : 'Warning Alert'} · Impact: {al.impact}</div>
                      <div style={{ fontSize: '15px', fontWeight: '800', color: '#f8fafc', marginTop: '1px' }}>{al.kpi}</div>
                    </div>
                    <button onClick={() => setSelectedAlert(null)} style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: '22px', lineHeight: 1, padding: 0, flexShrink: 0 }}>×</button>
                  </div>

                  {/* Alert message */}
                  <div style={{ padding: '16px 20px', borderBottom: `1px solid rgba(255,255,255,0.05)` }}>
                    <p style={{ margin: 0, fontSize: '13px', color: '#cbd5e1', lineHeight: 1.6 }}>{al.msg}</p>
                  </div>

                  {/* Insights */}
                  <div style={{ padding: '14px 20px', borderBottom: `1px solid rgba(255,255,255,0.05)` }}>
                    <div style={{ fontSize: '10px', fontWeight: '800', color: '#64748b', letterSpacing: '0.7px', marginBottom: '10px' }}>SITUATIONAL INSIGHTS</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {insights.map((txt, i) => (
                        <div key={i} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                          <span style={{ width: '18px', height: '18px', borderRadius: '50%', background: `${col}18`, border: `1px solid ${col}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: '800', color: col, flexShrink: 0, marginTop: '1px' }}>{i + 1}</span>
                          <span style={{ fontSize: '12.5px', color: '#94a3b8', lineHeight: 1.5 }}>{txt}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recommended action */}
                  <div style={{ padding: '14px 20px', background: 'rgba(168,85,247,0.04)', borderBottom: `1px solid rgba(168,85,247,0.1)` }}>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                      <Sparkles size={14} style={{ color: '#a855f7', flexShrink: 0, marginTop: '1px' }} />
                      <div>
                        <div style={{ fontSize: '10px', fontWeight: '800', color: '#a855f7', letterSpacing: '0.5px', marginBottom: '4px' }}>RECOMMENDED ACTION</div>
                        <p style={{ margin: 0, fontSize: '12.5px', color: '#c4b5fd', lineHeight: 1.5 }}>{al.action}</p>
                      </div>
                    </div>
                  </div>

                  {/* Footer buttons */}
                  <div style={{ display: 'flex', gap: '8px', padding: '12px 20px' }}>
                    <button
                      onClick={() => { setDismissedAlerts(prev => new Set([...prev, al.id])); setSelectedAlert(null); }}
                      style={{ flex: 1, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', fontSize: '12px', fontWeight: '600', padding: '8px 0', borderRadius: '8px', cursor: 'pointer' }}
                    >Dismiss Alert</button>
                    <button
                      onClick={() => setSelectedAlert(null)}
                      style={{ flex: 2, background: `${col}18`, border: `1px solid ${col}40`, color: col, fontSize: '12px', fontWeight: '700', padding: '8px 0', borderRadius: '8px', cursor: 'pointer' }}
                    >Acknowledged — Take Action ›</button>
                  </div>
                </div>
              </>
            );
          })()}

          {/* ── AI ADVISORY DETAIL MODAL ── */}
          {selectedAdvisory && (() => {
            const adv = selectedAdvisory;
            const operators = adv.operators || [];
            const isAssigned = !!assignedOperator;
            return (
              <>
                <div onClick={() => { setSelectedAdvisory(null); setAssignedOperator(null); }}
                  style={{ position: 'fixed', inset: 0, zIndex: 9200, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)' }} />
                <div style={{
                  position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
                  zIndex: 9201, width: '520px', maxWidth: '95vw',
                  background: 'rgba(8,14,28,0.99)', backdropFilter: 'blur(24px)',
                  border: `1px solid ${adv.color}44`, borderRadius: '16px',
                  boxShadow: `0 40px 100px rgba(0,0,0,0.9), 0 0 0 1px ${adv.color}18`,
                  overflow: 'hidden', animation: 'slideInRight 0.22s ease-out',
                  display: 'flex', flexDirection: 'column', maxHeight: '90vh',
                }}>
                  {/* Header */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', padding: '18px 20px', background: `${adv.color}08`, borderBottom: `1px solid ${adv.color}22`, flexShrink: 0 }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: `${adv.color}15`, border: `1px solid ${adv.color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0 }}>{adv.icon}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '9px', fontWeight: '800', color: adv.color, background: `${adv.color}18`, padding: '2px 8px', borderRadius: '8px', border: `1px solid ${adv.color}30` }}>{adv.tag}</span>
                        <span style={{ fontSize: '9px', color: '#475569', fontWeight: '600' }}>AI OPERATIONAL ADVISORY</span>
                      </div>
                      <div style={{ fontSize: '15px', fontWeight: '800', color: '#f8fafc', marginTop: '4px', lineHeight: 1.3 }}>{adv.title}</div>
                    </div>
                    <button onClick={() => { setSelectedAdvisory(null); setAssignedOperator(null); }} style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: '22px', lineHeight: 1, padding: 0, flexShrink: 0 }}>×</button>
                  </div>

                  {/* Scrollable body */}
                  <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0 }}>
                    {/* Detailed analysis */}
                    <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <div style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', letterSpacing: '0.8px', marginBottom: '8px' }}>DETAILED ANALYSIS</div>
                      <p style={{ margin: 0, fontSize: '13px', color: '#cbd5e1', lineHeight: 1.7 }}>{adv.detail}</p>
                    </div>

                    {/* Recommended action */}
                    <div style={{ padding: '14px 20px', background: 'rgba(168,85,247,0.04)', borderBottom: '1px solid rgba(168,85,247,0.1)' }}>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                        <Sparkles size={14} style={{ color: '#a855f7', flexShrink: 0, marginTop: '1px' }} />
                        <div>
                          <div style={{ fontSize: '10px', fontWeight: '700', color: '#a855f7', letterSpacing: '0.8px', marginBottom: '6px' }}>RECOMMENDED ACTION</div>
                          <p style={{ margin: 0, fontSize: '12.5px', color: '#c4b5fd', lineHeight: 1.6 }}>{adv.action}</p>
                        </div>
                      </div>
                    </div>

                    {/* Assign operator */}
                    <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <div style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', letterSpacing: '0.8px', marginBottom: '10px' }}>ASSIGN OPERATOR FOR RESOLUTION</div>
                      {isAssigned ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px', background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: '10px' }}>
                          <CheckCircle size={16} style={{ color: '#22c55e', flexShrink: 0 }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '12px', fontWeight: '700', color: '#22c55e' }}>Work order sent to {assignedOperator}</div>
                            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>Message delivered via SMS & dashboard notification at {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                          </div>
                          <button onClick={() => setAssignedOperator(null)} style={{ background: 'none', border: '1px solid rgba(255,255,255,0.1)', color: '#475569', fontSize: '10px', padding: '3px 8px', borderRadius: '4px', cursor: 'pointer' }}>Reassign</button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {operators.map(op => (
                            <button
                              key={op}
                              onClick={() => setAssignedOperator(op)}
                              style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 14px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s', color: '#e2e8f0' }}
                              onMouseEnter={e => { e.currentTarget.style.background = `${adv.color}10`; e.currentTarget.style.borderColor = `${adv.color}40`; }}
                              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
                            >
                              <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: `${adv.color}18`, border: `1px solid ${adv.color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '700', color: adv.color, flexShrink: 0 }}>
                                {op.split(' ').filter(w => /[A-Z]/.test(w[0])).slice(0, 2).map(w => w[0]).join('')}
                              </div>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontSize: '12px', fontWeight: '600', color: '#f8fafc' }}>{op}</div>
                                <div style={{ fontSize: '10px', color: '#475569', marginTop: '1px' }}>Tap to assign & send work order</div>
                              </div>
                              <span style={{ fontSize: '12px', color: '#475569' }}>→</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Footer */}
                  <div style={{ padding: '12px 20px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', gap: '8px', flexShrink: 0 }}>
                    <button onClick={() => { setSelectedAdvisory(null); setAssignedOperator(null); }}
                      style={{ flex: 1, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', fontSize: '12px', fontWeight: '600', padding: '9px 0', borderRadius: '8px', cursor: 'pointer' }}>
                      Close
                    </button>
                    {!isAssigned && (
                      <button onClick={() => setAssignedOperator(operators[0])}
                        style={{ flex: 2, background: `${adv.color}18`, border: `1px solid ${adv.color}40`, color: adv.color, fontSize: '12px', fontWeight: '700', padding: '9px 0', borderRadius: '8px', cursor: 'pointer' }}>
                        Assign Lead Operator & Send Work Order ›
                      </button>
                    )}
                  </div>
                </div>
              </>
            );
          })()}

          </div>
          )}
          {/* end of first overview (two-column) block */}

          {/* ── GRAPH EXPAND MODAL ── */}
          {selectedGraph && (() => {
            const d = isDarkTheme;
            const modalBg   = d ? 'rgba(8,14,28,0.99)'   : '#ffffff';
            const border    = d ? 'rgba(255,255,255,0.1)' : '#e2e8f0';
            const border2   = d ? 'rgba(255,255,255,0.07)' : '#e2e8f0';
            const headBg    = d ? 'rgba(255,255,255,0.02)' : '#f8fafc';
            const labelClr  = d ? '#475569' : '#334155';
            const headingClr= d ? '#f8fafc' : '#0f172a';
            const mutedClr  = d ? '#64748b' : '#475569';
            return (
            <>
              <div onClick={() => setSelectedGraph(null)} style={{ position: 'fixed', inset: 0, zIndex: 9000, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }} />
              <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', zIndex: 9001, width: 'min(820px, 92vw)', background: modalBg, border: `1px solid ${border}`, borderRadius: 14, boxShadow: '0 32px 80px rgba(0,0,0,0.9)', overflow: 'hidden', animation: 'fadeIn 0.2s ease-out' }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 22px', borderBottom: `1px solid ${border2}`, background: headBg }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 10, color: labelClr, fontWeight: 800, letterSpacing: '0.8px', textTransform: 'uppercase' }}>Overview Mode — Graph Drill-Down</div>
                    <div style={{ fontSize: 15, color: headingClr, fontWeight: 800, marginTop: 2 }}>{selectedGraph.label}</div>
                  </div>
                  <span style={{ fontSize: 10, color: mutedClr, background: d ? 'rgba(255,255,255,0.04)' : '#f1f5f9', border: `1px solid ${border2}`, padding: '3px 10px', borderRadius: 4, fontWeight: 700 }}>Drag the scrub handle to inspect values</span>
                  <button onClick={() => setSelectedGraph(null)} style={{ background: 'none', border: `1px solid ${border2}`, color: mutedClr, cursor: 'pointer', fontSize: 14, borderRadius: 4, padding: '4px 10px', fontWeight: 700 }}>✕ CLOSE</button>
                </div>
                {/* Expanded chart */}
                <div style={{ padding: '28px 32px' }}>
                  <MiniScrubChart
                    data={selectedGraph.chartConfig.data}
                    xLabel={selectedGraph.chartConfig.xLabel}
                    yLabel={selectedGraph.chartConfig.yLabel}
                    yUnit={selectedGraph.chartConfig.yUnit}
                    color={selectedGraph.chartConfig.color}
                    accentColor={mutedClr}
                    expandedMode
                  />
                </div>
                <div style={{ padding: '10px 22px 16px', borderTop: `1px solid ${d ? 'rgba(255,255,255,0.05)' : '#e2e8f0'}`, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  {selectedGraph.chartConfig.data.map((d2, i) => (
                    <div key={i} style={{ textAlign: 'center', minWidth: 44 }}>
                      <div style={{ fontSize: 11, fontWeight: 800, color: headingClr }}>{d2.y}<span style={{ fontSize: 9, color: labelClr, fontWeight: 400 }}>{selectedGraph.chartConfig.yUnit}</span></div>
                      <div style={{ fontSize: 9, color: labelClr, marginTop: 2 }}>{d2.x}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
            );
          })()}

          {/* ── KPI DETAIL DRAWER (fixed, works across all tabs) ── */}
          {selectedKpi && (() => {
            const kpi = selectedKpi;
            const d = isDarkTheme;
            const isCritical = kpi.status === 'critical';
            const isWarn     = kpi.status === 'warn' || kpi.status === 'warning';
            const statusColor = isCritical ? '#ef4444' : isWarn ? '#f59e0b' : '#38bdf8';
            // Value number matches the status dot's severity colour in both themes
            const valueColor = isCritical ? (d ? '#ef4444' : '#b91c1c')
                              : isWarn     ? (d ? '#f59e0b' : '#b45309')
                              : d ? '#f8fafc' : '#0f172a';

            const panelBg    = d ? 'rgba(8,14,28,0.99)'   : '#ffffff';
            const border     = d ? 'rgba(255,255,255,0.08)' : '#e2e8f0';
            const headBg     = d ? 'rgba(255,255,255,0.02)' : '#f8fafc';
            const secBg       = d ? 'rgba(255,255,255,0.02)' : '#f8fafc';
            const secBg2      = d ? 'rgba(255,255,255,0.03)' : '#f1f5f9';
            const secBorder   = d ? 'rgba(255,255,255,0.06)' : '#e2e8f0';
            const secBorder2  = d ? 'rgba(255,255,255,0.07)' : '#e2e8f0';
            const labelClr    = d ? '#475569' : '#334155';
            const headingClr  = d ? '#f8fafc' : '#0f172a';
            const bodyClr     = d ? '#cbd5e1' : '#1e293b';
            const mutedClr    = d ? '#64748b' : '#334155';
            const mutedClr2   = d ? '#94a3b8' : '#334155';
            const chartBg     = d ? 'rgba(10,16,32,0.6)' : '#f8fafc';

            return (
              <>
                <div onClick={() => setSelectedKpi(null)} style={{ position: 'fixed', inset: 0, zIndex: 8000, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }} />
                <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: '420px', zIndex: 8001, background: panelBg, backdropFilter: 'blur(20px)', borderLeft: `1px solid ${border}`, boxShadow: '-20px 0 60px rgba(0,0,0,0.7)', display: 'flex', flexDirection: 'column', animation: 'slideInRight 0.25s ease-out' }}>
                  {/* Drawer header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '18px 20px', borderBottom: `1px solid ${secBorder2}`, background: headBg }}>
                    <span style={{ flexShrink: 0, opacity: 0.5 }}>{kpi.icon}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '10px', fontWeight: '800', color: labelClr, letterSpacing: '0.8px', textTransform: 'uppercase' }}>KPI Detail View</div>
                      <div style={{ fontSize: '14px', fontWeight: '800', color: headingClr }}>{kpi.label}</div>
                    </div>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: statusColor, flexShrink: 0 }} />
                    <span style={{ fontSize: '10px', fontWeight: '800', color: mutedClr, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{(kpi.status || 'healthy')}</span>
                    <button onClick={() => setSelectedKpi(null)} style={{ background: 'none', border: 'none', color: mutedClr, cursor: 'pointer', fontSize: '22px', lineHeight: 1, padding: '0 4px', flexShrink: 0 }}>×</button>
                  </div>
                  <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {/* Current value */}
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', padding: '16px', background: secBg, borderRadius: '10px', border: `1px solid ${secBorder2}` }}>
                      <div>
                        <div style={{ fontSize: '11px', color: labelClr, fontWeight: '700', letterSpacing: '0.5px', marginBottom: '4px', textTransform: 'uppercase' }}>Current Value</div>
                        <div style={{ fontSize: '32px', fontWeight: '800', color: valueColor, lineHeight: 1 }}>{kpi.value}</div>
                      </div>
                      {kpi.trend !== null && kpi.trend !== undefined && (
                        <div style={{ marginBottom: '4px' }}>
                          <div style={{ fontSize: '10px', color: labelClr, fontWeight: '700', marginBottom: 2, textTransform: 'uppercase' }}>vs Prior Period</div>
                          <span style={{ fontSize: '13px', fontWeight: '800', color: kpi.trend >= 0 ? '#38bdf8' : '#ef4444' }}>
                            {kpi.trend >= 0 ? '+' : ''}{kpi.trend.toFixed(1)}%
                          </span>
                        </div>
                      )}
                    </div>
                    {kpi.description && (
                      <div style={{ padding: '14px 16px', background: secBg, borderRadius: '10px', border: `1px solid ${secBorder}` }}>
                        <div style={{ fontSize: '10px', fontWeight: '800', color: mutedClr, letterSpacing: '0.6px', marginBottom: '8px', textTransform: 'uppercase' }}>About this KPI</div>
                        <p style={{ margin: 0, fontSize: '13px', color: bodyClr, lineHeight: 1.75, fontWeight: '400' }}>{kpi.description}</p>
                      </div>
                    )}
                    {kpi.trendSummary && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', background: secBg, borderRadius: '8px', border: `1px solid ${secBorder}` }}>
                        <div style={{ width: 3, alignSelf: 'stretch', background: d ? 'rgba(255,255,255,0.15)' : '#cbd5e1', borderRadius: 2, flexShrink: 0 }} />
                        <div>
                          <div style={{ fontSize: '10px', fontWeight: '800', color: mutedClr, letterSpacing: '0.5px', textTransform: 'uppercase' }}>Trend Summary</div>
                          <div style={{ fontSize: '12px', color: bodyClr, marginTop: '2px', lineHeight: 1.5 }}>{kpi.trendSummary}</div>
                        </div>
                      </div>
                    )}
                    {kpi.chartConfig && (
                      <div style={{ padding: '14px', background: chartBg, borderRadius: '10px', border: `1px solid ${secBorder2}` }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                          <span style={{ fontSize: '10px', fontWeight: '800', color: mutedClr2, letterSpacing: '0.6px', textTransform: 'uppercase', flex: 1 }}>Historical Trend</span>
                          <button
                            onClick={() => setSelectedGraph({ label: kpi.label, chartConfig: kpi.chartConfig })}
                            style={{ background: d ? 'rgba(255,255,255,0.05)' : '#ffffff', border: `1px solid ${secBorder2}`, borderRadius: 4, padding: '3px 9px', color: mutedClr2, fontSize: '9px', fontWeight: '800', cursor: 'pointer', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: 4 }}>
                            ⧉ EXPAND
                          </button>
                          <span style={{ fontSize: '9px', color: labelClr }}>drag to scrub</span>
                        </div>
                        <MiniScrubChart {...kpi.chartConfig} accentColor={mutedClr2} />
                      </div>
                    )}
                    {kpi.extra && (
                      <div style={{ padding: '14px', background: secBg2, borderRadius: '8px', border: `1px solid ${secBorder}` }}>
                        {kpi.extra}
                      </div>
                    )}
                    {kpi.aiPrediction && (
                      <div style={{ borderRadius: '10px', border: '1px solid rgba(168,85,247,0.2)', overflow: 'hidden' }}>
                        <div style={{ padding: '10px 14px', background: secBg, borderBottom: '1px solid rgba(168,85,247,0.15)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Brain size={12} style={{ color: mutedClr2 }} />
                          <span style={{ fontSize: '10px', fontWeight: '800', color: mutedClr2, letterSpacing: '0.5px', textTransform: 'uppercase' }}>AI Forecast &amp; Future Plans</span>
                        </div>
                        {/* Past Performance */}
                        <div style={{ padding: '12px 14px', background: d ? 'rgba(255,255,255,0.01)' : '#ffffff', borderBottom: `1px solid ${secBorder}` }}>
                          <div style={{ fontSize: '9px', fontWeight: '800', color: mutedClr, letterSpacing: '0.6px', marginBottom: '6px', textTransform: 'uppercase' }}>Past Performance Analysis</div>
                          <p style={{ margin: 0, fontSize: '11.5px', color: mutedClr2, lineHeight: 1.65 }}>
                            {kpi.pastPerformance || `${kpi.label} has shown a ${kpi.trend >= 0 ? 'positive' : 'negative'} trend of ${Math.abs(kpi.trend || 0).toFixed(1)}% over the trailing 7-day rolling window. Current value of ${kpi.value} is ${kpi.status === 'healthy' ? 'within acceptable operating range' : kpi.status === 'warning' ? 'approaching the critical threshold — corrective action recommended' : 'below minimum acceptable threshold — immediate intervention required'}. Historical baseline comparison indicates ${kpi.trendSummary || 'consistent performance with minor variance across shift cycles'}.`}
                          </p>
                        </div>
                        {/* AI Forecast */}
                        <div style={{ padding: '12px 14px', background: d ? 'rgba(255,255,255,0.01)' : '#ffffff', borderBottom: `1px solid ${secBorder}` }}>
                          <div style={{ fontSize: '9px', fontWeight: '800', color: mutedClr, letterSpacing: '0.6px', marginBottom: '6px', textTransform: 'uppercase' }}>Near-Term Forecast (Next 24–48 hrs)</div>
                          <p style={{ margin: 0, fontSize: '11.5px', color: mutedClr2, lineHeight: 1.65 }}>{kpi.aiPrediction}</p>
                        </div>
                        {/* Future Plans */}
                        <div style={{ padding: '12px 14px', background: d ? 'rgba(255,255,255,0.01)' : '#ffffff' }}>
                          <div style={{ fontSize: '9px', fontWeight: '800', color: mutedClr, letterSpacing: '0.6px', marginBottom: '6px', textTransform: 'uppercase' }}>Improvement Roadmap</div>
                          <p style={{ margin: 0, fontSize: '11.5px', color: mutedClr2, lineHeight: 1.65 }}>
                            {kpi.futurePlans || `Short-term (1–4 weeks): Operational adjustments and resource reallocation to stabilise ${kpi.label.toLowerCase()} within target range. Medium-term (1–3 months): Process improvement initiatives including staff training, equipment upgrades, and route optimisation modelling. Long-term (3–12 months): Full integration with the AI-driven predictive dispatch system (Phase 2) to automate corrective actions and eliminate manual intervention for this KPI class.`}
                          </p>
                        </div>
                      </div>
                    )}
                    {kpi.insights && (
                      <div style={{ padding: '14px', background: secBg, borderRadius: '10px', border: `1px solid ${d ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`, borderLeft: `3px solid ${d ? 'rgba(255,255,255,0.15)' : '#94a3b8'}` }}>
                        <div style={{ fontSize: '10px', fontWeight: '800', color: mutedClr, letterSpacing: '0.5px', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px', textTransform: 'uppercase' }}>
                          <Sparkles size={12} style={{ color: mutedClr }} /> Operational Insights
                        </div>
                        <p style={{ margin: 0, fontSize: '12px', color: mutedClr2, lineHeight: 1.6 }}>{kpi.insights}</p>
                      </div>
                    )}
                  </div>
                </div>
              </>
            );
          })()}

          {currentTab === 'overview' && (
            <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px', marginTop: '-32px' }}>

              {/* ══ CITY OPERATIONS MAP ══ */}
              <section style={{ background: 'rgba(5,10,24,0.9)', border: '1px solid rgba(56,189,248,0.18)', borderRadius: '14px', overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '13px 18px', background: 'rgba(56,189,248,0.05)', borderBottom: '1px solid rgba(56,189,248,0.12)' }}>
                  <Map size={15} style={{ color: '#38bdf8', flexShrink: 0 }} />
                  <span style={{ fontSize: '13px', fontWeight: '800', color: '#38bdf8', letterSpacing: '1px', textTransform: 'uppercase', flex: 1 }}>City Operations Map — Amaravati Capital Region</span>
                  <span style={{ fontSize: '9px', fontWeight: '700', color: '#38bdf8', background: 'rgba(56,189,248,0.08)', border: '1px solid rgba(56,189,248,0.2)', padding: '2px 8px', borderRadius: '4px', letterSpacing: '0.5px' }}>● LIVE</span>
                  <span style={{ fontSize: '9.5px', color: '#64748b', fontWeight: '600' }}>Leaflet · © OpenStreetMap contributors</span>
                </div>
                <CityOpsMap vehicles={liveVehicles} height="460px" />
              </section>

              {/* ══════════════════════════════════════════════════════
                  ENVIRONMENTAL IMPACT — Green Metrics
                  ════════════════════════════════════════════════ */}
              <section style={{ background: 'rgba(15,23,42,0.5)', border: '1px solid rgba(56,189,248,0.15)', borderRadius: '14px', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '1px solid rgba(56,189,248,0.1)', paddingBottom: '12px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '20px', fontWeight: '700', color: '#f8fafc', letterSpacing: '1px', textTransform: 'uppercase' }}>Environmental Impact</div>
                    <div style={{ fontSize: '10px', color: '#64748b', marginTop: '1px' }}>DPR Section 6.4 · Public Environment & Health Protection Metrics</div>
                  </div>
                  <div style={{ fontSize: '10px', fontWeight: '700', color: '#38bdf8', background: 'rgba(56,189,248,0.08)', border: '1px solid rgba(56,189,248,0.2)', padding: '3px 10px', borderRadius: '20px' }}>● LIVE</div>
                </div>

                {/* Metric tiles row — KpiExpandableCard (click for full detail drawer) */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>

                  <KpiExpandableCard
                    icon={<Layers size={18} color="#475569" />}
                    label="LANDFILL DIVERSION"
                    value={`${landfillDiversion.toFixed(1)}%`}
                    status={landfillDiversion >= 30 ? 'healthy' : landfillDiversion >= 20 ? 'warning' : 'critical'}
                    trend={2.4}
                    onSelect={setSelectedKpi}
                    chartConfig={{
                      color: '#38bdf8',
                      xLabel: 'Day', yLabel: 'Diversion %', yUnit: '%',
                      data: [
                        { x: 'Mon', y: 24.1 }, { x: 'Tue', y: 25.3 }, { x: 'Wed', y: 26.8 },
                        { x: 'Thu', y: 27.2 }, { x: 'Fri', y: 28.0 }, { x: 'Sat', y: 27.5 },
                        { x: 'Today', y: landfillDiversion },
                      ],
                    }}
                    description={`${(liveWasteTons * landfillDiversion / 100).toFixed(1)} T of waste diverted from Thullur landfill today through recycling & composting. DPR target: 30% diversion by end of FY26.`}
                    trendSummary={`+2.4% vs last week · ${(liveWasteTons * landfillDiversion / 100).toFixed(1)} T avoided landfill today`}
                    aiPrediction={`At current trajectory, 30% diversion target achievable by ${landfillDiversion >= 28 ? 'Q3 2026' : 'Q4 2026'}. Accelerate composting yard throughput to close the gap.`}
                    insights="Landfill diversion is improving steadily driven by organic composting and MRF dry fraction sorting. Key lever: reducing contamination at source (currently ~18% in organic bins). Ward 7 & 12 show highest diversion rates and are recommended models for replication."
                  />

                  <KpiExpandableCard
                    icon={<Wind size={18} color="#475569" />}
                    label="CO₂ AVOIDED"
                    value={`${(landfillDiversion / 100 * liveWasteTons * 0.58).toFixed(1)} T`}
                    status="healthy"
                    trend={3.1}
                    onSelect={setSelectedKpi}
                    chartConfig={{
                      color: '#60a5fa',
                      xLabel: 'Day', yLabel: 'CO₂e (T)', yUnit: 'T',
                      data: [
                        { x: 'Mon', y: 11.2 }, { x: 'Tue', y: 11.9 }, { x: 'Wed', y: 12.4 },
                        { x: 'Thu', y: 12.8 }, { x: 'Fri', y: 13.1 }, { x: 'Sat', y: 12.9 },
                        { x: 'Today', y: parseFloat((landfillDiversion / 100 * liveWasteTons * 0.58).toFixed(1)) },
                      ],
                    }}
                    description={`CO₂ equivalent avoided today by diverting waste from anaerobic landfill decomposition. Calculated at IPCC factor 0.58 T CO₂e per tonne of organic waste diverted.`}
                    trendSummary={`${(landfillDiversion / 100 * liveWasteTons * 0.58 * 365 / 1000).toFixed(1)} K T CO₂e annual run-rate · +3.1% WoW`}
                    aiPrediction={`If diversion hits 35%, projected CO₂ avoidance rises to ${(0.35 * liveWasteTons * 0.58).toFixed(1)} T/day. Carbon credit value at ₹500/T: ₹${(landfillDiversion / 100 * liveWasteTons * 0.58 * 500).toLocaleString('en-IN')} today.`}
                    insights="CO₂ avoidance is directly correlated to landfill diversion rate. Secondary savings come from compressed route optimisation (avoided ~38 L of diesel per optimised route). Total GHG benefit reported to AMRUT portal monthly. On track for 4,500 T CO₂e avoided by FY26 close."
                  />

                  <KpiExpandableCard
                    icon={<Fuel size={18} color="#475569" />}
                    label="FUEL SAVED TODAY"
                    value={`${(liveWasteTons * 0.038).toFixed(0)} L`}
                    status={liveWasteTons > 150 ? 'healthy' : 'warning'}
                    trend={-1.8}
                    onSelect={setSelectedKpi}
                    chartConfig={{
                      color: '#818cf8',
                      xLabel: 'Day', yLabel: 'Litres', yUnit: 'L',
                      data: [
                        { x: 'Mon', y: 340 }, { x: 'Tue', y: 360 }, { x: 'Wed', y: 375 },
                        { x: 'Thu', y: 368 }, { x: 'Fri', y: 390 }, { x: 'Sat', y: 382 },
                        { x: 'Today', y: parseFloat((liveWasteTons * 0.038).toFixed(0)) },
                      ],
                    }}
                    description="Fuel savings achieved through AI-powered route optimisation. Routes are dynamically re-computed every 15 min using bin fill-level data to eliminate empty-bin stops."
                    trendSummary={`${((liveWasteTons * 0.038) * 365 / 1000).toFixed(1)} K L annual projection · ₹${((liveWasteTons * 0.038) * 92).toLocaleString('en-IN')} saved today`}
                    aiPrediction="Route model suggests 12% additional fuel reduction if real-time traffic avoidance is enabled on NH-44 corridor. Recommend activating dynamic detour mode for Vehicles KL-01–KL-08."
                    insights="AI route optimisation is the single largest operational cost lever. Current savings equivalent to ~0.9 T CO₂e/day from fuel combustion. Vehicles with GPS deviation >200 m are excluded from optimisation — resolving the 2 offline trackers will recover ~25 L/day."
                  />

                  <KpiExpandableCard
                    icon={<RotateCcw size={18} color="#475569" />}
                    label="RECYCLING YIELD"
                    value={`${recyclingYield.toFixed(1)}%`}
                    status={recyclingYield >= 35 ? 'healthy' : recyclingYield >= 25 ? 'warning' : 'critical'}
                    trend={1.6}
                    onSelect={setSelectedKpi}
                    chartConfig={{
                      color: '#94a3b8',
                      xLabel: 'Day', yLabel: 'Yield %', yUnit: '%',
                      data: [
                        { x: 'Mon', y: 29.1 }, { x: 'Tue', y: 29.8 }, { x: 'Wed', y: 30.4 },
                        { x: 'Thu', y: 31.0 }, { x: 'Fri', y: 31.5 }, { x: 'Sat', y: 31.2 },
                        { x: 'Today', y: recyclingYield },
                      ],
                    }}
                    description="Percentage of total incoming waste successfully processed through MRF dry sorting and composting. Target is 40% by Q3 2026 per DPR Section 5.3."
                    trendSummary={`+1.6% vs last week · MRF throughput ${(liveWasteTons * recyclingYield / 100).toFixed(1)} T today`}
                    aiPrediction={`Yield on track for ${recyclingYield >= 32 ? '36%' : '33%'} by month-end. Contamination rejection rate of 4.2% is the primary yield suppressor — targeted source-segregation drive in Wards 3 & 9 recommended.`}
                    insights="Recycling yield is improving due to improved source segregation compliance (+6% in last 45 days). Plastic recovery is the weakest sub-stream at 18% recovery rate. Paper/cardboard at 71% is the strongest. MRF capacity is running at 88% utilisation — plan conveyor line-2 expansion before peak monsoon season."
                  />

                </div>
              </section>

              {/* SECTION 5: IOT GATEWAY API TELEMETRY TITLE BLOCK (was AI Advisory) */}
              <section style={{ background: 'rgba(10,14,30,0.7)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '14px', overflow: 'hidden', display: 'none' }}>
                {/* Accordion header */}
                <button onClick={() => setAiPanelOpen(v => !v)}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '13px 18px', background: 'rgba(99,102,241,0.06)', border: 'none', borderBottom: aiPanelOpen ? '1px solid rgba(99,102,241,0.15)' : 'none', cursor: 'pointer', textAlign: 'left' }}>
                  <Brain size={16} style={{ color: '#818cf8', flexShrink: 0 }} />
                  <span style={{ fontSize: '13px', fontWeight: '800', color: '#818cf8', letterSpacing: '1px', textTransform: 'uppercase', flex: 1 }}>AI Advisory Center</span>
                  <span style={{ fontSize: '9px', fontWeight: '700', color: '#38bdf8', background: 'rgba(56,189,248,0.08)', border: '1px solid rgba(56,189,248,0.2)', padding: '2px 8px', borderRadius: '4px', letterSpacing: '0.5px' }}>● LIVE</span>
                  <span style={{ fontSize: '16px', color: '#475569', marginLeft: '8px', transition: 'transform 0.2s', transform: aiPanelOpen ? 'rotate(180deg)' : 'rotate(0deg)', display: 'inline-block' }}>⌄</span>
                </button>

                {aiPanelOpen && (
                  <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>

                    {/* RECOMMENDATIONS */}
                    <div style={{ background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.18)', borderRadius: '10px', overflow: 'hidden' }}>
                      <div style={{ padding: '10px 14px', borderBottom: '1px solid rgba(168,85,247,0.1)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Sparkles size={13} style={{ color: '#a855f7' }} />
                        <span style={{ fontSize: '11px', fontWeight: '800', color: '#a855f7', letterSpacing: '0.8px', textTransform: 'uppercase' }}>Recommendations</span>
                      </div>
                      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', lineHeight: 1.6 }}>
                          Reroute assets from Sector 2 to Sector 5 to offset incoming commercial surge and optimize fuel metrics by 7.4%.
                        </p>
                        <div style={{ background: 'rgba(168,85,247,0.05)', borderRadius: '6px', padding: '8px 12px', borderLeft: '3px solid rgba(168,85,247,0.4)' }}>
                          <div style={{ fontSize: '9px', fontWeight: '800', color: '#7c3aed', letterSpacing: '0.6px', marginBottom: '3px' }}>DESCRIPTION</div>
                          <p style={{ margin: 0, fontSize: '11px', color: '#64748b', lineHeight: 1.55 }}>Sector 2 has experienced a 12% volume decrease in the past 48 hours due to scheduled commercial closures. Sector 5 is showing a surge of +18% correlated with ongoing infrastructure works near the administrative core.</p>
                        </div>
                        <div style={{ background: 'rgba(168,85,247,0.05)', borderRadius: '6px', padding: '8px 12px', borderLeft: '3px solid rgba(168,85,247,0.3)' }}>
                          <div style={{ fontSize: '9px', fontWeight: '800', color: '#7c3aed', letterSpacing: '0.6px', marginBottom: '3px' }}>HISTORICAL TREND</div>
                          <p style={{ margin: 0, fontSize: '11px', color: '#64748b', lineHeight: 1.55 }}>Similar rerouting interventions in Jan 2026 and Mar 2026 yielded average fuel savings of 6.2% and reduced collection backlog in Sector 5 by 34% within 2 shifts.</p>
                        </div>
                        <div style={{ background: 'rgba(168,85,247,0.05)', borderRadius: '6px', padding: '8px 12px', borderLeft: '3px solid rgba(168,85,247,0.2)' }}>
                          <div style={{ fontSize: '9px', fontWeight: '800', color: '#7c3aed', letterSpacing: '0.6px', marginBottom: '3px' }}>FUTURE OUTLOOK</div>
                          <p style={{ margin: 0, fontSize: '11px', color: '#64748b', lineHeight: 1.55 }}>Commercial surge in Sector 5 projected to persist through Q3 FY26. AI forecasts sustained 7–9% fuel efficiency gains if dynamic reallocation is maintained. Full automation of this decision is feasible by FY27 with route ML model v2.</p>
                        </div>
                      </div>
                    </div>

                    {/* PREDICTIONS */}
                    <div style={{ background: 'rgba(236,72,153,0.05)', border: '1px solid rgba(236,72,153,0.16)', borderRadius: '10px', overflow: 'hidden' }}>
                      <div style={{ padding: '10px 14px', borderBottom: '1px solid rgba(236,72,153,0.1)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <LineChart size={13} style={{ color: '#ec4899' }} />
                        <span style={{ fontSize: '11px', fontWeight: '800', color: '#ec4899', letterSpacing: '0.8px', textTransform: 'uppercase' }}>Predictions</span>
                      </div>
                      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', lineHeight: 1.6 }}>
                          Smart bin clusters near the administrative core are projected to hit max capacity limit thresholds within the next 90 minutes.
                        </p>
                        <div style={{ background: 'rgba(236,72,153,0.04)', borderRadius: '6px', padding: '8px 12px', borderLeft: '3px solid rgba(236,72,153,0.35)' }}>
                          <div style={{ fontSize: '9px', fontWeight: '800', color: '#be185d', letterSpacing: '0.6px', marginBottom: '3px' }}>DESCRIPTION</div>
                          <p style={{ margin: 0, fontSize: '11px', color: '#64748b', lineHeight: 1.55 }}>Cluster B12 (Administrative Core, 14 bins) currently at 87% average fill level. Fill rate has accelerated by 22% since 09:00 today, driven by lunchtime commercial activity. Overflow predicted at 13:15 ± 15 min.</p>
                        </div>
                        <div style={{ background: 'rgba(236,72,153,0.04)', borderRadius: '6px', padding: '8px 12px', borderLeft: '3px solid rgba(236,72,153,0.2)' }}>
                          <div style={{ fontSize: '9px', fontWeight: '800', color: '#be185d', letterSpacing: '0.6px', marginBottom: '3px' }}>HISTORICAL TREND</div>
                          <p style={{ margin: 0, fontSize: '11px', color: '#64748b', lineHeight: 1.55 }}>Peak overflow events have occurred on Tue/Thu between 12:30–14:00 for 6 consecutive weeks. Average response time after overflow detection: 48 min. Pre-emptive dispatch has historically reduced response time to 12 min.</p>
                        </div>
                        <div style={{ background: 'rgba(236,72,153,0.04)', borderRadius: '6px', padding: '8px 12px', borderLeft: '3px solid rgba(236,72,153,0.12)' }}>
                          <div style={{ fontSize: '9px', fontWeight: '800', color: '#be185d', letterSpacing: '0.6px', marginBottom: '3px' }}>FUTURE OUTLOOK</div>
                          <p style={{ margin: 0, fontSize: '11px', color: '#64748b', lineHeight: 1.55 }}>Adding 2 intermediate compaction vehicles to the core cluster route will reduce overflow incidents by an estimated 78% through Q3 2026. Smart bin density upgrade (Phase 2) planned for Aug 2026 will enable real-time rerouting.</p>
                        </div>
                      </div>
                    </div>

                    {/* OPTIMIZATION OPPORTUNITIES */}
                    <div style={{ background: 'rgba(34,197,94,0.04)', border: '1px solid rgba(34,197,94,0.16)', borderRadius: '10px', overflow: 'hidden' }}>
                      <div style={{ padding: '10px 14px', borderBottom: '1px solid rgba(56,189,248,0.1)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <RefreshCw size={13} style={{ color: '#22c55e' }} />
                        <span style={{ fontSize: '11px', fontWeight: '800', color: '#22c55e', letterSpacing: '0.8px', textTransform: 'uppercase' }}>Optimization Opportunities</span>
                      </div>
                      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', lineHeight: 1.6 }}>
                          Shifting Processing Plant Line B start cycles to off-peak grid hours will reduce carbon footprints and cut energy expenses.
                        </p>
                        <div style={{ background: 'rgba(34,197,94,0.04)', borderRadius: '6px', padding: '8px 12px', borderLeft: '3px solid rgba(34,197,94,0.35)' }}>
                          <div style={{ fontSize: '9px', fontWeight: '800', color: '#15803d', letterSpacing: '0.6px', marginBottom: '3px' }}>DESCRIPTION</div>
                          <p style={{ margin: 0, fontSize: '11px', color: '#64748b', lineHeight: 1.55 }}>Line B currently starts at 07:00 (peak grid tariff). Shifting to 22:30 off-peak start reduces energy cost by ₹1.2L/month and lowers grid draw-linked carbon intensity from 0.82 to 0.41 kg CO₂e/kWh.</p>
                        </div>
                        <div style={{ background: 'rgba(34,197,94,0.04)', borderRadius: '6px', padding: '8px 12px', borderLeft: '3px solid rgba(34,197,94,0.2)' }}>
                          <div style={{ fontSize: '9px', fontWeight: '800', color: '#15803d', letterSpacing: '0.6px', marginBottom: '3px' }}>HISTORICAL TREND</div>
                          <p style={{ margin: 0, fontSize: '11px', color: '#64748b', lineHeight: 1.55 }}>Line A shifted to off-peak schedule in Dec 2025, delivering ₹94K monthly savings. TSPDCL grid data confirms 38% lower carbon intensity between 22:00–05:00. No operational quality impact was observed.</p>
                        </div>
                        <div style={{ background: 'rgba(34,197,94,0.04)', borderRadius: '6px', padding: '8px 12px', borderLeft: '3px solid rgba(34,197,94,0.12)' }}>
                          <div style={{ fontSize: '9px', fontWeight: '800', color: '#15803d', letterSpacing: '0.6px', marginBottom: '3px' }}>FUTURE OUTLOOK</div>
                          <p style={{ margin: 0, fontSize: '11px', color: '#64748b', lineHeight: 1.55 }}>Full plant shift to off-peak (Lines A+B+C) projected to save ₹3.8L/month by FY27. Carbon credit from avoided emissions: est. 420 T CO₂e/yr valued at ₹2.1L at current market rates.</p>
                        </div>
                      </div>
                    </div>

                  </div>
                )}
              </section>

              {/* SECTION 6: IOT GATEWAY API TELEMETRY PANEL */}
              <div style={{ background: isDarkTheme ? 'rgba(10,17,32,0.85)' : '#ffffff', border: `1px solid ${isDarkTheme ? 'rgba(56,189,248,0.12)' : '#e2e8f0'}`, borderRadius: '10px', overflow: 'hidden' }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 18px', borderBottom: `1px solid ${isDarkTheme ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}`, background: isDarkTheme ? 'rgba(15,23,42,0.7)' : '#f8fafc' }}>
                  <Zap size={13} color="#38bdf8" />
                  <span style={{ fontSize: '11px', fontWeight: '800', color: isDarkTheme ? '#94a3b8' : '#334155', letterSpacing: '0.8px', textTransform: 'uppercase' }}>IoT Gateway — API Telemetry Receptors</span>
                  <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10px', fontWeight: '700', color: socketConnected ? (isDarkTheme ? '#38bdf8' : '#0284c7') : '#ef4444', background: socketConnected ? (isDarkTheme ? 'rgba(56,189,248,0.08)' : 'rgba(224,242,254,0.7)') : (isDarkTheme ? 'rgba(239,68,68,0.08)' : 'rgba(254,226,226,0.7)'), padding: '3px 10px', borderRadius: '20px', border: `1px solid ${socketConnected ? 'rgba(56,189,248,0.3)' : 'rgba(239,68,68,0.3)'}` }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: socketConnected ? '#38bdf8' : '#ef4444', display: 'inline-block' }} />
                    {socketConnected ? 'SOCKET LIVE' : 'SOCKET OFFLINE'}
                  </span>
                  <button onClick={refreshData} style={{ background: isDarkTheme ? 'rgba(255,255,255,0.04)' : '#f1f5f9', border: `1px solid ${isDarkTheme ? 'rgba(255,255,255,0.08)' : '#cbd5e1'}`, color: isDarkTheme ? '#64748b' : '#334155', fontSize: '10px', padding: '3px 10px', borderRadius: '4px', cursor: 'pointer', fontWeight: '700', letterSpacing: '0.3px' }}>↻ REFRESH</button>
                </div>

                {/* Receptor tiles grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 0 }}>
                  {[
                    {
                      endpoint: '/api/vehicles',
                      label:    'FLEET TELEMETRY',
                      value:    `${activeVehicleCount} / ${Math.max(liveVehicles.length, 1)}`,
                      unit:     'active',
                      meta:     `${Math.max(liveVehicles.length - activeVehicleCount, 0)} offline · GPS live`,
                      status:   activeVehicleCount >= 1 ? 'ok' : 'warn',
                    },
                    {
                      endpoint: '/api/data/complaints',
                      label:    'GRIEVANCE FEED',
                      value:    liveComplaints != null ? `${Array.isArray(liveComplaints) ? liveComplaints.length : (liveComplaints.features?.length ?? 0)}` : `0`,
                      unit:     'tickets',
                      meta:     liveComplaints != null ? (() => { const arr = Array.isArray(liveComplaints) ? liveComplaints : (liveComplaints.features?.map(f=>f.properties) ?? []); return `${arr.filter(c=>/pending|open/i.test(c?.status||'')).length} pending · ${arr.filter(c=>/resolved/i.test(c?.status||'')).length} resolved`; })() : '0 pending · 0 resolved',
                      status:   'ok',
                    },
                    {
                      endpoint: '/api/weighbridge/summary',
                      label:    'WEIGHBRIDGE',
                      value:    liveWeighbridge ? `${liveWeighbridge.totalTonnage}` : `${liveWasteTons}`,
                      unit:     'tons today',
                      meta:     liveWeighbridge ? `${liveWeighbridge.tripsCompleted} trips · last ${new Date(liveWeighbridge.lastCrossing).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Simulated · DB weighbridge empty',
                      status:   liveWeighbridge ? (parseFloat(liveWeighbridge.totalTonnage) > 0 ? 'ok' : 'warn') : 'ok',
                    },
                    {
                      endpoint: '/api/analytics/wards',
                      label:    'WARD INTELLIGENCE',
                      value:    '22',
                      unit:     'wards active',
                      meta:     `${socketConnected ? 'Live' : 'Cached'} route data · zones 1–5`,
                      status:   'ok',
                    },
                    {
                      endpoint: 'socket.io',
                      label:    'SOCKET CHANNEL',
                      value:    socketConnected ? '1' : '0',
                      unit:     socketConnected ? 'connected' : 'disconnected',
                      meta:     socketConnected ? 'vehicle:update · weighbridge:crossing' : 'Attempting reconnect…',
                      status:   socketConnected ? 'ok' : 'error',
                    },
                    {
                      endpoint: '/api/dashboard-hub',
                      label:    'DASHBOARD HUB',
                      value:    openGrievances != null ? `${openGrievances}` : '0',
                      unit:     'open grievances',
                      meta:     `Polling every 5s · DB live`,
                      status:   'ok',
                    },
                  ].map(({ endpoint, label, value, unit, meta, status }) => {
                    const statusColor = status === 'ok' ? '#38bdf8' : status === 'warn' ? '#f59e0b' : status === 'error' ? '#ef4444' : '#64748b';
                    const isConnecting = value == null;
                    return (
                      <div key={endpoint} style={{ padding: '14px 18px', borderRight: `1px solid ${isDarkTheme ? 'rgba(255,255,255,0.05)' : '#e2e8f0'}`, borderBottom: `1px solid ${isDarkTheme ? 'rgba(255,255,255,0.04)' : '#f0f4f8'}` }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                          <span style={{ fontSize: '9px', fontWeight: '800', color: isDarkTheme ? '#475569' : '#334155', letterSpacing: '0.7px', textTransform: 'uppercase' }}>{label}</span>
                          <span style={{ marginLeft: 'auto', width: 6, height: 6, borderRadius: '50%', background: statusColor, flexShrink: 0 }} />
                        </div>
                        {isConnecting ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <div style={{ width: '40px', height: '3px', background: isDarkTheme ? 'rgba(255,255,255,0.06)' : '#e2e8f0', borderRadius: 2, overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: '40%', background: '#38bdf8', borderRadius: 2, animation: 'shimmer 1.4s infinite' }} />
                            </div>
                            <span style={{ fontSize: '10px', color: isDarkTheme ? '#334155' : '#64748b', fontWeight: '600' }}>Connecting…</span>
                          </div>
                        ) : (
                          <>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px' }}>
                              <span style={{ fontSize: '22px', fontWeight: '800', color: isDarkTheme ? '#f1f5f9' : '#0f172a', lineHeight: 1 }}>{value}</span>
                              <span style={{ fontSize: '11px', color: isDarkTheme ? '#475569' : '#334155', fontWeight: '600' }}>{unit}</span>
                            </div>
                            {meta && <div style={{ fontSize: '10px', color: isDarkTheme ? '#334155' : '#475569', marginTop: '4px', fontFamily: 'monospace' }}>{meta}</div>}
                          </>
                        )}
                        <div style={{ marginTop: '8px', fontSize: '9px', color: isDarkTheme ? '#1e3a5f' : '#64748b', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{endpoint}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}{/* end sections 4-8 */}


          {currentTab === 'architecture' && (
            <div className="animate-fade-in">
              <SystemArchitecture />
            </div>
          )}

          {currentTab === 'fleet' && (
            <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>

              {/* ── Command Center Header ── */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: '800', color: isDarkTheme ? '#f8fafc' : '#0f172a', margin: 0 }}>Fleet Controller Command Center</h2>
                  <p style={{ fontSize: '12px', color: isDarkTheme ? '#64748b' : '#334155', margin: '4px 0 0' }}>
                    Live GPS · Route deviation · Ward analytics · Weighbridge & CCTV · Staff attendance
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: socketConnected ? '#22c55e' : '#ef4444', boxShadow: socketConnected ? '0 0 6px #22c55e' : 'none' }} />
                  <span style={{ fontSize: '11px', color: isDarkTheme ? '#64748b' : '#334155', fontWeight: '700' }}>{socketConnected ? 'SOCKET LIVE' : 'SOCKET OFFLINE'}</span>
                  {deviations.length > 0 && (
                    <span style={{ background: 'rgba(249,115,22,0.15)', color: '#f97316', border: '1px solid rgba(249,115,22,0.3)', borderRadius: '10px', padding: '2px 8px', fontSize: '10px', fontWeight: '800' }}>
                      {deviations.length} DEVIATION{deviations.length > 1 ? 'S' : ''}
                    </span>
                  )}
                  {missedTransfers?.missedTransfers?.length > 0 && (
                    <span style={{ background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', padding: '2px 8px', fontSize: '10px', fontWeight: '800' }}>
                      {missedTransfers.missedTransfers.length} MISSED TRANSFER{missedTransfers.missedTransfers.length > 1 ? 'S' : ''}
                    </span>
                  )}
                </div>
              </div>

              {/* ── Sub-Tab Nav ── */}
              <div style={{ display: 'flex', gap: '4px', borderBottom: `1px solid ${isDarkTheme ? 'rgba(255,255,255,0.07)' : '#e2e8f0'}`, marginBottom: '20px', flexWrap: 'wrap' }}>
                {[
                  { key: 'map',         label: 'GIS Map & KPIs',       badge: deviations.length + (missedTransfers?.stalledVehicles?.length || 0) || null },
                  { key: 'wards',       label: 'Ward Analytics',        badge: null },
                  { key: 'weighbridge', label: 'Weighbridge & CCTV',    badge: null },
                  { key: 'attendance',  label: 'Staff Attendance',       badge: null },
                  { key: 'analytics',   label: 'KPI Analytics',          badge: null },
                ].map(({ key, label, badge }) => (
                  <button key={key} onClick={() => setFleetSubTab(key)} style={{
                    background:   fleetSubTab === key ? 'rgba(56,189,248,0.12)' : 'transparent',
                    border:       'none',
                    borderBottom: fleetSubTab === key ? '2px solid #38bdf8' : '2px solid transparent',
                    color:        fleetSubTab === key ? '#38bdf8' : (isDarkTheme ? '#64748b' : '#334155'),
                    padding:      '8px 16px', cursor: 'pointer',
                    fontSize:     '12px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px',
                    transition:   'all 0.15s', marginBottom: '-1px',
                  }}>
                    {label}
                    {badge > 0 && (
                      <span style={{ background: '#ef4444', color: '#fff', borderRadius: '8px', padding: '0 5px', fontSize: '10px', fontWeight: '800' }}>{badge}</span>
                    )}
                  </button>
                ))}
              </div>

              {/* ── Sub-Tab Content ── */}
              <div style={{ minHeight: '400px' }}>

                {fleetSubTab === 'map' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <FleetMap
                      vehicles={liveVehicles}
                      complaints={liveComplaints}
                      deviations={deviations}
                      vehicleTrails={vehicleTrails}
                      height="540px"
                    />
                    <GrievanceFeed
                      socket={_socket}
                      analytics={fleetAnalytics}
                      deviations={deviations}
                      liveAlerts={liveAlerts}
                      isDark={isDarkTheme}
                    />
                  </div>
                )}

                {fleetSubTab === 'wards' && (
                  <WardAnalytics missedTransfers={missedTransfers} isDark={isDarkTheme} />
                )}

                {fleetSubTab === 'weighbridge' && (
                  <WeighbridgeCCTV
                    socket={_socket}
                    weighbridge={liveWeighbridge}
                    isDark={isDarkTheme}
                  />
                )}

                {fleetSubTab === 'attendance' && (
                  <StaffAttendance socket={_socket} isDark={isDarkTheme} />
                )}

                {fleetSubTab === 'analytics' && (
                  <FleetAnalytics vehicles={liveVehicles} isDark={isDarkTheme} />
                )}

              </div>
            </div>
          )}

          {currentTab === 'workforce' && (
            <div className="animate-fade-in">
              <WorkforceDrivers socket={_socket} isDark={isDarkTheme} />
            </div>
          )}

          {currentTab === 'grievances' && (
            <div className="animate-fade-in">
              <GrievanceDeck socket={_socket} onNewComplaint={addComplaint} isDark={isDarkTheme} onStatusChange={() => {
                fetchDashboardHub();
                // Auto-dismiss grievance alerts from the Attention ticker
                setDismissedAlerts(prev => new Set([...prev, 'griev-crit', 'griev-warn']));
              }} />
            </div>
          )}

          {currentTab === 'routes' && (
            <div className="animate-fade-in">
              <RouteIntelligence vehicles={liveVehicles} deviations={deviations} isDark={isDarkTheme} />
            </div>
          )}

          {currentTab === 'ops' && (
            <div className="animate-fade-in">
              <WasteCollectionOps vehicles={liveVehicles} socket={_socket} isDark={isDarkTheme} />
            </div>
          )}

          {currentTab === 'transfer' && (
            <div className="animate-fade-in">
              <TransferStations socket={_socket} weighbridge={liveWeighbridge} isDark={isDarkTheme} />
            </div>
          )}

          {currentTab === 'plants' && (
            <div className="animate-fade-in">
              <ProcessingPlants isDark={isDarkTheme} />
            </div>
          )}

        </div>
      </main>
    </div>
  );
}