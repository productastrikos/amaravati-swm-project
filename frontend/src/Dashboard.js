// frontend/src/Dashboard.js
import React, { useState } from 'react';
import { 
  Truck, 
  Trash2, 
  Scale, 
  Users, 
  PhoneCall, 
  Activity, 
  MapPin, 
  AlertTriangle, 
  CheckCircle2,
  LogOut
} from 'lucide-react';
import logoImg from './Astrikos Logo Transparent perfect 1.png'; 

function Dashboard({ onLogout }) {
  // Navigation State mapping directly to DPR functional modules
  const [activeTab, setActiveTab] = useState('Overview');

  // Simulated live state for our Call Center Management Incident Form
  const [incidents, setIncidents] = useState([
    { id: 1, type: 'Missed Route', location: 'Sector 4, Block C', status: 'Pending' },
    { id: 2, type: 'Overflowing Bin', location: 'Main Market Square', status: 'Dispatched' }
  ]);
  const [formType, setFormType] = useState('Overflowing Bin');
  const [formLocation, setFormLocation] = useState('');

  const handleCreateIncident = (e) => {
    e.preventDefault();
    if (!formLocation) return;
    const newIncident = {
      id: incidents.length + 1,
      type: formType,
      location: formLocation,
      status: 'Pending'
    };
    setIncidents([newIncident, ...incidents]);
    setFormLocation('');
  };

  return (
    <div className="app-layout">
      
      {/* ========================================================
          SIDEBAR PANEL: BRANDING & SYSTEM USE CASES NAVIGATION 
         ======================================================== */}
      <aside className="sidebar-panel">
        <div className="sidebar-brand">
          <img src={logoImg} alt="Astrikos Logo" style={{ width: '110px', height: 'auto', objectFit: 'contain' }} />
        </div>
        
        <div className="sidebar-brand" style={{ marginTop: '-20px', marginBottom: '25px' }}>
          <div>
            <h2>AMARAVATI SWM</h2>
            <span>Operations Hub</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button 
            className={`nav-link ${activeTab === 'Overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('Overview')}
          >
            <Activity size={18} /> Overview Control Center
          </button>
          <button 
            className={`nav-link ${activeTab === 'Vehicles' ? 'active' : ''}`}
            onClick={() => setActiveTab('Vehicles')}
          >
            <Truck size={18} /> Vehicle Route Monitoring
          </button>
          <button 
            className={`nav-link ${activeTab === 'Bins' ? 'active' : ''}`}
            onClick={() => setActiveTab('Bins')}
          >
            <Trash2 size={18} /> Smart Sensor Bins & RFID
          </button>
          <button 
            className={`nav-link ${activeTab === 'WeighBridge' ? 'active' : ''}`}
            onClick={() => setActiveTab('WeighBridge')}
          >
            <Scale size={18} /> Weigh Bridge Monitoring
          </button>
          <button 
            className={`nav-link ${activeTab === 'Staff' ? 'active' : ''}`}
            onClick={() => setActiveTab('Staff')}
          >
            <Users size={18} /> Work Allocation & Attendance
          </button>
        </nav>

        <button className="logout-btn" onClick={onLogout}>
          <LogOut size={16} /> Disconnect Session
        </button>
      </aside>

      {/* ========================================================
          MAIN WORKSPACE: LIVE KPI GRID & GRAPHICAL ENVIRONMENT
         ======================================================== */}
      <main className="main-workspace">
        <header className="workspace-header">
          <div>
            <h1>Smart City Command Operations Center</h1>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#94a3b8' }}>
              Functional Scope: Solid Waste Management Automation Framework
            </p>
          </div>
          <div className="live-pulse">
            <span className="pulse-dot"></span>
            <span>LIVE TELEMETRY STREAM FEED</span>
          </div>
        </header>

        {activeTab === 'Overview' ? (
          <>
            {/* 4-COLUMN KPI GRID LINKED TO DPR MODULE USE CASES */}
            <div className="kpi-grid">
              {/* Card 1: Vehicle Route Monitoring */}
              <div className="kpi-card">
                <div className="admin-icon-wrapper" style={{ padding: '10px', margin: 0 }}>
                  <Truck size={20} />
                </div>
                <div>
                  <h3>Vehicle Route Monitoring</h3>
                  <p>42 / 50 Trucks Live</p>
                </div>
              </div>

              {/* Card 2: Smart Sensor Bins and RFID Tags */}
              <div className="kpi-card">
                <div className="admin-icon-wrapper" style={{ padding: '10px', margin: 0, background: 'linear-gradient(135deg, #059669, #10b981)' }}>
                  <Trash2 size={20} />
                </div>
                <div>
                  <h3>Smart Bins & RFID Tags</h3>
                  <p>87.4% Cleared</p>
                </div>
              </div>

              {/* Card 3: Weigh Bridge Monitoring */}
              <div className="kpi-card">
                <div className="admin-icon-wrapper" style={{ padding: '10px', margin: 0, background: 'linear-gradient(135deg, #d97706, #f59e0b)' }}>
                  <Scale size={20} />
                </div>
                <div>
                  <h3>Weigh Bridge Log</h3>
                  <p>142.8 Metric Tons</p>
                </div>
              </div>

              {/* Card 4: Work Allocation to Staff / Attendance */}
              <div className="kpi-card">
                <div className="admin-icon-wrapper" style={{ padding: '10px', margin: 0, background: 'linear-gradient(135deg, #7c3aed, #8b5cf6)' }}>
                  <Users size={20} />
                </div>
                <div>
                  <h3>Field Crew Attendance</h3>
                  <p>118 / 125 Active</p>
                </div>
              </div>
            </div>

            {/* TWO COLUMN INTERACTIVE WORKSPACE MAP & LOG CONTROL LAYOUT */}
            <div className="workspace-grid">
              
              {/* COLUMN A: CORE OPERATIONAL MONITORING MAP MAP-WRAPPER FRAMEWORK */}
              <div className="map-wrapper-card" style={{ minHeight: '450px', position: 'relative' }}>
                <div className="card-header">
                  <h2>LIVE DISPATCH GEOSPATIAL MAP OVERVIEW</h2>
                  <span>Consolidating Moving Fleet Routes & Sensor Nodes</span>
                </div>
                
                {/* Visual Placeholder mimicking dynamic city blueprint environment tracking layouts */}
                <div style={{ padding: '20px', height: 'calc(100% - 60px)', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div style={{ border: '1px dashed #1e293b', flexGrow: 1, borderRadius: '8px', background: '#020617', display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ color: '#334155', textAlign: 'center' }}>
                      <MapPin size={48} style={{ color: '#1e293b', marginBottom: '10px' }} />
                      <p style={{ margin: 0, fontSize: '13px' }}>[Interactive Map Matrix Asset Engine Mock]</p>
                    </div>

                    {/* Simulating vehicle plot indicator */}
                    <div style={{ position: 'absolute', top: '30%', left: '40%', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', background: 'rgba(9,13,22,0.9)', padding: '4px 8px', borderRadius: '4px', border: '1px solid #38bdf8' }}>
                      <Truck size={12} /> TRUCK-A04 (Route Active)
                    </div>

                    {/* Simulating critical full sensor bin plot indicator */}
                    <div style={{ position: 'absolute', bottom: '25%', right: '25%', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', background: 'rgba(9,13,22,0.9)', padding: '4px 8px', borderRadius: '4px', border: '1px solid #ef4444' }}>
                      <AlertTriangle size={12} className="live-indicator-record" style={{ position: 'static', margin: 0 }} /> BIN-1042 (92% Full)
                    </div>
                  </div>
                </div>
              </div>

              {/* COLUMN B: RIGHT PANEL CONTROL STRATEGIES (CALL CENTER MANAGEMENT & DISPATCH) */}
              <div className="control-sidebar-card">
                
                {/* Form Module: Call Center Management Action Hub */}
                <div className="form-container">
                  <h3><PhoneCall size={16} style={{ color: '#f97316' }} /> Call Center Complaint Desk</h3>
                  <form onSubmit={handleCreateIncident} className="incident-form">
                    <label>INCIDENT CATEGORY TYPE</label>
                    <select 
                      value={formType} 
                      onChange={(e) => setFormType(e.target.value)}
                      style={{ width: '100%', background: '#030712', border: '1px solid #1e293b', borderRadius: '6px', padding: '10px', color: 'white', marginBottom: '14px', fontSize: '13px' }}
                    >
                      <option value="Overflowing Bin">Overflowing Bin Alert</option>
                      <option value="Missed Route">Missed Route Operator</option>
                      <option value="Weigh Bridge Error">Weigh Bridge Calibration</option>
                    </select>

                    <label>GEOGRAPHIC RADIAL REGION LOCATION</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Ward 12, Sector 2 Grid" 
                      value={formLocation}
                      onChange={(e) => setFormLocation(e.target.value)}
                    />

                    <button type="submit" className="submit-form-btn">
                      DISPATCH TASK WORK ALLOCATION
                    </button>
                  </form>
                </div>

                {/* Live Real-time Call Center Logging Stream */}
                <div className="cctv-container-card">
                  <h3>Live Action Dispatch Queue</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '180px', overflowY: 'auto' }}>
                    {incidents.map((inc) => (
                      <div key={inc.id} style={{ background: '#030712', border: '1px solid #1e293b', padding: '10px', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: '600', color: '#fff' }}>{inc.type}</div>
                          <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>{inc.location}</div>
                        </div>
                        <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: inc.status === 'Pending' ? 'rgba(239,68,68,0.1)' : 'rgba(56,189,248,0.1)', color: inc.status === 'Pending' ? '#ef4444' : '#38bdf8', border: inc.status === 'Pending' ? '1px solid rgba(239,68,68,0.2)' : '1px solid rgba(56,189,248,0.2)' }}>
                          {inc.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          </>
        ) : (
          /* SYSTEM FALLBACK BACKUP IF SUBTAB VIEWS ARE CHOSEN */
          <div className="fallback-tab-card">
            <CheckCircle2 size={48} style={{ color: '#38bdf8', marginBottom: '16px', display: 'inline-block' }} />
            <h2>{activeTab} Management Subsystem Online</h2>
            <p style={{ color: '#6b7280', maxWidth: '400px', margin: '8px auto 0 auto', fontSize: '14px' }}>
              Full structural analytics pipeline initialized for this module. Live data streams are synced back to the Central Datacenter infrastructure node.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

export default Dashboard;