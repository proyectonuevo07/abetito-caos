// Backend de demostración: guarda todo en localStorage del navegador.
// Sirve para probar la app sin Supabase. La "tiempo real" funciona entre
// pestañas del mismo navegador con BroadcastChannel.

import type {
  Backend,
  GiftHandlers,
  GiftInput,
  GiftRecord,
  OpenedGift,
  TreeInput,
  TreeRecord,
} from './types';
import { BackendError } from './errors';
import { randomCode, randomSlug } from './random';

interface LocalTree extends TreeRecord {
  code: string;
}

interface LocalDB {
  trees: Record<string, LocalTree>;
  gifts: Record<string, GiftRecord[]>;
  secrets: Record<string, string>;
}

const DB_KEY = 'ac_local_db_v1';
const BUS_NAME = 'ac_local_bus_v1';

type BusMsg =
  | { kind: 'gift-insert'; slug: string; gift: GiftRecord }
  | { kind: 'gift-update'; slug: string; gift: GiftRecord }
  | { kind: 'gift-delete'; slug: string; giftId: string }
  | { kind: 'reaction'; slug: string; emoji: string };

function emptyDB(): LocalDB {
  return { trees: {}, gifts: {}, secrets: {} };
}

function load(): LocalDB {
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (!raw) return emptyDB();
    const parsed = JSON.parse(raw) as Partial<LocalDB>;
    return {
      trees: parsed.trees ?? {},
      gifts: parsed.gifts ?? {},
      secrets: parsed.secrets ?? {},
    };
  } catch {
    return emptyDB();
  }
}

function save(db: LocalDB) {
  try {
    window.localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    /* ignora */
  }
}

function uuid(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return 'loc-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
}

const delay = (ms = 70) => new Promise<void>((r) => setTimeout(r, ms));

function publicTree(t: LocalTree): TreeRecord {
  const { code: _code, ...rest } = t;
  return rest;
}

export class LocalBackend implements Backend {
  mode = 'local' as const;
  private bc: BroadcastChannel | null = null;
  private giftSubs = new Map<string, Set<GiftHandlers>>();
  private reactionSubs = new Map<string, Set<(emoji: string) => void>>();

  constructor() {
    try {
      this.bc = new BroadcastChannel(BUS_NAME);
      this.bc.onmessage = (ev: MessageEvent) => this.onBus(ev.data as BusMsg);
    } catch {
      this.bc = null;
    }
  }

  private post(msg: BusMsg) {
    try {
      this.bc?.postMessage(msg);
    } catch {
      /* ignora */
    }
  }

