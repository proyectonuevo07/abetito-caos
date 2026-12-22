import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { GiftRecord, OrnamentFinishId } from '../../lib/types';
import { ribbonHex, wrapHex } from '../../lib/presets';
import { hashStr, mulberry32 } from '../../lib/random';
import { GlowSprite, getGlowTexture, getWrapTexture, type WrapPattern } from './textures';
import { getHeartGeometry, getStarGeometry } from './geometry';
import { finishProps } from './Ornaments';

interface Ring {
  r: number;
  n: number;
  s: number;
  lift: number;
  phase: number;
  /** Cada cuántos lugares de la base se coloca (para apilar alineado). */
  step?: number;
}

// Los regalos viven en la orilla de la base (radio 3.45), bien afuera de la
// copa del árbol (el voxel llega a ~2.15) para que nunca los tape.
// Primer anillo: 18 regalos grandes en el piso; luego se apilan pirámide.
const BASE_RING_N = 18;
const RING_R = 2.72;
const RINGS: Ring[] = [
  { r: RING_R, n: BASE_RING_N, s: 0.68, lift: 0, phase: 0.0 },
  { r: RING_R, n: BASE_RING_N, s: 0.54, lift: 0.67, phase: 0.0 },
  { r: RING_R, n: 9, s: 0.46, lift: 1.1, phase: 0.0, step: 2 },
  { r: RING_R, n: 9, s: 0.38, lift: 1.47, phase: 0.0, step: 2 },
];

export const MAX_VISIBLE_GIFTS = RINGS.reduce((acc, r) => acc + r.n, 0);

interface Slot {
  x: number;
  y: number;
  z: number;
  base: number;
  rotY: number;
}

function giftSlot(index: number, id: string): Slot | null {
  let acc = 0;
  for (const ring of RINGS) {
    if (index < acc + ring.n) {
      const idx = index - acc;
      const j = idx * (ring.step ?? 1);
      // La posición depende solo del lugar (no del regalo) para que las capas
      // de arriba queden justo encima de las de abajo y nada se recorra.
      const slotRng = mulberry32(hashStr('gift-slot|' + j));
      const jitterA = (slotRng() - 0.5) * 0.055;
      const jitterR = (slotRng() - 0.5) * 0.04;
      const a = ring.phase + (j / BASE_RING_N) * Math.PI * 2 + jitterA;
      const r = ring.r + jitterR;
      const rng = mulberry32(hashStr(id || 'gift'));
      return {
        x: Math.cos(a) * r,
        y: ring.lift,
        z: Math.sin(a) * r,
        base: ring.s,
        rotY: rng() * Math.PI * 2,
      };
    }
    acc += ring.n;
  }
  return null;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = Math.min(1, Math.max(0, t));
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function mixHex(a: string, b: string, t: number): string {
  const c = new THREE.Color(a);
  c.lerp(new THREE.Color(b), t);
  return `#${c.getHexString()}`;
}

const PATTERNS: WrapPattern[] = ['dots', 'stripes', 'diamonds'];

interface GiftStyle {
  wrap: string;
  lid: string;
  ribbon: string;
  metal: number;
  rough: number;
  pattern: WrapPattern;
}

/* --------------------------- piezas especiales --------------------------- */

function BombSpark({ u, position }: { u: number; position: [number, number, number] }) {
  const spark = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!spark.current) return;
    spark.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 17) * 0.22);
  });
  return (
    <group ref={spark} position={position}>
      <mesh>
        <octahedronGeometry args={[u * 0.075, 0]} />
        <meshBasicMaterial color="#fff6b8" toneMapped={false} />
      </mesh>
      <GlowSprite color="#ff9d2e" scale={u * 0.95} opacity={0.95} />
      <GlowSprite color="#ffe066" scale={u * 0.46} opacity={0.95} />
    </group>
  );
}

