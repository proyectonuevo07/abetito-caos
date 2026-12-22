import type {
  BaseId,
  BgId,
  CaosEffectId,
  GiftTypeId,
  LightColorId,
  LightModeId,
  LightStyleId,
  MusicId,
  OrnamentId,
  PaletteId,
  ParticleId,
  ShapeId,
  SongId,
  TopperId,
  TreeConfig,
} from './types';
import { clamp, pick } from './random';

/* ------------------------------------------------------------------ */
/*  OPCIONES DEL EDITOR                                                */
/* ------------------------------------------------------------------ */

export interface Option<T extends string> {
  id: T;
  label: string;
  emoji: string;
  hint?: string;
}

export const SHAPES: Option<ShapeId>[] = [
  { id: 'clasico', label: 'Clásico', emoji: '🎄', hint: 'Capas de siempre' },
  { id: 'esbelto', label: 'Esbelto', emoji: '🕯️', hint: 'Alto y elegante' },
  { id: 'nube', label: 'Nube', emoji: '☁️', hint: 'Puff y caricatura' },
  { id: 'voxel', label: 'Voxel', emoji: '🕹️', hint: 'Bloques retro' },
  { id: 'neon', label: 'Neón', emoji: '🌆', hint: 'Puro cable brillante' },
  { id: 'minimal', label: 'Minimal', emoji: '🔺', hint: 'Un cono y ya' },
];

export interface PaletteDef {
  label: string;
  emoji: string;
  foliage: string[];
  ornaments: string[];
  trunk: string;
  floor: string;
  glow: string;
}

