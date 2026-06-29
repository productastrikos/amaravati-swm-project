// frontend/src/components/WeighbridgeCCTV.jsx
// Weighbridge Data Feed + Simulated CCTV Panel
//
// CCTV feeds use a canvas-based renderer that simulates a real
// weighbridge / bulk-waste camera — moving trucks, overlay telemetry,
// scan-lines, timestamp watermark, and motion-detection indicator.
// When REACT_APP_CCTV_BASE_URL is set the real HLS stream is shown instead.

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Scale, Video, X } from "lucide-react";

const CCTV_BASE = process.env.REACT_APP_CCTV_BASE_URL || null;

const CCTV_CAMERAS = [
    {
        id: 1, label: "Weighbridge Entry — Cam A",
        streamPath: "/live/wb-entry-a/index.m3u8", scene: "entry",
        videoUrl: "/videos/ts-cam1.mp4",
        videoType: "video",
    },
    {
        id: 2, label: "Weighbridge Exit — Cam B",
        streamPath: "/live/wb-exit-b/index.m3u8", scene: "exit",
        videoUrl: "/videos/cam-wb-exit.mp4",
        videoType: "video",
    },
    {
        id: 3, label: "Bulk Gen. Point — Site 1",
        streamPath: "/live/bgp-site1/index.m3u8", scene: "bulkgen",
        videoUrl: "/videos/cam-bulkgen.mp4",
        videoType: "video",
    },
    {
        id: 4, label: "Transfer Station — East",
        streamPath: "/live/ts-east/index.m3u8", scene: "transfer",
        videoUrl: "/videos/ts-cam3.mp4",
        videoType: "video",
    },
];

const MAX_LOG = 40;

