import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { GiftRecord } from '../../lib/types';
import { ribbonHex, wrapHex } from '../../lib/presets';
import { hashStr, mulberry32 } from '../../lib/random';
import { GlowSprite } from './textures';
import { getStarGeometry } from './geometry';

interface Ring {
  r: number;
  n: number;
  s: number;
  lift: number;
  phase: number;
}

// Anillos de regalos alrededor del tronco (los primeros 30 en el piso,
// los siguientes encimados / alrededor). Total = 54 regalos visibles.
const RINGS: Ring[] = [
  { r: 1.22, n: 7, s: 0.44, lift: 0, phase: 0.0 },
  { r: 1.78, n: 10, s: 0.48, lift: 0, phase: 0.3 },
  { r: 2.36, n: 13, s: 0.52, lift: 0, phase: 0.15 },
  { r: 1.5, n: 6, s: 0.38, lift: 0.44, phase: 0.5 },
  { r: 2.08, n: 8, s: 0.4, lift: 0.5, phase: 0.2 },
  { r: 2.92, n: 10, s: 0.46, lift: 0, phase: 0.4 },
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
      const rng = mulberry32(hashStr(id || 'gift'));
      const jitterA = (rng() - 0.5) * ((Math.PI * 2) / ring.n) * 0.35;
      const a = ring.phase + (idx / ring.n) * Math.PI * 2 + jitterA;
      const r = ring.r + (rng() - 0.5) * 0.08;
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

/* --------------------------- piezas especiales --------------------------- */

function BombFuse({ u, y }: { u: number; y: number }) {
  const spark = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!spark.current) return;
    const t = state.clock.elapsedTime;
    spark.current.scale.setScalar(1 + Math.sin(t * 19) * 0.2);
  });
  return (
    <group>
      <mesh position={[u * 0.14, y + 0.085, 0]} rotation={[0, 0, -0.5]} castShadow>
        <cylinderGeometry args={[0.022, 0.03, 0.19, 8]} />
        <meshStandardMaterial color="#4b3a2a" roughness={0.9} />
      </mesh>
      <group ref={spark} position={[u * 0.23, y + 0.17, 0]}>
        <mesh>
          <sphereGeometry args={[0.036, 8, 8]} />
          <meshBasicMaterial color="#fff3b0" toneMapped={false} />
        </mesh>
        <GlowSprite color="#ff9d2e" scale={0.46} opacity={0.95} />
        <GlowSprite color="#ffd166" scale={0.24} opacity={0.95} />
      </group>
    </group>
  );
}

function Note({ x, y, scale, color }: { x: number; y: number; scale: number; color: string }) {
  return (
    <group position={[x, y, 0]} scale={scale}>
      <mesh position={[0, -0.3, 0]} castShadow>
        <sphereGeometry args={[0.3, 12, 10]} />
        <meshStandardMaterial
          color={color}
          roughness={0.3}
          metalness={0.2}
          emissive={color}
          emissiveIntensity={0.35}
        />
      </mesh>
      <mesh position={[0.25, 0.16, 0]} castShadow>
        <boxGeometry args={[0.09, 1.0, 0.09]} />
        <meshStandardMaterial
          color={color}
          roughness={0.3}
          metalness={0.2}
          emissive={color}
          emissiveIntensity={0.3}
        />
      </mesh>
      <mesh position={[0.45, 0.57, 0]} rotation={[0, 0, -0.45]} castShadow>
        <boxGeometry args={[0.44, 0.13, 0.09]} />
        <meshStandardMaterial
          color={color}
          roughness={0.3}
          metalness={0.2}
          emissive={color}
          emissiveIntensity={0.3}
        />
      </mesh>
    </group>
  );
}

function MusicNotes({ u, y }: { u: number; y: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.position.y = y + 0.24 + Math.sin(t * 2.2) * 0.055;
  });
  return (
    <group ref={ref} position={[0, y + 0.24, 0]}>
      <Note x={-u * 0.22} y={0.02} scale={u * 0.95} color="#8b5cf6" />
      <Note x={u * 0.32} y={0.16} scale={u * 0.78} color="#c084fc" />
    </group>
  );
}

/* ------------------------------- caja 3D -------------------------------- */

interface GiftBoxProps {
  gift: GiftRecord;
  slot: Slot;
  highlighted: boolean;
  onSelect: (g: GiftRecord) => void;
  onHover: (id: string | null) => void;
}

