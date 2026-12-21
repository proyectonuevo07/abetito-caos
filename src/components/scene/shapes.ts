import type { ShapeId } from '../../lib/types';

export interface TierDef {
  y: number;
  h: number;
  r: number;
  bottom: number;
  top: number;
}

export interface PuffDef {
  y: number;
  r: number;
}

export interface ShapeDef {
  /** punta de la copa (donde va el copete) */
  top: number;
  /** inicio de la copa (para adornos) */
  bottom: number;
  baseRadius: number;
  radiusAt: (y: number) => number;
}

const TIER_SPECS: Partial<
  Record<
    ShapeId,
    { count: number; bottom: number; spacing: number; height: number; radius: number; shrink: number }
  >
> = {
  clasico: { count: 5, bottom: 0.82, spacing: 0.74, height: 1.55, radius: 1.8, shrink: 0.17 },
  esbelto: { count: 8, bottom: 0.95, spacing: 0.46, height: 1.28, radius: 1.38, shrink: 0.115 },
  neon: { count: 5, bottom: 0.86, spacing: 0.72, height: 1.52, radius: 1.72, shrink: 0.17 },
  minimal: { count: 1, bottom: 0.55, spacing: 0, height: 4.8, radius: 1.72, shrink: 0 },
};

export function getTiers(shape: ShapeId): TierDef[] {
  const spec = TIER_SPECS[shape];
  if (!spec) return [];
  const out: TierDef[] = [];
  for (let i = 0; i < spec.count; i++) {
    const bottom = spec.bottom + i * spec.spacing;
    const r = spec.radius * (1 - i * spec.shrink);
    out.push({ bottom, top: bottom + spec.height, h: spec.height, y: bottom + spec.height / 2, r });
  }
  return out;
}

export const PUFFS: PuffDef[] = [
  { y: 1.22, r: 1.72 },
  { y: 2.0, r: 1.48 },
  { y: 2.74, r: 1.22 },
  { y: 3.42, r: 0.98 },
  { y: 4.02, r: 0.74 },
  { y: 4.5, r: 0.52 },
];

/** achatamiento vertical de las esferas de la forma "nube" */
export const PUFF_SY = 0.62;

export const VOXEL = {
  layers: 11,
  baseY: 0.28,
  step: 0.44,
  size: 0.42,
  radius: (l: number) => 1.86 * (1 - l / 11.5) + 0.08,
};

const cache = new Map<ShapeId, ShapeDef>();

export function getShapeDef(shape: ShapeId): ShapeDef {
  const hit = cache.get(shape);
  if (hit) return hit;

  let def: ShapeDef;
  if (shape === 'nube') {
    def = {
      top: 4.82,
      bottom: 0.25,
      baseRadius: 1.75,
      radiusAt: (y: number) => {
        let r = 0;
        for (const p of PUFFS) {
          const dy = (y - p.y) / PUFF_SY;
          const v = p.r * p.r - dy * dy;
          if (v > 0) r = Math.max(r, Math.sqrt(v));
        }
        return r;
      },
    };
  } else if (shape === 'voxel') {
    def = {
      top: 4.92,
      bottom: 0.32,
      baseRadius: 1.95,
      radiusAt: (y: number) => {
        const l = Math.min(
          VOXEL.layers - 1,
          Math.max(0, Math.round((y - VOXEL.baseY) / VOXEL.step)),
        );
        return VOXEL.radius(l) * 0.94;
      },
    };
  } else {
    const tiers = getTiers(shape);
    const top = Math.max(...tiers.map((t) => t.top));
    const bottom = Math.min(...tiers.map((t) => t.bottom));
    const baseRadius = Math.max(...tiers.map((t) => t.r));
    def = {
      top,
      bottom,
      baseRadius,
      radiusAt: (y: number) => {
        let r = 0;
        for (const t of tiers) {
          if (y >= t.bottom && y <= t.top) {
            r = Math.max(r, t.r * (1 - (y - t.bottom) / t.h));
          }
        }
        return r;
      },
    };
  }

  cache.set(shape, def);
  return def;
}