export const PALETTES: Record<PaletteId, PaletteDef> = {
  verde: {
    label: 'Verde clásico',
    emoji: '🌲',
    foliage: ['#3a7a60', '#468b70', '#316c55'],
    ornaments: ['#d96c5f', '#e8c477', '#f7f1e3', '#7fa7c9'],
    trunk: '#7a5a43',
    floor: '#f9f2e2',
    glow: '#f2d492',
  },
  bosque: {
    label: 'Bosque profundo',
    emoji: '🌳',
    foliage: ['#234c38', '#2d5e45', '#1d4431'],
    ornaments: ['#e0a06b', '#f0dfb8', '#d47a6f', '#e8c477'],
    trunk: '#6a4b33',
    floor: '#eef2e7',
    glow: '#f0dfb8',
  },
  nordico: {
    label: 'Nórdico nevado',
    emoji: '❄️',
    foliage: ['#f8fafc', '#e2e8f0', '#cbd5e1'],
    ornaments: ['#94a3b8', '#e2b872', '#ffffff', '#cbd5e1'],
    trunk: '#8b7355',
    floor: '#f3f6fa',
    glow: '#fb923c',
  },
  sakura: {
    label: 'Sakura',
    emoji: '🌸',
    foliage: ['#ffb7d5', '#ff8fbf', '#ffd1e6'],
    ornaments: ['#ffffff', '#ff4d8d', '#c084fc', '#fde68a'],
    trunk: '#7a4b52',
    floor: '#fff0f6',
    glow: '#ff8fbf',
  },
  neon: {
    label: 'Neón cyber',
    emoji: '🌃',
    foliage: ['#00f5ff', '#ff2bd6', '#7c3aed'],
    ornaments: ['#00f5ff', '#ff2bd6', '#adff2f', '#ffe600'],
    trunk: '#1e1b4b',
    floor: '#120b2e',
    glow: '#00f5ff',
  },
  alien: {
    label: 'Alien',
    emoji: '👽',
    foliage: ['#22d3ee', '#a3e635', '#8b5cf6'],
    ornaments: ['#f0abfc', '#bef264', '#67e8f9', '#fde047'],
    trunk: '#3b0764',
    floor: '#cffafe',
    glow: '#a3e635',
  },
  fuego: {
    label: 'Fuego',
    emoji: '🔥',
    foliage: ['#dc2626', '#ea580c', '#f59e0b'],
    ornaments: ['#fde047', '#fff7ed', '#fb923c', '#fca5a5'],
    trunk: '#3f1d0b',
    floor: '#3b0d0d',
    glow: '#fb923c',
  },
  dorado: {
    label: 'Dorado legendario',
    emoji: '🏆',
    foliage: ['#d4a017', '#f5c542', '#b8860b'],
    ornaments: ['#fff7d6', '#ffffff', '#ffe066', '#f59e0b'],
    trunk: '#5c4033',
    floor: '#faf2df',
    glow: '#ffd700',
  },
  carbon: {
    label: 'Carbón',
    emoji: '🪨',
    foliage: ['#2b2b35', '#3a3a48', '#1c1c24'],
    ornaments: ['#ef4444', '#9ca3af', '#f97316', '#6b7280'],
    trunk: '#3f3f46',
    floor: '#d7dbe3',
    glow: '#ef4444',
  },
  arcoiris: {
    label: 'Arcoíris',
    emoji: '🌈',
    foliage: ['#ff4d6d', '#ffb703', '#38b000', '#00b4d8', '#7b2cbf'],
    ornaments: ['#ffffff', '#ffe600', '#ff2bd6', '#00f5ff'],
    trunk: '#8b5e3c',
    floor: '#fef9ef',
    glow: '#ffffff',
  },
  candy: {
    label: 'Candy',
    emoji: '🍬',
    foliage: ['#ff6fae', '#7dd3fc', '#fef08a', '#c084fc'],
    ornaments: ['#ffffff', '#ff2d7a', '#fde047', '#38bdf8'],
    trunk: '#9d5c6b',
    floor: '#fff3fa',
    glow: '#ff8fbf',
  },
  oceano: {
    label: 'Océano',
    emoji: '🌊',
    foliage: ['#5ba9c9', '#4a8fbd', '#79c2d6'],
    ornaments: ['#eef6fb', '#f4e2b8', '#e8b7b0', '#ffffff'],
    trunk: '#5d6b6f',
    floor: '#eef6fa',
    glow: '#a8d8e8',
  },
  menta: {
    label: 'Menta',
    emoji: '🌿',
    foliage: ['#a8d5ba', '#8cc7a8', '#c2e3cf'],
    ornaments: ['#f2c6c2', '#f5e6c8', '#ffffff', '#b7cfe0'],
    trunk: '#8a6b55',
    floor: '#f0f7f1',
    glow: '#f2d492',
  },
  durazno: {
    label: 'Durazno',
    emoji: '🍑',
    foliage: ['#f3c6b8', '#efb3a3', '#f8d9cf'],
    ornaments: ['#ffffff', '#e8a87c', '#c9dcc2', '#f2d492'],
    trunk: '#8a6b55',
    floor: '#fdf2ea',
    glow: '#f0c9a8',
  },
};

export const TOPPERS: Option<TopperId>[] = [
  { id: 'estrella', label: 'Estrella', emoji: '⭐' },
  { id: 'estrella_neon', label: 'Estrella neón', emoji: '🌟' },
  { id: 'corona', label: 'Corona', emoji: '👑' },
  { id: 'corazon', label: 'Corazón', emoji: '❤️' },
  { id: 'luna', label: 'Luna', emoji: '🌙' },
  { id: 'copo', label: 'Copo', emoji: '❄️' },
  { id: 'lazo', label: 'Moño', emoji: '🎀' },
  { id: 'bola', label: 'Esfera', emoji: '🔮' },
  { id: 'punta', label: 'Punta', emoji: '🔺' },
  { id: 'ninguno', label: 'Sin copete', emoji: '🚫' },
];

export const ORNAMENT_OPTIONS: Option<OrnamentId>[] = [
  { id: 'mix', label: 'Surtido', emoji: '🎊' },
  { id: 'bolas', label: 'Esferas', emoji: '🔴' },
  { id: 'estrellas', label: 'Estrellas', emoji: '✨' },
  { id: 'copos', label: 'Copos', emoji: '❄️' },
  { id: 'ninguno', label: 'Nada', emoji: '🚫' },
];

