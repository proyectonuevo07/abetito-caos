// Confeti en canvas 2D a pantalla completa (overlay, sin librerías).

const FESTIVE = ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0', '#b388ff', '#ff8fab', '#ffffff', '#f97316'];

type Shape = 'rect' | 'circle' | 'streamer' | 'star' | 'ring' | 'diamond';

/** Formas geométricas del confeti (sin emojis). */
function pickShape(): Shape {
  const r = Math.random();
  if (r < 0.28) return 'rect';
  if (r < 0.48) return 'circle';
  if (r < 0.66) return 'streamer';
  if (r < 0.82) return 'star';
  if (r < 0.92) return 'ring';
  return 'diamond';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  color: string;
  shape: Shape;
  life: number;
  ttl: number;
  gravity: number;
  drag: number;
  wobble: number;
  phase: number;
}

export interface RainOptions {
  rate?: number;
  colors?: string[];
}

export interface BurstOptions {
  x?: number;
  y?: number;
  count?: number;
  power?: number;
  colors?: string[];
  angle?: number; // grados, 0 = hacia arriba
  spread?: number; // grados
}

function drawStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

class ConfettiEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private particles: Particle[] = [];
  private running = false;
  private last = 0;
  private rainUntil = 0;
  private rainRate = 70;
  private rainColors: string[] = FESTIVE;
  private w = 0;
  private h = 0;
  private dpr = 1;

  private ensureCanvas() {
    if (this.canvas) return;
    const c = document.createElement('canvas');
    c.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    this.canvas = c;
    this.ctx = c.getContext('2d');
    this.resize();
    window.addEventListener('resize', this.resize);
  }

  private resize = () => {
    if (!this.canvas) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * this.dpr);
    this.canvas.height = Math.floor(this.h * this.dpr);
  };

  private spawn(p: Particle) {
    if (this.particles.length > 900) this.particles.shift();
    this.particles.push(p);
  }

  burst(opts: BurstOptions = {}) {
    this.ensureCanvas();
    const x = opts.x ?? this.w / 2;
    const y = opts.y ?? this.h * 0.45;
    const count = opts.count ?? 130;
    const power = opts.power ?? 15;
    const angle = ((opts.angle ?? 0) * Math.PI) / 180;
    const spread = ((opts.spread ?? 360) * Math.PI) / 180;
    const colors = opts.colors ?? FESTIVE;
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const v = power * rand(0.35, 1);
      this.spawn({
        x: x + rand(-12, 12),
        y: y + rand(-12, 12),
        vx: Math.sin(a) * v,
        vy: -Math.cos(a) * v,
        rot: rand(0, Math.PI * 2),
        vr: rand(-0.35, 0.35),
        size: rand(6, 13),
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: pickShape(),
        life: 0,
        ttl: rand(1800, 3400),
        gravity: rand(0.24, 0.38),
        drag: 0.982,
        wobble: rand(0.4, 1.6),
        phase: rand(0, Math.PI * 2),
      });
    }
    this.start();
  }

  rain(durationMs = 3500, opts: RainOptions = {}) {
    this.ensureCanvas();
    this.rainUntil = Math.max(this.rainUntil, performance.now() + durationMs);
    this.rainRate = opts.rate ?? 75;
    this.rainColors = opts.colors ?? FESTIVE;
    this.start();
  }

  private spawnRain(dt: number) {
    const now = performance.now();
    if (now > this.rainUntil) return;
    const n = Math.max(1, Math.round((this.rainRate * dt) / 1000 + Math.random()));
    for (let i = 0; i < n; i++) {
      if (Math.random() > 0.85) continue;
      this.spawn({
        x: rand(-40, this.w + 40),
        y: rand(-60, -10),
        vx: rand(-0.8, 0.8),
        vy: rand(1.5, 4.2),
        rot: rand(0, Math.PI * 2),
        vr: rand(-0.2, 0.2),
        size: rand(6, 12),
        color: this.rainColors[Math.floor(Math.random() * this.rainColors.length)],
        shape: pickShape(),
        life: 0,
        ttl: 6000,
        gravity: rand(0.01, 0.04),
        drag: 0.999,
        wobble: rand(0.6, 1.8),
        phase: rand(0, Math.PI * 2),
      });
    }
  }

  private start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    const ctx = this.ctx;
    if (!ctx || !this.canvas) {
      this.running = false;
      return;
    }
    const dt = Math.min(50, now - this.last);
    this.last = now;
    if (now < this.rainUntil) this.spawnRain(dt);

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);

    const step = dt / 16.67;
    const alive: Particle[] = [];
    for (const p of this.particles) {
      p.life += dt;
      if (p.life > p.ttl) continue;
      p.vx *= Math.pow(p.drag, step);
      p.vy = p.vy * Math.pow(p.drag, step) + p.gravity * step;
      p.x += (p.vx + Math.sin(p.phase + p.life * 0.004 * p.wobble) * 0.6) * step;
      p.y += p.vy * step;
      p.rot += p.vr * step;
      if (p.y > this.h + 80 || p.x < -120 || p.x > this.w + 120) continue;
      alive.push(p);

      const alpha = Math.min(1, (p.ttl - p.life) / 450);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'streamer') {
        ctx.beginPath();
        ctx.roundRect(-p.size * 0.25, -p.size * 1.4, p.size * 0.5, p.size * 2.8, p.size * 0.25);
        ctx.fill();
      } else if (p.shape === 'star') {
        drawStar(ctx, p.size * 1.08);
      } else if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, p.size * 0.34);
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 1.15);
        ctx.lineTo(p.size * 0.72, 0);
        ctx.lineTo(0, p.size * 1.15);
        ctx.lineTo(-p.size * 0.72, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.roundRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7, p.size * 0.16);
        ctx.fill();
      }
      ctx.restore();
    }
    this.particles = alive;

    if (alive.length > 0 || now < this.rainUntil) {
      requestAnimationFrame(this.frame);
    } else {
      ctx.clearRect(0, 0, this.w, this.h);
      this.running = false;
    }
  };
}

const engine = new ConfettiEngine();

export function fireConfetti(opts: BurstOptions = {}) {
  engine.burst(opts);
}

export function rainConfetti(durationMs = 3500, opts: RainOptions = {}) {
  engine.rain(durationMs, opts);
}

/** Explosión desde el centro de un elemento (para el regalo bomba, etc.) */
export function burstFromElement(el: Element | null, opts: BurstOptions = {}) {
  if (el) {
    const r = el.getBoundingClientRect();
    engine.burst({ x: r.left + r.width / 2, y: r.top + r.height / 2, ...opts });
  } else {
    engine.burst({ ...opts, y: window.innerHeight * 0.4 });
  }
}

export { FESTIVE };
