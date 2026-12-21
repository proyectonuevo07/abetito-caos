import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TreeConfig } from '../../lib/types';
import { LIGHT_COLORS } from '../../lib/presets';
import type { ShapeDef } from './shapes';
import { getGlowTexture } from './textures';
import { hashStr, lerp, mulberry32 } from '../../lib/random';

interface LightsProps {
  config: TreeConfig;
  def: ShapeDef;
}

/** Luces en espiral o puntitos que parpadean suavecito. */
export function Lights({ config, def }: LightsProps) {
  const colors = LIGHT_COLORS[config.lightColor].colors;
  const style = config.lightStyle;
  const matRefs = useRef<(THREE.SpriteMaterial | null)[]>([]);
  const glow = getGlowTexture();

  const bulbs = useMemo<[number, number, number][]>(() => {
    if (style === 'ninguna') return [];
    const pts: [number, number, number][] = [];
    if (style === 'espiral') {
      const turns = 4.5;
      const n = 64;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const y = lerp(def.top - 0.22, def.bottom + 0.3, t);
        const r = def.radiusAt(y) * 1.02 + 0.05;
        const a = t * turns * Math.PI * 2;
        pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
      }
    } else {
      const rng = mulberry32(hashStr(`lights|${config.shape}|${config.palette}|${config.lightStyle}`));
      const n = 36;
      for (let i = 0; i < n; i++) {
        const y = lerp(def.bottom + 0.3, def.top - 0.25, rng());
        const surface = def.radiusAt(y);
        const a = rng() * Math.PI * 2;
        if (surface < 0.18) continue;
        const r = surface * 0.98 + 0.045;
        pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
      }
    }
    return pts;
  }, [style, def, config.shape, config.palette]);

  const wire = useMemo(() => {
    if (style !== 'espiral' || bulbs.length < 2) return null;
    const geo = new THREE.BufferGeometry().setFromPoints(bulbs.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const mat = new THREE.LineBasicMaterial({ color: '#111827', transparent: true, opacity: 0.5 });
    return new THREE.Line(geo, mat);
  }, [style, bulbs]);

  useEffect(() => {
    if (!wire) return;
    return () => {
      wire.geometry.dispose();
      (wire.material as THREE.Material).dispose();
    };
  }, [wire]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    for (let i = 0; i < matRefs.current.length; i++) {
      const m = matRefs.current[i];
      if (m) m.opacity = 0.48 + 0.42 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.63));
    }
  });

  if (bulbs.length === 0) return null;

  return (
    <group>
      {wire && <primitive object={wire} />}
      {bulbs.map((p, i) => {
        const c = colors[i % colors.length];
        return (
          <group key={i} position={p}>
            <mesh>
              <sphereGeometry args={[0.048, 8, 8]} />
              <meshBasicMaterial color={c} toneMapped={false} />
            </mesh>
            <sprite scale={[0.38, 0.38, 1]}>
              <spriteMaterial
                ref={(m: THREE.SpriteMaterial | null) => {
                  matRefs.current[i] = m;
                }}
                map={glow}
                color={c}
                transparent
                opacity={0.8}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </sprite>
          </group>
        );
      })}
    </group>
  );
}
