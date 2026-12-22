import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TreeConfig } from '../../lib/types';
import { PALETTES, type PaletteDef } from '../../lib/presets';
import type { ShapeDef } from './shapes';
import { GlowSprite } from './textures';
import { getHeartGeometry, getStarGeometry } from './geometry';

function StarMesh({ color, glow, neon = false }: { color: string; glow: string; neon?: boolean }) {
  const geo = useMemo(() => getStarGeometry(), []);
  const neonColor = '#ffe89a';
  const neonGlow = '#fff0a8';
  const c = neon ? neonColor : color;
  const g = neon ? neonGlow : glow;
  return (
    <group>
      <GlowSprite color={g} scale={neon ? 2.1 : 1.15} opacity={neon ? 0.5 : 0.16} />
      <mesh geometry={geo} scale={0.92} castShadow>
        <meshStandardMaterial
          color={c}
          metalness={neon ? 0.35 : 0.42}
          roughness={neon ? 0.18 : 0.34}
          emissive={neon ? '#ffd966' : '#6b4d05'}
          emissiveIntensity={neon ? 0.95 : 0.16}
          envMapIntensity={0.75}
          toneMapped={false}
        />
      </mesh>
      {neon && (
        <>
          <mesh geometry={geo} scale={0.98}>
            <meshBasicMaterial color="#fff6bf" transparent opacity={0.55} toneMapped={false} />
          </mesh>
          <mesh geometry={geo} scale={1.06}>
            <meshBasicMaterial
              color="#ffd84d"
              transparent
              opacity={0.22}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
              side={THREE.BackSide}
            />
          </mesh>
        </>
      )}
    </group>
  );
}

