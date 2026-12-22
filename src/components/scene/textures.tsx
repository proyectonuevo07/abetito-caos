import * as THREE from 'three';
import type { BaseId } from '../../lib/types';
import { hashStr, mulberry32 } from '../../lib/random';

let glowTex: THREE.CanvasTexture | null = null;

export function getGlowTexture(): THREE.CanvasTexture {
  if (glowTex) return glowTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  glowTex.needsUpdate = true;
  return glowTex;
}

let bubbleTex: THREE.CanvasTexture | null = null;

/** Burbuja redonda y translúcida con brillo: se dibuja como círculo nítido. */
export function getBubbleTexture(): THREE.CanvasTexture {
  if (bubbleTex) return bubbleTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.42;

  // relleno suave
  const fill = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.3, r * 0.1, cx, cy, r);
  fill.addColorStop(0, 'rgba(255,255,255,0.68)');
  fill.addColorStop(0.45, 'rgba(206,236,252,0.3)');
  fill.addColorStop(0.86, 'rgba(126,196,232,0.38)');
  fill.addColorStop(1, 'rgba(96,172,216,0.1)');
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();

  // contorno redondo (borde exterior azulado + interior blanco)
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(82,156,200,0.95)';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4.5, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.stroke();

  // brillo superior izquierdo
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.34, cy - r * 0.4, r * 0.26, r * 0.15, -0.65, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fill();
  // reflejito inferior derecho
  ctx.beginPath();
  ctx.arc(cx + r * 0.42, cy + r * 0.34, r * 0.09, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fill();

  bubbleTex = new THREE.CanvasTexture(c);
  bubbleTex.colorSpace = THREE.SRGBColorSpace;
  bubbleTex.needsUpdate = true;
  bubbleTex.anisotropy = 4;
  return bubbleTex;
}

/* ------------------------------------------------------------------ */
/*  TEXTURAS PROCEDURALES (follaje, base del árbol, sombra, entorno)   */
/* ------------------------------------------------------------------ */

function mixHex(a: string, b: string, t: number): string {
  const c = new THREE.Color(a);
  c.lerp(new THREE.Color(b), t);
  return `#${c.getHexString()}`;
}

function softDot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

let foliageTex: THREE.CanvasTexture | null = null;

/** Textura sutil de "flocking": motas claras y oscuras que dan efecto plastic-porcelain. */
export function getFoliageTexture(): THREE.CanvasTexture {
  if (foliageTex) return foliageTex;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f5f5f2';
  ctx.fillRect(0, 0, size, size);
  const rng = mulberry32(hashStr('foliage-speckle-v1'));
  for (let i = 0; i < 1100; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 0.45 + rng() * 1.5;
    const white = rng() < 0.5;
    ctx.fillStyle = white
      ? `rgba(255,255,255,${0.25 + rng() * 0.5})`
      : `rgba(60,62,58,${0.04 + rng() * 0.075})`;
    softDot(ctx, x, y, r);
  }
  foliageTex = new THREE.CanvasTexture(c);
  foliageTex.colorSpace = THREE.SRGBColorSpace;
  foliageTex.wrapS = THREE.RepeatWrapping;
  foliageTex.wrapT = THREE.RepeatWrapping;
  foliageTex.repeat.set(3, 2.2);
  foliageTex.anisotropy = 4;
  foliageTex.needsUpdate = true;
  return foliageTex;
}

export interface PodiumPalette {
  floor: string;
  foliage: string;
  accent: string;
  trunk: string;
  dark: boolean;
}

const podiumCache = new Map<string, THREE.CanvasTexture | null>();

