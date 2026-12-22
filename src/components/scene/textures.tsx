import * as THREE from 'three';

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
