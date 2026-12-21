import { useMemo } from 'react';
import * as THREE from 'three';

const EMOJI_FONT =
  '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla","EmojiOne Color",sans-serif';

const emojiCache = new Map<string, THREE.CanvasTexture>();

export function getEmojiTexture(emoji: string): THREE.CanvasTexture {
  const hit = emojiCache.get(emoji);
  if (hit) return hit;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.font = `102px ${EMOJI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, size / 2, size / 2 + 8);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  emojiCache.set(emoji, tex);
  return tex;
}

export function useEmojiTexture(emoji: string): THREE.CanvasTexture {
  return useMemo(() => getEmojiTexture(emoji), [emoji]);
}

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

interface EmojiSpriteProps {
  emoji: string;
  scale?: number | [number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  opacity?: number;
}

export function EmojiSprite({ emoji, scale = 0.5, position, rotation, opacity = 1 }: EmojiSpriteProps) {
  const tex = useEmojiTexture(emoji);
  const s: [number, number, number] = Array.isArray(scale) ? [scale[0], scale[1], 1] : [scale, scale, 1];
  return (
    <sprite position={position} scale={s} rotation={rotation}>
      <spriteMaterial
        map={tex}
        transparent
        opacity={opacity}
        depthWrite={false}
        toneMapped={false}
        alphaTest={0.02}
      />
    </sprite>
  );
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
