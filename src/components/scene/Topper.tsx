import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TreeConfig } from '../../lib/types';
import { PALETTES, TOPPER_EMOJI, type PaletteDef } from '../../lib/presets';
import type { ShapeDef } from './shapes';
import { EmojiSprite, GlowSprite } from './textures';

function makeStarGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const outer = 0.44;
  const inner = 0.2;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 1,
  });
  geo.center();
  return geo;
}

let starGeo: THREE.ExtrudeGeometry | null = null;

function StarMesh({ color, glow }: { color: string; glow: string }) {
  if (!starGeo) starGeo = makeStarGeometry();
  return (
    <group>
      <GlowSprite color={glow} scale={2.0} opacity={0.7} />
      <mesh geometry={starGeo} castShadow>
        <meshStandardMaterial
          color={color}
          metalness={0.65}
          roughness={0.22}
          emissive={color}
          emissiveIntensity={0.8}
          toneMapped={false}
        />
      </mesh>
      <mesh geometry={starGeo} scale={1.05}>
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
    // Balanceo suave en vez de giro completo: la estrella nunca se ve de canto.
    g.rotation.y = Math.sin(t * 1.1) * 0.55;
    g.rotation.z = Math.sin(t * 1.4) * 0.06;
    g.position.y = y + Math.sin(t * 1.7) * 0.045;
  });

  if (config.topper === 'ninguno') return null;
  const emoji = TOPPER_EMOJI[config.topper];

  return (
    <group ref={group} position={[0, y, 0]}>
      {config.topper === 'estrella' && <StarMesh color="#ffd23f" glow="#ffe066" />}
      {config.topper === 'estrella_neon' && <StarMesh color={pal.glow} glow={pal.glow} />}
      {emoji && (
        <>
          <GlowSprite color={pal.glow} scale={1.15} opacity={0.55} />
          <EmojiSprite emoji={emoji} scale={0.8} />
        </>
      )}
    </group>
  );
}
