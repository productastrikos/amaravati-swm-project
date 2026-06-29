// src/Login.js
import React from 'react';
import { Shield, ChevronRight } from 'lucide-react';
import logoImg from './Astrikos Logo Transparent perfect 1.png';

function Login({ onAuthenticate }) {
  return (
    <div className="portal-login-bg">
      {/* SCOPED STYLE BLOCK TO ELIMINATE EXTERNAL FILE SYSTEM CONFLICTS */}
      <style>{`
        .portal-login-bg {
          width: 100vw;
          height: 100vh;
          margin: 0;
          padding: 0;
          display: flex;
          justify-content: center;
          align-items: center;
          position: fixed;
          top: 0;
          left: 0;
          z-index: 99999;
          background: linear-gradient(rgba(15, 23, 42, 0.5), rgba(15, 23, 42, 0.5)),
                      url('https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?q=80&w=1920') no-repeat center center;
          background-size: cover;
          box-sizing: border-box;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }

        .portal-glass-card {
          width: 480px;
          background: rgba(13, 22, 41, 0.75);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 16px;
          padding: 40px 36px 32px 36px;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.8);
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          box-sizing: border-box;
        }

        .portal-brand-block {
          display: flex;
          flex-direction: column;
          align-items: center;
          margin-bottom: 28px;
          width: 100%;
        }

        .portal-logo {
          height: 48px;
          width: auto;
          object-fit: contain;
          margin-bottom: 18px;
        }

        .portal-title {
          color: #38bdf8;
          font-size: 15px;
          font-weight: 700;
          letter-spacing: 0.8px;
          margin: 0 0 6px 0;
          text-transform: uppercase;
        }

        .portal-subtitle {
          color: #64748b;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 1.5px;
          text-transform: uppercase;
        }

        .portal-inner-box {
          width: 100%;
          background: rgba(17, 27, 49, 0.65);
          border: 1px solid rgba(255, 255, 255, 0.04);
          border-radius: 12px;
          padding: 36px 24px;
          margin-bottom: 36px;
          display: flex;
          flex-direction: column;
          align-items: center;
          box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.05);
          box-sizing: border-box;
        }

        .portal-shield-glow {
          width: 52px;
          height: 52px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(14, 165, 233, 0.3) 0%, rgba(14, 165, 233, 0) 70%);
          display: flex;
          justify-content: center;
          align-items: center;
          margin-bottom: 16px;
        }

        .portal-shield-icon {
          color: #0ea5e9;
          width: 32px;
          height: 32px;
        }

        .portal-role-title {
          color: #ffffff;
          font-size: 18px;
          font-weight: 700;
          margin: 0 0 8px 0;
        }

        .portal-role-desc {
          color: #94a3b8;
          font-size: 12px;
          font-weight: 400;
          margin: 0 0 24px 0;
          line-height: 1.4;
        }

        .portal-login-btn {
          width: 160px;
          height: 36px;
          background: transparent;
          border: 1px solid rgba(14, 165, 233, 0.4);
          border-radius: 6px;
          color: #38bdf8;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.5px;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          transition: all 0.15s ease-in-out;
        }

        .portal-login-btn:hover {
          background: rgba(14, 165, 233, 0.08);
          border-color: #0ea5e9;
          box-shadow: 0 0 12px rgba(14, 165, 233, 0.2);
        }

        .portal-footer-notice {
          color: #475569;
          font-size: 10px;
          font-weight: 400;
          line-height: 1.5;
          max-width: 320px;
          margin: 0;
        }
      `}</style>

      {/* Main Glass Dashboard Card Chassis */}
      <div className="portal-glass-card">
        
        {/* Brand Group */}
        <div className="portal-brand-block">
          <img src={logoImg} alt="Astrikos Logo" className="portal-logo" />
          <h2 className="portal-title">SOLID WASTE MANAGEMENT SYSTEM</h2>
          <span className="portal-subtitle">ACCESS SYSTEM</span>
        </div>

        {/* Administrator Node Core */}
        <div className="portal-inner-box">
          <div className="portal-shield-glow">
            <Shield className="portal-shield-icon" fill="currentColor" />
          </div>
          <h3 className="portal-role-title">Administrator</h3>
          <p className="portal-role-desc">Full system access with control center overview</p>
          
          <button className="portal-login-btn" onClick={() => onAuthenticate(true)}>
            ACCESS LOGIN <ChevronRight size={14} />
          </button>
        </div>

        {/* System Monitoring Compliance Notice */}
        <p className="portal-footer-notice">
          Authorized personnel only. All access attempts are logged and monitored.
        </p>

      </div>
    </div>
  );
}

export default Login;