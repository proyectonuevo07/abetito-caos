import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { PaletteId, ParticleId, TreeConfig } from '../../lib/types';
import { BACKGROUNDS, EMOJI_ORNAMENTS, PALETTES } from '../../lib/presets';
import { EmojiSprite, getGlowTexture } from './textures';
import { hashStr, mulberry32 } from '../../lib/random';
import { isMobileViewport } from '../../lib/perf';

const CONFETTI_COLORS = ['#e8a598', '#f0d49a', '#a8d5ba', '#a9c9e0', '#c9b6e4', '#f3c6d3', '#ffffff', '#e8c477'];

/* ------------------------------- suelo ---------------------------------- */

export function Ground({ config }: { config: TreeConfig }) {
  const palette = PALETTES[config.palette];
  const dark = BACKGROUNDS[config.background]?.dark ?? false;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <circleGeometry args={[3.8, 56]} />
      <meshStandardMaterial
        color={palette.floor}
        emissive={palette.floor}
        emissiveIntensity={dark ? 0 : 0.42}
        roughness={0.95}
        metalness={0}
      />
    </mesh>
  );
}

/* ------------------------------- nieve ---------------------------------- */

export function Snow({ intensity }: { intensity: number }) {
  const mobile = useMemo(() => isMobileViewport(), []);
  const count = Math.round(intensity * (mobile ? 1.1 : 2.0));
  const points = useRef<THREE.Points>(null);

  const data = useMemo(() => {
    const rng = mulberry32(hashStr('snow|' + count));
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rng() - 0.5) * 13;
      positions[i * 3 + 1] = rng() * 9.4;
      positions[i * 3 + 2] = (rng() - 0.5) * 8 - 0.5;
      speeds[i] = 0.6 + rng() * 0.9 + count / 160;
    }
    return { positions, speeds };
  }, [count]);

  useFrame((_, dt) => {
    const geo = points.current?.geometry;
    if (!geo) return;
    const arr = geo.attributes.position.array as Float32Array;
    const d = Math.min(dt, 0.05);
    const t = performance.now() / 1000;
    for (let i = 0; i < count; i++) {
      const x = i * 3;
      const y = x + 1;
      arr[y] -= data.speeds[i] * d * 1.25;
      arr[x] += Math.sin(t * 0.9 + i * 0.37) * 0.25 * d;
      if (arr[y] < -0.2) arr[y] = 9.3;
    }
    geo.attributes.position.needsUpdate = true;
  });

  if (count === 0) return null;

  return (
    <points key={count} ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={getGlowTexture()}
        color="#ffffff"
        size={0.12}
        sizeAttenuation
        transparent
        opacity={0.92}
        depthWrite={false}
        alphaTest={0.01}
      />
    </points>
  );
}

/* --------------------------- partículas extra ---------------------------- */

export function ExtraParticles({ kind, palette }: { kind: ParticleId; palette: PaletteId }) {
  if (kind === 'ninguna') return null;
  if (kind === 'emojis') return <EmojiFloaties />;
  return <PointCloud kind={kind} palette={palette} />;
}

