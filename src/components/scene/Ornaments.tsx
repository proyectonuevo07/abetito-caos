import { useMemo } from 'react';
import type { TreeConfig } from '../../lib/types';
import { EMOJI_ORNAMENTS, PALETTES } from '../../lib/presets';
import type { ShapeDef } from './shapes';
import { EmojiSprite, GlowSprite } from './textures';
import { hashStr, lerp, mulberry32 } from '../../lib/random';

interface OrnamentsProps {
  config: TreeConfig;
  seed: string;
  def: ShapeDef;
}

type Orn =
  | { kind: 'bola'; pos: [number, number, number]; color: string; size: number }
  | {
      kind: 'estrella';
      pos: [number, number, number];
      color: string;
      size: number;
      rot: [number, number, number];
    }
  | { kind: 'luz'; pos: [number, number, number]; color: string }
  | { kind: 'emoji'; pos: [number, number, number]; emoji: string; size: number; tilt: number };

export function Ornaments({ config, seed, def }: OrnamentsProps) {
  const palette = PALETTES[config.palette];

  const items = useMemo<Orn[]>(() => {
    if (config.ornaments === 'ninguno') return [];
    const count = Math.round((config.ornamentDensity / 100) * 46);
    if (count <= 0) return [];
    const rng = mulberry32(
      hashStr(`${seed}|${config.shape}|${config.palette}|${config.ornaments}|${count}`),
    );
    const out: Orn[] = [];
    for (let i = 0; i < count; i++) {
      const y = lerp(def.bottom + 0.28, def.top - 0.3, Math.pow(rng(), 0.82));
      const surface = def.radiusAt(y);
      const a = rng() * Math.PI * 2 + i * 2.39996;
      const sizeJitter = rng();
      const kindRoll = rng();
      const colorRoll = rng();
      const emojiRoll = rng();
      const tilt = (rng() - 0.5) * 0.7;
      if (surface < 0.2) continue;
      const r = surface * 0.94 + 0.055;
      const pos: [number, number, number] = [Math.cos(a) * r, y, Math.sin(a) * r];

      let kind: Orn['kind'];
      if (config.ornaments === 'mix') {
        kind = kindRoll < 0.36 ? 'bola' : kindRoll < 0.58 ? 'emoji' : kindRoll < 0.78 ? 'estrella' : 'luz';
      } else if (config.ornaments === 'bolas') kind = 'bola';
      else if (config.ornaments === 'estrellas') kind = 'estrella';
      else if (config.ornaments === 'emojis') kind = 'emoji';
      else kind = 'luz';

      const color = palette.ornaments[Math.floor(colorRoll * palette.ornaments.length) % palette.ornaments.length];

      if (kind === 'bola') {
        out.push({ kind, pos, color, size: 0.1 + sizeJitter * 0.065 });
      } else if (kind === 'estrella') {
        out.push({
          kind,
          pos,
          color,
          size: 0.085 + sizeJitter * 0.05,
          rot: [0, a, tilt],
        });
      } else if (kind === 'luz') {
        out.push({ kind, pos, color: palette.glow });
      } else {
        const emoji =
          EMOJI_ORNAMENTS[Math.floor(emojiRoll * EMOJI_ORNAMENTS.length) % EMOJI_ORNAMENTS.length];
        out.push({ kind, pos, emoji, size: 0.27 + sizeJitter * 0.13, tilt });
      }
    }
    return out;
  }, [config.ornaments, config.ornamentDensity, config.shape, config.palette, def, seed, palette]);

  if (items.length === 0) return null;

  return (
    <group>
      {items.map((o, i) => {
        if (o.kind === 'bola') {
          return (
            <mesh key={i} castShadow position={o.pos} scale={o.size}>
              <sphereGeometry args={[1, 16, 12]} />
              <meshStandardMaterial
                color={o.color}
                roughness={0.22}
                metalness={0.35}
                emissive={o.color}
                emissiveIntensity={0.14}
              />
            </mesh>
          );
        }
        if (o.kind === 'estrella') {
          return (
            <mesh key={i} castShadow position={o.pos} rotation={o.rot} scale={[o.size, o.size * 1.4, o.size]}>
              <octahedronGeometry args={[1, 0]} />
              <meshStandardMaterial
                color={o.color}
                roughness={0.25}
                metalness={0.55}
                emissive={o.color}
                emissiveIntensity={0.5}
              />
            </mesh>
          );
        }
        if (o.kind === 'luz') {
          return (
            <group key={i} position={o.pos}>
              <mesh>
                <sphereGeometry args={[0.052, 10, 10]} />
                <meshBasicMaterial color={o.color} toneMapped={false} />
              </mesh>
              <GlowSprite color={o.color} scale={0.42} opacity={0.72} />
            </group>
          );
        }
        return <EmojiSprite key={i} emoji={o.emoji} position={o.pos} scale={o.size} rotation={[0, 0, o.tilt]} />;
      })}
    </group>
  );
}