function Note({
  x,
  y,
  z,
  scale,
  color,
  rotY = 0,
}: {
  x: number;
  y: number;
  z: number;
  scale: number;
  color: string;
  rotY?: number;
}) {
  return (
    <group position={[x, y, z]} rotation={[0, rotY, 0]} scale={scale}>
      <mesh position={[0, -0.3, 0]}>
        <sphereGeometry args={[0.3, 14, 10]} />
        <meshStandardMaterial
          color={color}
          roughness={0.22}
          metalness={0.25}
          emissive={color}
          emissiveIntensity={0.6}
        />
      </mesh>
      <mesh position={[0.25, 0.16, 0]}>
        <boxGeometry args={[0.09, 1.0, 0.09]} />
        <meshStandardMaterial
          color={color}
          roughness={0.22}
          metalness={0.25}
          emissive={color}
          emissiveIntensity={0.55}
        />
      </mesh>
      <mesh position={[0.47, 0.58, 0]} rotation={[0, 0, -0.45]}>
        <boxGeometry args={[0.5, 0.15, 0.09]} />
        <meshStandardMaterial
          color={color}
          roughness={0.22}
          metalness={0.25}
          emissive={color}
          emissiveIntensity={0.55}
        />
      </mesh>
    </group>
  );
}

function MusicNotes({ u, y }: { u: number; y: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    g.position.y = y + u * 0.92 + Math.sin(t * 2.3 + u * 9) * u * 0.075;
    g.rotation.y = Math.sin(t * 1.25 + u * 5) * 0.32;
  });
  return (
    <group ref={ref} position={[0, y + u * 0.92, 0]}>
      <GlowSprite color="#c084fc" scale={u * 1.9} opacity={0.32} position={[0, 0.05, 0]} />
      <Note x={-u * 0.26} y={0.04} z={u * 0.08} scale={u * 1.08} color="#a78bfa" rotY={0.35} />
      <Note x={u * 0.3} y={0.2} z={-u * 0.06} scale={u * 0.86} color="#f472b6" rotY={-0.35} />
    </group>
  );
}

function GoldenSparkles({ u, y }: { u: number; y: number }) {
  const ref = useRef<THREE.Group>(null);
  const geo = useMemo(() => getStarGeometry(), []);
  useFrame((state) => {
    if (ref.current) ref.current.rotation.y = state.clock.elapsedTime * 0.85 + u * 6;
  });
  const items: [number, number, number, number][] = [
    [0.3, 0.44, 0.27, 0.17],
    [2.4, 0.48, 0.06, 0.12],
    [4.5, 0.42, 0.4, 0.14],
  ];
  return (
    <group ref={ref} position={[0, y, 0]}>
      {items.map(([a, rad, yy, sc], i) => (
        <group key={i} position={[Math.cos(a) * rad * u, yy * u, Math.sin(a) * rad * u]}>
          <mesh geometry={geo} scale={u * sc}>
            <meshBasicMaterial color="#fff3a8" toneMapped={false} />
          </mesh>
          <GlowSprite color="#ffd84d" scale={u * 0.52} opacity={0.85} />
        </group>
      ))}
    </group>
  );
}

const COAL_LUMPS: [number, number, number, number][] = [
  [-0.26, 0.1, 0.08, 0.19],
  [0.2, 0.11, -0.06, 0.21],
  [0.03, 0.27, 0.04, 0.17],
  [0.33, 0.05, 0.2, 0.13],
  [-0.1, 0.09, -0.22, 0.15],
  [-0.34, 0.04, -0.14, 0.12],
  [0.15, 0.07, 0.24, 0.12],
];
const COAL_COLORS = ['#15151a', '#26262e', '#34343e', '#1d1d24'];

