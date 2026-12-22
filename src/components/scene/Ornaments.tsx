import { useMemo } from 'react';
import type { TreeConfig } from '../../lib/types';
import { BACKGROUNDS, PALETTES } from '../../lib/presets';
import type { ShapeDef } from './shapes';
import { GlowSprite } from './textures';
import { getStarGeometry } from './geometry';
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

export function Ornaments({ config, seed, def }: OrnamentsProps) {
  const palette = PALETTES[config.palette];
  const dark = BACKGROUNDS[config.background]?.dark ?? false;

  const items = useMemo<Orn[]>(() => {
    if (config.ornaments === 'ninguno') return [];
    const count = Math.round((config.ornamentDensity / 100) * 46);
    if (count <= 0) return [];
    const rng = mulberry32(
      hashStr(`${seed}|${config.shape}|${config.palette}|${config.ornaments}|${count}`),
    );
    const out: Orn[] = [];
    const copoColor = dark ? '#ffffff' : '#9ccfe8';

    for (let i = 0; i < count; i++) {
      const y = lerp(def.bottom + 0.28, def.top - 0.3, Math.pow(rng(), 0.82));
      const surface = def.radiusAt(y);
      const a = rng() * Math.PI * 2 + i * 2.39996;
      const sizeJitter = rng();
      const kindRoll = rng();
      const colorRoll = rng();
      const tilt = (rng() - 0.5) * 0.9;
      if (surface < 0.2) continue;

      let kind: Orn['kind'];
      if (config.ornaments === 'mix') {
        kind = kindRoll < 0.36 ? 'bola' : kindRoll < 0.58 ? 'copo' : kindRoll < 0.8 ? 'estrella' : 'luz';
      } else if (config.ornaments === 'bolas') kind = 'bola';
      else if (config.ornaments === 'estrellas') kind = 'estrella';
      else if (config.ornaments === 'copos') kind = 'copo';
      else kind = 'luz';

      const color =
        palette.ornaments[Math.floor(colorRoll * palette.ornaments.length) % palette.ornaments.length];

      // Cada adorno se apoya SOBRE la superficie: el centro queda hacia afuera
      // según su propio radio, así no se ve hundido en el follaje.
      if (kind === 'bola') {
        const size = 0.115 + sizeJitter * 0.075;
        const r = surface + size * 0.82;
        out.push({
          kind,
          pos: [Math.cos(a) * r, y, Math.sin(a) * r],
          color,
          size,
          tilt,
        });
      } else if (kind === 'estrella') {
        const size = 0.21 + sizeJitter * 0.1;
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
        const size = 0.15 + sizeJitter * 0.07;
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

  if (items.length === 0) return null;

  return (
    <group>
      {items.map((o, i) => {
        if (o.kind === 'bola') {
          return (
            <group key={i} position={o.pos} rotation={[0, 0, o.tilt]}>
              <mesh castShadow>
                <sphereGeometry args={[o.size, 18, 14]} />
                <meshStandardMaterial
                  color={o.color}
                  roughness={0.16}
                  metalness={0.3}
                  emissive={o.color}
                  emissiveIntensity={0.2}
                />
              </mesh>
              {/* cascabel dorado arriba */}
              <mesh position={[0, o.size * 0.98, 0]}>
                <cylinderGeometry args={[o.size * 0.2, o.size * 0.26, o.size * 0.26, 10]} />
                <meshStandardMaterial color="#d9b46a" roughness={0.3} metalness={0.65} />
              </mesh>
              <mesh position={[0, o.size * 1.13, 0]}>
                <torusGeometry args={[o.size * 0.13, o.size * 0.045, 6, 12]} />
                <meshStandardMaterial color="#d9b46a" roughness={0.3} metalness={0.65} />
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
                    roughness={0.22}
                    metalness={0.45}
                    emissive={o.color}
                    emissiveIntensity={0.42}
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
                      emissiveIntensity={0.38}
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
                    emissiveIntensity={0.5}
                  />
                </mesh>
              </group>
            </group>
          );
        }
        return (
          <group key={i} position={o.pos}>
            <mesh>
              <sphereGeometry args={[0.052, 10, 10]} />
              <meshBasicMaterial color={o.color} toneMapped={false} />
            </mesh>
            <GlowSprite color={o.color} scale={0.42} opacity={0.72} />
          </group>
        );
      })}
    </group>
  );
}
