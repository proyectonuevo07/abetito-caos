import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Instance, Instances } from '@react-three/drei';
import * as THREE from 'three';
import type { PaletteId, ParticleId, TreeConfig } from '../../lib/types';
import { BACKGROUNDS, PALETTES, type PaletteDef } from '../../lib/presets';
import {
  getBubbleTexture,
  getGlowTexture,
  getPodiumTexture,
  getShadowTexture,
} from './textures';
import { hashStr, mulberry32 } from '../../lib/random';
import { isMobileViewport } from '../../lib/perf';

const CONFETTI_COLORS = [
  '#ef6f6c',
  '#f6bd60',
  '#6fa8dc',
  '#b388eb',
  '#f28482',
  '#ffd166',
  '#7bdff2',
  '#ff8fab',
  '#84c69b',
  '#ffffff',
];

const BASE_RADIUS = 3.45;
const BASE_THICK = 0.24;
const GRASS_H = 0.14;

/* ------------------------------- suelo ---------------------------------- */

function mixColor(a: string, b: string, t: number): string {
  const c = new THREE.Color(a);
  c.lerp(new THREE.Color(b), t);
  return `#${c.getHexString()}`;
}

function GrassTufts({ palette, mobile }: { palette: PaletteDef; mobile: boolean }) {
  const data = useMemo(() => {
    const rng = mulberry32(hashStr('grass-tufts-v2|' + palette.foliage[0]));
    const n = mobile ? 90 : 170;
    // Pasto siempre verde, aunque el árbol sea rosa, azul o dorado.
    const colors = ['#5f9558', '#7fb06f', '#4f864d', '#9ccc8f', '#6aa05f'];
    const out: {
      pos: [number, number, number];
      rot: [number, number, number];
      scale: [number, number, number];
      color: string;
    }[] = [];
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      // matitas alrededor del borde y algunas entre los regalos
      const r = i < n * 0.55 ? 3.0 + rng() * 0.7 : 1.7 + rng() * 1.6;
      const h = 0.06 + rng() * 0.17;
      out.push({
        pos: [Math.cos(a) * r, h / 2, Math.sin(a) * r],
        rot: [(rng() - 0.5) * 0.7, rng() * Math.PI * 2, (rng() - 0.5) * 0.7],
        scale: [0.7 + rng() * 0.8, h / GRASS_H, 0.7 + rng() * 0.8],
        color: colors[i % colors.length],
      });
    }
    return out;
  }, [palette, mobile]);

  return (
    <Instances limit={data.length} castShadow>
      <coneGeometry args={[0.024, GRASS_H, 5]} />
      <meshStandardMaterial color="#ffffff" roughness={0.85} />
      {data.map((t, i) => (
        <Instance key={i} position={t.pos} rotation={t.rot} scale={t.scale} color={t.color} />
      ))}
    </Instances>
  );
}

function RugFringe({ count }: { count: number }) {
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        const r = BASE_RADIUS + 0.035;
        return {
          pos: [Math.cos(a) * r, -0.036, Math.sin(a) * r] as [number, number, number],
          rotY: Math.PI / 2 - a,
        };
      }),
    [count],
  );
  return (
    <Instances limit={count}>
      <boxGeometry args={[0.032, 0.02, 0.16]} />
      <meshStandardMaterial color="#efe3c6" roughness={0.92} />
      {items.map((it, i) => (
        <Instance key={i} position={it.pos} rotation={[0, it.rotY, 0]} />
      ))}
    </Instances>
  );
}