export const ORNAMENT_FINISHES: Option<import('./types').OrnamentFinishId>[] = [
  { id: 'ceramica', label: 'Cerámica', emoji: '🏺', hint: 'Brillo suave tipo porcelana' },
  { id: 'brillante', label: 'Brillante', emoji: '✨', hint: 'Súper glossy y reflejante' },
  { id: 'metalico', label: 'Metálico', emoji: '🪙', hint: 'Reflejo metálico' },
  { id: 'mate', label: 'Mate', emoji: '🫧', hint: 'Suave, sin reflejo fuerte' },
];

export const LIGHT_STYLES: Option<LightStyleId>[] = [
  { id: 'ninguna', label: 'Sin luces', emoji: '🚫' },
  { id: 'espiral', label: 'Guirnalda', emoji: '💡' },
  { id: 'puntos', label: 'Puntitos', emoji: '✨' },
];

export const LIGHT_MODES: Option<LightModeId>[] = [
  { id: 'fijo', label: 'Fijas', emoji: '🟡', hint: 'Todas prendidas y tranquilas, sin parpadeo.' },
  { id: 'parpadeo', label: 'Parpadeo', emoji: '✨', hint: 'Brillo suave que respira, como foquitos de verdad.' },
  { id: 'secuencial', label: 'En orden', emoji: '🌀', hint: 'Se van prendiendo una por una, siguiendo la espiral.' },
  { id: 'aleatorio', label: 'Aleatorio', emoji: '🎲', hint: 'Destellos al azar por todo el árbol.' },
];

export const BASES: Option<BaseId>[] = [
  { id: 'nieve', label: 'Nieve', emoji: '❄️', hint: 'Nieve esponjosa con brillo' },
  { id: 'pasto', label: 'Pasto', emoji: '🌿', hint: 'Césped con pastito real' },
  { id: 'tapete', label: 'Tapete', emoji: '🧶', hint: 'Alfombra con flecos' },
  { id: 'madera', label: 'Madera', emoji: '🪵', hint: 'Tablas con veta y sombras' },
  { id: 'hielo', label: 'Hielo', emoji: '🧊', hint: 'Hielo cristalino tipo frozen' },
  { id: 'arena', label: 'Arena', emoji: '🏖️', hint: 'Arena dorada suave' },
  { id: 'terrazo', label: 'Terrazo', emoji: '🪨', hint: 'Piedritas de colores' },
  { id: 'galaxia', label: 'Galaxia', emoji: '🌌', hint: 'Brillo espacial' },
  { id: 'ninguna', label: 'Liso', emoji: '🚫', hint: 'Solo el color' },
];

export const LIGHT_COLORS: Record<LightColorId, { label: string; colors: string[] }> = {
  calidas: { label: 'Cálidas', colors: ['#ffd27a', '#ffb347', '#fff1c1'] },
  frias: { label: 'Frías', colors: ['#bfe9ff', '#e0f7ff', '#8ad8ff'] },
  rgb: { label: 'RGB', colors: ['#ff3b6b', '#3bff8f', '#3b9dff', '#ffe14d'] },
  rojas: { label: 'Rojas', colors: ['#ff3b3b', '#ff6b6b', '#ffd0d0'] },
  verdes: { label: 'Verdes', colors: ['#3bff8f', '#9dff6b', '#d6ffd0'] },
  moradas: { label: 'Moradas', colors: ['#c084fc', '#ff6bff', '#8b5cf6'] },
  doradas: { label: 'Doradas', colors: ['#ffd700', '#fff3b0', '#ffb800'] },
};


export const BACKGROUNDS: Record<
  BgId,
  { label: string; emoji: string; css: string; poster: [string, string, string]; stars: number; dark: boolean }
