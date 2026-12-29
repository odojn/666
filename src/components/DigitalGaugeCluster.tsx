import React, { useEffect, useRef } from 'react';
import { LiveClusterState } from '../game/engine';

interface DigitalGaugeClusterProps {
  getLiveState: () => LiveClusterState | null;
  fallbackSpeedKmh: number;
  fallbackSpeedLimit: number;
  fallbackGear: string;
  fallbackRpmPct: number;
  fallbackTurboPct: number;
  fallbackTurboActive: boolean;
  fallbackFuelPct: number;
  fallbackHealthPct: number;
  fallbackPatiencePct: number;
  isElectric: boolean;
  compact?: boolean;
}

const SPEED_MAX = 220;
const ARC_START_DEG = -132;
const ARC_SWEEP_DEG = 264;
const SPEED_RADIUS = 38;
const SPEED_CIRCUM = 2 * Math.PI * SPEED_RADIUS;
const SPEED_ARC_LEN = SPEED_CIRCUM * (ARC_SWEEP_DEG / 360);

const TURBO_RADIUS = 29;
const TURBO_CIRCUM = 2 * Math.PI * TURBO_RADIUS;
const TURBO_ARC_LEN = TURBO_CIRCUM * (ARC_SWEEP_DEG / 360);

const RPM_SEGMENTS = 16;

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

const SPEED_TRACK_PATH = describeArc(50, 50, SPEED_RADIUS, ARC_START_DEG, ARC_START_DEG + ARC_SWEEP_DEG);
const TURBO_TRACK_PATH = describeArc(40, 40, TURBO_RADIUS, ARC_START_DEG, ARC_START_DEG + ARC_SWEEP_DEG);

// Precompute crisp graduated tick marks once (zero GC per render)
const SPEED_TICKS = Array.from({ length: 12 }, (_, i) => {
  const frac = i / 11;
  const deg = ARC_START_DEG + frac * ARC_SWEEP_DEG;
  const major = i % 2 === 0;
  const p1 = polarToCartesian(50, 50, major ? 30.5 : 33.2, deg);
  const p2 = polarToCartesian(50, 50, 36.2, deg);
  const lp = polarToCartesian(50, 50, 23.6, deg);
  return {
    x1: p1.x,
    y1: p1.y,
    x2: p2.x,
    y2: p2.y,
    lx: lp.x,
    ly: lp.y,
    major,
    label: Math.round(frac * SPEED_MAX),
  };
});

const TURBO_TICKS = Array.from({ length: 9 }, (_, i) => {
  const frac = i / 8;
  const deg = ARC_START_DEG + frac * ARC_SWEEP_DEG;
  const major = i % 2 === 0;
  const p1 = polarToCartesian(40, 40, major ? 22.8 : 24.6, deg);
  const p2 = polarToCartesian(40, 40, 27.2, deg);
  return { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, major };
});