function CrownMesh({ accent }: { accent: string }) {
  const gold = '#f2c14e';
  return (
    <group position={[0, -0.14, 0]}>
      <GlowSprite color={gold} scale={1.9} opacity={0.45} />
      {/* aro de la corona */}
      <mesh castShadow>
        <cylinderGeometry args={[0.39, 0.32, 0.24, 22, 1, true]} />
        <meshStandardMaterial
          color={gold}
          metalness={0.72}
          roughness={0.22}
          emissive={gold}
          emissiveIntensity={0.22}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, -0.11, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.32, 0.035, 8, 26]} />
        <meshStandardMaterial color={gold} metalness={0.72} roughness={0.22} />
      </mesh>
      {/* 5 picos con punta brillante */}
      {Array.from({ length: 5 }).map((_, i) => {
        const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
        const x = Math.cos(a) * 0.3;
        const z = Math.sin(a) * 0.3;
        return (
          <group key={i} position={[x, 0.1, z]}>
            <mesh position={[0, 0.2, 0]} castShadow>
              <coneGeometry args={[0.115, 0.38, 8]} />
              <meshStandardMaterial
                color={gold}
                metalness={0.75}
                roughness={0.2}
                emissive={gold}
                emissiveIntensity={0.28}
              />
            </mesh>
            <mesh position={[0, 0.42, 0]}>
              <sphereGeometry args={[0.055, 10, 8]} />
              <meshStandardMaterial
                color={accent}
                metalness={0.4}
                roughness={0.18}
                emissive={accent}
                emissiveIntensity={0.55}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function HeartMesh({ glow }: { glow: string }) {
  const geo = useMemo(() => getHeartGeometry(), []);
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.scale.setScalar(0.84 + Math.sin(state.clock.elapsedTime * 2.4) * 0.045);
  });
  return (
    <group>
      <GlowSprite color={glow} scale={1.9} opacity={0.5} />
      <mesh ref={ref} geometry={geo} scale={0.84} castShadow>
        <meshStandardMaterial
          color="#ef7c8e"
          roughness={0.2}
          metalness={0.35}
          emissive="#ef7c8e"
          emissiveIntensity={0.35}
        />
      </mesh>
      <mesh geometry={geo} scale={0.85}>
        <meshBasicMaterial
          color={glow}
          transparent
          opacity={0.16}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function BallMesh({ color }: { color: string }) {
  return (
    <group>
      <GlowSprite color={color} scale={2.0} opacity={0.55} />
      <mesh castShadow>
        <sphereGeometry args={[0.34, 24, 18]} />
        <meshStandardMaterial
          color={color}
          roughness={0.14}
          metalness={0.35}
          emissive={color}
          emissiveIntensity={0.35}
        />
      </mesh>
      <mesh position={[0, 0.37, 0]}>
        <cylinderGeometry args={[0.07, 0.09, 0.1, 10]} />
        <meshStandardMaterial color="#d9b46a" metalness={0.65} roughness={0.3} />
      </mesh>
    </group>
  );
}

function SpikeMesh({ color }: { color: string }) {
  return (
    <group>
      <GlowSprite color={color} scale={1.7} opacity={0.5} />
      <mesh position={[0, -0.04, 0]} castShadow>
        <coneGeometry args={[0.2, 0.8, 12]} />
        <meshStandardMaterial
          color={color}
          roughness={0.2}
          metalness={0.55}
          emissive={color}
          emissiveIntensity={0.42}
        />
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <sphereGeometry args={[0.075, 12, 10]} />
        <meshStandardMaterial
          color="#ffffff"
          roughness={0.15}
          metalness={0.2}
          emissive={color}
          emissiveIntensity={0.6}
        />
      </mesh>
    </group>
  );
}

function MoonMesh({ glow }: { glow: string }) {
  return (
    <group>
      <GlowSprite color={glow} scale={1.8} opacity={0.4} />
      <mesh castShadow rotation={[0, 0, -0.35]}>
        <torusGeometry args={[0.34, 0.14, 18, 40, Math.PI * 1.55]} />
        <meshStandardMaterial color="#f6d77a" roughness={0.28} metalness={0.35} emissive="#f6d77a" emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0.02, 0.02, 0]}>
        <sphereGeometry args={[0.1, 12, 10]} />
        <meshStandardMaterial color="#fff3bf" roughness={0.25} metalness={0.2} emissive="#ffe38a" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

function SnowTopper({ glow }: { glow: string }) {
  return (
    <group>
      <GlowSprite color={glow} scale={1.8} opacity={0.35} />
      {[0, Math.PI / 3, -Math.PI / 3].map((rot) => (
        <mesh key={rot} rotation={[0, 0, rot]} castShadow>
          <boxGeometry args={[0.86, 0.09, 0.09]} />
          <meshStandardMaterial color="#eaf6ff" roughness={0.18} metalness={0.25} emissive="#dff3ff" emissiveIntensity={0.35} />
        </mesh>
      ))}
      {[0, Math.PI / 3, -Math.PI / 3].map((rot) => (
        <group key={`tip-${rot}`} rotation={[0, 0, rot]}>
          {[1, -1].map((s) => (
            <mesh key={s} position={[s * 0.38, 0, 0]} rotation={[0, 0, s * 0.55]} castShadow>
              <boxGeometry args={[0.2, 0.065, 0.065]} />
              <meshStandardMaterial color="#eaf6ff" roughness={0.18} metalness={0.25} emissive="#dff3ff" emissiveIntensity={0.3} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh castShadow>
        <octahedronGeometry args={[0.13, 0]} />
        <meshStandardMaterial color="#ffffff" roughness={0.15} metalness={0.3} emissive="#dff3ff" emissiveIntensity={0.45} />
      </mesh>
    </group>
  );
}

function BowTopper({ glow }: { glow: string }) {
  return (
    <group>
      <GlowSprite color={glow} scale={1.9} opacity={0.35} />
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.23, 0.08, 0]} rotation={[0.2, side * 0.35, side * 0.8]} scale={[1, 0.75, 1]} castShadow>
          <torusGeometry args={[0.22, 0.085, 10, 22]} />
          <meshPhysicalMaterial color="#f06aa8" roughness={0.28} metalness={0.15} clearcoat={0.7} clearcoatRoughness={0.2} emissive="#f06aa8" emissiveIntensity={0.18} />
        </mesh>
      ))}
      <mesh position={[0, 0.04, 0]} castShadow>
        <sphereGeometry args={[0.11, 14, 12]} />
        <meshPhysicalMaterial color="#ff8fc0" roughness={0.26} metalness={0.15} clearcoat={0.7} clearcoatRoughness={0.2} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={`t-${side}`} position={[side * 0.18, -0.22, 0.05]} rotation={[0.1, side * 0.2, side * -0.35]} castShadow>
          <boxGeometry args={[0.18, 0.46, 0.06]} />
          <meshPhysicalMaterial color="#f06aa8" roughness={0.3} metalness={0.12} clearcoat={0.5} />
        </mesh>
      ))}
    </group>
  );
}

interface TopperProps {
  config: TreeConfig;
  def: ShapeDef;
  palette?: PaletteDef;
  /** Para la foto: quieto y de frente. */
  still?: boolean;
}

export function Topper({ config, def, palette, still = false }: TopperProps) {
  const pal = palette ?? PALETTES[config.palette];
  const group = useRef<THREE.Group>(null);
  const y = useMemo(() => def.top + 0.3, [def.top]);

  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    if (still) {
      g.rotation.set(0, 0, 0);
      g.position.y = y;
      return;
    }
    const t = state.clock.elapsedTime;
    // Balanceo muy leve: el copete se ve casi siempre de frente, como en Abeto.
    g.rotation.y = Math.sin(t * 1.0) * 0.2;
    g.rotation.z = Math.sin(t * 1.4) * 0.035;
    g.rotation.x = -0.03;
    g.position.y = y + Math.sin(t * 1.7) * 0.04;
  });

  if (config.topper === 'ninguno') return null;

  return (
    <group ref={group} position={[0, y, 0]}>
      {config.topper === 'estrella' && <StarMesh color="#c9a12c" glow="#f0d27a" />}
      {config.topper === 'estrella_neon' && <StarMesh color={pal.glow} glow={pal.glow} neon />}
      {config.topper === 'corona' && <CrownMesh accent={pal.glow} />}
      {config.topper === 'corazon' && <HeartMesh glow={pal.glow} />}
      {config.topper === 'luna' && <MoonMesh glow={pal.glow} />}
      {config.topper === 'copo' && <SnowTopper glow={pal.glow} />}
      {config.topper === 'lazo' && <BowTopper glow={pal.glow} />}
      {config.topper === 'bola' && <BallMesh color={pal.glow} />}
      {config.topper === 'punta' && <SpikeMesh color={pal.glow} />}
    </group>
  );
}