> = {
  pastel: {
    label: 'Pastel',
    emoji: '🕊️',
    css: 'radial-gradient(ellipse 95% 80% at 50% 0%, #fdfaf2 0%, #f4f1e7 46%, #e9efe7 100%)',
    poster: ['#fdfaf2', '#f4f1e7', '#e3ebe4'],
    stars: 0,
    dark: false,
  },
  menta: {
    label: 'Menta suave',
    emoji: '🌿',
    css: 'linear-gradient(180deg, #f2f8f3 0%, #e0efe5 52%, #d0e5d8 100%)',
    poster: ['#f2f8f3', '#e0efe5', '#c8dfd1'],
    stars: 0,
    dark: false,
  },
  cielo: {
    label: 'Cielo claro',
    emoji: '☁️',
    css: 'linear-gradient(180deg, #f1f6fa 0%, #e0ebf3 52%, #cfdfeb 100%)',
    poster: ['#f1f6fa', '#e0ebf3', '#c4d7e6'],
    stars: 0,
    dark: false,
  },
  durazno: {
    label: 'Durazno',
    emoji: '🍑',
    css: 'linear-gradient(180deg, #fdf4ee 0%, #f9e2d8 52%, #f3d1c5 100%)',
    poster: ['#fdf4ee', '#f9e2d8', '#f0c8ba'],
    stars: 0,
    dark: false,
  },
  noche: {
    label: 'Noche estrellada',
    emoji: '🌌',
    css: 'radial-gradient(ellipse 90% 70% at 50% 0%, #1d2f6e 0%, #0c1233 45%, #05060f 100%)',
    poster: ['#1d2f6e', '#0c1233', '#05060f'],
    stars: 1,
    dark: true,
  },
  aurora: {
    label: 'Aurora boreal',
    emoji: '🌠',
    css: 'linear-gradient(170deg, #04121f 0%, #0a2e3d 30%, #145a4a 52%, #3b1a66 78%, #090414 100%)',
    poster: ['#062033', '#145a4a', '#2a1150'],
    stars: 0.8,
    dark: true,
  },
  atardecer: {
    label: 'Atardecer',
    emoji: '🌅',
    css: 'linear-gradient(180deg, #2b1055 0%, #6d2a6b 38%, #d8556b 68%, #ff9a5f 88%, #ffcf87 100%)',
    poster: ['#2b1055', '#c24d6f', '#ffb36b'],
    stars: 0.35,
    dark: true,
  },
  espacio: {
    label: 'Espacio profundo',
    emoji: '🪐',
    css: 'radial-gradient(circle at 72% 18%, #3b1d7a 0%, #140b35 38%, #05040f 78%)',
    poster: ['#2a1560', '#140b35', '#05040f'],
    stars: 1,
    dark: true,
  },
  candy: {
    label: 'Candy land',
    emoji: '🍭',
    css: 'linear-gradient(180deg, #ffd9ee 0%, #ffb7dd 35%, #c9a7ff 72%, #a5d8ff 100%)',
    poster: ['#ffd9ee', '#ffb0d8', '#b79eff'],
    stars: 0.15,
    dark: false,
  },
  matrix: {
    label: 'Matrix',
    emoji: '🟩',
    css: 'linear-gradient(180deg, #010704 0%, #04170d 55%, #020a06 100%)',
    poster: ['#03130a', '#063d20', '#010704'],
    stars: 0.1,
    dark: true,
  },
  discoteca: {
    label: 'Discoteca',
    emoji: '🪩',
    css: 'radial-gradient(circle at 50% 25%, #4a1080 0%, #1b0746 45%, #06010f 100%)',
    poster: ['#3a0b6e', '#1b0746', '#06010f'],
    stars: 0.5,
    dark: true,
  },
  infierno: {
    label: 'Inframundo',
    emoji: '🔥',
    css: 'linear-gradient(180deg, #170404 0%, #450c0c 40%, #a8320f 76%, #f59e0b 100%)',
    poster: ['#2a0606', '#8a260d', '#f08c1a'],
    stars: 0,
    dark: true,
  },
};

export const PARTICLES: Option<ParticleId>[] = [
  { id: 'ninguna', label: 'Nada extra', emoji: '🚫' },
  { id: 'estrellas', label: 'Luciérnagas', emoji: '✨' },
  { id: 'confeti', label: 'Confeti', emoji: '🎊' },
  { id: 'burbujas', label: 'Burbujas', emoji: '🫧' },
];

export const MUSIC_OPTIONS: Option<MusicId>[] = [
  { id: 'ninguna', label: 'Sin música', emoji: '🔇' },
  { id: 'navidad', label: 'Navideña', emoji: '🎄' },
  { id: 'lofi', label: 'Lo-fi', emoji: '🌙' },
];

