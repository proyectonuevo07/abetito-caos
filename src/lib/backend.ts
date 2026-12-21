import type { Backend, BackendMode } from './types';
import { LocalBackend } from './localBackend';
import { SupabaseBackend } from './supabaseBackend';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export const backendMode: BackendMode = url && anonKey ? 'supabase' : 'local';

export const backend: Backend = backendMode === 'supabase' ? new SupabaseBackend(url!, anonKey!) : new LocalBackend();