function CarbonPile({ u, y }: { u: number; y: number }) {
  return (
    <group position={[0, y, 0]}>
      {COAL_LUMPS.map(([x, yy, z, r], i) => (
        <mesh
          key={i}
          position={[x * u, yy * u, z * u]}
          rotation={[i * 0.7, i * 1.3, i * 0.5]}
          castShadow
        >
          <dodecahedronGeometry args={[r * u, 0]} />
          <meshStandardMaterial
            color={COAL_COLORS[i % COAL_COLORS.length]}
            roughness={0.72}
            metalness={0.12}
            flatShading
          />
        </mesh>
      ))}
      {/* brasitas encendidas para que se note desde lejos */}
      <GlowSprite color="#ff7a1a" scale={u * 0.9} opacity={0.55} position={[0.02 * u, 0.25 * u, 0.1 * u]} />
      {(
        [
          [0.13, 0.29, 0.16, 0.05],
          [-0.15, 0.22, 0.17, 0.043],
          [0.3, 0.17, 0.14, 0.038],
          [-0.02, 0.12, 0.3, 0.034],
        ] as [number, number, number, number][]
      ).map(([x, yy, z, r], i) => (
        <mesh key={i} position={[x * u, yy * u, z * u]}>
          <sphereGeometry args={[r * u, 8, 6]} />
          <meshBasicMaterial color={i % 2 === 1 ? '#ffb057' : '#ff7b1c'} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function RibbonBow({
  u,
  y,
  color,
  gold = false,
}: {
  u: number;
  y: number;
  color: string;
  gold?: boolean;
}) {
  const metal = gold ? 0.62 : 0.26;
  return (
    <group position={[0, y, 0]}>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * u * 0.175, u * 0.125, 0]}
          rotation={[0.22, side * 0.42, side * 0.72]}
          scale={[1, 0.74, 1]}
          castShadow
        >
          <torusGeometry args={[u * 0.175, u * 0.06, 8, 20]} />
          <meshStandardMaterial
            color={color}
            roughness={0.28}
            metalness={metal}
            emissive={color}
            emissiveIntensity={0.1}
          />
        </mesh>
      ))}
      <mesh position={[0, u * 0.085, 0]} castShadow>
        <sphereGeometry args={[u * 0.09, 14, 12]} />
        <meshStandardMaterial
          color={color}
          roughness={0.26}
          metalness={metal}
          emissive={color}
          emissiveIntensity={0.1}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={`tail-${side}`}
          position={[side * u * 0.17, u * 0.03, u * 0.3]}
          rotation={[0.18, side * 0.32, side * -0.2]}
          castShadow
        >
          <boxGeometry args={[u * 0.14, u * 0.03, u * 0.3]} />
          <meshStandardMaterial color={color} roughness={0.3} metalness={metal} />
        </mesh>
      ))}
    </group>
  );
}

function BombGift({ u }: { u: number }) {
  const r = u * 0.54;
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, r, 0]}>
        <sphereGeometry args={[r, 28, 20]} />
        <meshPhysicalMaterial
          color="#d81e34"
          roughness={0.18}
          metalness={0.3}
          clearcoat={0.8}
          clearcoatRoughness={0.15}
          emissive="#5e0812"
          emissiveIntensity={0.4}
          envMapIntensity={0.9}
        />
      </mesh>
      {/* franja dorada */}
      <mesh position={[0, r, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r * 0.995, u * 0.032, 8, 30]} />
        <meshStandardMaterial
          color="#f3c44e"
          roughness={0.25}
          metalness={0.75}
          emissive="#7a5300"
          emissiveIntensity={0.25}
        />
      </mesh>
      {/* tapa */}
      <mesh position={[0, r * 2 + u * 0.045, 0]} castShadow>
        <cylinderGeometry args={[u * 0.17, u * 0.2, u * 0.13, 16]} />
        <meshStandardMaterial color="#2a2a32" roughness={0.4} metalness={0.55} />
      </mesh>
      {/* mecha */}
      <mesh position={[u * 0.08, r * 2 + u * 0.25, 0]} rotation={[0, 0, -0.55]} castShadow>
        <cylinderGeometry args={[u * 0.028, u * 0.034, u * 0.36, 8]} />
        <meshStandardMaterial color="#7c5a36" roughness={0.85} />
      </mesh>
      <BombSpark u={u} position={[u * 0.18, r * 2 + u * 0.42, 0]} />
      <GlowSprite color="#ff5a3c" scale={u * 1.4} opacity={0.18} position={[0, r, 0]} />
    </group>
  );
}

