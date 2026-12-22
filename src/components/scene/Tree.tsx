import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Instance, Instances } from '@react-three/drei';
import * as THREE from 'three';
import type { CaosEffectId, TreeConfig } from '../../lib/types';
import { PALETTES } from '../../lib/presets';
import { getShapeDef, getTierGeometry, getTiers, PUFFS, PUFF_SY, VOXEL } from './shapes';
import { Ornaments, finishProps } from './Ornaments';
import { Lights } from './Lights';
import { Topper } from './Topper';
import { getFoliageTexture } from './textures';
import { hashStr, mulberry32 } from '../../lib/random';

interface TreeProps {
  config: TreeConfig;
  seed: string;
  effect: CaosEffectId | null;
  onTreeClick?: () => void;
  /** Pose fija para la foto: luces todas prendidas y copete de frente. */
  posterMode?: boolean;
}

/** Material del árbol: respeta el acabado elegido (mate/brillante/metalico/ceramica). */
function foliageMaterial(color: string, finish: import('../../lib/types').OrnamentFinishId) {
  const tex = getFoliageTexture();
  const f = finishProps(finish);
  return (
    <meshPhysicalMaterial
      color={color}
      map={tex}
      roughness={Math.max(0.08, f.roughness - 0.08)}
      metalness={f.metalness * 0.35}
      clearcoat={f.clearcoat}
      clearcoatRoughness={f.clearcoatRoughness}
      sheen={finish === 'mate' ? 0.05 : 0.25}
      sheenColor="#fff7ea"
      sheenRoughness={0.75}
      envMapIntensity={f.envMapIntensity}
    />
  );
}