function PointCloud({
  kind,
  palette,
}: {
  kind: 'estrellas' | 'confeti' | 'burbujas';
  palette: PaletteId;
}) {
  const mobile = useMemo(() => isMobileViewport(), []);
  const fullCount = kind === 'estrellas' ? 28 : kind === 'confeti' ? 90 : 34;
  const count = mobile ? Math.round(fullCount * 0.5) : fullCount;
  const points = useRef<THREE.Points>(null);

  const data = useMemo(() => {
    const rng = mulberry32(hashStr('extra|' + kind));
    const pal = PALETTES[palette];
    const base = new Float32Array(count * 3);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const extra = new Float32Array(count * 2);
    const temp = new THREE.Color();
    for (let i = 0; i < count; i++) {
      if (kind === 'estrellas') {
        const a = rng() * Math.PI * 2;
        const r = 2.3 + rng() * 2.7;
        base[i * 3] = Math.cos(a) * r;
        base[i * 3 + 1] = 0.6 + rng() * 5.6;
        base[i * 3 + 2] = Math.sin(a) * r;
        temp.set(rng() < 0.5 ? pal.glow : pal.ornaments[Math.floor(rng() * pal.ornaments.length)]);
        extra[i * 2] = 0.1 + rng() * 0.12; // velocidad orbital
        extra[i * 2 + 1] = rng() * 6.28;
      } else if (kind === 'confeti') {
        base[i * 3] = (rng() - 0.5) * 12;
        base[i * 3 + 1] = rng() * 9.2;
        base[i * 3 + 2] = (rng() - 0.5) * 6 - 0.5;
        temp.set(CONFETTI_COLORS[Math.floor(rng() * CONFETTI_COLORS.length)]);
        extra[i * 2] = 1.1 + rng() * 1.6;
        extra[i * 2 + 1] = rng() * 6.28;
      } else {
        base[i * 3] = (rng() - 0.5) * 7;
        base[i * 3 + 1] = rng() * 8;
        base[i * 3 + 2] = (rng() - 0.5) * 5 - 0.5;
        temp.set(rng() < 0.5 ? '#bde9ff' : '#e0f7ff');
        extra[i * 2] = 0.35 + rng() * 0.55;
        extra[i * 2 + 1] = rng() * 6.28;
      }
      pos[i * 3] = base[i * 3];
      pos[i * 3 + 1] = base[i * 3 + 1];
      pos[i * 3 + 2] = base[i * 3 + 2];
      col[i * 3] = temp.r;
      col[i * 3 + 1] = temp.g;
      col[i * 3 + 2] = temp.b;
    }
    return { base, pos, col, extra };
  }, [kind, palette, count]);

  useFrame(() => {
    const geo = points.current?.geometry;
    if (!geo) return;
    const arr = geo.attributes.position.array as Float32Array;
    const t = performance.now() / 1000;
    const { base, extra } = data;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const phase = extra[i * 2 + 1];
      if (kind === 'estrellas') {
        const a = t * extra[i * 2];
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        const bx = base[i3];
        const bz = base[i3 + 2];
        arr[i3] = bx * cos - bz * sin;
        arr[i3 + 1] = base[i3 + 1] + Math.sin(t * 0.8 + phase) * 0.4;
        arr[i3 + 2] = bx * sin + bz * cos;
      } else if (kind === 'confeti') {
        arr[i3] = base[i3] + Math.sin(t * 1.2 + phase) * 0.3;
        arr[i3 + 1] = ((((base[i3 + 1] - t * extra[i * 2]) % 9.2) + 9.2) % 9.2) - 0.1;
        arr[i3 + 2] = base[i3 + 2];
      } else {
        arr[i3] = base[i3] + Math.sin(t * 0.8 + phase) * 0.35;
        arr[i3 + 1] = ((base[i3 + 1] + t * extra[i * 2]) % 8.6) + 0.1;
        arr[i3 + 2] = base[i3 + 2];
      }
    }
    geo.attributes.position.needsUpdate = true;
  });

  const size = kind === 'estrellas' ? 0.22 : kind === 'confeti' ? 0.17 : 0.2;
  const opacity = kind === 'estrellas' ? 0.95 : kind === 'confeti' ? 0.95 : 0.55;

  return (
    <points key={`${kind}-${palette}`} ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[data.col, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={getGlowTexture()}
        vertexColors
        size={size}
        sizeAttenuation
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={kind === 'confeti' ? THREE.NormalBlending : THREE.AdditiveBlending}
      />
    </points>
  );
}

/* --------------------------- emojis flotantes ---------------------------- */

interface FloatyProps {
  emoji: string;
  x: number;
  y0: number;
  z: number;
  speed: number;
  phase: number;
  scale: number;
}

function Floaty({ emoji, x, y0, z, speed, phase, scale }: FloatyProps) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!ref.current) return;
    const t = performance.now() / 1000;
    const y = ((y0 + t * speed) % 8.6) + 0.2;
    ref.current.position.set(x + Math.sin(t * 0.7 + phase) * 0.35, y, z);
  });
  return (
    <group ref={ref}>
      <EmojiSprite emoji={emoji} scale={scale} />
    </group>
  );
}

function EmojiFloaties() {
  const items = useMemo(() => {
    const rng = mulberry32(hashStr('float-emojis'));
    const total = isMobileViewport() ? 10 : 16;
    return Array.from({ length: total }, () => ({
      emoji: EMOJI_ORNAMENTS[Math.floor(rng() * EMOJI_ORNAMENTS.length)],
      x: (rng() - 0.5) * 8.5,
      y0: rng() * 8.6,
      z: (rng() - 0.5) * 5 - 0.6,
      speed: 0.3 + rng() * 0.35,
      phase: rng() * 6.28,
      scale: 0.42 + rng() * 0.26,
    }));
  }, []);
  return (
    <group>
      {items.map((it, i) => (
        <Floaty key={i} {...it} />
      ))}
    </group>
  );
}

/* --------------------- luces de discoteca (modo caos) -------------------- */

const DISCO_COLORS = ['#ff2bd6', '#00e5ff', '#ffe14d'];

export function DiscoLights({ active }: { active: boolean }) {
  const refs = useRef<(THREE.PointLight | null)[]>([]);

  useFrame((state) => {
    if (!active) return;
    const t = state.clock.elapsedTime;
    refs.current.forEach((l, i) => {
      if (!l) return;
      const a = t * 1.9 + (i * Math.PI * 2) / 3;
      l.position.set(Math.cos(a) * 3.4, 2.6 + Math.sin(t * 2.3 + i) * 1.6, Math.sin(a) * 3.4);
    });
  });

  if (!active) return null;

  return (
    <>
      {DISCO_COLORS.map((c, i) => (
        <pointLight
          key={c}
          ref={(l) => {
            refs.current[i] = l;
          }}
          color={c}
          intensity={34}
          distance={15}
          decay={2}
          position={[Math.cos((i * Math.PI * 2) / 3) * 3.4, 3, Math.sin((i * Math.PI * 2) / 3) * 3.4]}
        />
      ))}
    </>
  );
}
