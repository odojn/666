import React, { useEffect, useRef } from 'react';

interface SpeedMotionBlurOverlayProps {
  speedKmh: number;
  turboActive: boolean;
  inTunnel: boolean;
  isPlaying: boolean;
}

interface Streak {
  angle: number;
  radius: number;
  speed: number;
  length: number;
  alpha: number;
  width: number;
}

const STREAK_COUNT = 34;

/**
 * GPU-lightweight speed-sensitive radial motion blur & streak overlay.
 * Delivers convincing high-speed & turbo motion blur with zero multi-pass WebGL FPS drop.
 */
export const SpeedMotionBlurOverlay: React.FC<SpeedMotionBlurOverlayProps> = ({
  speedKmh,
  turboActive,
  inTunnel,
  isPlaying,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ speedKmh, turboActive, inTunnel, isPlaying });
  stateRef.current = { speedKmh, turboActive, inTunnel, isPlaying };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const streaks: Streak[] = Array.from({ length: STREAK_COUNT }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 0.28 + Math.random() * 0.65,
      speed: 0.85 + Math.random() * 1.15,
      length: 0.1 + Math.random() * 0.18,
      alpha: 0.18 + Math.random() * 0.32,
      width: 1.0 + Math.random() * 1.6,
    }));

    let width = 1;
    let height = 1;
    let intensity = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      const s = stateRef.current;
      const rawSpeedFactor = s.isPlaying ? Math.max(0, (s.speedKmh - 72) / 120) : 0;
      const targetIntensity = Math.min(1, rawSpeedFactor + (s.turboActive && s.isPlaying ? 0.45 : 0));
      intensity += (targetIntensity - intensity) * Math.min(1, dt * 5.2);

      ctx.clearRect(0, 0, width, height);

      if (intensity > 0.025) {
        const cx = width * 0.5;
        const cy = height * 0.46;
        const maxR = Math.hypot(cx, cy);

        // Soft peripheral radial motion vignette
        const vig = ctx.createRadialGradient(cx, cy, maxR * 0.34, cx, cy, maxR * 1.02);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(
          1,
          s.turboActive
            ? `rgba(255, 190, 82, ${0.14 * intensity})`
            : s.inTunnel
              ? `rgba(255, 175, 90, ${0.16 * intensity})`
              : `rgba(18, 22, 28, ${0.22 * intensity})`,
        );
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, width, height);

        // Radial speed streaks shooting cleanly from horizon vanishing point
        ctx.lineCap = 'round';
        for (const st of streaks) {
          st.radius += st.speed * (0.9 + intensity * 1.8) * dt;
          if (st.radius > 1.25) {
            st.radius = 0.28 + Math.random() * 0.16;
            st.angle = Math.random() * Math.PI * 2;
          }
          const rInner = st.radius * maxR;
          const rOuter = (st.radius + st.length * (0.65 + intensity * 0.8)) * maxR;
          const x1 = cx + Math.cos(st.angle) * rInner;
          const y1 = cy + Math.sin(st.angle) * rInner;
          const x2 = cx + Math.cos(st.angle) * rOuter;
          const y2 = cy + Math.sin(st.angle) * rOuter;

          const grad = ctx.createLinearGradient(x1, y1, x2, y2);
          const col = s.turboActive ? '255,216,120' : '255,255,255';
          grad.addColorStop(0, `rgba(${col}, 0)`);
          grad.addColorStop(0.55, `rgba(${col}, ${st.alpha * intensity * 0.42})`);
          grad.addColorStop(1, `rgba(${col}, 0)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = st.width * (0.9 + intensity * 0.45);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-10 pointer-events-none"
      aria-hidden="true"
    />
  );
};