/* ------------------------------------------------------------------ */
/*  REGALOS                                                            */
/* ------------------------------------------------------------------ */

export interface GiftTypeDef {
  id: GiftTypeId;
  label: string;
  emoji: string;
  desc: string;
  color: string;
}

export const GIFT_TYPES: GiftTypeDef[] = [
  {
    id: 'normal',
    label: 'Regalo normal',
    emoji: '🎁',
    desc: 'Cajita con moño, de toda la vida',
    color: '#ff5d73',
  },
  {
    id: 'carta',
    label: 'Carta',
    emoji: '💌',
    desc: 'Un sobre con tu mensaje secreto',
    color: '#fbbf24',
  },
  {
    id: 'musica',
    label: 'Regalo musical',
    emoji: '🎵',
    desc: 'Al abrirlo suena una cancioncita',
    color: '#a78bfa',
  },
  {
    id: 'dorado',
    label: 'Regalo dorado',
    emoji: '✨',
    desc: 'Edición legendaria brillante',
    color: '#f5b301',
  },
  {
    id: 'bomba',
    label: 'Regalo bomba',
    emoji: '💣',
    desc: 'Al abrirlo: ¡BOOM! confeti y temblor',
    color: '#ef4444',
  },
  {
    id: 'carbon',
    label: 'Carbón',
    emoji: '🪨',
    desc: 'Para quien se portó mal 😈',
    color: '#64748b',
  },
];

export const GIFT_TYPE_MAP: Record<GiftTypeId, GiftTypeDef> = Object.fromEntries(
  GIFT_TYPES.map((g) => [g.id, g]),
) as Record<GiftTypeId, GiftTypeDef>;

export const SONGS: { id: SongId; label: string; emoji: string }[] = [
  { id: 'navidad', label: 'Navideña', emoji: '🎄' },
  { id: 'lofi', label: 'Lo-fi', emoji: '🌙' },
];

export const WRAP_COLORS: { id: string; label: string; hex: string }[] = [
  { id: 'rojo', label: 'Rojo', hex: '#e63946' },
  { id: 'verde', label: 'Verde', hex: '#2a9d6f' },
  { id: 'azul', label: 'Azul', hex: '#3a86ff' },
  { id: 'morado', label: 'Morado', hex: '#8b5cf6' },
  { id: 'rosa', label: 'Rosa', hex: '#ff5fa2' },
  { id: 'dorado', label: 'Dorado', hex: '#f5b301' },
  { id: 'negro', label: 'Negro', hex: '#26262e' },
  { id: 'blanco', label: 'Blanco', hex: '#f8fafc' },
  { id: 'naranja', label: 'Naranja', hex: '#ff8c1a' },
  { id: 'cian', label: 'Cian', hex: '#22d3ee' },
  { id: 'lima', label: 'Lima', hex: '#a3e635' },
  { id: 'vino', label: 'Vino', hex: '#8f1d2c' },
];

export const RIBBON_COLORS: { id: string; label: string; hex: string }[] = [
  { id: 'dorado', label: 'Dorado', hex: '#ffd166' },
  { id: 'blanco', label: 'Blanco', hex: '#ffffff' },
  { id: 'rojo', label: 'Rojo', hex: '#ef233c' },
  { id: 'negro', label: 'Negro', hex: '#111827' },
  { id: 'verde', label: 'Verde', hex: '#22c55e' },
  { id: 'rosa', label: 'Rosa', hex: '#ff8fab' },
  { id: 'plata', label: 'Plata', hex: '#cbd5e1' },
  { id: 'azul', label: 'Azul', hex: '#3b82f6' },
];

export const wrapHex = (id: string) => WRAP_COLORS.find((c) => c.id === id)?.hex ?? '#e63946';
export const ribbonHex = (id: string) => RIBBON_COLORS.find((c) => c.id === id)?.hex ?? '#ffd166';

export const REACTION_EMOJIS = ['❤️', '😂', '🔥', '🎄', '👽', '💀', '🎁', '😱', '🥹', '🍕'];

