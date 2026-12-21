// Pequeños helpers de localStorage para recordar el código de dueño y el nombre.

const OWNER_PREFIX = 'ac_owner_';
const MY_TREES_KEY = 'ac_my_trees';
const NAME_KEY = 'ac_name';

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* modo incógnito / storage lleno: ni modo */
  }
}

export function saveOwnerCode(slug: string, code: string) {
  safeSet(OWNER_PREFIX + slug, code);
  try {
    const list = getMyTrees().filter((s) => s !== slug);
    safeSet(MY_TREES_KEY, JSON.stringify([slug, ...list].slice(0, 30)));
  } catch {
    /* ignore */
  }
}

export function getOwnerCode(slug: string): string | null {
  return safeGet(OWNER_PREFIX + slug);
}

export function forgetOwnerCode(slug: string) {
  try {
    window.localStorage.removeItem(OWNER_PREFIX + slug);
    const list = getMyTrees().filter((s) => s !== slug);
    safeSet(MY_TREES_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export function getMyTrees(): string[] {
  try {
    const raw = safeGet(MY_TREES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function getSavedName(): string {
  return safeGet(NAME_KEY) ?? '';
}

export function saveName(name: string) {
  const clean = name.trim().slice(0, 24);
  if (clean) safeSet(NAME_KEY, clean);
}

export function normalizeCode(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length > 4) return `${clean.slice(0, 4)}-${clean.slice(4, 8)}`;
  return clean;
}
