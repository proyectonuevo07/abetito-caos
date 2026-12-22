import { useEffect, useMemo } from 'react';
import { Instance, Instances } from '@react-three/drei';
import * as THREE from 'three';
import type { TreeConfig } from '../../lib/types';
import { BACKGROUNDS, PALETTES } from '../../lib/presets';
import type { ShapeDef } from './shapes';
import { GlowSprite } from './textures';
import { getStarGeometry } from './geometry';
import { isMobileViewport } from '../../lib/perf';
import { hashStr, lerp, mulberry32 } from '../../lib/random';

interface OrnamentsProps {
  config: TreeConfig;
  seed: string;
  def: ShapeDef;
}

type Orn =
  | { kind: 'bola'; pos: [number, number, number]; color: string; size: number; tilt: number }
  | {
      kind: 'estrella';
      pos: [number, number, number];
      color: string;
      size: number;
      yaw: number;
      tilt: number;
    }
  | {
      kind: 'copo';
      pos: [number, number, number];
      color: string;
      size: number;
      yaw: number;
      tilt: number;
    }
  | { kind: 'luz'; pos: [number, number, number]; color: string };

/** Ángulo de giro para que una pieza plana (normal +Z) mire hacia afuera del árbol. */
const outwardYaw = (a: number) => Math.PI / 2 - a;

/* ----------------------- guirnalda de cuentas doradas ---------------------- */

const GOLDS = ['#e8c46c', '#d9b25a', '#f2d98f', '#cba64d', '#e2bd63'];

function BeadGarland({ def, seed }: { def: ShapeDef; seed: string }) {
  const mobile = useMemo(() => isMobileViewport(), []);

  const data = useMemo(() => {
    const count = mobile ? 76 : 116;
    const rng = mulberry32(hashStr(`garland|${seed}|${def.top.toFixed(2)}|${def.bottom.toFixed(2)}`));
    const turns = 5.6 + rng() * 0.6;
    const startA = rng() * Math.PI * 2;
    const beads: { p: [number, number, number]; s: number; c: string }[] = [];
    const bells: [number, number, number][] = [];
    const wirePts: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const y = lerp(def.bottom + 0.14, def.top - 0.2, t);
      const surface = def.radiusAt(y);
      if (surface < 0.16) continue;
      // ligeramente incrustada en la superficie para que parezca colgada
      const r = surface * 0.99 + 0.035;
      const a = startA + t * turns * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const big = i % 9 === 0;
      const s = (big ? 0.064 : 0.048) * (0.88 + rng() * 0.24);
      beads.push({ p: [x, y, z], s, c: GOLDS[i % GOLDS.length] });
      if (i > 2 && i % 14 === 0) bells.push([x, y - 0.062, z]);
      wirePts.push(new THREE.Vector3(x, y, z));
    }
    return { beads, bells, wirePts };
  }, [def, seed, mobile]);

  const wire = useMemo(() => {
    const geo = new THREE.BufferGeometry().setFromPoints(data.wirePts);
    const mat = new THREE.LineBasicMaterial({ color: '#5b4826', transparent: true, opacity: 0.42 });
    return new THREE.Line(geo, mat);
  }, [data]);

  useEffect(() => {
    return () => {
      wire.geometry.dispose();
      (wire.material as THREE.Material).dispose();
    };
  }, [wire]);

  return (
    <group>
      <primitive object={wire} />
      <Instances limit={data.beads.length} castShadow>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color="#ffffff" metalness={0.55} roughness={0.3} envMapIntensity={0.8} />
        {data.beads.map((b, i) => (
          <Instance key={i} position={b.p} scale={b.s} color={b.c} />
        ))}
      </Instances>
      {data.bells.map((p, i) => (
        <mesh key={i} position={p} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.036, 0.085, 8]} />
          <meshStandardMaterial color="#e3bd64" metalness={0.6} roughness={0.28} envMapIntensity={0.8} />
        </mesh>
      ))}
    </group>
  );
}