export const CAOS_EFFECTS: { id: CaosEffectId; label: string; emoji: string }[] = [
  { id: 'disco', label: 'Fiebre disco', emoji: '🪩' },
  { id: 'terremoto', label: 'Terremoto', emoji: '🌍' },
  { id: 'ventisca', label: 'Ventisca extrema', emoji: '🌨️' },
  { id: 'gigante', label: 'Árbol gigante', emoji: '🦖' },
  { id: 'enano', label: 'Árbol mini', emoji: '🐜' },
  { id: 'giro', label: 'Turbo giro', emoji: '🌀' },
  { id: 'arcoiris', label: 'Modo arcoíris', emoji: '🌈' },
  { id: 'alien', label: 'Invasión alien', emoji: '👽' },
  { id: 'confeti', label: 'Lluvia de confeti', emoji: '🎊' },
];

export const CAOS_MAP = Object.fromEntries(
  CAOS_EFFECTS.map((e) => [e.id, e]),
) as unknown as Record<CaosEffectId, { label: string; emoji: string }>;

/* ------------------------------------------------------------------ */
/*  CONFIGURACIÓN                                                      */
/* ------------------------------------------------------------------ */

export const DEFAULT_CONFIG: TreeConfig = {
  version: 1,
  shape: 'clasico',
  palette: 'verde',
  topper: 'estrella',
  ornaments: 'mix',
  ornamentFinish: 'ceramica',
  ornamentDensity: 62,
  lightStyle: 'espiral',
  lightMode: 'secuencial',
  lightColor: 'calidas',
  snow: 45,
  particles: 'estrellas',
  particleDensity: 70,
  base: 'nieve',
  background: 'pastel',
  music: 'navidad',
  autoRotate: true,
};

export function resolveConfig(raw: unknown): TreeConfig {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<TreeConfig>;
  const valid = <T extends string>(value: unknown, list: readonly { id: T }[], fallback: T): T =>
    list.some((o) => o.id === value) ? (value as T) : fallback;
  const paletteKeys = Object.keys(PALETTES) as PaletteId[];
  const bgKeys = Object.keys(BACKGROUNDS) as BgId[];
  const lightKeys = Object.keys(LIGHT_COLORS) as LightColorId[];
  const rawOrn = r.ornaments === ('luces' as unknown) ? 'bolas' : r.ornaments;
  return {
    version: 1,
    shape: valid(r.shape, SHAPES, DEFAULT_CONFIG.shape),
    palette: paletteKeys.includes(r.palette as PaletteId) ? (r.palette as PaletteId) : DEFAULT_CONFIG.palette,
    topper: valid(r.topper, TOPPERS, DEFAULT_CONFIG.topper),
    ornaments: valid(rawOrn, ORNAMENT_OPTIONS, DEFAULT_CONFIG.ornaments),
    ornamentFinish: valid((r as Record<string, unknown>).ornamentFinish, ORNAMENT_FINISHES, DEFAULT_CONFIG.ornamentFinish),
    ornamentDensity: clamp(Number.isFinite(r.ornamentDensity) ? Number(r.ornamentDensity) : 62, 0, 100),
    lightStyle: valid(r.lightStyle, LIGHT_STYLES, DEFAULT_CONFIG.lightStyle),
    lightMode: valid(r.lightMode, LIGHT_MODES, DEFAULT_CONFIG.lightMode),
    lightColor: lightKeys.includes(r.lightColor as LightColorId) ? (r.lightColor as LightColorId) : DEFAULT_CONFIG.lightColor,
    snow: clamp(Number.isFinite(r.snow) ? Number(r.snow) : 55, 0, 100),
    particles: valid(r.particles, PARTICLES, DEFAULT_CONFIG.particles),
    particleDensity: clamp(Number.isFinite(r.particleDensity) ? Number(r.particleDensity) : 70, 0, 100),
    base: valid(r.base, BASES, DEFAULT_CONFIG.base),
    background: bgKeys.includes(r.background as BgId) ? (r.background as BgId) : DEFAULT_CONFIG.background,
    music: valid(r.music, MUSIC_OPTIONS, DEFAULT_CONFIG.music),
    autoRotate: r.autoRotate !== false,
  };
}