export function Tree({ config, seed, effect, onTreeClick, posterMode = false }: TreeProps) {
  const group = useRef<THREE.Group>(null);
  const wiggleStart = useRef(0);
  const palette = PALETTES[config.palette];
  const def = useMemo(() => getShapeDef(config.shape), [config.shape]);
  const tiers = useMemo(() => getTiers(config.shape), [config.shape]);
  const scaleTarget = effect === 'gigante' ? 1.28 : effect === 'enano' ? 0.8 : 1;
  const foliageTex = getFoliageTexture();

  const trunkColor = useMemo(() => {
    const c = new THREE.Color(palette.trunk);
    c.multiplyScalar(0.78);
    return `#${c.getHexString()}`;
  }, [palette.trunk]);

  const voxel = useMemo(() => {
    if (config.shape !== 'voxel') return [];
    const rng = mulberry32(hashStr('voxel-tree'));
    const items: { pos: [number, number, number]; color: string; s: number }[] = [];
    const { layers, baseY, step, size, radius } = VOXEL;
    for (let l = 0; l < layers; l++) {
      const R = radius(l);
      const max = Math.ceil(R / size) + 1;
      const cy = baseY + l * step;
      for (let i = -max; i <= max; i++) {
        for (let k = -max; k <= max; k++) {
          const x = i * size;
          const z = k * size;
          const d = Math.hypot(x, z);
          if (d > R - 0.08) continue;
          if (l > 0 && l < layers - 1 && d > R - size * 1.15 && rng() < 0.3) continue;
          const ci = Math.abs(i * 3 + k * 5 + l + Math.floor(rng() * 2)) % palette.foliage.length;
          items.push({
            pos: [
              x + (rng() - 0.5) * 0.03,
              cy + (rng() - 0.5) * 0.025,
              z + (rng() - 0.5) * 0.03,
            ],
            color: palette.foliage[ci],
            s: size * (0.955 + rng() * 0.05),
          });
        }
      }
    }
    return items;
  }, [config.shape, palette]);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const d = Math.min(dt, 0.05);
    const cur = g.scale.x || 1;
    const next = THREE.MathUtils.damp(cur, scaleTarget, 4.5, d);
    g.scale.setScalar(next);

    if (wiggleStart.current > 0) {
      const t = performance.now() / 1000 - wiggleStart.current;
      if (t > 0.9) {
        wiggleStart.current = 0;
        g.rotation.z = 0;
      } else {
        const decay = 1 - t / 0.9;
        g.rotation.z = Math.sin(t * 28) * 0.05 * decay;
      }
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    wiggleStart.current = performance.now() / 1000;
    onTreeClick?.();
  };

  const radial = config.shape === 'esbelto' ? 40 : 52;

  return (
    <group ref={group}>
      {/* Tronco con base ensanchada */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow onClick={handleClick}>
        <cylinderGeometry args={[0.16, 0.25, 0.95, 20]} />
        <meshStandardMaterial color={trunkColor} roughness={0.88} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0.07, 0]} castShadow receiveShadow onClick={handleClick}>
        <cylinderGeometry args={[0.25, 0.36, 0.15, 20]} />
        <meshStandardMaterial color={trunkColor} roughness={0.9} metalness={0.02} />
      </mesh>

      {/* Capas tipo campana redondeada (clásico, esbelto, neón, minimal) */}
      {tiers.map((t, i) => {
        const color = palette.foliage[i % palette.foliage.length];
        const geo = getTierGeometry(t.r, t.h, radial);
        if (config.shape === 'neon') {
          return (
            <group key={i} position={[0, t.bottom, 0]} rotation={[0, i * 0.7, 0]}>
              <mesh geometry={geo} castShadow={false} onClick={handleClick}>
                <meshStandardMaterial
                  color="#0b0722"
                  roughness={0.28}
                  metalness={0.55}
                  transparent
                  opacity={0.84}
                  envMapIntensity={0.8}
                />
              </mesh>
              <mesh geometry={geo} onClick={handleClick} scale={1.006}>
                <meshBasicMaterial color={color} wireframe toneMapped={false} />
              </mesh>
              <mesh geometry={geo} scale={1.014} raycast={() => null}>
                <meshBasicMaterial
                  color={color}
                  wireframe
                  transparent
                  opacity={0.4}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
            </group>
          );
        }
        return (
          <mesh
            key={i}
            geometry={geo}
            castShadow
            receiveShadow
            position={[0, t.bottom, 0]}
            rotation={[0, i * 0.7, 0]}
            onClick={handleClick}
          >
            {foliageMaterial(color, config.ornamentFinish ?? 'ceramica')}
          </mesh>
        );
      })}

      {/* Forma nube: esferas achatadas con acabado porcelana */}
      {config.shape === 'nube' &&
        PUFFS.map((p, i) => {
          const f = finishProps(config.ornamentFinish ?? 'ceramica');
          return (
          <mesh
            key={i}
            castShadow
            receiveShadow
            position={[0, p.y, 0]}
            scale={[p.r, p.r * PUFF_SY, p.r]}
            onClick={handleClick}
          >
            <sphereGeometry args={[1, 36, 26]} />
            <meshPhysicalMaterial
              color={palette.foliage[i % palette.foliage.length]}
              map={foliageTex}
              roughness={Math.max(0.1, f.roughness - 0.02)}
              metalness={f.metalness * 0.3}
              clearcoat={f.clearcoat}
              clearcoatRoughness={f.clearcoatRoughness}
              envMapIntensity={f.envMapIntensity}
            />
          </mesh>
          );
        })}

      {/* Forma voxel: cubos instanciados */}
      {config.shape === 'voxel' && voxel.length > 0 && (
        <Instances limit={voxel.length} castShadow receiveShadow onClick={handleClick}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.5} metalness={0.04} envMapIntensity={0.4} />
          {voxel.map((v, i) => (
            <Instance key={i} position={v.pos} scale={v.s} color={v.color} />
          ))}
        </Instances>
      )}

      <Ornaments config={config} seed={seed} def={def} />
      <Lights config={config} def={def} frozen={posterMode} />
      <Topper config={config} def={def} palette={palette} still={posterMode} />
    </group>
  );
}
