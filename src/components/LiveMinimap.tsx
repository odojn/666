import React, { useEffect, useRef } from 'react';
import { Maximize2, X } from 'lucide-react';
import { LiveMapData } from '../game/types';

interface MinimapProps {
  getData: () => LiveMapData | null;
  onExpand: () => void;
}

export function LiveMinimap({ getData, onExpand }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    let lastDraw = 0;

    const render = (ts: number) => {
      raf = requestAnimationFrame(render);
      if (ts - lastDraw < 110) return;
      lastDraw = ts;
      const canvas = canvasRef.current;
      const data = getData();
      if (!canvas || !data) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Realistic olive-hill topographic map backdrop with subtle elevation contour rings
      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.55, 8, w * 0.5, h * 0.5, w * 0.85);
      bgGrad.addColorStop(0, '#182420');
      bgGrad.addColorStop(1, '#0d1413');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle topographic contour lines
      ctx.strokeStyle = 'rgba(134, 168, 120, 0.14)';
      ctx.lineWidth = 1;
      for (let r = 24; r <= 128; r += 26) {
        ctx.beginPath();
        ctx.ellipse(w * 0.35, h * 0.42, r * 1.15, r * 0.72, 0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let r = 20; r <= 96; r += 28) {
        ctx.beginPath();
        ctx.ellipse(w * 0.78, h * 0.72, r, r * 0.68, -0.25, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(226, 232, 240, 0.05)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Camera centered on player, north-up or smooth scale around player
      const scale = 0.28; // ~500m visible window around car
      const cx = w / 2;
      const cy = h * 0.68;
      const px = data.player.x;
      const pz = data.player.z;
      const toScreen = (wx: number, wz: number) => ({
        x: cx - (wx - px) * scale,
        y: cy - (wz - pz) * scale,
      });

      // Side-road turn-offs ("دخلات") — open in slate, closed in red with barrier cap
      ctx.lineCap = 'round';
      for (const sr of data.sideRoads) {
        const p0 = toScreen(sr.x, sr.z);
        const len = sr.isClosed ? 30 : sr.isCityStreet ? 46 : 74;
        const p1 = toScreen(sr.x + sr.dirX * len, sr.z + sr.dirZ * len);
        ctx.strokeStyle = sr.isClosed ? '#ef4444' : '#64748b';
        ctx.lineWidth = sr.isClosed ? 3.0 : 3.8;
        ctx.setLineDash(sr.isClosed ? [3, 3] : []);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        ctx.setLineDash([]);
        if (sr.isClosed) {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Main highway realistic double-layered road (shoulder + dark asphalt + amber GPS guidance)
      if (data.points.length > 1) {
        // Road outer curb/shoulder
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 12;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        data.points.forEach((pt, idx) => {
          const sp = toScreen(pt.x, pt.z);
          if (idx === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        });
        ctx.stroke();

        // Asphalt surface
        ctx.strokeStyle = '#1f2937';
        ctx.lineWidth = 8.6;
        ctx.beginPath();
        data.points.forEach((pt, idx) => {
          const sp = toScreen(pt.x, pt.z);
          if (idx === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        });
        ctx.stroke();

        // Highlighted amber GPS line ahead of player
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        let started = false;
        for (const pt of data.points) {
          if (pt.s >= data.player.s - 20 && pt.s <= data.dropoffS + 10) {
            const sp = toScreen(pt.x, pt.z);
            if (!started) {
              ctx.moveTo(sp.x, sp.y);
              started = true;
            } else {
              ctx.lineTo(sp.x, sp.y);
            }
          }
        }
        ctx.stroke();
      }

      // Roundabouts
      for (const rb of data.roundabouts) {
        const sp = toScreen(rb.x, rb.z);
        ctx.fillStyle = '#0e1319';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Fuel / EV stations
      for (const fs of data.fuelStations) {
        const sp = toScreen(fs.x, fs.z);
        ctx.fillStyle = fs.isElectric ? '#38bdf8' : '#22c55e';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Passenger pickup stops
      for (const ps of data.pickupStops) {
        if (ps.picked) continue;
        const sp = toScreen(ps.x, ps.z);
        ctx.fillStyle = '#14b8a6';
        ctx.fillRect(sp.x - 3, sp.y - 3, 6, 6);
      }

      // Traffic lights
      for (const tl of data.trafficLights) {
        const sp = toScreen(tl.x, tl.z);
        ctx.fillStyle = tl.color === 'red' ? '#ef4444' : tl.color === 'yellow' ? '#facc15' : '#22c55e';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Police patrols (bright high-visibility blue/red beacon dot)
      const copBlink = Math.floor(ts / 260) % 2 === 0;
      for (const p of data.police) {
        const sp = toScreen(p.x, p.z);
        ctx.fillStyle = copBlink ? '#3b82f6' : '#ef4444';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Checkpoints with compact diamond badge
      for (const cp of data.checkpoints) {
        const sp = toScreen(cp.x, cp.z);
        ctx.fillStyle = cp.cleared ? '#22c55e' : '#ef4444';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y - 5.2);
        ctx.lineTo(sp.x + 5.2, sp.y);
        ctx.lineTo(sp.x, sp.y + 5.2);
        ctx.lineTo(sp.x - 5.2, sp.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Player taxi arrow at (cx, cy)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-data.player.heading);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(6, 7);
      ctx.lineTo(0, 3.5);
      ctx.lineTo(-6, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Compass N marker
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = 'bold 9px Changa, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('N', w - 12, 13);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [getData]);

  return (
    <button
      onClick={onExpand}
      title="اضغط لفتح الخريطة الكاملة (M)"
      className="pointer-events-auto relative group rounded-xl overflow-hidden border border-white/20 shadow-xl bg-[#0e1319] hover:border-amber-400/70 transition-colors"
    >
      <canvas ref={canvasRef} width={174} height={152} className="block w-[144px] h-[126px] sm:w-[174px] sm:h-[152px]" />
      <div className="absolute top-1.5 right-1.5 flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-bold text-amber-300">
        <Maximize2 className="w-2.5 h-2.5" />
        <span>GPS</span>
      </div>
    </button>
  );
}

interface FullMapProps {
  data: LiveMapData;
  onClose: () => void;
}

export function FullRouteMapOverlay({ data, onClose }: FullMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.points.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#0d131a';
    ctx.fillRect(0, 0, w, h);

    // Subtle elevation contour rings
    ctx.strokeStyle = 'rgba(134, 160, 120, 0.08)';
    ctx.lineWidth = 1.5;
    for (let r = 80; r < 680; r += 75) {
      ctx.beginPath();
      ctx.ellipse(w * 0.45, h * 0.5, r * 1.15, r * 0.62, 0.25, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Fit entire route cleanly with padding
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const pt of data.points) {
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.z < minZ) minZ = pt.z;
      if (pt.z > maxZ) maxZ = pt.z;
    }
    const pad = 80;
    const spanX = Math.max(180, maxX - minX);
    const spanZ = Math.max(180, maxZ - minZ);
    const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanZ);
    const midX = (minX + maxX) / 2;
    const midZ = (minZ + maxZ) / 2;

    const toScreen = (wx: number, wz: number) => ({
      x: w / 2 - (wx - midX) * scale,
      y: h / 2 - (wz - midZ) * scale,
    });

    // Side-roads ("دخلات") & village labels — open vs closed
    ctx.font = 'bold 12px Cairo, sans-serif';
    ctx.textAlign = 'center';
    for (const sr of data.sideRoads) {
      const p0 = toScreen(sr.x, sr.z);
      const len = sr.isClosed ? 42 : sr.isCityStreet ? 60 : 98;
      const p1 = toScreen(sr.x + sr.dirX * len, sr.z + sr.dirZ * len);
      ctx.strokeStyle = sr.isClosed ? '#dc2626' : sr.isCityStreet ? '#94a3b8' : '#64748b';
      ctx.lineWidth = sr.isCityStreet ? 4.2 : 3.4;
      ctx.setLineDash(sr.isClosed ? [6, 5] : []);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      ctx.setLineDash([]);

      if (sr.isClosed) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!sr.isCityStreet) {
        ctx.fillStyle = sr.isClosed ? '#fca5a5' : '#cbd5e1';
        ctx.fillText(sr.isClosed ? `${sr.name} (مغلق)` : sr.name, p1.x, p1.y - 7);
      }
    }

    // Main highway body
    ctx.strokeStyle = '#253041';
    ctx.lineWidth = 14;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    data.points.forEach((pt, idx) => {
      const sp = toScreen(pt.x, pt.z);
      if (idx === 0) ctx.moveTo(sp.x, sp.y);
      else ctx.lineTo(sp.x, sp.y);
    });
    ctx.stroke();

    // Remaining golden route line
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    let started = false;
    for (const pt of data.points) {
      if (pt.s >= data.player.s - 10) {
        const sp = toScreen(pt.x, pt.z);
        if (!started) {
          ctx.moveTo(sp.x, sp.y);
          started = true;
        } else ctx.lineTo(sp.x, sp.y);
      }
    }
    ctx.stroke();

    // Roundabouts
    for (const rb of data.roundabouts) {
      const sp = toScreen(rb.x, rb.z);
      ctx.fillStyle = '#0d131a';
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Fuel / EV stations
    for (const fs of data.fuelStations) {
      const sp = toScreen(fs.x, fs.z);
      ctx.fillStyle = fs.isElectric ? '#38bdf8' : '#22c55e';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pickup stops
    for (const ps of data.pickupStops) {
      if (ps.picked) continue;
      const sp = toScreen(ps.x, ps.z);
      ctx.fillStyle = '#14b8a6';
      ctx.fillRect(sp.x - 5, sp.y - 5, 10, 10);
    }

    // Police patrols
    for (const p of data.police) {
      const sp = toScreen(p.x, p.z);
      ctx.fillStyle = '#3b82f6';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Named Checkpoints
    for (const cp of data.checkpoints) {
      const sp = toScreen(cp.x, cp.z);
      ctx.fillStyle = cp.cleared ? '#22c55e' : '#dc2626';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y - 9);
      ctx.lineTo(sp.x + 9, sp.y);
      ctx.lineTo(sp.x, sp.y + 9);
      ctx.lineTo(sp.x - 9, sp.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 13px Cairo, sans-serif';
      ctx.fillText(cp.name, sp.x, sp.y - 14);
    }

    // Start & Destination Pins
    const startPt = toScreen(data.points[0].x, data.points[0].z);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(startPt.x, startPt.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Cairo, sans-serif';
    ctx.fillText(data.fromName, startPt.x, startPt.y + 24);

    const endPt = toScreen(data.points[data.points.length - 1].x, data.points[data.points.length - 1].z);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(endPt.x, endPt.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.fillText(`الوجهة: ${data.toName}`, endPt.x, endPt.y - 16);

    // Player taxi live arrow
    const pl = toScreen(data.player.x, data.player.z);
    ctx.save();
    ctx.translate(pl.x, pl.y);
    ctx.rotate(-data.player.heading);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(8, 9);
    ctx.lineTo(0, 5);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [data]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6">
      <div className="w-full max-w-4xl bg-[#141922] border border-white/15 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 bg-[#191f2a]">
          <div>
            <h3 className="font-display text-lg font-bold text-white">{data.routeTitle}</h3>
            <p className="text-xs text-[#9ca3af]">
              {data.fromName} ← {data.toName} · تظهر المنعطفات والدخلات والحواجز والمحطات وموقعك المباشر
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق الخريطة"
            className="p-2 rounded-lg text-[#b7becb] hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <canvas ref={canvasRef} width={860} height={470} className="w-full h-auto bg-[#0d131a]" />

        <div className="flex flex-wrap items-center justify-center gap-4 px-4 py-2.5 bg-[#12161e] border-t border-white/10 text-xs text-[#cbd5e1]">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-red-500 rotate-45 inline-block" /> حاجز عسكري</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-400 inline-block" /> محطة بنزين</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-sky-400 inline-block" /> شحن كهرباء</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-teal-400 inline-block" /> موقف ركاب</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-blue-500 inline-block" /> دورية شرطة</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full border-2 border-white inline-block" /> دوار</span>
        </div>
      </div>
    </div>
  );
}
