import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Container } from '@/components/common/Container';

/**
 * Scroll-driven 3D canvas for the landing surface.
 *
 * A real perspective renderer (rotate → perspective-divide → depth-sort) drawn
 * to a single `<canvas>` — no 3-D library, so nothing new ships to the bundle
 * and it stays fast on phones. The scene is the three tiers of the stack as a
 * stacked lattice; scrolling rotates the camera through each tier.
 *
 * Motion is slow and soft by design, and `prefers-reduced-motion` renders one
 * calm static frame with the captions expanded, so the section is fully legible
 * with no animation at all.
 */

/* ── Scene geometry (world units) ─────────────────────────────────────────── */

interface Vec3 {
  x: number;
  y: number;
  z: number;
  tier: number;
}

const RINGS = 3; // one ring per tier: presentation, application, data
const PER_RING = 8;
const TIER_GAP = 1;
const RADIUS = 1.35;
const CAM_Z = 4.3;
const FOCAL = 0.95;

const NODES: Vec3[] = [];
for (let t = 0; t < RINGS; t += 1) {
  const phase = t * 0.24;
  for (let i = 0; i < PER_RING; i += 1) {
    const a = phase + (i / PER_RING) * Math.PI * 2;
    // Tier 0 (presentation/edge) sits on top, tier 2 (data) at the bottom.
    NODES.push({ x: Math.cos(a) * RADIUS, y: (1 - t) * TIER_GAP, z: Math.sin(a) * RADIUS, tier: t });
  }
}

interface Edge {
  a: number;
  b: number;
  tier: number;
}

const EDGES: Edge[] = [];
for (let t = 0; t < RINGS; t += 1) {
  for (let i = 0; i < PER_RING; i += 1) {
    const a = t * PER_RING + i;
    const b = t * PER_RING + ((i + 1) % PER_RING);
    EDGES.push({ a, b, tier: t });
    if (t < RINGS - 1) {
      EDGES.push({ a, b: (t + 1) * PER_RING + i, tier: t });
      EDGES.push({ a: b, b: (t + 1) * PER_RING + ((i + 1) % PER_RING), tier: t });
    }
  }
}

/* ── Theme colours (read from the CSS tokens, so light/dark both work) ────── */

interface Rgb {
  r: number;
  g: number;
  b: number;
}

interface Palette {
  brand: Rgb;
  muted: Rgb;
  border: Rgb;
}

function triplet(cs: CSSStyleDeclaration, name: string, fallback: Rgb): Rgb {
  const parts = cs
    .getPropertyValue(name)
    .trim()
    .split(/[\s,]+/)
    .map(Number)
    .filter((n) => Number.isFinite(n));
  if (parts.length < 3) return fallback;
  return { r: parts[0], g: parts[1], b: parts[2] };
}

function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  return {
    brand: triplet(cs, '--c-brand', { r: 184, g: 101, b: 10 }),
    muted: triplet(cs, '--c-muted', { r: 102, g: 108, b: 102 }),
    border: triplet(cs, '--c-border', { r: 222, g: 219, b: 210 }),
  };
}

const rgba = (c: Rgb, a: number) => `rgba(${c.r}, ${c.g}, ${c.b}, ${a})`;

/* ── Copy for each tier ───────────────────────────────────────────────────── */

const STEPS = [
  {
    tier: 'Presentation tier',
    title: 'Edge & web layer',
    body: 'Route 53, CloudFront and the Application Load Balancer, drawn as a topology you can cross-check against the Terraform that builds it.',
  },
  {
    tier: 'Application tier',
    title: 'Compute layer',
    body: 'Auto Scaling groups and their instances, with CloudWatch CPU, request and error metrics for the window you pick.',
  },
  {
    tier: 'Data tier',
    title: 'Database layer',
    body: 'RDS / Aurora instances and connection pressure, read straight from your account — never a stand-in.',
  },
];