/* ------------------------------------------------------------------ */
/*  PRESETS Y ALEATORIZADOR                                            */
/* ------------------------------------------------------------------ */

export interface PresetDef {
  id: string;
  label: string;
  emoji: string;
  config: TreeConfig;
}

const preset = (id: string, label: string, emoji: string, patch: Partial<TreeConfig>): PresetDef => ({
  id,
  label,
  emoji,
  config: { ...DEFAULT_CONFIG, ...patch },
});

export const PRESETS: PresetDef[] = [
  preset('pastel', 'Clásico pastel', '🕊️', {
    shape: 'clasico',
    palette: 'verde',
    topper: 'estrella',
    ornaments: 'mix',
    ornamentFinish: 'ceramica',
    ornamentDensity: 62,
    lightStyle: 'espiral',
    lightMode: 'secuencial',
    lightColor: 'calidas',
    snow: 45,
    particles: 'estrellas',
    particleDensity: 60,
    base: 'nieve',
    background: 'pastel',
    music: 'navidad',
    autoRotate: true,
  }),
  preset('nordico', 'Nórdico', '❄️', {
    shape: 'esbelto',
    palette: 'nordico',
    topper: 'estrella',
    ornaments: 'bolas',
ornamentFinish: 'ceramica',
    ornamentDensity: 46,
    lightStyle: 'espiral',
    lightMode: 'secuencial',
    lightColor: 'frias',
    snow: 75,
    particles: 'burbujas',
    particleDensity: 55,
    base: 'nieve',
    background: 'cielo',
    music: 'lofi',
    autoRotate: true,
  }),
  preset('sakura', 'Sakura', '🌸', {
    shape: 'nube',
    palette: 'sakura',
    topper: 'corazon',
    ornaments: 'bolas',
ornamentFinish: 'ceramica',
    ornamentDensity: 56,
    lightStyle: 'puntos',
    lightMode: 'parpadeo',
    lightColor: 'moradas',
    snow: 30,
    particles: 'estrellas',
    particleDensity: 55,
    base: 'pasto',
    background: 'durazno',
    music: 'lofi',
    autoRotate: true,
  }),
  preset('menta', 'Menta', '🌿', {
    shape: 'clasico',
    palette: 'menta',
    topper: 'corona',
    ornaments: 'mix',
ornamentFinish: 'ceramica',
    ornamentDensity: 55,
    lightStyle: 'puntos',
    lightMode: 'aleatorio',
    lightColor: 'doradas',
    snow: 40,
    particles: 'burbujas',
    particleDensity: 50,
    base: 'pasto',
    background: 'menta',
    music: 'lofi',
    autoRotate: true,
  }),
  preset('dorado', 'Dorado', '🏆', {
    shape: 'minimal',
    palette: 'dorado',
    topper: 'corona',
    ornaments: 'estrellas',
ornamentFinish: 'ceramica',
    ornamentDensity: 48,
    lightStyle: 'espiral',
    lightMode: 'secuencial',
    lightColor: 'doradas',
    snow: 20,
    particles: 'estrellas',
    particleDensity: 45,
    base: 'tapete',
    background: 'pastel',
    music: 'navidad',
    autoRotate: true,
  }),
  preset('voxel', 'Voxel retro', '🕹️', {
    shape: 'voxel',
    palette: 'verde',
    topper: 'estrella',
    ornaments: 'ninguno',
ornamentFinish: 'ceramica',
    ornamentDensity: 50,
    lightStyle: 'puntos',
    lightMode: 'parpadeo',
    lightColor: 'rgb',
    snow: 20,
    particles: 'confeti',
    particleDensity: 50,
    base: 'madera',
    background: 'matrix',
    music: 'lofi',
    autoRotate: true,
  }),
  preset('neon', 'Neón cyber', '🌆', {
    shape: 'neon',
    palette: 'neon',
    topper: 'estrella_neon',
    ornaments: 'estrellas',
ornamentFinish: 'ceramica',
    ornamentDensity: 55,
    lightStyle: 'puntos',
    lightMode: 'aleatorio',
    lightColor: 'rgb',
    snow: 0,
    particles: 'estrellas',
    particleDensity: 65,
    base: 'hielo',
    background: 'discoteca',
    music: 'lofi',
    autoRotate: true,
  }),
  preset('alien', 'Alien', '👽', {
    shape: 'clasico',
    palette: 'alien',
    topper: 'bola',
    ornaments: 'bolas',
ornamentFinish: 'ceramica',
    ornamentDensity: 70,
    lightStyle: 'espiral',
    lightMode: 'secuencial',
    lightColor: 'verdes',
    snow: 0,
    particles: 'burbujas',
    particleDensity: 65,
    base: 'hielo',
    background: 'espacio',
    music: 'lofi',
    autoRotate: true,
  }),
  preset('fiesta', 'Fiesta', '🪩', {
    shape: 'nube',
    palette: 'candy',
    topper: 'corona',
    ornaments: 'mix',
ornamentFinish: 'ceramica',
    ornamentDensity: 75,
    lightStyle: 'puntos',
    lightMode: 'aleatorio',
    lightColor: 'rgb',
    snow: 0,
    particles: 'confeti',
    particleDensity: 70,
    base: 'tapete',
    background: 'discoteca',
    music: 'lofi',
    autoRotate: true,
  }),
  preset('infierno', 'Villano', '😈', {
    shape: 'minimal',
    palette: 'fuego',
    topper: 'punta',
    ornaments: 'bolas',
ornamentFinish: 'ceramica',
    ornamentDensity: 60,
    lightStyle: 'espiral',
    lightMode: 'parpadeo',
    lightColor: 'rojas',
    snow: 0,
    particles: 'ninguna',
    particleDensity: 50,
    base: 'madera',
    background: 'infierno',
    music: 'lofi',
    autoRotate: true,
  }),
];