function FloatingHeart({ u, geometry }: { u: number; geometry: THREE.BufferGeometry }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    g.position.y = u * 1.42 + Math.sin(t * 2.2 + u * 10) * u * 0.055;
    g.rotation.y = Math.sin(t * 1.4 + u * 7) * 0.32;
  });
  return (
    <group ref={ref} position={[0, u * 1.42, 0]}>
      <GlowSprite color="#ff8fab" scale={u * 1.55} opacity={0.38} />
      <mesh geometry={geometry} scale={u * 0.5} castShadow>
        <meshPhysicalMaterial
          color="#ff5d7a"
          roughness={0.2}
          metalness={0.25}
          clearcoat={0.7}
          clearcoatRoughness={0.2}
          emissive="#ff2d55"
          emissiveIntensity={0.35}
        />
      </mesh>
    </group>
  );
}

function CartaGift({ u, seal }: { u: number; seal: string }) {
  const heartGeo = useMemo(() => getHeartGeometry(), []);
  return (
    <group>
      <group rotation={[-0.12, 0, 0]}>
        {/* sobre */}
        <mesh castShadow receiveShadow position={[0, u * 0.46, 0]}>
          <boxGeometry args={[u * 1.24, u * 0.9, u * 0.16]} />
          <meshPhysicalMaterial
            color="#fff6dc"
            roughness={0.62}
            metalness={0.02}
            clearcoat={0.35}
            clearcoatRoughness={0.4}
            emissive="#5c4a20"
            emissiveIntensity={0.06}
          />
        </mesh>
        {/* hoja asomando */}
        <mesh position={[u * 0.04, u * 0.97, -u * 0.02]} rotation={[0, 0, -0.12]} castShadow>
          <boxGeometry args={[u * 0.86, u * 0.48, u * 0.045]} />
          <meshStandardMaterial color="#fffdf6" roughness={0.8} />
        </mesh>
        {/* solapas en V por ambos lados */}
        {[-1, 1].map((side) => (
          <group key={side}>
            {[0.546, -0.546].map((ang, i) => (
              <mesh
                key={i}
                position={[u * 0.28 * (i === 0 ? 1 : -1), u * 0.68, side * u * 0.088]}
                rotation={[0, 0, ang]}
              >
                <boxGeometry args={[u * 0.7, u * 0.032, u * 0.02]} />
                <meshStandardMaterial color="#e7d3a4" roughness={0.7} />
              </mesh>
            ))}
          </group>
        ))}
        {/* sello */}
        <mesh position={[0, u * 0.54, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[u * 0.16, u * 0.16, u * 0.2, 22]} />
          <meshPhysicalMaterial
            color={seal}
            roughness={0.24}
            metalness={0.35}
            clearcoat={0.7}
            clearcoatRoughness={0.2}
            emissive={seal}
            emissiveIntensity={0.18}
          />
        </mesh>
        {/* corazoncito grabado en el sello */}
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            geometry={heartGeo}
            position={[0, u * 0.54, side * u * 0.108]}
            rotation={[0, side === -1 ? Math.PI : 0, 0]}
            scale={u * 0.185}
          >
            <meshStandardMaterial color="#fff4d6" roughness={0.35} metalness={0.3} />
          </mesh>
        ))}
      </group>
      <FloatingHeart u={u} geometry={heartGeo} />
    </group>
  );
}

/* ------------------------------- caja 3D -------------------------------- */

/** Caída de un regalo nuevo: segundos que tarda en tocar el suelo y en rebotar. */
const FALL_S = 0.62;
const BOUNCE_S = 0.46;
const FALL_HEIGHT = 6.6;
const FX_S = 0.62;