// ─── Canvas CCTV Renderer ──────────────────────────────────────────────────
function CctvCanvas({ scene, cameraId, label }) {
    const canvasRef = useRef(null);
    const stateRef  = useRef(null);
    const rafRef    = useRef(null);

    const initState = useCallback(() => {
        const trucks = [];
        const count = scene === "bulkgen" ? 3 : scene === "transfer" ? 2 : 1;
        for (let i = 0; i < count; i++) {
            trucks.push({
                x: -120 - i * 340, y: 0, speed: 0,
                width: 96, height: 44,
                cabColor: "#4a5568", bodyColor: "#2d3748",
                plateNo: `AP39T${1000 + Math.floor(Math.random() * 8999)}`,
                stopped: false, stopTimer: 0,
                load: (3 + Math.random() * 5).toFixed(1),
            });
        }
        if (scene === "entry")    { trucks[0].y = 148; trucks[0].speed = 0.9; }
        else if (scene === "exit")   { trucks[0].y = 148; trucks[0].speed = 1.1; trucks[0].x = 820; }
        else if (scene === "bulkgen") {
            trucks[0].y = 130; trucks[0].speed = 0.7;
            trucks[1].y = 175; trucks[1].speed = 0.55; trucks[1].x = -260;
            trucks[2].y = 155; trucks[2].speed = 0.95; trucks[2].x = -600;
        } else {
            trucks[0].y = 145; trucks[0].speed = 0.8;
            trucks[1].y = 165; trucks[1].speed = 0.6; trucks[1].x = -380;
        }
        return { trucks, frameCount: 0, motionActive: false, motionTimer: 0 };
    }, [scene]);

    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        const W = canvas.width, H = canvas.height;
        const s = stateRef.current;
        s.frameCount++;

        ctx.fillStyle = "#0d1117";
        ctx.fillRect(0, 0, W, H);

        // Road surface
        ctx.fillStyle = "#161b22";
        ctx.fillRect(0, H * 0.5, W, H * 0.5);
        ctx.setLineDash([28, 18]);
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, H * 0.62); ctx.lineTo(W, H * 0.62); ctx.stroke();
        ctx.setLineDash([]);
        ["50%", "80%"].forEach(y => {
            ctx.strokeStyle = "rgba(255,255,255,0.2)"; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(0, H * parseFloat(y) / 100); ctx.lineTo(W, H * parseFloat(y) / 100); ctx.stroke();
        });

        // Scene extras
        if (scene === "entry" || scene === "exit") {
            ctx.fillStyle = "#1e2533";
            ctx.fillRect(140, H * 0.5 - 4, 130, 60);
            ctx.strokeStyle = "rgba(56,189,248,0.3)"; ctx.lineWidth = 1;
            ctx.strokeRect(140, H * 0.5 - 4, 130, 60);
            ctx.fillStyle = "rgba(56,189,248,0.12)";
            ctx.fillRect(148, H * 0.28, 114, 22);
            ctx.fillStyle = "#38bdf8"; ctx.font = "bold 9px monospace";
            ctx.fillText("WEIGH-IN-MOTION ZONE", 152, H * 0.28 + 14);
            for (let bx = 130; bx < W; bx += 30) {
                ctx.fillStyle = bx % 60 === 0 ? "#ef4444" : "#f8fafc";
                ctx.fillRect(bx, H * 0.82, 10, 14);
            }
        }
        if (scene === "bulkgen") {
            [[60, 0.32, "#1e2533"], [320, 0.3, "#1a2030"], [530, 0.34, "#1e2533"]].forEach(([x, yF, col]) => {
                ctx.fillStyle = col; ctx.fillRect(x, H * yF, 70, 40);
                ctx.strokeStyle = "rgba(56,189,248,0.2)"; ctx.lineWidth = 1; ctx.strokeRect(x, H * yF, 70, 40);
                ctx.fillStyle = "#334155"; ctx.font = "8px monospace"; ctx.fillText("SKIP BIN", x + 8, H * yF + 24);
            });
        }
        if (scene === "transfer") {
            ctx.fillStyle = "#131920"; ctx.fillRect(10, H * 0.08, W - 20, H * 0.36);
            ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1; ctx.strokeRect(10, H * 0.08, W - 20, H * 0.36);
            ctx.fillStyle = "#1a2535"; ctx.font = "11px monospace"; ctx.fillText("TRANSFER STATION — EAST ZONE", 24, H * 0.08 + 20);
            [0.15, 0.45, 0.75].forEach(xF => {
                ctx.fillStyle = "#0d1117"; ctx.fillRect(W * xF, H * 0.12, 80, 80);
                ctx.strokeStyle = "rgba(56,189,248,0.15)"; ctx.lineWidth = 1; ctx.strokeRect(W * xF, H * 0.12, 80, 80);
            });
        }

        // Trucks
        let anyMoving = false;
        s.trucks.forEach(t => {
            if (scene === "entry" && t.x > 160 && t.x < 260 && !t.stopped) { t.stopped = true; t.stopTimer = 160; }
            if (t.stopped) {
                t.stopTimer--;
                if (t.stopTimer <= 0) { t.stopped = false; }
                else if (Math.floor(s.frameCount / 20) % 2 === 0) {
                    ctx.fillStyle = "rgba(56,189,248,0.15)"; ctx.fillRect(140, t.y - 30, 130, 70);
                    ctx.fillStyle = "#38bdf8"; ctx.font = "bold 10px monospace"; ctx.fillText("⚖  WEIGHING…", 152, t.y + 6);
                }
            }
            if (!t.stopped) {
                if (scene === "exit") { t.x -= t.speed * 1.2; if (t.x < -140) t.x = W + 20; }
                else                  { t.x += t.speed;        if (t.x > W + 140) t.x = -140; }
                anyMoving = true;
            }

            // Draw truck
            ctx.save();
            const reversed = scene === "exit";
            if (reversed) { ctx.translate(t.x + t.width, t.y); ctx.scale(-1, 1); } else { ctx.translate(t.x, t.y); }
            // Shadow
            ctx.fillStyle = "rgba(0,0,0,0.35)";
            ctx.beginPath(); ctx.ellipse(t.width / 2, t.height + 6, t.width * 0.45, 6, 0, 0, Math.PI * 2); ctx.fill();
            // Body
            ctx.fillStyle = t.bodyColor; ctx.fillRect(0, 4, t.width * 0.7, t.height - 4);
            // Cab
            ctx.fillStyle = t.cabColor; ctx.fillRect(t.width * 0.7, 0, t.width * 0.3, t.height);
            // Windshield
            ctx.fillStyle = "rgba(56,189,248,0.25)"; ctx.fillRect(t.width * 0.72, 4, t.width * 0.22, t.height * 0.45);
            // Ridges
            ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1;
            for (let rx = 8; rx < t.width * 0.65; rx += 14) { ctx.beginPath(); ctx.moveTo(rx, 6); ctx.lineTo(rx, t.height - 2); ctx.stroke(); }
            // Wheels
            [t.width * 0.12, t.width * 0.35, t.width * 0.65, t.width * 0.88].forEach(wx => {
                ctx.fillStyle = "#0a0a0a"; ctx.beginPath(); ctx.arc(wx, t.height + 2, 9, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = "#334155"; ctx.lineWidth = 2; ctx.stroke();
                ctx.fillStyle = "#4a5568"; ctx.beginPath(); ctx.arc(wx, t.height + 2, 3.5, 0, Math.PI * 2); ctx.fill();
            });
            // Lights
            ctx.fillStyle = "rgba(251,191,36,0.7)"; ctx.fillRect(t.width * 0.96, t.height * 0.15, 4, 8);
            ctx.fillStyle = "rgba(239,68,68,0.6)";  ctx.fillRect(0, t.height * 0.15, 4, 8);
            // Plate
            ctx.fillStyle = "rgba(248,250,252,0.55)"; ctx.font = "bold 7px monospace"; ctx.fillText(t.plateNo, 6, t.height - 7);
            ctx.restore();
        });

        if (anyMoving && s.frameCount % 40 === 0) { s.motionActive = true; s.motionTimer = 60; }
        if (s.motionTimer > 0) s.motionTimer--; else s.motionActive = false;

        // Scan lines
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);

        // Vignette
        const vg = ctx.createRadialGradient(W/2, H/2, H*0.25, W/2, H/2, H*0.85);
        vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.55)");
        ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

        // HUD
        const now = new Date();
        const ts = now.toLocaleString("en-IN", { hour12: false }).replace(",", "");
        ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(0, 0, W, 26);
        ctx.fillStyle = "#38bdf8"; ctx.font = "bold 10px monospace"; ctx.fillText(`CAM-0${cameraId}`, 10, 16);
        ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.font = "9px monospace"; ctx.fillText(label.toUpperCase(), 70, 16);
        const recOn = Math.floor(s.frameCount / 30) % 2 === 0;
        ctx.fillStyle = recOn ? "#ef4444" : "rgba(239,68,68,0.3)";
        ctx.beginPath(); ctx.arc(W - 40, 13, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = recOn ? "#f8fafc" : "#64748b"; ctx.font = "bold 9px monospace"; ctx.fillText("REC", W - 30, 17);
        ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(0, H - 24, W, 24);
        ctx.fillStyle = "rgba(255,255,255,0.65)"; ctx.font = "9px monospace"; ctx.fillText(ts, 10, H - 8);
        ctx.fillStyle = "#64748b"; ctx.font = "9px monospace"; ctx.fillText("AMARAVATI SWM  |  NODE: GIS-ACTIVE", W - 220, H - 8);
        if (s.motionActive) {
            ctx.fillStyle = "rgba(249,115,22,0.85)"; ctx.fillRect(W - 130, 32, 120, 18);
            ctx.fillStyle = "#fff"; ctx.font = "bold 9px monospace"; ctx.fillText("⚡ MOTION DETECTED", W - 126, 44);
        }
        ctx.strokeStyle = "rgba(56,189,248,0.15)"; ctx.lineWidth = 1; ctx.setLineDash([4, 6]);
        ctx.beginPath(); ctx.moveTo(W/2, H*0.3); ctx.lineTo(W/2, H*0.7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(W*0.35, H/2); ctx.lineTo(W*0.65, H/2); ctx.stroke();
        ctx.setLineDash([]);

        rafRef.current = requestAnimationFrame(draw);
    }, [scene, cameraId, label]);

    useEffect(() => {
        stateRef.current = initState();
        rafRef.current = requestAnimationFrame(draw);
        return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
    }, [initState, draw]);

    return (
        <canvas ref={canvasRef} width={640} height={360}
            style={{ width: "100%", height: "100%", display: "block" }} />
    );
}

