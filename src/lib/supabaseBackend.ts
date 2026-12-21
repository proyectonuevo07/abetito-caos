// Backend real con Supabase (Postgres + Realtime). Requiere haber ejecutado
// supabase/schema.sql y tener VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  Backend,
  GiftHandlers,
  GiftInput,
  GiftRecord,
  OpenedGift,
  TreeInput,
  TreeRecord,
} from './types';
import { BackendError, mapError } from './errors';

type Channel = ReturnType<SupabaseClient['channel']>;

function asTree(row: unknown): TreeRecord | null {
  if (!row || typeof row !== 'object') return null;
  const r = row as TreeRecord;
  if (!r.slug) return null;
  return {
    id: r.id,
    slug: r.slug,
    title: r.title ?? 'Mi árbol',
    message: r.message ?? '',
    config: r.config,
    open_at: r.open_at,
    created_at: r.created_at,
    gifts_count: Number(r.gifts_count ?? 0),
  };
}

function asGift(row: unknown): GiftRecord {
  const r = row as GiftRecord;
  return {
    id: r.id,
    tree_id: r.tree_id,
    author_name: r.author_name,
    gift_type: r.gift_type,
    wrap_color: r.wrap_color,
    ribbon_color: r.ribbon_color,
    song: r.song ?? null,
    created_at: r.created_at,
    opened_at: r.opened_at ?? null,
  };
}

export class SupabaseBackend implements Backend {
  mode = 'supabase' as const;
  private sb: SupabaseClient;
  private reactionChannels = new Map<string, Channel>();

  constructor(url: string, anonKey: string) {
    this.sb = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }

  async createTree(input: TreeInput): Promise<{ slug: string; code: string }> {
    const { data, error } = await this.sb.rpc('create_tree', {
      p_title: input.title,
      p_message: input.message,
      p_config: input.config,
      p_open_at: input.open_at,
    });
    if (error) throw mapError(error);
    const row = data as { slug?: string; code?: string } | null;
    if (!row?.slug || !row?.code) throw new BackendError('unknown', 'Respuesta inesperada de Supabase');
    return { slug: row.slug, code: row.code };
  }

  async getTree(slug: string): Promise<TreeRecord | null> {
    const { data, error } = await this.sb.from('trees').select('*').eq('slug', slug).maybeSingle();
    if (error) throw mapError(error);
    return asTree(data);
  }

  async getTreeByCode(code: string): Promise<TreeRecord | null> {
    const { data, error } = await this.sb.rpc('get_tree_by_code', { p_code: code });
    if (error) throw mapError(error);
    return asTree(data);
  }

  async updateTree(slug: string, code: string, input: TreeInput): Promise<TreeRecord> {
    const { data, error } = await this.sb.rpc('update_tree', {
      p_slug: slug,
      p_code: code,
      p_title: input.title,
      p_message: input.message,
      p_config: input.config,
      p_open_at: input.open_at,
    });
    if (error) throw mapError(error);
    const tree = asTree(data);
    if (!tree) throw new BackendError('unknown', 'Respuesta inesperada de Supabase');
    return tree;
  }

  async getGifts(tree: Pick<TreeRecord, 'id' | 'slug'>): Promise<GiftRecord[]> {
    const { data, error } = await this.sb
      .from('gifts')
      .select('*')
      .eq('tree_id', tree.id)
      .order('created_at', { ascending: true });
    if (error) throw mapError(error);
    return (data ?? []).map(asGift);
  }

  async addGift(slug: string, input: GiftInput): Promise<GiftRecord> {
    const { data, error } = await this.sb.rpc('add_gift', {
      p_slug: slug,
      p_author: input.author_name,
      p_message: input.message,
      p_type: input.gift_type,
      p_wrap: input.wrap_color,
      p_ribbon: input.ribbon_color,
      p_song: input.song,
    });
    if (error) throw mapError(error);
    return asGift(data);
  }

  async openGift(slug: string, giftId: string, code?: string): Promise<OpenedGift> {
    const { data, error } = await this.sb.rpc('open_gift', {
      p_slug: slug,
      p_gift_id: giftId,
      p_code: code ?? null,
    });
    if (error) throw mapError(error);
    const r = data as OpenedGift | null;
    if (!r) throw new BackendError('unknown', 'Respuesta inesperada de Supabase');
    return {
      gift_id: r.gift_id ?? giftId,
      message: r.message ?? '',
      opened_at: r.opened_at,
      by_owner: !!r.by_owner,
      just_opened: !!r.just_opened,
    };
  }

  async deleteGift(slug: string, giftId: string, code: string): Promise<void> {
    const { error } = await this.sb.rpc('delete_gift', {
      p_slug: slug,
      p_gift_id: giftId,
      p_code: code,
    });
    if (error) throw mapError(error);
  }

  subscribeGifts(tree: Pick<TreeRecord, 'id' | 'slug'>, handlers: GiftHandlers): () => void {
    const channel = this.sb
      .channel(`gifts:${tree.id}:${Math.random().toString(36).slice(2, 8)}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'gifts', filter: `tree_id=eq.${tree.id}` },
        (payload) => handlers.onInsert(asGift(payload.new)),
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'gifts', filter: `tree_id=eq.${tree.id}` },
        (payload) => handlers.onUpdate(asGift(payload.new)),
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'gifts', filter: `tree_id=eq.${tree.id}` },
        (payload) => {
          const old = payload.old as Partial<GiftRecord> | null;
          if (old?.id) handlers.onDelete(old.id);
        },
      )
      .subscribe();
    return () => {
      void this.sb.removeChannel(channel);
    };
  }

  subscribeReactions(slug: string, cb: (emoji: string) => void): () => void {
    const name = `reactions:${slug}`;
    const channel = this.sb
      .channel(name, { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'reaction' }, (payload) => {
        const emoji = (payload.payload as { emoji?: string } | null)?.emoji;
        if (emoji) cb(emoji);
      })
      .subscribe();
    this.reactionChannels.set(slug, channel);
    return () => {
      if (this.reactionChannels.get(slug) === channel) this.reactionChannels.delete(slug);
      void this.sb.removeChannel(channel);
    };
  }

  sendReaction(slug: string, emoji: string): void {
    const channel = this.reactionChannels.get(slug);
    if (!channel) return;
    void channel.send({ type: 'broadcast', event: 'reaction', payload: { emoji } });
  }
}