export function Ornaments({ config, seed, def }: OrnamentsProps) {
  const palette = PALETTES[config.palette];
  const dark = BACKGROUNDS[config.background]?.dark ?? false;

  const items = useMemo<Orn[]>(() => {
    if (config.ornaments === 'ninguno') return [];
    const max = config.ornaments === 'mix' ? 34 : 38;
    const count = Math.round((config.ornamentDensity / 100) * max);
    if (count <= 0) return [];
    const rng = mulberry32(
      hashStr(`${seed}|${config.shape}|${config.palette}|${config.ornaments}|${count}`),
    );
    const out: Orn[] = [];
    const copoColor = dark ? '#ffffff' : '#a8d5ea';

    for (let i = 0; i < count; i++) {
      const y = lerp(def.bottom + 0.26, def.top - 0.3, Math.pow(rng(), 0.82));
      const surface = def.radiusAt(y);
      const a = rng() * Math.PI * 2 + i * 2.39996;
      const sizeJitter = rng();
      const kindRoll = rng();
      const colorRoll = rng();
      const tilt = (rng() - 0.5) * 0.9;
      if (surface < 0.2) continue;

      let kind: Orn['kind'];
      if (config.ornaments === 'mix') {
        kind = kindRoll < 0.6 ? 'bola' : kindRoll < 0.73 ? 'copo' : kindRoll < 0.87 ? 'estrella' : 'luz';
      } else if (config.ornaments === 'bolas') kind = 'bola';
      else if (config.ornaments === 'estrellas') kind = 'estrella';
      else if (config.ornaments === 'copos') kind = 'copo';
      else kind = 'luz';

      const color =
        palette.ornaments[Math.floor(colorRoll * palette.ornaments.length) % palette.ornaments.length];

      // Cada adorno se apoya SOBRE la superficie: el centro queda hacia afuera
      // según su propio radio, así no se ve hundido en el follaje.
      if (kind === 'bola') {
        const size = 0.135 + sizeJitter * 0.08;
        const r = surface + size * 0.76;
        out.push({
          kind,
          pos: [Math.cos(a) * r, y, Math.sin(a) * r],
          color,
          size,
          tilt,
        });
      } else if (kind === 'estrella') {
        const size = 0.2 + sizeJitter * 0.09;
        const r = surface + size * 0.32;
        out.push({
          kind,
          pos: [Math.cos(a) * r, y, Math.sin(a) * r],
          color,
          size,
          yaw: outwardYaw(a),
          tilt,
        });
      } else if (kind === 'copo') {
        const size = 0.14 + sizeJitter * 0.07;
        const r = surface + size * 0.5;
        out.push({
          kind,
          pos: [Math.cos(a) * r, y, Math.sin(a) * r],
          color: copoColor,
          size,
          yaw: outwardYaw(a),
          tilt,
        });
      } else {
        const r = surface + 0.065;
        out.push({
          kind: 'luz',
          pos: [Math.cos(a) * r, y, Math.sin(a) * r],
          color: palette.glow,
        });
      }
    }
    return out;
  }, [config.ornaments, config.ornamentDensity, config.shape, config.palette, config.background, def, seed, palette, dark]);

  if (config.ornaments === 'ninguno' && items.length === 0) return null;

  return (
    <group>
      {config.ornaments !== 'ninguno' && <BeadGarland def={def} seed={seed} />}

      {items.map((o, i) => {
        if (o.kind === 'bola') {
          return (
            <group key={i} position={o.pos} rotation={[0, 0, o.tilt]}>
              <mesh castShadow>
                <sphereGeometry args={[o.size, 22, 16]} />
                <meshPhysicalMaterial
                  color={o.color}
                  roughness={0.2}
                  metalness={0.22}
                  clearcoat={0.7}
                  clearcoatRoughness={0.2}
                  emissive={o.color}
                  emissiveIntensity={0.07}
                  envMapIntensity={0.7}
                />
              </mesh>
              {/* cascabel dorado arriba */}
              <mesh position={[0, o.size * 0.98, 0]}>
                <cylinderGeometry args={[o.size * 0.2, o.size * 0.26, o.size * 0.26, 12]} />
                <meshStandardMaterial color="#cfa754" roughness={0.3} metalness={0.65} />
              </mesh>
              <mesh position={[0, o.size * 1.13, 0]}>
                <torusGeometry args={[o.size * 0.13, o.size * 0.045, 6, 14]} />
                <meshStandardMaterial color="#cfa754" roughness={0.3} metalness={0.65} />
              </mesh>
            </group>
          );
        }
        if (o.kind === 'estrella') {
          return (
            <group key={i} position={o.pos} rotation={[0, o.yaw, 0]}>
              <group rotation={[0, 0, o.tilt]}>
                <mesh geometry={getStarGeometry()} scale={o.size} castShadow>
                  <meshStandardMaterial
                    color={o.color}
                    roughness={0.3}
                    metalness={0.4}
                    emissive={o.color}
                    emissiveIntensity={0.22}
                  />
                </mesh>
              </group>
            </group>
          );
        }
        if (o.kind === 'copo') {
          return (
            <group key={i} position={o.pos} rotation={[0, o.yaw, 0]}>
              <group rotation={[0, 0, o.tilt]}>
                {[0, Math.PI / 3, -Math.PI / 3].map((rot) => (
                  <mesh key={rot} rotation={[0, 0, rot]} castShadow>
                    <boxGeometry args={[o.size * 2.2, o.size * 0.17, o.size * 0.13]} />
                    <meshStandardMaterial
                      color={o.color}
                      roughness={0.3}
                      metalness={0.12}
                      emissive={o.color}
                      emissiveIntensity={0.25}
                    />
                  </mesh>
                ))}
                <mesh>
                  <sphereGeometry args={[o.size * 0.3, 12, 10]} />
                  <meshStandardMaterial
                    color={o.color}
                    roughness={0.25}
                    metalness={0.15}
                    emissive={o.color}
                    emissiveIntensity={0.32}
                  />
                </mesh>
              </group>
            </group>
          );
        }
        return (
          <group key={i} position={o.pos}>
            <mesh>
              <sphereGeometry args={[0.05, 10, 10]} />
              <meshBasicMaterial color={o.color} toneMapped={false} />
            </mesh>
            <GlowSprite color={o.color} scale={0.36} opacity={0.7} />
          </group>
        );
      })}
    </group>
  );
}