// ─── Real-footage CCTV renderer ───────────────────────────────────────────
function CctvVideo({ camera }) {
    const [time, setTime] = useState(() => new Date().toLocaleTimeString("en-IN", { hour12: false }));
    const [recOn, setRecOn] = useState(true);
    const [errored, setErrored] = useState(false);

    useEffect(() => {
        const t = setInterval(() => {
            setTime(new Date().toLocaleTimeString("en-IN", { hour12: false }));
            setRecOn(r => !r);
        }, 1000);
        return () => clearInterval(t);
    }, []);

    // Scanlines + vignette overlay
    const Overlay = () => (
        <>
            <div style={{
                position: "absolute", inset: 0, pointerEvents: "none",
                backgroundImage: "repeating-linear-gradient(0deg,rgba(0,0,0,0.18) 0px,rgba(0,0,0,0.18) 1px,transparent 1px,transparent 3px)",
            }} />
            <div style={{
                position: "absolute", inset: 0, pointerEvents: "none",
                background: "radial-gradient(ellipse at center,transparent 42%,rgba(0,0,0,0.55) 100%)",
            }} />
            {/* Top HUD */}
            <div style={{
                position: "absolute", top: 0, left: 0, right: 0, height: 26,
                background: "rgba(0,0,0,0.62)", display: "flex", alignItems: "center",
                padding: "0 10px", gap: 8, pointerEvents: "none",
            }}>
                <span style={{ color: "#38bdf8", fontFamily: "monospace", fontSize: 10, fontWeight: 700 }}>CAM-0{camera.id}</span>
                <span style={{ color: "rgba(255,255,255,0.7)", fontFamily: "monospace", fontSize: 9 }}>{camera.label.toUpperCase()}</span>
                <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 5 }}>
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: recOn ? "#ef4444" : "rgba(239,68,68,0.28)", display: "inline-block" }} />
                    <span style={{ color: recOn ? "#f8fafc" : "#64748b", fontFamily: "monospace", fontSize: 9, fontWeight: 700 }}>REC</span>
                </span>
            </div>
            {/* Bottom HUD */}
            <div style={{
                position: "absolute", bottom: 0, left: 0, right: 0, height: 22,
                background: "rgba(0,0,0,0.62)", display: "flex", alignItems: "center",
                padding: "0 10px", gap: 8, pointerEvents: "none",
            }}>
                <span style={{ color: "rgba(255,255,255,0.65)", fontFamily: "monospace", fontSize: 9 }}>{time}</span>
                <span style={{ color: "#334155", fontFamily: "monospace", fontSize: 9, marginLeft: "auto" }}>AMARAVATI SWM · NODE: GIS-ACTIVE</span>
            </div>
        </>
    );

    if (errored) {
        return <CctvCanvas scene={camera.scene} cameraId={camera.id} label={camera.label} />;
    }

    if (camera.videoType === "video") {
        return (
            <div style={{ position: "relative", width: "100%", height: "100%", background: "#000", overflow: "hidden" }}>
                <video
                    src={camera.videoUrl}
                    autoPlay muted loop playsInline
                    onError={() => setErrored(true)}
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
                <Overlay />
            </div>
        );
    }

    // videoType === "link" — open in new tab on click (iStock / external)
    return (
        <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
            <CctvCanvas scene={camera.scene} cameraId={camera.id} label={camera.label} />
            {/* Clickable badge to open source footage */}
            <a
                href={camera.videoUrl} target="_blank" rel="noopener noreferrer"
                onClick={e => e.stopPropagation()}
                style={{
                    position: "absolute", bottom: 28, right: 8, zIndex: 10,
                    background: "rgba(56,189,248,0.18)", border: "1px solid rgba(56,189,248,0.35)",
                    color: "#38bdf8", fontSize: 9, fontWeight: 700, fontFamily: "monospace",
                    padding: "2px 8px", borderRadius: 4, textDecoration: "none",
                    backdropFilter: "blur(4px)", letterSpacing: "0.4px",
                }}
                title="Open source footage"
            >▶ VIEW SOURCE FOOTAGE ↗</a>
        </div>
    );
}

