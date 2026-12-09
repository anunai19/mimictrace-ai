import { useEffect, useRef } from "react";
import { ShieldCheck, Fingerprint, ScanLine, LockKeyhole } from "lucide-react";
export function NetworkVisual() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const token = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim();
    let frame = 0;
    let animation = 0;
    const particles = Array.from({ length: 46 }, () => ({
      x: Math.random(),
      y: Math.random(),
      speed: 0.0008 + Math.random() * 0.0018,
      size: 0.6 + Math.random() * 1.6,
      drift: Math.random() * Math.PI * 2,
    }));
    const draw = () => {
      cancelAnimationFrame(animation);
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const radius = Math.min(width * 0.3, 245);
      const angle = frame * 0.0015;
      const points: { x: number; y: number; depth: number }[] = [];
      for (let row = 0; row < 15; row++) {
        const latitude = Math.PI * (row / 14);
        for (let col = 0; col < 28; col++) {
          const longitude = (2 * Math.PI * col) / 28 + angle;
          const z = Math.sin(latitude) * Math.cos(longitude);
          points.push({
            x: width / 2 + radius * Math.sin(latitude) * Math.sin(longitude),
            y: height / 2 + radius * Math.cos(latitude) * 0.87 + z * radius * 0.18,
            depth: z,
          });
        }
      }
      ctx.strokeStyle = token;
      ctx.fillStyle = token;
      points.forEach((point, i) => {
        ctx.globalAlpha = 0.35 + (point.depth + 1) * 0.18;
        ctx.beginPath();
        ctx.arc(point.x, point.y, 1.25, 0, Math.PI * 2);
        ctx.fill();
        for (const j of [i + 1, i + 28]) {
          const next = points[j];
          if (next && Math.hypot(next.x - point.x, next.y - point.y) < radius * 0.3) {
            ctx.beginPath();
            ctx.moveTo(point.x, point.y);
            ctx.lineTo(next.x, next.y);
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }
      });
      ctx.globalAlpha = 0.45;
      for (const rotation of [-0.4, 0.4]) {
        ctx.beginPath();
        ctx.ellipse(width / 2, height / 2, radius * 1.3, radius * 0.33, rotation, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const p of particles) {
        if (!reduced) {
          p.y -= p.speed;
          if (p.y < -0.05) {
            p.y = 1.05;
            p.x = Math.random();
          }
        }
        const fade = Math.sin(Math.max(0, Math.min(1, p.y)) * Math.PI);
        const px = p.x * width + Math.sin(frame * 0.01 + p.drift) * 6;
        ctx.globalAlpha = fade * 0.75;
        ctx.shadowColor = token;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(px, p.y * height, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      frame++;
      if (!reduced) animation = requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener("resize", draw);
    return () => {
      cancelAnimationFrame(animation);
      window.removeEventListener("resize", draw);
    };
  }, []);
  return (
    <div className="network-scene" aria-hidden="true">
      <canvas ref={ref} />
      <div className="shield-emblem">
        <ShieldCheck strokeWidth={1.1} />
      </div>
      <div className="signal-chip signal-one">
        <Fingerprint />
        <span>IDENTITY INTELLIGENCE</span>
        <i />
      </div>
      <div className="signal-chip signal-two">
        <ScanLine />
        <span>DECEPTION DETECTION</span>
        <i />
      </div>
      <div className="signal-chip signal-three">
        <LockKeyhole />
        <span>EXPLAINABLE AI</span>
        <i />
      </div>
    </div>
  );
}