export function makeRandomConfig(): TreeConfig {
  const lightChoices: LightColorId[] = ['calidas', 'frias', 'rgb', 'rojas', 'verdes', 'moradas', 'doradas'];
  const bgChoices = Object.keys(BACKGROUNDS) as BgId[];
  return {
    version: 1,
    shape: pick(SHAPES, Math.random).id,
    palette: pick(Object.keys(PALETTES) as PaletteId[], Math.random),
    topper: pick(TOPPERS, Math.random).id,
    ornaments: pick(ORNAMENT_OPTIONS, Math.random).id,
    ornamentFinish: pick(['ceramica', 'brillante', 'metalico', 'mate'] as const, Math.random),
    ornamentDensity: Math.round(40 + Math.random() * 55),
    lightStyle: pick(LIGHT_STYLES, Math.random).id,
    lightMode: pick(LIGHT_MODES, Math.random).id,
    lightColor: pick(lightChoices, Math.random),
    snow: pick([0, 25, 50, 75, 100], Math.random),
    particles: pick(PARTICLES, Math.random).id,
    particleDensity: pick([35, 55, 70, 85, 100], Math.random),
    base: pick(BASES, Math.random).id,
    background: pick(bgChoices, Math.random),
    music: pick(MUSIC_OPTIONS, Math.random).id,
    autoRotate: Math.random() > 0.2,
  };
}

/** Próximo 25 de diciembre (00:00 hora local). Si ya pasó (más de un día), siguiente año. */
export function nextChristmas(now: Date = new Date()): Date {
  let year = now.getFullYear();
  let xmas = new Date(year, 11, 25, 0, 0, 0, 0);
  if (now.getTime() - xmas.getTime() > 24 * 60 * 60 * 1000) {
    year += 1;
    xmas = new Date(year, 11, 25, 0, 0, 0, 0);
  }
  return xmas;
}

export function formatDateLong(iso: string): string {
  const d = new Date(iso);
  try {
    return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return d.toLocaleDateString();
  }
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  try {
    return d.toLocaleString('es-MX', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return d.toLocaleString();
  }
}

/** Convierte fecha local a valor para <input type="datetime-local"> */
export function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