// ─── Tonnage Bar ───────────────────────────────────────────────────────────
function TonnageBar({ label, pct, color = "#38bdf8" }) {
    return (
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "11px" }}>
            <span style={{ color: "#64748b", width: "100px", flexShrink: 0 }}>{label}</span>
            <div style={{ flex: 1, height: "6px", background: "rgba(255,255,255,0.06)", borderRadius: "3px", overflow: "hidden" }}>
                <div style={{ width: `${Math.min(100, pct)}%`, height: "100%", background: color, borderRadius: "3px", transition: "width 0.5s ease" }} />
            </div>
            <span style={{ color, fontWeight: "800", width: "40px", textAlign: "right" }}>{pct.toFixed(0)}%</span>
        </div>
    );
}

// ─── CCTV Modal ────────────────────────────────────────────────────────────
function CctvModal({ camera, onClose }) {
    const liveUrl = CCTV_BASE ? `${CCTV_BASE}${camera.streamPath}` : null;
    const videoRef = useRef(null);
    useEffect(() => {
        if (!liveUrl || !videoRef.current) return;
        const video = videoRef.current;
        if (video.canPlayType("application/vnd.apple.mpegurl")) { video.src = liveUrl; return; }
        const script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/npm/hls.js@latest/dist/hls.min.js";
        script.async = true;
        script.onload = () => {
            if (window.Hls?.isSupported()) {
                const hls = new window.Hls();
                hls.loadSource(liveUrl); hls.attachMedia(video);
                hls.on(window.Hls.Events.MANIFEST_PARSED, () => video.play().catch(() => {}));
                video._hls = hls;
            }
        };
        document.head.appendChild(script);
        return () => { video._hls?.destroy(); };
    }, [liveUrl]);

    return (
        <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.88)", backdropFilter: "blur(5px)", display: "flex", alignItems: "center", justifyContent: "center" }} onClick={onClose}>
            <div style={{ background: "#0b1120", border: "1px solid rgba(56,189,248,0.25)", borderRadius: "12px", overflow: "hidden", width: "800px", maxWidth: "96vw" }} onClick={e => e.stopPropagation()}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 16px", borderBottom: "1px solid rgba(255,255,255,0.06)", background: "#0b1120" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <Video size={13} color="#38bdf8" />
                        <span style={{ fontSize: "13px", fontWeight: "800", color: "#f8fafc" }}>{camera.label}</span>
                        <span style={{ background: "rgba(239,68,68,0.15)", color: "#ef4444", fontSize: "10px", fontWeight: "800", padding: "1px 7px", borderRadius: "3px", animation: "cctvPulse 2s infinite" }}>● LIVE</span>
                        {!liveUrl && <span style={{ fontSize: "10px", color: "#334155", fontStyle: "italic" }}>simulated feed</span>}
                    </div>
                    <button onClick={onClose} style={{ background: "none", border: "none", color: "#475569", cursor: "pointer" }}><X size={16} /></button>
                </div>
                <div style={{ background: "#000", aspectRatio: "16/9", overflow: "hidden" }}>
                    {liveUrl
                        ? <video ref={videoRef} controls autoPlay muted playsInline style={{ width: "100%", height: "100%", display: "block" }} />
                        : <CctvVideo camera={camera} />
                    }
                </div>
                <div style={{ padding: "9px 16px", borderTop: "1px solid rgba(255,255,255,0.04)", display: "flex", gap: "12px", alignItems: "center", background: "#0b1120" }}>
                    <span style={{ fontSize: "10px", color: "#1e3a5f", fontFamily: "monospace" }}>{camera.streamPath}</span>
                    <span style={{ fontSize: "10px", color: "#334155", marginLeft: "auto" }}>{new Date().toLocaleString()}</span>
                </div>
            </div>
        </div>
    );
}