  private onBus(msg: BusMsg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.kind === 'reaction') {
      this.reactionSubs.get(msg.slug)?.forEach((cb) => cb(msg.emoji));
      return;
    }
    const subs = this.giftSubs.get(msg.slug);
    if (!subs) return;
    subs.forEach((h) => {
      if (msg.kind === 'gift-insert') h.onInsert(msg.gift);
      else if (msg.kind === 'gift-update') h.onUpdate(msg.gift);
      else if (msg.kind === 'gift-delete') h.onDelete(msg.giftId);
    });
  }

  async createTree(input: TreeInput): Promise<{ slug: string; code: string }> {
    await delay();
    const db = load();
    let slug = randomSlug();
    while (db.trees[slug]) slug = randomSlug();
    let code = randomCode();
    while (Object.values(db.trees).some((t) => t.code === code)) code = randomCode();
    const title = input.title.trim().slice(0, 40) || 'Mi árbol';
    const tree: LocalTree = {
      id: uuid(),
      slug,
      title,
      message: (input.message ?? '').slice(0, 200),
      config: input.config,
      open_at: input.open_at,
      created_at: new Date().toISOString(),
      gifts_count: 0,
      code,
    };
    db.trees[slug] = tree;
    db.gifts[slug] = [];
    save(db);
    return { slug, code };
  }

  async getTree(slug: string): Promise<TreeRecord | null> {
    await delay(40);
    const db = load();
    const t = db.trees[slug];
    return t ? publicTree(t) : null;
  }

  async getTreeByCode(code: string): Promise<TreeRecord | null> {
    await delay(60);
    const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const db = load();
    const t = Object.values(db.trees).find((x) => x.code.replace('-', '') === clean);
    return t ? publicTree(t) : null;
  }

  async updateTree(slug: string, code: string, input: TreeInput): Promise<TreeRecord> {
    await delay();
    const db = load();
    const t = db.trees[slug];
    if (!t) throw new BackendError('not_found');
    if (!code || t.code.replace('-', '') !== code.toUpperCase().replace(/[^A-Z0-9]/g, '')) {
      throw new BackendError('bad_code');
    }
    t.title = input.title.trim().slice(0, 40) || t.title;
    t.message = (input.message ?? '').slice(0, 200);
    t.config = input.config;
    t.open_at = input.open_at;
    save(db);
    return publicTree(t);
  }

  async getGifts(tree: Pick<TreeRecord, 'id' | 'slug'>): Promise<GiftRecord[]> {
    await delay(40);
    const db = load();
    return [...(db.gifts[tree.slug] ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));
  }

  async addGift(slug: string, input: GiftInput): Promise<GiftRecord> {
    await delay(120);
    const db = load();
    const t = db.trees[slug];
    if (!t) throw new BackendError('not_found');
    const author = input.author_name.trim().slice(0, 24);
    const message = input.message.trim().slice(0, 600);
    if (!author) throw new BackendError('invalid', 'falta tu nombre');
    if (!message) throw new BackendError('invalid', 'el mensaje está vacío');
    const list = db.gifts[slug] ?? (db.gifts[slug] = []);
    if (list.length >= 150) throw new BackendError('too_many');
    const now = Date.now();
    const recent = list.filter((g) => now - new Date(g.created_at).getTime() < 20_000).length;
    if (recent >= 12) throw new BackendError('rate_limited');

    const gift: GiftRecord = {
      id: uuid(),
      tree_id: t.id,
      author_name: author,
      gift_type: input.gift_type,
      wrap_color: input.wrap_color,
      ribbon_color: input.ribbon_color,
      song: input.song,
      created_at: new Date(now).toISOString(),
      opened_at: null,
    };
    list.push(gift);
    db.secrets[gift.id] = message;
    t.gifts_count = list.length;
    save(db);
    this.post({ kind: 'gift-insert', slug, gift });
    return gift;
  }

  async openGift(slug: string, giftId: string, code?: string): Promise<OpenedGift> {
    await delay(110);
    const db = load();
    const t = db.trees[slug];
    if (!t) throw new BackendError('not_found');
    const gift = (db.gifts[slug] ?? []).find((g) => g.id === giftId);
    if (!gift) throw new BackendError('not_found');
    const clean = (code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const isOwner = clean.length > 0 && clean === t.code.replace('-', '');
    if (!isOwner && Date.now() < new Date(t.open_at).getTime()) {
      throw new BackendError('locked');
    }
    const secret = db.secrets[giftId] ?? '';
    const justOpened = gift.opened_at === null;
    if (justOpened) {
      gift.opened_at = new Date().toISOString();
      save(db);
      this.post({ kind: 'gift-update', slug, gift: { ...gift } });
    }
    return {
      gift_id: giftId,
      message: secret,
      opened_at: gift.opened_at ?? new Date().toISOString(),
      by_owner: isOwner,
      just_opened: justOpened,
    };
  }

  async deleteGift(slug: string, giftId: string, code: string): Promise<void> {
    await delay();
    const db = load();
    const t = db.trees[slug];
    if (!t) throw new BackendError('not_found');
    const clean = (code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean !== t.code.replace('-', '')) throw new BackendError('bad_code');
    const list = db.gifts[slug] ?? [];
    db.gifts[slug] = list.filter((g) => g.id !== giftId);
    delete db.secrets[giftId];
    t.gifts_count = db.gifts[slug].length;
    save(db);
    this.post({ kind: 'gift-delete', slug, giftId });
  }

  subscribeGifts(tree: Pick<TreeRecord, 'id' | 'slug'>, handlers: GiftHandlers): () => void {
    const slug = tree.slug;
    let set = this.giftSubs.get(slug);
    if (!set) {
      set = new Set();
      this.giftSubs.set(slug, set);
    }
    set.add(handlers);
    return () => {
      set?.delete(handlers);
      if (set && set.size === 0) this.giftSubs.delete(slug);
    };
  }

  subscribeReactions(slug: string, cb: (emoji: string) => void): () => void {
    let set = this.reactionSubs.get(slug);
    if (!set) {
      set = new Set();
      this.reactionSubs.set(slug, set);
    }
    set.add(cb);
    return () => {
      set?.delete(cb);
      if (set && set.size === 0) this.reactionSubs.delete(slug);
    };
  }

  sendReaction(slug: string, emoji: string): void {
    this.post({ kind: 'reaction', slug, emoji });
  }
}
