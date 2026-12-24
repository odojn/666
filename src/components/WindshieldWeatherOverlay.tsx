import React, { useEffect, useRef } from 'react';
import { CameraMode, TerrainTheme, TimeOfDay, WeatherMode } from '../game/types';

interface WindshieldWeatherOverlayProps {
  weather: WeatherMode;
  timeOfDay: TimeOfDay;
  terrainTheme: TerrainTheme;
  cameraMode: CameraMode;
  speedKmh: number;
  inTunnel: boolean;
  isPlaying: boolean;
}

interface Drop {
  active: boolean;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  r: number; // radius in px at 1x scale
  vy: number;
  vx: number;
  life: number;
  maxLife: number;
  wobblePhase: number;
  alpha: number;
  trailLen: number;
}

interface MistWisp {
  x: number; // normalized -0.3..1.3
  y: number; // normalized 0..1
  rx: number; // normalized width
  ry: number; // normalized height
  speed: number;
  alpha: number;
  phase: number;
}

const MAX_DROPS = 110;
const MIST_COUNT = 10;

export const WindshieldWeatherOverlay: React.FC<WindshieldWeatherOverlayProps> = ({
  weather,
  timeOfDay,
  terrainTheme,
  cameraMode,
  speedKmh,
  inTunnel,
  isPlaying,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Store latest props in refs so the animation loop never tears down or restarts on HUD updates
  const stateRef = useRef({
    weather,
    timeOfDay,
    terrainTheme,
    cameraMode,
    speedKmh,
    inTunnel,
    isPlaying,
  });
  stateRef.current = {
    weather,
    timeOfDay,
    terrainTheme,
    cameraMode,
    speedKmh,
    inTunnel,
    isPlaying,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drops: Drop[] = Array.from({ length: MAX_DROPS }, () => ({
      active: false,
      x: 0,
      y: 0,
      r: 3,
      vy: 0,
      vx: 0,
      life: 0,
      maxLife: 4,
      wobblePhase: Math.random() * Math.PI * 2,
      alpha: 0.7,
      trailLen: 0,
    }));

    const mists: MistWisp[] = Array.from({ length: MIST_COUNT }, (_, i) => ({
      x: Math.random() * 1.4 - 0.2,
      y: 0.14 + (i / MIST_COUNT) * 0.72 + (Math.random() - 0.5) * 0.08,
      rx: 0.22 + Math.random() * 0.22,
      ry: 0.14 + Math.random() * 0.16,
      speed: (Math.random() > 0.5 ? 1 : -1) * (0.012 + Math.random() * 0.016),
      alpha: 0.05 + Math.random() * 0.055,
      phase: Math.random() * Math.PI * 2,
    }));

    // Subtle dusty glass specks near lower corners in mountain routes
    const dustMotes = Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.18,
      vy: (Math.random() - 0.5) * 0.06,
      size: 1.0 + Math.random() * 2.2,
      alpha: 0.14 + Math.random() * 0.22,
      phase: Math.random() * Math.PI * 2,
    }));

    let width = 1;
    let height = 1;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let spawnAccum = 0;
    let wiperPhase = 0;
    let wiperAngle = 0;
    let wiperPrevAngle = 0;
    let wetness = stateRef.current.weather === 'rain' ? 0.65 : 0;
    let fogIntensity = stateRef.current.weather === 'fog' ? 0.75 : 0;
    let dustIntensity = 0;

    const spawnDrop = (isInteriorView: boolean) => {
      const slot = drops.find((d) => !d.active);
      if (!slot) return;
      slot.active = true;
      // In chase/far view keep center cleaner so road stays razor crisp
      if (!isInteriorView && Math.random() < 0.72) {
        const edgeSide = Math.random() < 0.5 ? 0 : 1;
        slot.x = edgeSide === 0 ? Math.random() * 0.28 : 0.72 + Math.random() * 0.28;
        slot.y = Math.random() * 0.92;
      } else {
        slot.x = 0.04 + Math.random() * 0.92;
        slot.y = 0.03 + Math.random() * 0.88;
      }
      const sizeRoll = Math.random();
      slot.r = sizeRoll > 0.88 ? 4.8 + Math.random() * 3.8 : sizeRoll > 0.45 ? 2.6 + Math.random() * 2.2 : 1.5 + Math.random() * 1.4;
      slot.vx = 0;
      slot.vy = 0;
      slot.life = 0;
      slot.maxLife = 2.6 + Math.random() * 4.5;
      slot.wobblePhase = Math.random() * Math.PI * 2;
      slot.alpha = isInteriorView ? 0.72 + Math.random() * 0.24 : 0.44 + Math.random() * 0.25;
      slot.trailLen = 0;
    };

    const drawWiper = (
      pivotX: number,
      pivotY: number,
      angle: number,
      armLen: number,
      bladeHalf: number,
    ) => {
      const tipX = pivotX + Math.sin(angle) * armLen;
      const tipY = pivotY - Math.cos(angle) * armLen;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Wiper arm shadow
      ctx.strokeStyle = 'rgba(0,0,0,0.42)';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(pivotX + 2, pivotY + 2);
      ctx.lineTo(tipX + 2, tipY + 2);
      ctx.stroke();

      // Main wiper arm
      ctx.strokeStyle = '#181c22';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Rubber blade aligned slightly perpendicular to sweep curve
      const bladeAngle = angle - 0.14;
      const bx0 = tipX - Math.sin(bladeAngle) * bladeHalf;
      const by0 = tipY + Math.cos(bladeAngle) * bladeHalf;
      const bx1 = tipX + Math.sin(bladeAngle) * (bladeHalf * 0.52);
      const by1 = tipY - Math.cos(bladeAngle) * (bladeHalf * 0.52);

      ctx.strokeStyle = '#0e1116';
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.moveTo(bx0, by0);
      ctx.lineTo(bx1, by1);
      ctx.stroke();

      // Specular metallic highlight on wiper spine
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.32)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(pivotX * 0.35 + tipX * 0.65, pivotY * 0.35 + tipY * 0.65);
      ctx.lineTo(bx1, by1);
      ctx.stroke();

      ctx.restore();
    };

    const isPointClearedByWiper = (
      px: number,
      py: number,
      pivotX: number,
      pivotY: number,
      a0: number,
      a1: number,
      minR: number,
      maxR: number,
    ) => {
      const dx = px - pivotX;
      const dy = pivotY - py;
      const dist = Math.hypot(dx, dy);
      if (dist < minR || dist > maxR) return false;
      const ang = Math.atan2(dx, dy);
      const lo = Math.min(a0, a1) - 0.06;
      const hi = Math.max(a0, a1) + 0.06;
      return ang >= lo && ang <= hi;
    };

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;
      const isRain = s.weather === 'rain';
      const isFog = s.weather === 'fog';
      const isInteriorView = s.cameraMode === 'interior' || s.cameraMode === 'hood';
      const isNight = s.timeOfDay === 'night';
      const isSunset = s.timeOfDay === 'sunset';
      const isMountainRoute =
        s.terrainTheme === 'mountains' || s.terrainTheme === 'hills' || s.terrainTheme === 'valley';

      const targetWet = isRain ? (s.inTunnel ? 0.14 : isInteriorView ? 1.0 : 0.62) : 0;
      const targetFog = isFog ? (s.inTunnel ? 0.18 : 1.0) : 0;
      const speedNorm = Math.min(1, s.speedKmh / 115);
      const targetDust =
        !isRain && !s.inTunnel && isMountainRoute && s.isPlaying
          ? (isFog ? 0.28 : 0.55) * (0.25 + speedNorm * 0.75)
          : 0;

      wetness += (targetWet - wetness) * (1 - Math.exp(-(isRain ? 2.4 : 1.4) * dt));
      fogIntensity += (targetFog - fogIntensity) * (1 - Math.exp(-1.6 * dt));
      dustIntensity += (targetDust - dustIntensity) * (1 - Math.exp(-2.0 * dt));

      ctx.clearRect(0, 0, width, height);

      if (wetness < 0.01 && fogIntensity < 0.01 && dustIntensity < 0.01) {
        for (let i = 0; i < MAX_DROPS; i++) drops[i].active = false;
        return;
      }

      // 1) Mountain Fog Mist Wisps (translucent drifting layers — zero backdrop-filter)
      if (fogIntensity > 0.02) {
        const baseR = isNight ? 130 : isSunset ? 235 : 218;
        const baseG = isNight ? 150 : isSunset ? 195 : 226;
        const baseB = isNight ? 182 : isSunset ? 170 : 235;

        for (let i = 0; i < MIST_COUNT; i++) {
          const m = mists[i];
          m.x += (m.speed + (s.speedKmh > 10 ? Math.sign(m.speed) * speedNorm * 0.035 : 0)) * dt;
          m.phase += dt * 0.45;
          if (m.x > 1.38) m.x = -0.38;
          if (m.x < -0.38) m.x = 1.38;

          const cx = m.x * width;
          const cy = (m.y + Math.sin(m.phase) * 0.03) * height;
          const rad = Math.max(width * m.rx, height * m.ry);
          const alpha = m.alpha * fogIntensity * (isInteriorView ? 0.85 : 1.0);

          const grad = ctx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
          grad.addColorStop(0, `rgba(${baseR},${baseG},${baseB},${alpha})`);
          grad.addColorStop(0.55, `rgba(${baseR},${baseG},${baseB},${alpha * 0.45})`);
          grad.addColorStop(1, `rgba(${baseR},${baseG},${baseB},0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fill();
        }

        // Delicate outer edge condensation vignette
        const vig = ctx.createRadialGradient(
          width * 0.5,
          height * 0.48,
          Math.min(width, height) * 0.34,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.72,
        );
        vig.addColorStop(0, `rgba(${baseR},${baseG},${baseB},0)`);
        vig.addColorStop(1, `rgba(${baseR},${baseG},${baseB},${0.16 * fogIntensity})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, width, height);
      }

      // 2) Dry Mountain Atmospheric Dust Haze Motes drifting across the lens
      if (dustIntensity > 0.02) {
        const dCol =
          s.terrainTheme === 'valley'
            ? isNight ? '156,136,104' : isSunset ? '242,188,128' : '226,193,142'
            : isNight ? '138,132,120' : isSunset ? '234,190,145' : '212,192,158';

        // Low warm horizon dust wash
        const hazeGrad = ctx.createLinearGradient(0, height * 0.52, 0, height);
        hazeGrad.addColorStop(0, `rgba(${dCol},0)`);
        hazeGrad.addColorStop(1, `rgba(${dCol},${0.085 * dustIntensity})`);
        ctx.fillStyle = hazeGrad;
        ctx.fillRect(0, height * 0.52, width, height * 0.48);

        for (let i = 0; i < dustMotes.length; i++) {
          const dm = dustMotes[i];
          dm.phase += dt * 1.4;
          dm.x += (dm.vx + (speedNorm * 0.35 * (dm.x > 0.5 ? 1 : -1))) * dt;
          dm.y += (dm.vy + Math.sin(dm.phase) * 0.015 - speedNorm * 0.06) * dt;

          if (dm.x < -0.02 || dm.x > 1.02 || dm.y < -0.02 || dm.y > 1.02) {
            dm.x = 0.15 + Math.random() * 0.7;
            dm.y = 0.55 + Math.random() * 0.42;
          }

          const px = dm.x * width;
          const py = dm.y * height;
          const r = dm.size * (0.9 + speedNorm * 0.7);
          const a = dm.alpha * dustIntensity;
          ctx.fillStyle = `rgba(${dCol},${a})`;
          ctx.beginPath();
          ctx.ellipse(px, py, r * (1.2 + speedNorm * 1.5), r * 0.85, dm.x - 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3) Windshield Raindrops, Aerodynamic Streaks & Dual Wipers
      if (wetness > 0.02) {
        // Subtle cool wet glass edge sheen
        const rainTint = isNight ? '110,145,195' : isSunset ? '220,175,155' : '185,205,224';
        const glassVig = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * 0.36,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.74,
        );
        glassVig.addColorStop(0, `rgba(${rainTint},0)`);
        glassVig.addColorStop(1, `rgba(${rainTint},${(isInteriorView ? 0.16 : 0.09) * wetness})`);
        ctx.fillStyle = glassVig;
        ctx.fillRect(0, 0, width, height);

        // Spawn fresh raindrops only outside tunnels
        if (isRain && !s.inTunnel) {
          const spawnRate = isInteriorView ? 48 : 19;
          spawnAccum += dt * spawnRate * (0.75 + speedNorm * 0.65);
          while (spawnAccum >= 1) {
            spawnAccum -= 1;
            spawnDrop(isInteriorView);
          }
        }

        // Compute dual wiper sweep angles (active in interior & hood views during rain)
        const wipersActive = isInteriorView && isRain && !s.inTunnel;
        const leftPivotX = width * 0.24;
        const leftPivotY = height * 1.03;
        const rightPivotX = width * 0.68;
        const rightPivotY = height * 1.03;
        const wiperArmLen = Math.min(width * 0.36, height * 0.72);

        if (wipersActive || wiperAngle > -0.95) {
          wiperPrevAngle = wiperAngle;
          const speedMult = wipersActive ? 1.0 + speedNorm * 0.45 : 1.1;
          wiperPhase += dt * 3.1 * speedMult;
          const rawSweep = (Math.sin(wiperPhase) + 1) * 0.5; // 0..1
          const targetAng = wipersActive ? -1.05 + rawSweep * 1.52 : -1.1;
          wiperAngle += (targetAng - wiperAngle) * (1 - Math.exp(-16 * dt));
        }

        const specColor = isNight
          ? 'rgba(210, 232, 255, '
          : isSunset
            ? 'rgba(255, 224, 186, '
            : 'rgba(255, 255, 255, ';

        // Update & draw droplets
        for (let i = 0; i < MAX_DROPS; i++) {
          const d = drops[i];
          if (!d.active) continue;

          d.life += dt;
          if (d.life > d.maxLife) {
            d.active = false;
            continue;
          }

          const px = d.x * width;
          const py = d.y * height;

          // Check physical wipe clearing by dual blades!
          if (wipersActive) {
            const clearedL = isPointClearedByWiper(
              px,
              py,
              leftPivotX,
              leftPivotY,
              wiperPrevAngle,
              wiperAngle,
              wiperArmLen * 0.22,
              wiperArmLen * 1.18,
            );
            const clearedR = isPointClearedByWiper(
              px,
              py,
              rightPivotX,
              rightPivotY,
              wiperPrevAngle,
              wiperAngle,
              wiperArmLen * 0.22,
              wiperArmLen * 1.18,
            );
            if (clearedL || clearedR) {
              d.active = false;
              continue;
            }
          }

          // Aerodynamic airflow pushes droplets radially & upward-outward at higher speed
          const cx = d.x - 0.5;
          const cy = d.y - 0.56;
          if (s.speedKmh > 18 && d.r > 1.8) {
            const aeroPush = (speedNorm * speedNorm) * (isInteriorView ? 0.36 : 0.24) * (d.r / 3.8);
            d.vx += cx * aeroPush * dt * 2.2;
            d.vy += (cy * aeroPush * 1.15 - aeroPush * 0.35) * dt * 2.2;
            d.trailLen = Math.min(34, d.trailLen + speedNorm * dt * 42);
          } else {
            // Stationary/slow: gravity slides larger drops slowly downward
            const grav = d.r > 2.5 ? 0.048 * (d.r / 4.2) : 0.008;
            d.vy += grav * dt;
            d.vx *= Math.exp(-3 * dt);
            d.trailLen = Math.max(0, d.trailLen - dt * 24);
          }

          d.wobblePhase += dt * 4.5;
          const wobble = d.r > 2.6 ? Math.sin(d.wobblePhase) * 0.006 : 0;
          d.x += (d.vx + wobble) * dt;
          d.y += d.vy * dt;

          if (d.x < -0.04 || d.x > 1.04 || d.y < -0.04 || d.y > 1.04) {
            d.active = false;
            continue;
          }

          const fadeIn = Math.min(1, d.life * 4.5);
          const fadeOut = Math.min(1, (d.maxLife - d.life) * 1.4);
          const finalAlpha = d.alpha * wetness * fadeIn * fadeOut;
          if (finalAlpha < 0.02) continue;

          const drawX = d.x * width;
          const drawY = d.y * height;
          const speedLen = Math.hypot(d.vx, d.vy);
          const stretch = Math.min(2.6, 1.0 + speedLen * 4.2);
          const moveAngle = speedLen > 0.02 ? Math.atan2(d.vy, d.vx) : Math.PI * 0.5;

          // Wet rivulet trail behind moving droplet
          if (d.trailLen > 1.5 && speedLen > 0.015) {
            const tx = drawX - Math.cos(moveAngle) * d.trailLen;
            const ty = drawY - Math.sin(moveAngle) * d.trailLen;
            const trGrad = ctx.createLinearGradient(tx, ty, drawX, drawY);
            trGrad.addColorStop(0, `${specColor}0)`);
            trGrad.addColorStop(1, `${specColor}${finalAlpha * 0.28})`);
            ctx.strokeStyle = trGrad;
            ctx.lineWidth = Math.max(1.0, d.r * 0.55);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(drawX, drawY);
            ctx.stroke();
          }

          // Refractive raindrop body
          ctx.save();
          ctx.translate(drawX, drawY);
          ctx.rotate(moveAngle - Math.PI * 0.5);
          ctx.scale(1, stretch);

          // Soft dark refractive lower rim
          ctx.fillStyle = `rgba(10, 18, 28, ${finalAlpha * 0.26})`;
          ctx.beginPath();
          ctx.arc(0, d.r * 0.14, d.r * 1.05, 0, Math.PI * 2);
          ctx.fill();

          // Translucent refracted droplet dome
          const dropGrad = ctx.createRadialGradient(-d.r * 0.25, -d.r * 0.3, d.r * 0.1, 0, 0, d.r);
          dropGrad.addColorStop(0, `${specColor}${finalAlpha * 0.72})`);
          dropGrad.addColorStop(0.55, `rgba(186, 212, 236, ${finalAlpha * 0.18})`);
          dropGrad.addColorStop(1, `rgba(15, 23, 38, ${finalAlpha * 0.42})`);
          ctx.fillStyle = dropGrad;
          ctx.beginPath();
          ctx.arc(0, 0, d.r, 0, Math.PI * 2);
          ctx.fill();

          // Crisp pinpoint upper highlight reflection
          ctx.fillStyle = `${specColor}${Math.min(0.95, finalAlpha * 1.15)})`;
          ctx.beginPath();
          ctx.arc(-d.r * 0.32, -d.r * 0.34, Math.max(0.7, d.r * 0.26), 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }

        // Draw dual windshield wipers in interior / hood views
        if (isInteriorView && (wipersActive || wiperAngle > -1.04)) {
          drawWiper(leftPivotX, leftPivotY, wiperAngle, wiperArmLen, wiperArmLen * 0.32);
          drawWiper(rightPivotX, rightPivotY, wiperAngle + 0.04, wiperArmLen * 0.96, wiperArmLen * 0.30);
        }
      }
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full z-10 pointer-events-none"
    />
  );
};