// ─── Thumbnail card ────────────────────────────────────────────────────────
function CctvThumb({ camera, onClick }) {
    return (
        <button onClick={onClick} style={{ background: "#0b1120", border: "1px solid rgba(56,189,248,0.12)", borderRadius: "7px", overflow: "hidden", cursor: "pointer", padding: 0, display: "flex", flexDirection: "column", transition: "border-color 0.15s" }}
            onMouseEnter={e => e.currentTarget.style.borderColor = "#38bdf8"}
            onMouseLeave={e => e.currentTarget.style.borderColor = "rgba(56,189,248,0.12)"}
        >
            <div style={{ width: "100%", aspectRatio: "16/9", overflow: "hidden" }}>
                <CctvVideo camera={camera} />
            </div>
            <div style={{ padding: "6px 10px", display: "flex", alignItems: "center", gap: "6px", background: "rgba(15,23,42,0.9)" }}>
                <span style={{ color: "#ef4444", fontSize: "7px" }}>●</span>
                <span style={{ fontSize: "10px", color: "#94a3b8", fontWeight: "700", textAlign: "left" }}>{camera.label}</span>
            </div>
        </button>
    );
}

// ─── Main export ───────────────────────────────────────────────────────────
const PLATES = ['AP39T1023','AP39T2218','AP39T3341','AP39T4412','AP39T5509','AP39T6634','AP39T7781','AP39T8820','AP39T9905','AP39T1114','AP39T2267','AP39T3398'];
function makeCrossing() {
    const gross = 8000 + Math.random() * 6000;
    const tare  = 3200 + Math.random() * 1200;
    const net   = gross - tare;
    return {
        id:      Date.now() + Math.random(),
        ts:      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        plate:   PLATES[Math.floor(Math.random() * PLATES.length)],
        netTons: (net / 1000).toFixed(3),
        gross:   (gross / 1000).toFixed(2),
        tare:    (tare  / 1000).toFixed(2),
    };
}