export function Ground({ config }: { config: TreeConfig }) {
  const palette = PALETTES[config.palette];
  const dark = BACKGROUNDS[config.background]?.dark ?? false;
  const base = config.base;
  const mobile = useMemo(() => isMobileViewport(), []);
  const foliage = palette.foliage[1] ?? palette.foliage[0];

  const tex = useMemo(
    () =>
      getPodiumTexture(base, {
        floor: palette.floor,
        foliage,
        accent: palette.ornaments[0],
        trunk: palette.trunk,
        dark,
      }),
    [base, palette.floor, foliage, palette.ornaments, palette.trunk, dark],
  );

  const sideColor = useMemo(() => {
    switch (base) {
      case 'nieve':
        return '#efe7d8';
      case 'pasto':
        return '#7a5a3a';
      case 'tapete':
        return '#5c1724';
      case 'madera':
        return '#5a3a22';
      case 'hielo':
        return '#9fd0e6';
      case 'arena':
        return '#d8c28a';
      case 'terrazo':
        return '#d8d3c8';
      case 'galaxia':
        return '#1c1640';
      default: {
        const c = new THREE.Color(palette.floor);
        c.multiplyScalar(0.86);
        return `#${c.getHexString()}`;
      }
    }
  }, [base, palette.floor]);

  const rimColor =
    base === 'tapete' ? '#d9b264' : base === 'hielo' ? '#eaf8ff' : base === 'madera' ? '#b07a4a' : base === 'arena' ? '#f3e3b2' : base === 'terrazo' ? '#f4efe6' : base === 'galaxia' ? '#8aa7ff' : '#f6f0e1';
  const topRough =
    base === 'hielo' ? 0.08 : base === 'madera' ? 0.72 : base === 'nieve' ? 0.92 : base === 'pasto' ? 0.95 : base === 'arena' ? 0.98 : base === 'terrazo' ? 0.35 : base === 'galaxia' ? 0.25 : 0.86;
  const topClear = base === 'hielo' ? 1.0 : base === 'nieve' ? 0.12 : base === 'madera' ? 0.18 : base === 'terrazo' ? 0.55 : base === 'galaxia' ? 0.7 : 0.08;
  const topMetal = base === 'hielo' ? 0.05 : base === 'terrazo' ? 0.08 : base === 'galaxia' ? 0.2 : 0.0;

  return (
    <group>
      {/* sombra de contacto suave debajo del disco */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -BASE_THICK - 0.012, 0]}>
        <planeGeometry args={[8.6, 8.6]} />
        <meshBasicMaterial
          map={getShadowTexture()}
          transparent
          opacity={0.82}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* cuerpo del disco (podio) */}
      <mesh position={[0, -BASE_THICK / 2, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[BASE_RADIUS, BASE_RADIUS * 0.985, BASE_THICK, 72]} />
        <meshPhysicalMaterial
          color={sideColor}
          roughness={base === 'hielo' ? 0.2 : base === 'madera' ? 0.7 : 0.72}
          metalness={base === 'tapete' ? 0.06 : 0.02}
          clearcoat={base === 'hielo' ? 0.7 : 0.15}
          clearcoatRoughness={0.4}
          envMapIntensity={0.35}
        />
      </mesh>

      {/* tapa texturizada */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
        <circleGeometry args={[BASE_RADIUS * 0.998, 72]} />
        <meshPhysicalMaterial
          color={tex ? '#ffffff' : palette.floor}
          map={tex ?? undefined}
          roughness={topRough}
          metalness={topMetal}
          clearcoat={topClear}
          clearcoatRoughness={base === 'hielo' ? 0.06 : 0.35}
          envMapIntensity={base === 'hielo' ? 1.1 : base === 'galaxia' ? 0.9 : 0.35}
          emissive={base === 'galaxia' ? '#3b2d7a' : '#000000'}
          emissiveIntensity={base === 'galaxia' ? 0.25 : 0}
        />
      </mesh>

      {/* canto redondeado */}
      <mesh position={[0, 0.004, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[BASE_RADIUS - 0.015, 0.024, 8, 84]} />
        <meshStandardMaterial
          color={rimColor}
          roughness={base === 'hielo' ? 0.15 : 0.45}
          metalness={base === 'tapete' ? 0.45 : 0.05}
          envMapIntensity={0.5}
        />
      </mesh>

      {base === 'pasto' && <GrassTufts palette={palette} mobile={mobile} />}
      {base === 'tapete' && <RugFringe count={mobile ? 52 : 72} />}
    </group>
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
/*  Cada tipo tiene su propio render para que se note la diferencia:          */
/*  - luciérnagas: puntos de luz aditivos que orbitan y flotan                  */
/*  - burbujas: círculos translúcidos con contorno y brillo, suben despacio     */
/*  - confeti: rectangulitos y circulitos de colores que caen girando           */

export function ExtraParticles({
  kind,
  palette,
  density,
}: {
  kind: ParticleId;
  palette: PaletteId;
  density: number;
}) {
  const mobile = useMemo(() => isMobileViewport(), []);
  const d = Math.min(1, Math.max(0, density / 100));
  if (kind === 'ninguna' || d <= 0) return null;
  if (kind === 'burbujas') {
    const count = Math.max(1, Math.round((mobile ? 22 : 40) * d));
    return <Bubbles count={count} />;
  }
  if (kind === 'confeti') {
    const total = Math.max(4, Math.round((mobile ? 46 : 100) * d));
    return <Confetti total={total} />;
  }
  const count = Math.max(1, Math.round((mobile ? 14 : 28) * d));
  return <Fireflies palette={palette} count={count} />;
}

/* ----------------------------- luciérnagas ------------------------------ */

function Fireflies({ palette, count }: { palette: PaletteId; count: number }) {
  const points = useRef<THREE.Points>(null);

  const data = useMemo(() => {
    const rng = mulberry32(hashStr('extra|estrellas'));
    const pal = PALETTES[palette];
    const base = new Float32Array(count * 3);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const extra = new Float32Array(count * 2);
    const temp = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2;
      const r = 2.3 + rng() * 2.7;
      base[i * 3] = Math.cos(a) * r;
      base[i * 3 + 1] = 0.6 + rng() * 5.6;
      base[i * 3 + 2] = Math.sin(a) * r;
      temp.set(rng() < 0.55 ? pal.glow : pal.ornaments[Math.floor(rng() * pal.ornaments.length)]);
      extra[i * 2] = 0.1 + rng() * 0.12;
      extra[i * 2 + 1] = rng() * 6.28;
      pos[i * 3] = base[i * 3];
      pos[i * 3 + 1] = base[i * 3 + 1];
      pos[i * 3 + 2] = base[i * 3 + 2];
      col[i * 3] = temp.r;
      col[i * 3 + 1] = temp.g;
      col[i * 3 + 2] = temp.b;
    }
    return { base, pos, col, extra };
  }, [palette, count]);

  useFrame(() => {
    const geo = points.current?.geometry;
    if (!geo) return;
    const arr = geo.attributes.position.array as Float32Array;
    const t = performance.now() / 1000;
    const { base, extra } = data;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const phase = extra[i * 2 + 1];
      const a = t * extra[i * 2];
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const bx = base[i3];
      const bz = base[i3 + 2];
      arr[i3] = bx * cos - bz * sin;
      arr[i3 + 1] = base[i3 + 1] + Math.sin(t * 0.8 + phase) * 0.4;
      arr[i3 + 2] = bx * sin + bz * cos;
    }
    geo.attributes.position.needsUpdate = true;
  });

  return (
    <points key={`fireflies-${palette}-${count}`} ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[data.col, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={getGlowTexture()}
        vertexColors
        size={0.3}
        sizeAttenuation
        transparent
        opacity={1}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* ------------------------------- burbujas -------------------------------- */

function Bubbles({ count }: { count: number }) {
  const points = useRef<THREE.Points>(null);

  const data = useMemo(() => {
    const rng = mulberry32(hashStr('extra|burbujas'));
    const pos = new Float32Array(count * 3);
    const base = new Float32Array(count * 3);
    const speed = new Float32Array(count);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      base[i * 3] = (rng() - 0.5) * 7.4;
      base[i * 3 + 1] = rng() * 9;
      base[i * 3 + 2] = (rng() - 0.5) * 5 - 0.4;
      speed[i] = 0.32 + rng() * 0.55;
      phase[i] = rng() * 6.28;
      pos[i * 3] = base[i * 3];
      pos[i * 3 + 1] = base[i * 3 + 1];
      pos[i * 3 + 2] = base[i * 3 + 2];
    }
    return { pos, base, speed, phase };
  }, [count]);

  useFrame(() => {
    const geo = points.current?.geometry;
    if (!geo) return;
    const arr = geo.attributes.position.array as Float32Array;
    const t = performance.now() / 1000;
    const { base, speed, phase } = data;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const ph = phase[i];
      arr[i3] = base[i3] + Math.sin(t * 0.75 + ph) * 0.4;
      arr[i3 + 1] = ((base[i3 + 1] + t * speed[i]) % 9.2) + 0.15;
      arr[i3 + 2] = base[i3 + 2] + Math.cos(t * 0.55 + ph) * 0.18;
    }
    geo.attributes.position.needsUpdate = true;
  });

  return (
    <points key={`bubbles-${count}`} ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={getBubbleTexture()}
        color="#ffffff"
        size={0.56}
        sizeAttenuation
        transparent
        opacity={0.95}
        depthWrite={false}
        alphaTest={0.01}
        blending={THREE.NormalBlending}
      />
    </points>
  );
}

/* -------------------------------- confeti -------------------------------- */

interface Piece {
  x: number;
  y0: number;
  z: number;
  speed: number;
  sway: number;
  swaySpeed: number;
  phase: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
  color: string;
}

function makePieces(seed: string, count: number, yOffset: number): Piece[] {
  const rng = mulberry32(hashStr(seed));
  const pieces: Piece[] = [];
  for (let i = 0; i < count; i++) {
    pieces.push({
      x: (rng() - 0.5) * 12,
      y0: (yOffset + rng()) * 9.4,
      z: (rng() - 0.5) * 6 - 0.5,
      speed: 0.95 + rng() * 1.5,
      sway: 0.25 + rng() * 0.35,
      swaySpeed: 1.1 + rng() * 1.6,
      phase: rng() * 6.28,
      rx: rng() * 6.28,
      ry: rng() * 6.28,
      rz: rng() * 6.28,
      sx: (rng() - 0.5) * 4.5,
      sy: (rng() - 0.5) * 5.5,
      sz: (rng() - 0.5) * 4,
      color: CONFETTI_COLORS[Math.floor(rng() * CONFETTI_COLORS.length)],
    });
  }
  return pieces;
}

const CONFETTI_H = 9.6;

function Confetti({ total }: { total: number }) {
  const rectCount = Math.max(1, Math.round(total * 0.62));
  const circleCount = Math.max(1, total - rectCount);

  const rectRef = useRef<THREE.InstancedMesh>(null);
  const circleRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  const rects = useMemo(() => makePieces('confetti-rects', rectCount, 0), [rectCount]);
  const circles = useMemo(() => makePieces('confetti-circles', circleCount, 0.37), [circleCount]);

  const applyColors = () => {
    const rm = rectRef.current;
    const cm = circleRef.current;
    if (rm) {
      rects.forEach((p, i) => rm.setColorAt(i, tempColor.set(p.color)));
      if (rm.instanceColor) rm.instanceColor.needsUpdate = true;
    }
    if (cm) {
      circles.forEach((p, i) => cm.setColorAt(i, tempColor.set(p.color)));
      if (cm.instanceColor) cm.instanceColor.needsUpdate = true;
    }
  };

  const updatePieces = (mesh: THREE.InstancedMesh | null, pieces: Piece[], t: number) => {
    if (!mesh) return;
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i];
      const y = ((((p.y0 - t * p.speed) % CONFETTI_H) + CONFETTI_H) % CONFETTI_H) + 0.12;
      dummy.position.set(p.x + Math.sin(t * p.swaySpeed + p.phase) * p.sway, y, p.z);
      dummy.rotation.set(p.rx + t * p.sx, p.ry + t * p.sy, p.rz + t * p.sz);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    applyColors();
    const t = performance.now() / 1000;
    updatePieces(rectRef.current, rects, t);
    updatePieces(circleRef.current, circles, t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rects, circles]);

  useFrame(() => {
    const t = performance.now() / 1000;
    updatePieces(rectRef.current, rects, t);
    updatePieces(circleRef.current, circles, t);
  });

  return (
    <group>
      <instancedMesh
        key={`confetti-rects-${rectCount}`}
        ref={rectRef}
        args={[undefined, undefined, rectCount]}
        frustumCulled={false}
      >
        <planeGeometry args={[0.17, 0.27]} />
        <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} />
      </instancedMesh>
      <instancedMesh
        key={`confetti-circles-${circleCount}`}
        ref={circleRef}
        args={[undefined, undefined, circleCount]}
        frustumCulled={false}
      >
        <circleGeometry args={[0.09, 12]} />
        <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} />
      </instancedMesh>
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
