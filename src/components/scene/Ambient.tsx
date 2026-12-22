import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { PaletteId, ParticleId, TreeConfig } from '../../lib/types';
import { BACKGROUNDS, PALETTES } from '../../lib/presets';
import { getBubbleTexture, getGlowTexture } from './textures';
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
/*  Cada tipo tiene su propio render para que se note la diferencia:          */
/*  - luciérnagas: puntos de luz aditivos que orbitan y flotan                  */
/*  - burbujas: círculos translúcidos con contorno y brillo, suben despacio     */
/*  - confeti: rectangulitos y circulitos de colores que caen girando           */

export function ExtraParticles({ kind, palette }: { kind: ParticleId; palette: PaletteId }) {
  if (kind === 'ninguna') return null;
  if (kind === 'burbujas') return <Bubbles />;
  if (kind === 'confeti') return <Confetti />;
  return <Fireflies palette={palette} />;
}

/* ----------------------------- luciérnagas ------------------------------ */

function Fireflies({ palette }: { palette: PaletteId }) {
  const mobile = useMemo(() => isMobileViewport(), []);
  const count = mobile ? 14 : 28;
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

function Bubbles() {
  const mobile = useMemo(() => isMobileViewport(), []);
  const count = mobile ? 22 : 40;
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

function Confetti() {
  const mobile = useMemo(() => isMobileViewport(), []);
  const total = mobile ? 46 : 100;
  const rectCount = Math.round(total * 0.62);
  const circleCount = total - rectCount;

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