export default function WeighbridgeCCTV({ socket, weighbridge: weighbridgeProp, isDark = true }) {
    const [crossingLog, setCrossingLog] = useState([]);
    const [activeCam,   setActiveCam]   = useState(null);
    const [weighbridge, setWeighbridge] = useState(weighbridgeProp || null);
    const logRef = useRef(null);

    // Theme tokens — light mode uses near-black greys for legibility.
    // (CCTV canvas/video/modal stay dark always — they simulate camera footage.)
    const panelBg    = isDark ? 'rgba(15,23,42,0.6)' : '#ffffff';
    const panelBg2   = isDark ? 'rgba(15,23,42,0.5)' : '#ffffff';
    const panelBg3   = isDark ? 'rgba(15,23,42,0.7)' : '#f8fafc';
    const cardBorder = isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0';
    const border2    = isDark ? 'rgba(255,255,255,0.03)' : '#f0f4f8';
    const headingClr = isDark ? '#f8fafc' : '#0f172a';
    const bodyClr    = isDark ? '#94a3b8' : '#1e293b';
    const labelClr   = isDark ? '#475569' : '#334155';
    const mutedClr   = isDark ? '#64748b' : '#334155';

    // Poll weighbridge summary every 10s so KPIs always show data
    useEffect(() => {
        const fetchSummary = () =>
            fetch('http://localhost:5000/api/weighbridge/summary')
                .then(r => r.ok ? r.json() : null)
                .then(d => { if (d) setWeighbridge(d); })
                .catch(() => {});
        fetchSummary();
        const t = setInterval(fetchSummary, 10000);
        return () => clearInterval(t);
    }, []);

    // Sync prop updates too
    useEffect(() => { if (weighbridgeProp) setWeighbridge(weighbridgeProp); }, [weighbridgeProp]);

    // Live socket crossings — the only source for this log when connected.
    useEffect(() => {
        if (!socket) return;
        const handle = (data) => {
            setCrossingLog(prev => [{
                id:      Date.now(),
                ts:      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                plate:   data.plate || data.registration_no || '—',
                netTons: typeof data.netTons === 'number'
                    ? data.netTons.toFixed(3)
                    : data.net_weight_tons
                        ? parseFloat(data.net_weight_tons).toFixed(3) : '—',
                gross: data.gross       ? (data.gross / 1000).toFixed(2)
                     : data.gross_weight_kg ? (data.gross_weight_kg / 1000).toFixed(2) : '—',
                tare:  data.tare        ? (data.tare  / 1000).toFixed(2)
                     : data.tare_weight_kg  ? (data.tare_weight_kg  / 1000).toFixed(2) : '—',
            }, ...prev].slice(0, MAX_LOG));
        };
        socket.on('weighbridge:crossing', handle);
        socket.on('data-update', msg => { if (msg.type === 'weighbridge') handle(msg.data); });
        return () => { socket.off('weighbridge:crossing', handle); };
    }, [socket]);

    // Simulated crossings only kick in when there's no live socket connection
    // at all — previously this ran unconditionally, injecting fabricated rows
    // (random plate/tonnage) every 18-30s on top of real live data, which is
    // why the log and tonnage KPI looked like they were fluctuating randomly.
    useEffect(() => {
        if (socket) return;
        const scheduleNext = () => {
            const delay = 18000 + Math.random() * 12000;
            return setTimeout(() => {
                setCrossingLog(prev => [makeCrossing(), ...prev].slice(0, MAX_LOG));
                timerRef.current = scheduleNext();
            }, delay);
        };
        const timerRef = { current: scheduleNext() };
        return () => clearTimeout(timerRef.current);
    }, [socket]);

    const tonsPct = weighbridge
        ? Math.min(100, (parseFloat(weighbridge.totalTonnage) / 200) * 100)
        : 0;

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

            {/* KPI tiles */}
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                {[
                    { label: "TODAY'S TONNAGE",  value: weighbridge ? `${weighbridge.totalTonnage} t` : "—", color: "#f97316" },
                    { label: "TRIPS COMPLETED",  value: weighbridge ? weighbridge.tripsCompleted       : "—", color: "#38bdf8" },
                    { label: "LIVE LOG ENTRIES", value: crossingLog.length,                                   color: "#22c55e" },
                ].map(({ label, value, color }) => (
                    <div key={label} style={{ flex: "1 1 130px", background: panelBg, border: `1px solid ${color}22`, borderRadius: "8px", padding: "12px 16px" }}>
                        <div style={{ fontSize: "10px", color: labelClr, fontWeight: "800", letterSpacing: "0.5px", marginBottom: "5px" }}>{label}</div>
                        <div style={{ fontSize: "22px", fontWeight: "800", color }}>{value}</div>
                    </div>
                ))}
            </div>

            <TonnageBar label="Daily Target (200t)" pct={tonsPct} color={tonsPct >= 90 ? "#22c55e" : tonsPct >= 70 ? "#f59e0b" : "#ef4444"} />

            {/* 2×2 CCTV grid */}
            <div>
                <div style={{ fontSize: "11px", fontWeight: "800", color: labelClr, letterSpacing: "0.6px", marginBottom: "10px", display: "flex", alignItems: "center", gap: "8px" }}>
                    <Video size={12} color="#38bdf8" />
                    CCTV FEEDS — CLICK TO EXPAND
                    {!CCTV_BASE && <span style={{ fontWeight: "400", color: mutedClr, fontStyle: "italic" }}>· 4 cameras active · local footage</span>}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px" }}>
                    {CCTV_CAMERAS.map(cam => (
                        <CctvThumb key={cam.id} camera={cam} onClick={() => setActiveCam(cam)} />
                    ))}
                </div>
            </div>

            {/* Crossing log */}
            <div style={{ background: panelBg2, border: `1px solid ${cardBorder}`, borderRadius: "8px", overflow: "hidden" }}>
                <div style={{ padding: "9px 14px", borderBottom: `1px solid ${cardBorder}`, display: "flex", alignItems: "center", gap: "8px", background: panelBg3 }}>
                    <Scale size={13} color="#38bdf8" />
                    <span style={{ fontSize: "11px", fontWeight: "800", color: bodyClr, letterSpacing: "0.5px" }}>WEIGHBRIDGE CROSSING LOG</span>
                    {crossingLog.length > 0 && <span style={{ marginLeft: "auto", background: "rgba(56,189,248,0.15)", color: "#38bdf8", fontSize: "10px", fontWeight: "800", borderRadius: "10px", padding: "1px 8px" }}>LIVE</span>}
                </div>
                <div ref={logRef} style={{ maxHeight: "200px", overflowY: "auto" }}>
                    {crossingLog.length === 0 ? (
                        <div style={{ padding: "24px", textAlign: "center", color: labelClr, fontSize: "12px" }}>Waiting for weighbridge crossings…</div>
                    ) : (
                        <table style={{ width: "100%", borderCollapse: "collapse" }}>
                            <thead><tr>{["TIME","VEHICLE","NET (t)","GROSS (t)","TARE (t)"].map(h => (
                                <th key={h} style={{ padding: "7px 12px", fontSize: "10px", fontWeight: "800", color: labelClr, textAlign: "left", borderBottom: `1px solid ${border2}`, whiteSpace: "nowrap" }}>{h}</th>
                            ))}</tr></thead>
                            <tbody>{crossingLog.map(row => (
                                <tr key={row.id} style={{ borderBottom: `1px solid ${border2}` }}>
                                    <td style={{ padding: "8px 12px", fontSize: "11px", color: mutedClr }}>{row.ts}</td>
                                    <td style={{ padding: "8px 12px", fontSize: "11px", fontWeight: "700", color: bodyClr, fontFamily: "monospace" }}>{row.plate || '—'}</td>
                                    <td style={{ padding: "8px 12px", fontSize: "12px", fontWeight: "700", color: headingClr }}>{row.netTons}</td>
                                    <td style={{ padding: "8px 12px", fontSize: "11px", color: bodyClr }}>{row.gross}</td>
                                    <td style={{ padding: "8px 12px", fontSize: "11px", color: bodyClr }}>{row.tare}</td>
                                </tr>
                            ))}</tbody>
                        </table>
                    )}
                </div>
            </div>

            {activeCam && <CctvModal camera={activeCam} onClose={() => setActiveCam(null)} />}

            <style>{`@keyframes cctvPulse { 0%,100%{opacity:1} 50%{opacity:0.3} }`}</style>
        </div>
    );
}