function CaptionCard({ step }: { step: (typeof STEPS)[number] }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{step.tier}</p>
      <h3 className="mt-1 text-base font-semibold text-fg">{step.title}</h3>
      <p className="mt-1 text-sm text-muted">{step.body}</p>
    </div>
  );
}

/* ── Component ────────────────────────────────────────────────────────────── */

export function ThreeScene() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paletteRef = useRef<Palette>({
    brand: { r: 184, g: 101, b: 10 },
    muted: { r: 102, g: 108, b: 102 },
    border: { r: 222, g: 219, b: 210 },
  });
  const reduce = useReducedMotion() ?? false;

  // At `lg` the section pins and cross-fades one caption at a time. Below `lg`
  // it flows naturally with all three captions readable at once — a pinned
  // 280vh block on a phone would mean captions 2 and 3 never scroll into view.
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false,
  );
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Desktop: progress across the pinned travel — 0 when the section top meets
  // the top of the viewport, 1 when its bottom meets the bottom — i.e. exactly
  // the scroll distance covered while the inner block is stuck.
  const { scrollYProgress: pinned } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });
  // Mobile: progress as the whole section crosses the viewport, so the scene
  // still responds to scroll even though nothing is pinned.
  const { scrollYProgress: flow } = useScroll({ target: sectionRef, offset: ['start end', 'end start'] });

  const o0 = useTransform(pinned, [0.02, 0.22, 0.32], [1, 1, 0]);
  const o1 = useTransform(pinned, [0.3, 0.4, 0.58, 0.68], [0, 1, 1, 0]);
  const o2 = useTransform(pinned, [0.64, 0.74, 1], [0, 1, 1]);
  const captionOpacity = [o0, o1, o2];

  const b0 = useTransform(pinned, [0, 0.26, 0.38], [1, 1, 0.4]);
  const b1 = useTransform(pinned, [0.28, 0.42, 0.6, 0.7], [0.4, 1, 1, 0.4]);
  const b2 = useTransform(pinned, [0.62, 0.74, 1], [0.4, 1, 1]);
  const barScale = [b0, b1, b2];

  // Keep the palette in sync with the active theme without re-rendering React.
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => {
      paletteRef.current = readPalette();
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    return () => observer.disconnect();
  }, []);

  // Render loop: draw only while the section is on screen, and redraw on resize.
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = sectionRef.current;
    if (!canvas || !host) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = { w: 0, h: 0 };
    let raf = 0;
    let running = false;

    const render = (p: number, time: number) => {
      const { w, h } = size;
      if (w <= 0 || h <= 0) return;
      const pal = paletteRef.current;
      ctx.clearRect(0, 0, w, h);

      const drift = reduce ? 0 : time * 0.00006;
      const angleY = -0.55 + p * Math.PI * 1.25 + drift;
      const angleX = 0.42 - Math.sin(p * Math.PI) * 0.34;

      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);

      const focal = Math.min(w, h) * FOCAL;
      const nearEdge = CAM_Z - RADIUS - 0.5;
      const farEdge = CAM_Z + RADIUS + 0.5;
      const focus = p * (RINGS - 1);

      const projected = NODES.map((n) => {
        const x1 = n.x * cosY + n.z * sinY;
        const z1 = -n.x * sinY + n.z * cosY;
        const y2 = n.y * cosX - z1 * sinX;
        const z2 = n.y * sinX + z1 * cosX;
        const zc = z2 + CAM_Z;
        const scale = focal / Math.max(zc, 0.4);
        const da = 1 - Math.min(1, Math.max(0, (zc - nearEdge) / (farEdge - nearEdge)));
        return { px: w / 2 + x1 * scale, py: h / 2 - y2 * scale, zc, scale, da, tier: n.tier };
      });

      const emphasis = (tier: number) => Math.max(0, 1 - Math.abs(tier - focus));

      // Edges first (behind the nodes).
      ctx.lineWidth = 1;
      for (const edge of EDGES) {
        const a = projected[edge.a];
        const b = projected[edge.b];
        const em = emphasis(edge.tier);
        const depth = (a.da + b.da) / 2;
        const alpha = 0.06 + 0.3 * depth + 0.3 * em;
        ctx.strokeStyle = em > 0.5 ? rgba(pal.brand, alpha) : rgba(pal.border, alpha);
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();
      }

      // Nodes, far to near, so nearer dots sit on top.
      const order = projected.map((_, i) => i).sort((i, j) => projected[j].zc - projected[i].zc);
      for (const i of order) {
        const pt = projected[i];
        const em = emphasis(pt.tier);
        const radius = Math.min(5, Math.max(1.4, pt.scale * 0.03)) * (0.7 + 0.6 * pt.da);
        const alpha = (0.25 + 0.6 * pt.da) * (0.55 + 0.45 * em);
        ctx.beginPath();
        ctx.arc(pt.px, pt.py, radius, 0, Math.PI * 2);
        ctx.fillStyle = em > 0.5 ? rgba(pal.brand, alpha) : rgba(pal.muted, alpha);
        ctx.fill();
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size.w = rect.width;
      size.h = rect.height;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduce) render(0.5, 0);
    };

    const progress = isDesktop ? pinned : flow;
    const frame = (now: number) => {
      render(progress.get(), now);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false;
        if (reduce) {
          if (visible) render(0.5, 0);
          return;
        }
        if (visible) start();
        else stop();
      },
      { threshold: 0 },
    );
    io.observe(host);

    return () => {
      stop();
      io.disconnect();
      resizeObserver.disconnect();
    };
  }, [reduce, isDesktop, pinned, flow]);

  return (
    <section
      ref={sectionRef}
      id="architecture"
      className="relative scroll-mt-20 border-b border-border bg-bg lg:h-[280vh]"
      aria-label="Scroll through the presentation, application and data tiers"
    >
      <div className="lg:sticky lg:top-[calc(3.5rem_+_env(safe-area-inset-top,0px))] lg:h-[calc(100dvh_-_3.5rem_-_env(safe-area-inset-top,0px))] lg:overflow-hidden">
        <Container
          width="landing"
          className="grid gap-6 py-6 lg:h-full lg:grid-cols-2 lg:gap-12 lg:py-10"
        >
          {/* 3-D canvas */}
          <div className="order-1 lg:order-2 lg:min-h-0">
            <canvas ref={canvasRef} className="h-[46vh] w-full lg:h-full" aria-hidden />
          </div>

          {/* Tier captions */}
          <div className="order-2 min-w-0 lg:order-1 lg:self-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Live architecture</p>
            <h2 className="mt-2 text-fluid-h2 font-semibold text-fg">Walk the three tiers</h2>
            <p className="mt-2 max-w-md text-sm text-muted">
              Scroll to move through the presentation, application and data tiers. Every node is drawn from your own
              account once connected — never a stand-in.
            </p>

            {reduce || !isDesktop ? (
              <div className="mt-6 space-y-3">
                {STEPS.map((step) => (
                  <CaptionCard key={step.title} step={step} />
                ))}
              </div>
            ) : (
              <div className="mt-6 grid">
                {STEPS.map((step, i) => (
                  <motion.div key={step.title} className="col-start-1 row-start-1" style={{ opacity: captionOpacity[i] }}>
                    <CaptionCard step={step} />
                  </motion.div>
                ))}
              </div>
            )}

            {isDesktop && !reduce && (
              <div className="mt-5 flex items-center gap-2" aria-hidden>
                {STEPS.map((step, i) => (
                  <motion.span
                    key={step.title}
                    className="h-1 w-8 origin-left rounded-full bg-brand"
                    style={{ scaleX: barScale[i] }}
                  />
                ))}
              </div>
            )}
          </div>
        </Container>
      </div>
    </section>
  );
}