interface GiftBoxProps {
  gift: GiftRecord;
  slot: Slot;
  highlighted: boolean;
  /** Instante (performance.now()) en que cae; ausente = ya estaba puesto. */
  dropAt?: number;
  finish: OrnamentFinishId;
  onSelect: (g: GiftRecord) => void;
  onHover: (id: string | null) => void;
  /** Muestra el nombre del autor arriba del regalo (se apaga para la foto). */
  showName?: boolean;
}

/** Etiqueta con el nombre del autor dibujada en un sprite 3D (sin DOM aparte). */
function NameTag({ text, y, unit }: { text: string; y: number; unit: number }) {
  const sprite = useMemo(() => {
    const label = text.trim().slice(0, 24) || '🎁';
    const font = '700 46px Inter, system-ui, -apple-system, sans-serif';
    const probe = document.createElement('canvas').getContext('2d');
    let textW = 220;
    if (probe) {
      probe.font = font;
      textW = Math.ceil(probe.measureText(label).width);
    }
    const padX = 34;
    const w = Math.min(900, textW + padX * 2);
    const h = 110;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const r = h / 2 - 5;
      ctx.beginPath();
      ctx.moveTo(5 + r, 5);
      ctx.arcTo(w - 5, 5, w - 5, h - 5, r);
      ctx.arcTo(w - 5, h - 5, 5, h - 5, r);
      ctx.arcTo(5, h - 5, 5, 5, r);
      ctx.arcTo(5, 5, w - 5, 5, r);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,252,245,0.95)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(47,58,47,0.14)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.font = font;
      ctx.fillStyle = '#2f3a2f';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, w / 2, h / 2 + 2);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    const sh = unit * 0.42;
    sp.scale.set((w / h) * sh, sh, 1);
    return sp;
  }, [text, unit]);

  useEffect(
    () => () => {
      sprite.material.map?.dispose();
      sprite.material.dispose();
    },
    [sprite],
  );

  return <primitive object={sprite} position={[0, y, 0]} />;
}