function GiftBox({ gift, slot, highlighted, onSelect, onHover }: GiftBoxProps) {
  const group = useRef<THREE.Group>(null);
  const born = useRef(performance.now());
  const starGeo = useMemo(() => getStarGeometry(), []);
  const target = useMemo(() => new THREE.Vector3(slot.x, slot.y, slot.z), [slot.x, slot.y, slot.z]);
  const targetRot = useMemo(() => slot.rotY, [slot.rotY]);
  const u = slot.base;
  const h = u * 0.78;

  const style = useMemo(() => {
    switch (gift.gift_type) {
      case 'carbon':
        return { wrap: '#1b1b22', ribbon: '#9ca3af', metal: 0.15, rough: 0.55, bow: false, gold: false };
      case 'bomba':
        return { wrap: '#d90429', ribbon: '#1f2937', metal: 0.12, rough: 0.4, bow: false, gold: false };
      case 'dorado':
        return { wrap: '#f5b301', ribbon: '#ffffff', metal: 0.85, rough: 0.18, bow: true, gold: true };
      case 'carta':
        return { wrap: '#fef3c7', ribbon: ribbonHex(gift.ribbon_color), metal: 0, rough: 0.85, bow: false, gold: false };
      default:
        return {
          wrap: wrapHex(gift.wrap_color),
          ribbon: ribbonHex(gift.ribbon_color),
          metal: 0.18,
          rough: 0.42,
          bow: true,
          gold: false,
        };
    }
  }, [gift.gift_type, gift.wrap_color, gift.ribbon_color]);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const d = Math.min(dt, 0.05);
    const now = performance.now();
    const appear = easeOutBack((now - born.current) / 620);
    const k = 1 - Math.exp(-9 * d);
    g.position.lerp(target, k);
    g.rotation.y += (targetRot - g.rotation.y) * k;
    const bob = highlighted ? Math.sin(state.clock.elapsedTime * 6) * 0.02 + 0.05 : 0;
    g.position.y += (target.y + bob - g.position.y) * k;
    const s = appear * (highlighted ? 1.09 : 1);
    g.scale.setScalar(s);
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

  const isCarta = gift.gift_type === 'carta';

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
        <group>
          <mesh castShadow receiveShadow position={[0, 0.042, 0]}>
            <boxGeometry args={[u * 1.28, 0.085, u * 0.88]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.09, u * 0.17]} rotation={[-0.22, 0, 0]}>
            <boxGeometry args={[u * 1.16, 0.014, u * 0.42]} />
            <meshStandardMaterial color="#fde68a" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.105, 0]} castShadow>
            <cylinderGeometry args={[u * 0.14, u * 0.14, 0.03, 20]} />
            <meshStandardMaterial
              color={style.ribbon}
              roughness={0.35}
              metalness={0.2}
              emissive={style.ribbon}
              emissiveIntensity={0.2}
            />
          </mesh>
        </group>
      ) : (
        <group>
          <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
            <boxGeometry args={[u, h, u]} />
            <meshStandardMaterial
              color={style.wrap}
              roughness={style.rough}
              metalness={style.metal}
              emissive={style.gold ? '#7a4f00' : '#000000'}
              emissiveIntensity={style.gold ? 0.4 : 0}
            />
          </mesh>
          <mesh position={[0, h / 2, 0]} castShadow>
            <boxGeometry args={[u * 0.18, h + 0.014, u + 0.014]} />
            <meshStandardMaterial
              color={style.ribbon}
              roughness={0.35}
              metalness={style.gold ? 0.7 : 0.25}
            />
          </mesh>
          <mesh position={[0, h / 2, 0]} castShadow>
            <boxGeometry args={[u + 0.014, h + 0.014, u * 0.18]} />
            <meshStandardMaterial
              color={style.ribbon}
              roughness={0.35}
              metalness={style.gold ? 0.7 : 0.25}
            />
          </mesh>

          {style.bow && (
            <group position={[0, h + 0.035, 0]}>
              {[-1, 1].map((side) => (
                <mesh
                  key={side}
                  position={[side * u * 0.2, 0.01, 0]}
                  rotation={[Math.PI / 2, 0, side * 0.55]}
                  scale={[1, 0.62, 0.55]}
                  castShadow
                >
                  <torusGeometry args={[u * 0.17, u * 0.06, 8, 18]} />
                  <meshStandardMaterial
                    color={style.ribbon}
                    roughness={0.3}
                    metalness={style.gold ? 0.7 : 0.3}
                  />
                </mesh>
              ))}
              <mesh castShadow>
                <sphereGeometry args={[u * 0.1, 12, 10]} />
                <meshStandardMaterial
                  color={style.ribbon}
                  roughness={0.3}
                  metalness={style.gold ? 0.7 : 0.3}
                />
              </mesh>
            </group>
          )}

          {gift.gift_type === 'carbon' && (
            <group>
              {(
                [
                  [-0.15, 0.02, 0.03, 0.1],
                  [0.11, 0.03, -0.09, 0.115],
                  [0.0, 0.12, 0.05, 0.09],
                ] as const
              ).map(([x, y, z, r], i) => (
                <mesh
                  key={i}
                  position={[x * u * 2, h + 0.06 + y * u * 2, z * u * 2]}
                  rotation={[i * 0.7, i * 1.3, i * 0.5]}
                  castShadow
                >
                  <dodecahedronGeometry args={[r * u * 2, 0]} />
                  <meshStandardMaterial
                    color={i === 1 ? '#3a3a44' : '#141418'}
                    roughness={0.65}
                    metalness={0.1}
                    flatShading
                  />
                </mesh>
              ))}
            </group>
          )}

          {gift.gift_type === 'bomba' && <BombFuse u={u} y={h} />}
          {gift.gift_type === 'musica' && <MusicNotes u={u} y={h} />}
          {gift.gift_type === 'dorado' && (
            <GlowSprite color="#ffe066" scale={u * 2.1} position={[0, h * 0.7, 0]} opacity={0.4} />
          )}
        </group>
      )}

      {gift.opened_at && (
        <group position={[0, u * 0.85 + 0.46, 0]}>
          <GlowSprite color="#ffe066" scale={0.62} opacity={0.85} />
          <mesh geometry={starGeo} scale={0.3} rotation={[0, 0, 0.4]}>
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

      {highlighted && (
        <GlowSprite color="#7dd3fc" scale={u * 3} position={[0, u * 0.6, 0]} opacity={0.45} />
      )}
    </group>
  );
}

/* ------------------------------- montón --------------------------------- */

interface GiftsPileProps {
  gifts: GiftRecord[];
  hoveredId: string | null;
  onGiftHover?: (id: string | null) => void;
  onGiftClick?: (g: GiftRecord) => void;
}

export function GiftsPile({ gifts, hoveredId, onGiftHover, onGiftClick }: GiftsPileProps) {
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
            onSelect={(gift) => onGiftClick?.(gift)}
            onHover={(id) => onGiftHover?.(id)}
          />
        );
      })}
    </group>
  );
}
