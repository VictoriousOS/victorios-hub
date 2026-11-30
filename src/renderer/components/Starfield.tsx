import { Box } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { useEffect, useRef } from "react";

// The hub's sky: twinkling stars in three depths, constellations that draw themselves in
// and fade out one after another, the odd shooting star, and slowly drifting nebulae.
// Painted on a canvas; with "reduce animations" on, the sky is drawn once and stays still.

interface Star { x: number; y: number; r: number; depth: number; phase: number; speed: number; hue: number }
interface Shooting { x: number; y: number; vx: number; vy: number; life: number }

// Constellation shapes in unit coordinates (x, y in 0..1 of their box); each is a list of
// stars and the lines between them. Invented figures, not real constellations.
const FIGURES: { stars: [number, number][]; lines: [number, number][] }[] = [
  { stars: [[0, 0.2], [0.25, 0], [0.5, 0.3], [0.8, 0.25], [1, 0.6], [0.55, 0.75]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5]] },
  { stars: [[0, 0.5], [0.3, 0.1], [0.6, 0.45], [0.9, 0], [0.45, 1]], lines: [[0, 1], [1, 2], [2, 3], [2, 4], [4, 0]] },
  { stars: [[0, 0], [0.35, 0.3], [0.7, 0.2], [1, 0.55], [0.65, 0.9], [0.2, 0.75]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1]] },
  { stars: [[0, 0.8], [0.2, 0.4], [0.45, 0.55], [0.6, 0.1], [0.85, 0.35], [1, 0.9]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
];

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let w = 0, h = 0, dpr = 1, raf = 0;
    let stars: Star[] = [];
    let shooting: Shooting[] = [];
    let figure = { i: 0, born: 0, x: 0, y: 0, s: 0 };
    let pointer = { x: 0.5, y: 0.5 };

    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const placeFigure = (now: number) => {
      figure = { i: (figure.i + 1) % FIGURES.length, born: now, s: rand(160, 260), x: rand(0.08, 0.7) * w, y: rand(0.08, 0.6) * h };
    };
    const resize = () => {
      dpr = window.devicePixelRatio || 1;
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((w * h) / 2600);
      stars = Array.from({ length: n }, () => {
        const depth = Math.random() < 0.7 ? 0 : Math.random() < 0.8 ? 1 : 2;
        return {
          x: Math.random() * w, y: Math.random() * h,
          r: [0.6, 1.0, 1.6][depth] * rand(0.7, 1.2), depth,
          phase: Math.random() * Math.PI * 2, speed: rand(0.6, 2.2),
          hue: Math.random() < 0.15 ? rand(30, 50) : Math.random() < 0.3 ? rand(200, 230) : 0,
        };
      });
    };

    const drawStar = (x: number, y: number, r: number, alpha: number, hue: number) => {
      const color = hue ? `hsla(${hue}, 90%, 80%, ${alpha})` : `rgba(235, 240, 255, ${alpha})`;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      if (r > 1.3) {                                   // bright stars get a glow and spikes
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 6);
        g.addColorStop(0, hue ? `hsla(${hue}, 90%, 75%, ${alpha * 0.35})` : `rgba(180, 200, 255, ${alpha * 0.35})`);
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r * 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 0.6;
        ctx.globalAlpha = alpha * 0.5;
        ctx.beginPath(); ctx.moveTo(x - r * 4, y); ctx.lineTo(x + r * 4, y); ctx.moveTo(x, y - r * 4); ctx.lineTo(x, y + r * 4); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    };

    const frame = (now: number) => {
      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);
      // stars, with a little parallax toward the pointer for the nearer layers
      const px = (pointer.x - 0.5), py = (pointer.y - 0.5);
      for (const s of stars) {
        const tw = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
        const off = [2, 7, 14][s.depth];
        drawStar(s.x - px * off, s.y - py * off, s.r, tw * [0.55, 0.8, 1][s.depth], s.hue);
      }
      // constellation: lines draw in over 2.5 s, hold, fade out by 9 s, then the next one
      const age = (now - figure.born) / 1000;
      if (age > 9) placeFigure(now);
      const f = FIGURES[figure.i];
      const pts = f.stars.map(([x, y]) => [figure.x + x * figure.s, figure.y + y * figure.s * 0.7] as const);
      const fade = age < 7 ? 1 : Math.max(0, 1 - (age - 7) / 2);
      const drawn = Math.min(1, age / 2.5) * f.lines.length;
      ctx.lineWidth = 1;
      f.lines.forEach(([a, b], i) => {
        const part = Math.max(0, Math.min(1, drawn - i));
        if (!part) return;
        const [x1, y1] = pts[a], [x2, y2] = pts[b];
        const grad = ctx.createLinearGradient(x1, y1, x2, y2);
        grad.addColorStop(0, `rgba(245, 198, 107, ${0.55 * fade})`);
        grad.addColorStop(1, `rgba(160, 180, 255, ${0.45 * fade})`);
        ctx.strokeStyle = grad;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + (x2 - x1) * part, y1 + (y2 - y1) * part); ctx.stroke();
      });
      pts.forEach(([x, y], i) => drawStar(x, y, 1.8, fade * Math.min(1, age * 2 - i * 0.15), 42));
      // shooting stars
      if (Math.random() < 0.004 && shooting.length < 2) {
        shooting.push({ x: rand(0.1, 0.9) * w, y: rand(0, 0.4) * h, vx: rand(-9, -5), vy: rand(3, 5), life: 1 });
      }
      shooting = shooting.filter((s) => s.life > 0);
      for (const s of shooting) {
        const tail = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 14, s.y - s.vy * 14);
        tail.addColorStop(0, `rgba(255, 255, 255, ${s.life})`);
        tail.addColorStop(1, "transparent");
        ctx.strokeStyle = tail; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 14, s.y - s.vy * 14); ctx.stroke();
        s.x += s.vx; s.y += s.vy; s.life -= 0.018;
      }
      raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => { pointer = { x: e.clientX / w, y: e.clientY / h }; };
    resize();
    placeFigure(performance.now());
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove);
    if (reduced()) {
      figure.born = performance.now() - 4000;          // a finished constellation, still
      frame(performance.now());
      cancelAnimationFrame(raf);
    } else {
      raf = requestAnimationFrame(frame);
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <Box position="absolute" inset="0" overflow="hidden" pointerEvents="none" zIndex={0}
         style={{ background: "radial-gradient(ellipse at 20% 0%, #1b1f4b 0%, #0a0c24 45%, #04050f 100%)" }}>
      {/* nebulae */}
      {[
        { c: "rgba(124, 58, 237, 0.30)", s: 640, l: "-10%", t: "-20%", d: 40, x: ["0%", "6%", "0%"] },
        { c: "rgba(14, 165, 233, 0.18)", s: 560, l: "60%", t: "40%", d: 48, x: ["0%", "-8%", "0%"] },
        { c: "rgba(236, 72, 153, 0.14)", s: 480, l: "35%", t: "-25%", d: 36, x: ["0%", "-5%", "0%"] },
      ].map((n, i) => (
        <motion.div
          key={i}
          style={{ position: "absolute", left: n.l, top: n.t, width: n.s, height: n.s, borderRadius: "50%",
                   background: `radial-gradient(circle, ${n.c}, transparent 65%)`, filter: "blur(40px)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, x: n.x, scale: [1, 1.08, 1] }}
          transition={{ opacity: { duration: 2 }, default: { duration: n.d, repeat: Infinity, ease: "easeInOut" } }}
        />
      ))}
      <canvas ref={ref} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
    </Box>
  );
}