function GiftBox({ gift, slot, highlighted, dropAt, finish, onSelect, onHover, showName = true }: GiftBoxProps) {
  const group = useRef<THREE.Group>(null);
  const born = useRef(performance.now());
  const landFx = useRef<THREE.Group>(null);
  const ringMesh = useRef<THREE.Mesh>(null);
  const ringMat = useRef<THREE.MeshBasicMaterial>(null);
  const flashSprite = useRef<THREE.Sprite>(null);
  const flashMat = useRef<THREE.SpriteMaterial>(null);
  const starGeo = useMemo(() => getStarGeometry(), []);
  const target = useMemo(() => new THREE.Vector3(slot.x, slot.y, slot.z), [slot.x, slot.y, slot.z]);
  const targetRot = useMemo(() => slot.rotY, [slot.rotY]);
  const hasDrop = typeof dropAt === 'number' && Number.isFinite(dropAt) && dropAt > 0;
  const u = slot.base;

  const style = useMemo<GiftStyle>(() => {
    const rnd = mulberry32(hashStr('pattern|' + gift.id));
    const pattern = PATTERNS[Math.floor(rnd() * PATTERNS.length)];
    switch (gift.gift_type) {
      case 'carbon':
        return {
          wrap: '#202027',
          lid: '#2c2c36',
          ribbon: '#7b8494',
          metal: 0.12,
          rough: 0.62,
          pattern,
        };
      case 'bomba':
        return {
          wrap: '#c9182b',
          lid: '#a3121f',
          ribbon: '#f3c44e',
          metal: 0.3,
          rough: 0.24,
          pattern,
        };
      case 'dorado':
        return {
          wrap: '#f2a007',
          lid: '#ffc22e',
          ribbon: '#fff4c9',
          metal: 0.88,
          rough: 0.15,
          pattern,
        };
      case 'carta':
        return {
          wrap: '#fff6dc',
          lid: '#f7e8c4',
          ribbon: ribbonHex(gift.ribbon_color),
          metal: 0.1,
          rough: 0.6,
          pattern,
        };
      default: {
        const wrap = wrapHex(gift.wrap_color);
        return {
          wrap,
          lid: mixHex(wrap, '#ffffff', 0.2),
          ribbon: ribbonHex(gift.ribbon_color),
          metal: 0.14,
          rough: 0.36,
          pattern,
        };
      }
    }
  }, [gift.gift_type, gift.id, gift.wrap_color, gift.ribbon_color]);

  const wrapTex = getWrapTexture(style.pattern);
  const fin = finishProps(finish);
  const isCarta = gift.gift_type === 'carta';
  const isBomba = gift.gift_type === 'bomba';
  const isCarbon = gift.gift_type === 'carbon';
  const isDorado = gift.gift_type === 'dorado';
  const isMusica = gift.gift_type === 'musica';
  const boxRough = isDorado ? Math.min(style.rough, fin.roughness * 0.5) : isCarbon ? 0.72 : Math.max(0.06, fin.roughness * 0.85);
  const boxMetal = isDorado ? Math.max(style.metal, fin.metalness + 0.35) : isCarbon ? 0.12 : Math.min(1, style.metal + fin.metalness * 0.35);
  const boxClear = isDorado ? 0.95 : isCarbon ? 0.12 : fin.clearcoat;
  const boxClearR = isDorado ? 0.08 : isCarbon ? 0.7 : fin.clearcoatRoughness;
  const boxEnv = isDorado ? 1.25 : fin.envMapIntensity;

  const H = u * (isCarbon ? 0.66 : 0.78);
  const bodyH = H * 0.78;
  const lidH = H * 0.26;
  const lidY = H * 0.87;
  const lidW = u * 1.09;

  const openY = isCarta
    ? u * 1.95
    : isBomba
      ? u * 1.78
      : isCarbon
        ? H + u * 0.66
        : H + u * 0.52;

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const now = performance.now();
    const t = state.clock.elapsedTime;
    const bob = highlighted ? Math.sin(t * 6) * 0.02 + 0.05 : 0;
    const hl = highlighted ? 1.09 : 1;
    const fx = landFx.current;

    if (hasDrop) {
      const dropT = (now - (dropAt as number)) / 1000;
      if (dropT < 0) {
        // Todavía no le toca caer (turno escalonado): espera escondido arriba.
        g.visible = false;
        if (fx) fx.visible = false;
        return;
      }
      g.visible = true;
      if (dropT < FALL_S) {
        // Caída con gravedad: acelera, gira y se estira un poquito por fuera
        // del anillo (siempre lejos de la copa del árbol).
        const p = dropT / FALL_S;
        const fall = p * p;
        const len = Math.hypot(target.x, target.z) || 1;
        const off = (0.42 + len * 0.08) * Math.pow(1 - p, 0.65);
        g.position.set(
          target.x + (target.x / len) * off,
          target.y + FALL_HEIGHT * (1 - fall),
          target.z + (target.z / len) * off,
        );
        g.rotation.set(
          Math.sin(p * Math.PI * 2) * 0.16 * (1 - p),
          targetRot - (1 - p) * 2.6,
          Math.cos(p * Math.PI * 2) * 0.13 * (1 - p),
        );
        const stretch = 1 + 0.09 * Math.sin(p * Math.PI);
        g.scale.set(hl / Math.sqrt(stretch), hl * stretch, hl / Math.sqrt(stretch));
        if (fx) fx.visible = false;
        return;
      }

      const since = dropT - FALL_S;
      // Rebote cortito y aplastado elástico al aterrizar.
      let yOff = 0;
      if (since < BOUNCE_S) {
        const b = since / BOUNCE_S;
        yOff = Math.abs(Math.sin(b * Math.PI * 2)) * 0.26 * Math.pow(1 - b, 1.5);
      }
      const squash = Math.exp(-since * 9.5) * Math.cos(since * 25);
      g.position.set(target.x, target.y + yOff + bob * Math.min(1, since / 0.4), target.z);
      g.rotation.set(0, targetRot, 0);
      g.scale.set((1 + 0.12 * squash) * hl, (1 - 0.22 * squash) * hl, (1 + 0.12 * squash) * hl);

      if (fx) {
        const f = since / FX_S;
        if (f < 1) {
          fx.visible = true;
          fx.position.y = 0.022 - yOff;
          // En los regalos apilados la ondita va en su nivel; el destello se ve igual.
          if (ringMesh.current) ringMesh.current.visible = target.y < 0.05;
          const ringScale = u * (0.8 + f * 2.1);
          if (ringMesh.current) ringMesh.current.scale.set(ringScale, ringScale, 1);
          if (ringMat.current) ringMat.current.opacity = (1 - f) * (1 - f) * 0.85;
          const fs = u * (1.0 + f * 2.0);
          if (flashSprite.current) flashSprite.current.scale.set(fs, fs, 1);
          if (flashMat.current) flashMat.current.opacity = (1 - f) * 0.75;
        } else {
          fx.visible = false;
        }
      }
      return;
    }

    // Regalos que ya estaban: aparecen con un popping suave y se acomodan.
    const d = Math.min(dt, 0.05);
    const appear = easeOutBack((now - born.current) / 620);
    const k = 1 - Math.exp(-9 * d);
    g.position.lerp(target, k);
    g.rotation.y += (targetRot - g.rotation.y) * k;
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, 0, 8, d);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, 0, 8, d);
    g.position.y += (target.y + bob - g.position.y) * k;
    g.scale.setScalar(Math.max(0.0001, appear * hl));
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(gift.id);
  };
  const handleOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(null);
  };
  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    onSelect(gift);
  };

  const ribbonMetal = isDorado ? 0.62 : 0.26;

  return (
    <group
      ref={group}
      position={[slot.x, slot.y, slot.z]}
      rotation={[0, slot.rotY, 0]}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      {isCarta ? (
        <CartaGift u={u} seal={style.ribbon} />
      ) : isBomba ? (
        <BombGift u={u} />
      ) : (
        <group>
          {/* cuerpo */}
          <mesh castShadow receiveShadow position={[0, bodyH / 2, 0]}>
            <boxGeometry args={[u, bodyH, u]} />
            <meshPhysicalMaterial
              color={style.wrap}
              map={isCarbon ? undefined : wrapTex}
              roughness={boxRough}
              metalness={boxMetal}
              clearcoat={boxClear}
              clearcoatRoughness={boxClearR}
              sheen={isCarbon ? 0 : 0.35}
              sheenColor="#ffffff"
              envMapIntensity={boxEnv}
              emissive={isDorado ? '#7a4500' : '#000000'}
              emissiveIntensity={isDorado ? 0.46 : 0}
            />
          </mesh>
          {/* tapa */}
          <mesh castShadow receiveShadow position={[0, lidY, 0]}>
            <boxGeometry args={[lidW, lidH, lidW]} />
            <meshPhysicalMaterial
              color={style.lid}
              map={isCarbon ? undefined : wrapTex}
              roughness={isDorado ? Math.min(0.14, boxRough) : boxRough}
              metalness={isDorado ? Math.max(0.86, boxMetal) : boxMetal}
              clearcoat={boxClear}
              clearcoatRoughness={boxClearR}
              sheen={isCarbon ? 0 : 0.4}
              sheenColor="#ffffff"
              envMapIntensity={boxEnv}
              emissive={isDorado ? '#8a5200' : '#000000'}
              emissiveIntensity={isDorado ? 0.52 : 0}
            />
          </mesh>

          {/* listón en cruz: cuerpo + tapa */}
          <mesh position={[0, bodyH / 2, 0]} castShadow>
            <boxGeometry args={[u * 0.21, bodyH + 0.01, u + 0.02]} />
            <meshStandardMaterial
              color={style.ribbon}
              roughness={0.3}
              metalness={ribbonMetal}
              emissive={style.ribbon}
              emissiveIntensity={0.08}
            />
          </mesh>
          <mesh position={[0, bodyH / 2, 0]} castShadow>
            <boxGeometry args={[u + 0.02, bodyH + 0.01, u * 0.21]} />
            <meshStandardMaterial
              color={style.ribbon}
              roughness={0.3}
              metalness={ribbonMetal}
              emissive={style.ribbon}
              emissiveIntensity={0.08}
            />
          </mesh>
          <mesh position={[0, lidY, 0]} castShadow>
            <boxGeometry args={[u * 0.21, lidH + 0.012, lidW + 0.02]} />
            <meshStandardMaterial color={style.ribbon} roughness={0.3} metalness={ribbonMetal} />
          </mesh>
          <mesh position={[0, lidY, 0]} castShadow>
            <boxGeometry args={[lidW + 0.02, lidH + 0.012, u * 0.21]} />
            <meshStandardMaterial color={style.ribbon} roughness={0.3} metalness={ribbonMetal} />
          </mesh>

          {isCarbon ? (
            <CarbonPile u={u} y={H} />
          ) : (
            <RibbonBow u={u} y={H} color={style.ribbon} gold={isDorado} />
          )}

          {isDorado && (
            <>
              <GlowSprite color="#ffe066" scale={u * 2.55} opacity={0.38} position={[0, H * 0.65, 0]} />
              <GoldenSparkles u={u} y={H} />
            </>
          )}
          {isMusica && <MusicNotes u={u} y={H} />}
        </group>
      )}

      {gift.opened_at && (
        <group position={[0, openY, 0]}>
          <GlowSprite color="#ffe066" scale={u * 1.15} opacity={0.85} />
          <mesh geometry={starGeo} scale={u * 0.62} rotation={[0, 0, 0.4]}>
            <meshStandardMaterial
              color="#ffe066"
              emissive="#ffd166"
              emissiveIntensity={0.9}
              metalness={0.5}
              roughness={0.2}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}

      {showName && <NameTag text={gift.author_name} y={openY + 0.24} unit={u} />}

      {highlighted && (
        <GlowSprite color="#7dd3fc" scale={u * 3.1} position={[0, u * 0.6, 0]} opacity={0.45} />
      )}

      {/* Ondita y destello al aterrizar (solo regalos que caen) */}
      {hasDrop && (
        <group ref={landFx} visible={false}>
          <mesh ref={ringMesh} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.72, 1, 40]} />
            <meshBasicMaterial
              ref={ringMat}
              color="#ffe6a8"
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          <sprite ref={flashSprite} position={[0, 0.38, 0]}>
            <spriteMaterial
              ref={flashMat}
              map={getGlowTexture()}
              color="#fff0c2"
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </sprite>
        </group>
      )}
    </group>
  );
}

