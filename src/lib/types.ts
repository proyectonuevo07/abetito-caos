export type ShapeId = 'clasico' | 'esbelto' | 'nube' | 'voxel' | 'neon' | 'minimal';

export type PaletteId =
  | 'verde'
  | 'bosque'
  | 'nordico'
  | 'sakura'
  | 'neon'
  | 'alien'
  | 'fuego'
  | 'dorado'
  | 'carbon'
  | 'arcoiris'
  | 'candy'
  | 'oceano'
  | 'menta'
  | 'durazno';

export type TopperId =
  | 'estrella'
  | 'estrella_neon'
  | 'corona'
  | 'corazon'
  | 'luna'
  | 'copo'
  | 'lazo'
  | 'bola'
  | 'punta'
  | 'ninguno';

export type OrnamentId = 'mix' | 'bolas' | 'estrellas' | 'copos' | 'ninguno';
export type OrnamentFinishId = 'mate' | 'brillante' | 'metalico' | 'ceramica';
export type LightStyleId = 'ninguna' | 'espiral' | 'puntos';
export type LightModeId = 'fijo' | 'parpadeo' | 'secuencial' | 'aleatorio';
export type LightColorId = 'calidas' | 'frias' | 'rgb' | 'rojas' | 'verdes' | 'moradas' | 'doradas';
export type BaseId = 'nieve' | 'pasto' | 'tapete' | 'madera' | 'hielo' | 'arena' | 'terrazo' | 'galaxia' | 'ninguna';
export type BgId =
  | 'pastel'
  | 'menta'
  | 'cielo'
  | 'durazno'
  | 'noche'
  | 'aurora'
  | 'atardecer'
  | 'espacio'
  | 'candy'
  | 'matrix'
  | 'discoteca'
  | 'infierno';
export type ParticleId = 'ninguna' | 'estrellas' | 'confeti' | 'burbujas';
export type MusicId = 'ninguna' | 'navidad' | 'lofi';

export type GiftTypeId = 'normal' | 'carta' | 'musica' | 'dorado' | 'bomba' | 'carbon';
export type SongId = 'navidad' | 'lofi';

export type CaosEffectId =
  | 'disco'
  | 'terremoto'
  | 'ventisca'
  | 'gigante'
  | 'enano'
  | 'giro'
  | 'arcoiris'
  | 'alien'
  | 'confeti';

export interface TreeConfig {
  version: 1;
  shape: ShapeId;
  palette: PaletteId;
  topper: TopperId;
  ornaments: OrnamentId;
  ornamentFinish: OrnamentFinishId;
  ornamentDensity: number; // 0..100
  lightStyle: LightStyleId;
  lightMode: LightModeId;
  lightColor: LightColorId;
  snow: number; // 0..100
  particles: ParticleId;
  particleDensity: number; // 0..100
  base: BaseId;
  background: BgId;
  music: MusicId;
  autoRotate: boolean;
}

export interface GiftRecord {
  id: string;
  tree_id: string;
  author_name: string;
  gift_type: GiftTypeId;
  wrap_color: string;
  ribbon_color: string;
  song: SongId | null;
  created_at: string;
  opened_at: string | null;
}

export interface TreeRecord {
  id: string;
  slug: string;
  title: string;
  message: string;
  config: TreeConfig;
  open_at: string;
  created_at: string;
  gifts_count: number;
}

export interface TreeInput {
  title: string;
  message: string;
  config: TreeConfig;
  open_at: string;
}

export interface GiftInput {
  author_name: string;
  message: string;
  gift_type: GiftTypeId;
  wrap_color: string;
  ribbon_color: string;
  song: SongId | null;
}

export interface OpenedGift {
  gift_id: string;
  message: string;
  opened_at: string;
  by_owner: boolean;
  just_opened: boolean;
}

export type BackendMode = 'supabase' | 'local';

export type BackendErrorCode =
  | 'locked'
  | 'bad_code'
  | 'not_found'
  | 'rate_limited'
  | 'too_many'
  | 'invalid'
  | 'network'
  | 'unknown';

export interface GiftHandlers {
  onInsert: (gift: GiftRecord) => void;
  onUpdate: (gift: GiftRecord) => void;
  onDelete: (giftId: string) => void;
}

export interface Backend {
  mode: BackendMode;
  createTree(input: TreeInput): Promise<{ slug: string; code: string }>;
  getTree(slug: string): Promise<TreeRecord | null>;
  getTreeByCode(code: string): Promise<TreeRecord | null>;
  updateTree(slug: string, code: string, input: TreeInput): Promise<TreeRecord>;
  getGifts(tree: Pick<TreeRecord, 'id' | 'slug'>): Promise<GiftRecord[]>;
  addGift(slug: string, input: GiftInput): Promise<GiftRecord>;
  openGift(slug: string, giftId: string, code?: string): Promise<OpenedGift>;
  deleteGift(slug: string, giftId: string, code: string): Promise<void>;
  subscribeGifts(tree: Pick<TreeRecord, 'id' | 'slug'>, handlers: GiftHandlers): () => void;
  subscribeReactions(slug: string, cb: (emoji: string) => void): () => void;
  sendReaction(slug: string, emoji: string): void;
}