/** Textura cenital (512×512) para el disco de la base. */
export function getPodiumTexture(kind: BaseId, pal: PodiumPalette): THREE.CanvasTexture | null {
  if (kind === 'ninguna') return null;
  const key = `${kind}|${pal.floor}|${pal.foliage}|${pal.accent}|${pal.trunk}|${pal.dark ? 1 : 0}`;
  if (podiumCache.has(key)) return podiumCache.get(key) ?? null;

  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rng = mulberry32(hashStr(`podium|${kind}|${pal.floor}`));
  const cx = size / 2;
  const cy = size / 2;

  if (kind === 'nieve') {
    ctx.fillStyle = '#f7f3ea';
    ctx.fillRect(0, 0, size, size);
    const shade = ctx.createRadialGradient(cx, cy, 40, cx, cy, 320);
    shade.addColorStop(0, 'rgba(255,255,255,0.35)');
    shade.addColorStop(0.7, 'rgba(170,190,210,0.06)');
    shade.addColorStop(1, 'rgba(120,140,160,0.18)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2200; i++) {
      const x = rng() * size; const y = rng() * size; const r = 0.4 + rng() * 1.8;
      ctx.fillStyle = `rgba(255,255,255,${0.25 + rng() * 0.65})`;
      softDot(ctx, x, y, r);
    }
    for (let i = 0; i < 900; i++) {
      const x = rng() * size; const y = rng() * size; const r = 0.8 + rng() * 2.6;
      ctx.fillStyle = `rgba(190,205,220,${0.04 + rng() * 0.10})`;
      softDot(ctx, x, y, r);
    }
    for (let i = 0; i < 45; i++) {
      const x = rng() * size; const y = rng() * size; const r = 2 + rng() * 3.5;
      ctx.strokeStyle = `rgba(255,255,255,${0.45 + rng() * 0.4})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
    }
  } else if (kind === 'pasto') {
    ctx.fillStyle = mixHex(pal.foliage, '#eaf1de', 0.52);
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 9; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 50 + rng() * 80;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const col = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(30,60,35,0.10)';
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 3200; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const len = 2 + rng() * 5;
      const lean = (rng() - 0.5) * 2.4;
      const light = rng() < 0.5;
      ctx.strokeStyle = light
        ? `rgba(255,255,255,${0.10 + rng() * 0.16})`
        : `rgba(30,66,40,${0.10 + rng() * 0.24})`;
      ctx.lineWidth = 0.7 + rng() * 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + lean, y - len);
      ctx.stroke();
    }
  } else if (kind === 'tapete') {
    ctx.fillStyle = '#7c2033';
    ctx.fillRect(0, 0, size, size);
    const shade = ctx.createRadialGradient(cx, cy, 30, cx, cy, 320);
    shade.addColorStop(0, 'rgba(255,205,150,0.20)');
    shade.addColorStop(0.6, 'rgba(255,205,150,0.02)');
    shade.addColorStop(1, 'rgba(20,4,8,0.28)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, size, size);
    // anillos concéntricos
    const rings: [number, number, string][] = [
      [44, 3, 'rgba(244,232,204,0.85)'],
      [62, 6, 'rgba(214,170,96,0.8)'],
      [118, 2, 'rgba(244,232,204,0.65)'],
      [150, 9, 'rgba(244,232,204,0.55)'],
      [160, 3, 'rgba(214,170,96,0.8)'],
      [212, 2.5, 'rgba(244,232,204,0.55)'],
      [238, 7, 'rgba(214,170,96,0.75)'],
      [246, 2, 'rgba(244,232,204,0.6)'],
    ];
    for (const [r, w, col] of rings) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // punto de nieve en el anillo exterior
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      ctx.fillStyle = 'rgba(244,232,204,0.75)';
      softDot(ctx, cx + Math.cos(a) * 194, cy + Math.sin(a) * 194, 2.6);
    }
    // estrella central
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(244,232,204,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 40 : 16;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    // tejido
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(rng() * size, rng() * size, 1.4, 0.7);
    }
  } else if (kind === 'madera') {
    ctx.fillStyle = mixHex(pal.trunk, '#c29463', 0.55);
    ctx.fillRect(0, 0, size, size);
    // duelas radiales
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.08;
      ctx.strokeStyle = 'rgba(60,35,18,0.20)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 320, cy + Math.sin(a) * 320);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,238,208,0.10)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a + 0.02) * 30, cy + Math.sin(a + 0.02) * 30);
      ctx.lineTo(cx + Math.cos(a + 0.02) * 320, cy + Math.sin(a + 0.02) * 320);
      ctx.stroke();
    }
    // anillos de crecimiento
    for (let i = 0; i < 22; i++) {
      const r = 10 + i * 13 + rng() * 6;
      ctx.strokeStyle = `rgba(74,42,20,${0.10 + rng() * 0.16})`;
      ctx.lineWidth = 1 + rng() * 2.6;
      ctx.beginPath();
      for (let k = 0; k <= 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        const rr = r + Math.sin(a * 3 + i) * 3 + Math.sin(a * 5 + i * 2) * 1.6;
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rng() < 0.5 ? 'rgba(255,235,200,0.05)' : 'rgba(50,28,12,0.08)';
      ctx.fillRect(rng() * size, rng() * size, 3 + rng() * 12, 0.8);
    }
  } else if (kind === 'hielo') {
    ctx.fillStyle = '#b9dced';
    ctx.fillRect(0, 0, size, size);
    const tile = 64;
    for (let y = 0; y < size; y += tile) {
      for (let x = 0; x < size; x += tile) {
        const v = 0.86 + rng() * 0.2;
        ctx.fillStyle = `rgb(${Math.floor(165*v)},${Math.floor(214*v)},${Math.floor(234*v)})`;
        ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.42)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, tile - 4, tile - 4);
        ctx.strokeStyle = 'rgba(60,110,150,0.2)';
        ctx.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        ctx.fillRect(x + 4, y + 4, tile * 0.45, tile * 0.22);
      }
    }
    const glow = ctx.createRadialGradient(cx - 30, cy - 40, 20, cx, cy, 320);
    glow.addColorStop(0, 'rgba(255,255,255,0.55)');
    glow.addColorStop(0.5, 'rgba(210,245,255,0.10)');
    glow.addColorStop(1, 'rgba(40,90,130,0.22)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 55; i++) {
      const a = rng() * Math.PI * 2;
      const r0 = 10 + rng() * 120;
      const r1 = r0 + 30 + rng() * 140;
      ctx.strokeStyle = `rgba(255,255,255,${0.10 + rng() * 0.28})`;
      ctx.lineWidth = 1 + rng() * 2.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a + (rng() - 0.5) * 0.4) * r1, cy + Math.sin(a + (rng() - 0.5) * 0.4) * r1);
      ctx.stroke();
    }
    for (let i = 0; i < 10; i++) {
      let x = cx + (rng() - 0.5) * 180;
      let y = cy + (rng() - 0.5) * 180;
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (rng() - 0.5) * 55; y += (rng() - 0.5) * 55; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    for (let i = 0; i < 320; i++) { ctx.fillStyle = `rgba(255,255,255,${0.25 + rng() * 0.7})`; softDot(ctx, rng() * size, rng() * size, 0.5 + rng() * 2.2); }
  } else if (kind === 'arena') {
    ctx.fillStyle = '#ead8a8'; ctx.fillRect(0, 0, size, size);
    const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, 320);
    g.addColorStop(0, 'rgba(255,250,225,0.45)'); g.addColorStop(1, 'rgba(150,110,60,0.18)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4500; i++) { ctx.fillStyle = `rgba(${120 + Math.floor(rng() * 60)},${90 + Math.floor(rng() * 40)},40,${0.04 + rng() * 0.1})`; ctx.fillRect(rng() * size, rng() * size, 1 + rng() * 2, 1 + rng() * 2); }
    for (let i = 0; i < 140; i++) { ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1; ctx.beginPath(); const y = rng() * size; ctx.moveTo(0, y); ctx.quadraticCurveTo(size * 0.5, y + (rng() - 0.5) * 18, size, y + (rng() - 0.5) * 10); ctx.stroke(); }
  } else if (kind === 'terrazo') {
    ctx.fillStyle = '#efeae0'; ctx.fillRect(0, 0, size, size);
    const cols = ['#f2b6a0', '#b8d8c4', '#f4d58d', '#c9c2f0', '#f7efe2', '#8fb7d8'];
    for (let i = 0; i < 420; i++) { ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = 0.75; const x = rng() * size, y = rng() * size, rx = 4 + rng() * 12, ry = 3 + rng() * 9; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rng() * Math.PI, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1; for (let i = 0; i < 1800; i++) { ctx.fillStyle = 'rgba(80,70,60,0.04)'; ctx.fillRect(rng() * size, rng() * size, 1.5, 1.5); }
  } else if (kind === 'galaxia') {
    ctx.fillStyle = '#171233'; ctx.fillRect(0, 0, size, size);
    const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, 330); g.addColorStop(0, 'rgba(120,90,255,0.35)'); g.addColorStop(0.5, 'rgba(40,140,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.2)'); ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 700; i++) { ctx.fillStyle = `rgba(255,255,255,${0.2 + rng() * 0.8})`; softDot(ctx, rng() * size, rng() * size, 0.4 + rng() * 1.8); }
    for (let i = 0; i < 60; i++) { ctx.fillStyle = ['#8ad7ff', '#ffd6ff', '#fff3a8', '#b7a6ff'][i % 4]; softDot(ctx, rng() * size, rng() * size, 1.2 + rng() * 2.8); }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  podiumCache.set(key, tex);
  return tex;
}

const wrapCache = new Map<string, THREE.CanvasTexture>();

export type WrapPattern = 'dots' | 'stripes' | 'diamonds';

/**
 * Papel de regalo procedural: fondo gris claro (se multiplica por el color del
 * envoltorio) con el patrón en blanco, así cada color queda con su estampado.
 */
export function getWrapTexture(pattern: WrapPattern): THREE.CanvasTexture {
  const hit = wrapCache.get(pattern);
  if (hit) return hit;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e3e3e3';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#ffffff';

  if (pattern === 'dots') {
    const step = 32;
    for (let y = 0; y <= size; y += step) {
      for (let x = 0; x <= size; x += step) {
        const ox = (Math.floor(y / step) % 2) * (step / 2);
        ctx.beginPath();
        ctx.arc((x + ox) % size, y % size, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'stripes') {
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(-Math.PI / 4);
    for (let x = -size * 1.5; x < size * 1.5; x += 34) {
      ctx.fillRect(x, -size, 13, size * 2);
    }
    ctx.restore();
  } else {
    const step = 32;
    for (let y = 0; y <= size; y += step) {
      for (let x = 0; x <= size; x += step) {
        const ox = (Math.floor(y / step) % 2) * (step / 2);
        const cx = (x + ox) % size;
        const cy = y % size;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-5.5, -5.5, 11, 11);
        ctx.restore();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  wrapCache.set(pattern, tex);
  return tex;
}

let shadowTex: THREE.CanvasTexture | null = null;

/** Sombra de contacto suave debajo del disco. */
export function getShadowTexture(): THREE.CanvasTexture {
  if (shadowTex) return shadowTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(38,30,20,0.42)');
  g.addColorStop(0.55, 'rgba(38,30,20,0.22)');
  g.addColorStop(0.82, 'rgba(38,30,20,0.07)');
  g.addColorStop(1, 'rgba(38,30,20,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  shadowTex = new THREE.CanvasTexture(c);
  shadowTex.colorSpace = THREE.SRGBColorSpace;
  shadowTex.needsUpdate = true;
  return shadowTex;
}

const envCache = new Map<string, THREE.CanvasTexture>();

/** Entorno equirectangular suave (estudio) para reflejos PBR sin descargar HDRs. */
export function getStudioEnvTexture(dark: boolean): THREE.CanvasTexture {
  const key = dark ? 'dark' : 'light';
  const hit = envCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 32);
  if (dark) {
    g.addColorStop(0, '#8e98c9');
    g.addColorStop(0.38, '#4a4268');
    g.addColorStop(0.55, '#2b2340');
    g.addColorStop(1, '#120e1c');
  } else {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.36, '#f6f1e6');
    g.addColorStop(0.55, '#d5cdbd');
    g.addColorStop(1, '#6d6456');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 32);
  // softboxes
  ctx.fillStyle = dark ? 'rgba(230,236,255,0.95)' : 'rgba(255,255,255,0.98)';
  ctx.fillRect(7, 4, 18, 5);
  ctx.fillStyle = dark ? 'rgba(255,200,230,0.55)' : 'rgba(255,240,215,0.9)';
  ctx.fillRect(38, 6, 14, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  envCache.set(key, tex);
  return tex;
}

interface GlowSpriteProps {
  color?: string;
  scale?: number;
  position?: [number, number, number];
  opacity?: number;
}

export function GlowSprite({ color = '#ffffff', scale = 0.5, position, opacity = 0.85 }: GlowSpriteProps) {
  const tex = getGlowTexture();
  return (
    <sprite position={position} scale={[scale, scale, 1]}>
      <spriteMaterial
        map={tex}
        color={color}
        transparent
        opacity={opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  );
}