/* ------------------------------- montón --------------------------------- */

interface GiftsPileProps {
  gifts: GiftRecord[];
  hoveredId: string | null;
  finish?: OrnamentFinishId;
  onGiftHover?: (id: string | null) => void;
  onGiftClick?: (g: GiftRecord) => void;
  /** Instantes de caída por id de regalo (solo los recién llegados). */
  dropAt?: Record<string, number>;
  /** Nombre del autor arriba de cada regalo (se apaga para la foto). */
  showNames?: boolean;
}

export function GiftsPile({ gifts, hoveredId, finish = 'ceramica', onGiftHover, onGiftClick, dropAt, showNames = true }: GiftsPileProps) {
  const shown = gifts.slice(0, MAX_VISIBLE_GIFTS);

  useEffect(() => {
    document.body.style.cursor = hoveredId ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredId]);

  return (
    <group>
      {shown.map((g, i) => {
        const slot = giftSlot(i, g.id);
        if (!slot) return null;
        return (
          <GiftBox
            key={g.id}
            gift={g}
            slot={slot}
            highlighted={hoveredId === g.id}
            dropAt={dropAt?.[g.id]}
            showName={showNames}
            finish={finish}
            onSelect={(gift) => onGiftClick?.(gift)}
            onHover={(id) => onGiftHover?.(id)}
          />
        );
      })}
    </group>
  );
}

