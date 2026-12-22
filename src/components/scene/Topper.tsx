import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TreeConfig } from '../../lib/types';
import { PALETTES, type PaletteDef } from '../../lib/presets';
import type { ShapeDef } from './shapes';
import { GlowSprite } from './textures';
import { getHeartGeometry, getStarGeometry } from './geometry';

function StarMesh({ color, glow }: { color: string; glow: string }) {
  const geo = useMemo(() => getStarGeometry(), []);
  return (
    <group>
      <GlowSprite color={glow} scale={2.0} opacity={0.7} />
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial
          color={color}
          metalness={0.65}
          roughness={0.22}
          emissive={color}
          emissiveIntensity={0.8}
          toneMapped={false}
        />
      </mesh>
      <mesh geometry={geo} scale={1.05}>
        <meshBasicMaterial
          color={glow}
          transparent
          opacity={0.3}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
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

interface TopperProps {
  config: TreeConfig;
  def: ShapeDef;
  palette?: PaletteDef;
}

export function Topper({ config, def, palette }: TopperProps) {
  const pal = palette ?? PALETTES[config.palette];
  const group = useRef<THREE.Group>(null);
  const y = useMemo(() => def.top + 0.3, [def.top]);

  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    // Balanceo suave en vez de giro completo: el copete nunca se ve de canto.
    g.rotation.y = Math.sin(t * 1.1) * 0.55;
    g.rotation.z = Math.sin(t * 1.4) * 0.06;
    g.position.y = y + Math.sin(t * 1.7) * 0.045;
  });

  if (config.topper === 'ninguno') return null;

  return (
    <group ref={group} position={[0, y, 0]}>
      {config.topper === 'estrella' && <StarMesh color="#ffd23f" glow="#ffe066" />}
      {config.topper === 'estrella_neon' && <StarMesh color={pal.glow} glow={pal.glow} />}
      {config.topper === 'corona' && <CrownMesh accent={pal.glow} />}
      {config.topper === 'corazon' && <HeartMesh glow={pal.glow} />}
      {config.topper === 'bola' && <BallMesh color={pal.glow} />}
      {config.topper === 'punta' && <SpikeMesh color={pal.glow} />}
    </group>
  );
}