export const DigitalGaugeCluster: React.FC<DigitalGaugeClusterProps> = ({
  getLiveState,
  fallbackSpeedKmh,
  fallbackSpeedLimit,
  fallbackGear,
  fallbackRpmPct,
  fallbackTurboPct,
  fallbackTurboActive,
  fallbackFuelPct,
  fallbackHealthPct,
  fallbackPatiencePct,
  isElectric,
  compact = false,
}) => {
  // Direct DOM refs updated at 60fps inside requestAnimationFrame — zero React re-render lag!
  const speedArcRef = useRef<SVGPathElement | null>(null);
  const speedLimitArcRef = useRef<SVGPathElement | null>(null);
  const speedNeedleRef = useRef<SVGGElement | null>(null);
  const speedTextRef = useRef<HTMLSpanElement | null>(null);
  const limitTextRef = useRef<HTMLSpanElement | null>(null);
  const limitRingRef = useRef<HTMLDivElement | null>(null);

  const gearTextRef = useRef<HTMLSpanElement | null>(null);
  const gearBoxRef = useRef<HTMLDivElement | null>(null);
  const rpmSegRefs = useRef<Array<HTMLDivElement | null>>([]);
  const rpmTextRef = useRef<HTMLSpanElement | null>(null);

  const turboReserveArcRef = useRef<SVGPathElement | null>(null);
  const turboNeedleRef = useRef<SVGGElement | null>(null);
  const turboBarTextRef = useRef<HTMLSpanElement | null>(null);
  const turboPctTextRef = useRef<HTMLSpanElement | null>(null);
  const turboShellRef = useRef<HTMLDivElement | null>(null);

  const fuelBarRef = useRef<HTMLDivElement | null>(null);
  const fuelTextRef = useRef<HTMLSpanElement | null>(null);
  const healthBarRef = useRef<HTMLDivElement | null>(null);
  const healthTextRef = useRef<HTMLSpanElement | null>(null);
  const patienceBarRef = useRef<HTMLDivElement | null>(null);
  const patienceTextRef = useRef<HTMLSpanElement | null>(null);

  const propsRef = useRef({
    getLiveState,
    fallbackSpeedKmh,
    fallbackSpeedLimit,
    fallbackGear,
    fallbackRpmPct,
    fallbackTurboPct,
    fallbackTurboActive,
    fallbackFuelPct,
    fallbackHealthPct,
    fallbackPatiencePct,
    isElectric,
  });
  propsRef.current = {
    getLiveState,
    fallbackSpeedKmh,
    fallbackSpeedLimit,
    fallbackGear,
    fallbackRpmPct,
    fallbackTurboPct,
    fallbackTurboActive,
    fallbackFuelPct,
    fallbackHealthPct,
    fallbackPatiencePct,
    isElectric,
  };

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    // Smooth kinematic state with spring-like fast response on Turbo & RPM
    let sSpeed = propsRef.current.fallbackSpeedKmh;
    let sRpm = propsRef.current.fallbackRpmPct;
    let sTurboPct = propsRef.current.fallbackTurboPct;
    let sBoost = 0;
    let sBoostVel = 0;
    let lastLimit = -1;

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const p = propsRef.current;
      const live = p.getLiveState();

      const targetSpeed = live ? live.speedKmh : p.fallbackSpeedKmh;
      const targetRpm = live ? live.rpmPct : p.fallbackRpmPct;
      const targetTurboPct = live ? live.turboPct : p.fallbackTurboPct;
      const turboActive = live ? live.turboActive : p.fallbackTurboActive;
      const gear = live ? live.gear : p.fallbackGear;
      const speedLimit = live ? live.speedLimit : p.fallbackSpeedLimit;
      const fuelPct = live ? live.fuelPct : p.fallbackFuelPct;
      const healthPct = live ? live.healthPct : p.fallbackHealthPct;
      const patiencePct = live ? live.patiencePct : p.fallbackPatiencePct;
      const electric = live ? live.isElectric : p.isElectric;
      const throttleOn = live ? live.throttleOn : false;

      // High-responsiveness exponential damping for speedometer & RPM shift strip
      sSpeed = damp(sSpeed, targetSpeed, 20, dt);
      sRpm = damp(sRpm, targetRpm, 24, dt);
      sTurboPct = damp(sTurboPct, targetTurboPct, 18, dt);

      // Realistic spring-damped Turbo Boost Pressure (-0.4 vacuum to +1.8 BAR peak boost!)
      const targetBoost = turboActive
        ? 1.0
        : throttleOn
          ? Math.min(0.58, 0.16 + targetRpm * 0.44)
          : Math.max(0.02, targetRpm * 0.14);
      const springForce = (targetBoost - sBoost) * 190;
      sBoostVel += springForce * dt;
      sBoostVel *= Math.exp(-12.5 * dt);
      sBoost = Math.max(0, Math.min(1.06, sBoost + sBoostVel * dt));

      // --- 1. SPEEDOMETER ---
      const speedFrac = Math.max(0, Math.min(1, sSpeed / SPEED_MAX));
      const speedAngle = ARC_START_DEG + speedFrac * ARC_SWEEP_DEG;
      const speedingWarn = sSpeed > speedLimit + 18;
      const speedingCrit = sSpeed > speedLimit + 35;

      if (speedArcRef.current) {
        speedArcRef.current.style.strokeDashoffset = `${(SPEED_ARC_LEN * (1 - speedFrac)).toFixed(2)}`;
        speedArcRef.current.setAttribute(
          'stroke',
          speedingCrit ? '#ef4444' : turboActive ? '#38bdf8' : speedingWarn ? '#f59e0b' : '#fbbf24',
        );
      }
      if (speedNeedleRef.current) {
        speedNeedleRef.current.setAttribute('transform', `rotate(${speedAngle.toFixed(2)} 50 50)`);
      }
      if (speedTextRef.current) {
        speedTextRef.current.textContent = String(Math.round(Math.max(0, sSpeed)));
        speedTextRef.current.style.color = speedingCrit ? '#f87171' : turboActive ? '#7dd3fc' : '#f8fafc';
      }
      if (speedLimit !== lastLimit) {
        lastLimit = speedLimit;
        if (limitTextRef.current) limitTextRef.current.textContent = String(speedLimit);
        if (speedLimitArcRef.current) {
          const limFrac = Math.max(0, Math.min(1, speedLimit / SPEED_MAX));
          const limDeg = ARC_START_DEG + limFrac * ARC_SWEEP_DEG;
          speedLimitArcRef.current.setAttribute(
            'd',
            describeArc(50, 50, SPEED_RADIUS + 4.4, limDeg, ARC_START_DEG + ARC_SWEEP_DEG),
          );
        }
      }
      if (limitRingRef.current) {
        limitRingRef.current.style.transform = speedingWarn ? 'scale(1.06)' : 'scale(1)';
        limitRingRef.current.style.borderColor = speedingCrit ? '#dc2626' : '#ef4444';
      }

      // --- 2. GEAR & 16-SEGMENT RPM SHIFT BAR ---
      if (gearTextRef.current) {
        gearTextRef.current.textContent = gear;
        gearTextRef.current.style.color =
          gear === 'R' ? '#f87171' : sRpm > 0.88 ? '#ef4444' : turboActive ? '#38bdf8' : '#fbbf24';
      }
      if (gearBoxRef.current) {
        gearBoxRef.current.style.borderColor =
          sRpm > 0.88 ? 'rgba(239,68,68,0.8)' : turboActive ? 'rgba(56,189,248,0.75)' : 'rgba(255,255,255,0.16)';
      }
      if (rpmTextRef.current) {
        const rpmVal = electric ? Math.round(sRpm * 100) : Math.round(800 + sRpm * 6200);
        rpmTextRef.current.textContent = electric ? `${rpmVal}%` : `${(rpmVal / 1000).toFixed(1)}k`;
      }
      const litSegs = Math.round(Math.max(0, Math.min(1, sRpm)) * RPM_SEGMENTS);
      for (let i = 0; i < RPM_SEGMENTS; i++) {
        const seg = rpmSegRefs.current[i];
        if (!seg) continue;
        const on = i < litSegs;
        if (on) {
          if (i >= 13) seg.style.backgroundColor = '#ef4444';
          else if (i >= 9) seg.style.backgroundColor = '#f59e0b';
          else seg.style.backgroundColor = electric ? '#38bdf8' : '#22c55e';
          seg.style.opacity = '1';
        } else {
          seg.style.backgroundColor = 'rgba(255,255,255,0.12)';
          seg.style.opacity = '1';
        }
      }

      // --- 3. TURBO BOOST PRESSURE & RESERVE GAUGE ---
      const reserveFrac = Math.max(0, Math.min(1, sTurboPct / 100));
      const boostAngle = ARC_START_DEG + Math.min(1, sBoost) * ARC_SWEEP_DEG;
      if (turboReserveArcRef.current) {
        turboReserveArcRef.current.style.strokeDashoffset = `${(TURBO_ARC_LEN * (1 - reserveFrac)).toFixed(2)}`;
        turboReserveArcRef.current.setAttribute('stroke', turboActive ? '#fde047' : '#38bdf8');
      }
      if (turboNeedleRef.current) {
        turboNeedleRef.current.setAttribute('transform', `rotate(${boostAngle.toFixed(2)} 40 40)`);
      }
      if (turboBarTextRef.current) {
        const barVal = -0.35 + sBoost * 2.15;
        turboBarTextRef.current.textContent = `${barVal >= 0 ? '+' : ''}${barVal.toFixed(1)}`;
        turboBarTextRef.current.style.color = turboActive ? '#fde047' : sBoost > 0.55 ? '#7dd3fc' : '#e2e8f0';
      }
      if (turboPctTextRef.current) {
        turboPctTextRef.current.textContent = `${Math.round(sTurboPct)}%`;
      }
      if (turboShellRef.current) {
        turboShellRef.current.style.borderColor = turboActive
          ? 'rgba(56,189,248,0.85)'
          : 'rgba(255,255,255,0.1)';
      }

      // --- 4. VITAL TELEMETRY MICRO-BARS ---
      if (fuelBarRef.current) {
        fuelBarRef.current.style.width = `${fuelPct}%`;
        fuelBarRef.current.style.backgroundColor = fuelPct < 25 ? '#ef4444' : electric ? '#38bdf8' : '#10b981';
      }
      if (fuelTextRef.current) fuelTextRef.current.textContent = `${fuelPct}%`;

      if (healthBarRef.current) {
        healthBarRef.current.style.width = `${healthPct}%`;
        healthBarRef.current.style.backgroundColor = healthPct < 55 ? '#ef4444' : '#f59e0b';
      }
      if (healthTextRef.current) healthTextRef.current.textContent = `${healthPct}%`;

      if (patienceBarRef.current) {
        patienceBarRef.current.style.width = `${patiencePct}%`;
      }
      if (patienceTextRef.current) patienceTextRef.current.textContent = `${patiencePct}%`;
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  if (compact) {
    return (
      <div className="flex items-center gap-2 min-w-0" dir="ltr">
        {/* Compact circular speed limit */}
        <div
          ref={limitRingRef}
          className="w-7 h-7 rounded-full bg-white border-[2.5px] border-red-500 flex items-center justify-center shrink-0"
        >
          <span ref={limitTextRef} className="font-display text-[10px] font-black text-[#111827] leading-none tabular-nums">
            {fallbackSpeedLimit}
          </span>
        </div>

        {/* Crisp digital speed readout */}
        <div className="flex items-baseline gap-0.5 bg-[#090c11] border border-white/12 rounded-lg px-2 py-1 shrink-0">
          <span ref={speedTextRef} className="font-display text-xl font-black text-white leading-none tabular-nums min-w-[34px] text-center">
            {Math.round(fallbackSpeedKmh)}
          </span>
          <span className="text-[9px] text-[#94a3b8] font-bold">كم</span>
        </div>

        {/* Compact gear badge */}
        <div
          ref={gearBoxRef}
          className="w-7 h-7 rounded-lg bg-[#090c11] border border-white/16 flex items-center justify-center shrink-0"
        >
          <span ref={gearTextRef} className="font-display text-sm font-black text-amber-400 leading-none">
            {fallbackGear}
          </span>
        </div>

        {/* Thin RPM + Turbo + Fuel/Health mini bars */}
        <div className="flex flex-col gap-1 min-w-[82px]">
          <div className="flex items-center gap-[1.5px] h-1.5">
            {Array.from({ length: RPM_SEGMENTS }, (_, i) => (
              <div
                key={i}
                ref={(el) => {
                  rpmSegRefs.current[i] = el;
                }}
                className="flex-1 h-full rounded-[1px] bg-white/12"
              />
            ))}
          </div>
          <div className="flex items-center gap-1.5 text-[9px] font-bold leading-none tabular-nums">
            <div className="flex items-center gap-1 flex-1">
              <div className="flex-1 h-1.5 bg-white/12 rounded-full overflow-hidden">
                <div
                  ref={fuelBarRef}
                  className="h-full bg-emerald-500 transition-[width] duration-100"
                  style={{ width: `${fallbackFuelPct}%` }}
                />
              </div>
              <span ref={fuelTextRef} className="text-emerald-300">{fallbackFuelPct}%</span>
            </div>
            <div className="flex items-center gap-1 flex-1">
              <div className="flex-1 h-1.5 bg-white/12 rounded-full overflow-hidden">
                <div
                  ref={healthBarRef}
                  className="h-full bg-amber-400 transition-[width] duration-100"
                  style={{ width: `${fallbackHealthPct}%` }}
                />
              </div>
              <span ref={healthTextRef} className="text-amber-200">{fallbackHealthPct}%</span>
            </div>
            <span ref={turboPctTextRef} className="hidden">{Math.round(fallbackTurboPct)}%</span>
            <span ref={turboBarTextRef} className="hidden">0.0</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 sm:gap-3.5" dir="ltr">
      {/* Circular Road Speed Limit Sign */}
      <div
        ref={limitRingRef}
        title={`الحد المسموح ${fallbackSpeedLimit} كم/س`}
        className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white border-[3.5px] border-red-500 flex items-center justify-center shrink-0 shadow transition-transform duration-150"
      >
        <span ref={limitTextRef} className="font-display text-sm font-black text-[#111827] leading-none tabular-nums">
          {fallbackSpeedLimit}
        </span>
      </div>

      {/* Primary Analog-Digital Speedometer Dial */}
      <div className="relative w-[84px] h-[74px] sm:w-[94px] sm:h-[80px] shrink-0 rounded-xl bg-[#090c11] border border-white/12 flex items-center justify-center shadow-inner overflow-hidden">
        <svg viewBox="0 0 100 92" className="w-full h-full">
          {/* Speed limit danger zone outer arc */}
          <path
            ref={speedLimitArcRef}
            d={describeArc(50, 50, SPEED_RADIUS + 4.4, ARC_START_DEG + (60 / SPEED_MAX) * ARC_SWEEP_DEG, ARC_START_DEG + ARC_SWEEP_DEG)}
            fill="none"
            stroke="rgba(239,68,68,0.42)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Base background track */}
          <path
            d={SPEED_TRACK_PATH}
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          {/* Dynamic speed progress arc */}
          <path
            ref={speedArcRef}
            d={SPEED_TRACK_PATH}
            fill="none"
            stroke="#fbbf24"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeDasharray={SPEED_ARC_LEN}
            strokeDashoffset={SPEED_ARC_LEN}
          />
          {/* Graduated ticks */}
          {SPEED_TICKS.map((t, idx) => (
            <line
              key={idx}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.major ? 'rgba(241,245,249,0.75)' : 'rgba(148,163,184,0.4)'}
              strokeWidth={t.major ? 1.8 : 1}
              strokeLinecap="round"
            />
          ))}
          {/* Needle */}
          <g ref={speedNeedleRef} transform={`rotate(${ARC_START_DEG} 50 50)`}>
            <line x1="50" y1="52" x2="50" y2="15" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="50" cy="50" r="3.6" fill="#e2e8f0" />
            <circle cx="50" cy="50" r="1.6" fill="#0f172a" />
          </g>
        </svg>
        <div className="absolute bottom-1.5 inset-x-0 flex flex-col items-center leading-none pointer-events-none">
          <span ref={speedTextRef} className="font-display text-xl sm:text-[22px] font-black tabular-nums tracking-tight text-white drop-shadow">
            {fallbackSpeedKmh}
          </span>
          <span className="text-[8.5px] font-bold text-[#94a3b8] -mt-0.5">كم/س</span>
        </div>
      </div>

      {/* Center Gear Readout & 16-Segment LED RPM Shift Strip */}
      <div className="flex flex-col justify-between gap-1.5 min-w-[92px] sm:min-w-[118px]">
        <div className="flex items-center justify-between gap-2">
          <div
            ref={gearBoxRef}
            className="w-9 h-9 rounded-lg bg-[#090c11] border border-white/16 flex items-center justify-center shadow-inner"
          >
            <span ref={gearTextRef} className="font-display text-xl font-black tabular-nums text-amber-400 leading-none">
              {fallbackGear}
            </span>
          </div>
          <div className="flex flex-col items-end leading-tight" dir="rtl">
            <span className="text-[9px] font-bold text-[#94a3b8]">{isElectric ? 'طاقة المحرك' : 'دوران المحرك'}</span>
            <span ref={rpmTextRef} className="font-display text-xs font-bold tabular-nums text-white">
              {isElectric ? `${Math.round(fallbackRpmPct * 100)}%` : '1.2k'}
            </span>
          </div>
        </div>
        {/* Segmented motorsport shift-light LED bar */}
        <div className="flex items-center gap-[2px] h-2.5 px-1 py-0.5 rounded bg-[#090c11] border border-white/10">
          {Array.from({ length: RPM_SEGMENTS }, (_, i) => (
            <div
              key={i}
              ref={(el) => {
                rpmSegRefs.current[i] = el;
              }}
              className="flex-1 h-full rounded-[1px] bg-white/12"
            />
          ))}
        </div>
      </div>

      {/* Realistic Analog-Digital Turbo Boost / Reserve Gauge */}
      <div
        ref={turboShellRef}
        className="relative w-[70px] h-[68px] sm:w-[76px] sm:h-[74px] shrink-0 rounded-xl bg-[#090c11] border border-white/10 flex items-center justify-center shadow-inner overflow-hidden"
        title="ضغط التيربو (BAR) والاحتياطي (N)"
      >
        <svg viewBox="0 0 80 76" className="w-full h-full">
          {/* Reserve background track */}
          <path
            d={TURBO_TRACK_PATH}
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          {/* Reserve fill arc */}
          <path
            ref={turboReserveArcRef}
            d={TURBO_TRACK_PATH}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeDasharray={TURBO_ARC_LEN}
            strokeDashoffset={0}
          />
          {/* Dial ticks */}
          {TURBO_TICKS.map((t, idx) => (
            <line
              key={idx}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={idx >= 6 ? 'rgba(253,224,71,0.85)' : 'rgba(148,163,184,0.48)'}
              strokeWidth={t.major ? 1.5 : 0.9}
              strokeLinecap="round"
            />
          ))}
          {/* Snappy spring-damped boost needle */}
          <g ref={turboNeedleRef} transform={`rotate(${ARC_START_DEG} 40 40)`}>
            <line x1="40" y1="42" x2="40" y2="12" stroke="#38bdf8" strokeWidth="2.0" strokeLinecap="round" />
            <circle cx="40" cy="40" r="3.0" fill="#e0f2fe" />
          </g>
        </svg>
        <div className="absolute bottom-1 inset-x-0 flex flex-col items-center leading-none pointer-events-none">
          <span ref={turboBarTextRef} className="font-display text-[13px] font-black tabular-nums text-sky-200">
            +0.0
          </span>
          <div className="flex items-center gap-1 text-[7.5px] font-bold text-[#94a3b8]">
            <span>BAR</span>
            <span ref={turboPctTextRef} className="text-sky-300 tabular-nums">
              {fallbackTurboPct}%
            </span>
          </div>
        </div>
      </div>

      {/* Compact Vital Telemetry Bars (Desktop / Tablet) */}
      <div className="hidden lg:flex flex-col gap-1.5 w-[108px] text-[10px]" dir="rtl">
        <div>
          <div className="flex justify-between leading-none mb-0.5 text-[#cbd5e1] font-bold">
            <span>{isElectric ? 'بطارية' : 'وقود'}</span>
            <span ref={fuelTextRef} className="tabular-nums">{fallbackFuelPct}%</span>
          </div>
          <div className="h-1.5 bg-white/12 rounded-full overflow-hidden">
            <div ref={fuelBarRef} className="h-full bg-emerald-400" style={{ width: `${fallbackFuelPct}%` }} />
          </div>
        </div>
        <div>
          <div className="flex justify-between leading-none mb-0.5 text-[#cbd5e1] font-bold">
            <span>الهيكل</span>
            <span ref={healthTextRef} className="tabular-nums">{fallbackHealthPct}%</span>
          </div>
          <div className="h-1.5 bg-white/12 rounded-full overflow-hidden">
            <div ref={healthBarRef} className="h-full bg-amber-400" style={{ width: `${fallbackHealthPct}%` }} />
          </div>
        </div>
        <div>
          <div className="flex justify-between leading-none mb-0.5 text-[#cbd5e1] font-bold">
            <span>رضا الركاب</span>
            <span ref={patienceTextRef} className="tabular-nums">{fallbackPatiencePct}%</span>
          </div>
          <div className="h-1.5 bg-white/12 rounded-full overflow-hidden">
            <div ref={patienceBarRef} className="h-full bg-sky-400" style={{ width: `${fallbackPatiencePct}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
};
