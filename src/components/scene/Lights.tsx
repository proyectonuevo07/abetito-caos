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
  /** Para la foto: todas las bombillas encendidas al máximo. */
  frozen?: boolean;
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Luces en espiral o puntitos. La animación se elige con `lightMode`:
 * fijo (todas prendidas), parpadeo suave, secuencial (se prenden una por una
 * de arriba a abajo, siguiendo la espiral) o aleatorio (destellos al azar).
 */
export function Lights({ config, def, frozen = false }: LightsProps) {
  const colors = LIGHT_COLORS[config.lightColor].colors;
  const style = config.lightStyle;
  const mode = config.lightMode;
  const spriteRefs = useRef<(THREE.Sprite | null)[]>([]);
  const spriteMats = useRef<(THREE.SpriteMaterial | null)[]>([]);
  const bulbMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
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

  /** Posición de cada foco en el orden de encendido (de arriba hacia abajo). */
  const seqPos = useMemo(() => {
    const order = bulbs.map((_, i) => i).sort((a, b) => bulbs[b][1] - bulbs[a][1]);
    const pos = new Array<number>(bulbs.length);
    order.forEach((bulbIndex, k) => {
      pos[bulbIndex] = k;
    });
    return pos;
  }, [bulbs]);

  /** Parámetros de destello aleatorio por foco (deterministas). */
  const twinkle = useMemo(
    () =>
      bulbs.map((_, i) => {
        const rng = mulberry32(hashStr(`twinkle|${config.shape}|${style}|${config.lightColor}|${i}`));
        return {
          speed: 1.1 + rng() * 2.5,
          phase: rng() * Math.PI * 2,
          sharp: 1.2 + rng() * 2.2,
        };
      }),
    [bulbs, config.shape, style, config.lightColor],
  );

  const wire = useMemo(() => {
    if (style !== 'espiral' || bulbs.length < 2) return null;
    const geo = new THREE.BufferGeometry().setFromPoints(
      bulbs.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    );
    const mat = new THREE.LineBasicMaterial({ color: '#111827', transparent: true, opacity: 0.42 });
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
    const n = bulbs.length;
    const cycle = 8.4;
    const ph = ((t % cycle) + cycle) % cycle;
    for (let i = 0; i < n; i++) {
      let k: number;
      if (frozen) {
        k = 1;
      } else if (mode === 'fijo') {
        k = 1;
      } else if (mode === 'parpadeo') {
        k = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.73));
      } else if (mode === 'secuencial') {
        const order = seqPos[i] ?? 0;
        const turnOnAt = (order / Math.max(1, n - 1)) * 3.1;
        const on = smoothstep(turnOnAt, turnOnAt + 0.24, ph);
        const off = 1 - smoothstep(cycle - 1.0, cycle - 0.12, ph);
        k = (0.03 + 0.97 * on * off) * (0.94 + 0.06 * Math.sin(t * 2.8 + i));
      } else {
        const tw = twinkle[i];
        const s = 0.5 + 0.5 * Math.sin(t * tw.speed + tw.phase);
        k = 0.08 + 0.92 * Math.pow(s, tw.sharp);
      }
      const kk = Math.min(1, Math.max(0, k));
      const sm = spriteMats.current[i];
      if (sm) sm.opacity = 0.06 + 0.92 * kk;
      const sr = spriteRefs.current[i];
      if (sr) {
        const sc = 0.25 + 0.17 * kk;
        sr.scale.set(sc, sc, 1);
      }
      const bm = bulbMats.current[i];
      if (bm) bm.opacity = 0.26 + 0.74 * kk;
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
            {/* casquillo */}
            <mesh position={[0, 0.055, 0]}>
              <cylinderGeometry args={[0.018, 0.022, 0.04, 8]} />
              <meshStandardMaterial color="#6b6f76" roughness={0.35} metalness={0.7} />
            </mesh>
            {/* foco tipo bombillita */}
            <mesh>
              <sphereGeometry args={[0.058, 12, 10]} />
              <meshPhysicalMaterial
                color={c}
                emissive={c}
                emissiveIntensity={1.2}
                roughness={0.18}
                metalness={0.05}
                clearcoat={0.8}
                clearcoatRoughness={0.12}
                transparent
                opacity={0.95}
                toneMapped={false}
              />
            </mesh>
            {/* núcleo brillante para que siempre se vea encendido */}
            <mesh>
              <sphereGeometry args={[0.03, 10, 8]} />
              <meshBasicMaterial
                ref={(m: THREE.MeshBasicMaterial | null) => {
                  bulbMats.current[i] = m;
                }}
                color={c}
                transparent
                toneMapped={false}
              />
            </mesh>
            <sprite
              ref={(s: THREE.Sprite | null) => {
                spriteRefs.current[i] = s;
              }}
              scale={[0.42, 0.42, 1]}
            >
              <spriteMaterial
                ref={(m: THREE.SpriteMaterial | null) => {
                  spriteMats.current[i] = m;
                }}
                map={glow}
                color={c}
                transparent
                opacity={0.9}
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
