import type { BackendErrorCode } from './types';

export class BackendError extends Error {
  code: BackendErrorCode;
  constructor(code: BackendErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'BackendError';
    this.code = code;
  }
}

const KNOWN: BackendErrorCode[] = [
  'locked',
  'bad_code',
  'not_found',
  'rate_limited',
  'too_many',
  'invalid',
  'network',
  'unknown',
];

/** Convierte errores de Supabase / red en un BackendError con código conocido. */
export function mapError(error: unknown): BackendError {
  if (error instanceof BackendError) return error;
  const e = error as { message?: string; code?: string; details?: string; hint?: string } | null;
  const raw = `${e?.message ?? ''} ${e?.details ?? ''}`.toLowerCase();
  for (const code of KNOWN) {
    if (raw.includes(code)) {
      const detail = (e?.message ?? '').replace(new RegExp(`.*?${code}:?\\s*`, 'i'), '').trim();
      return new BackendError(code, detail || undefined);
    }
  }
  // Errores típicos de red / Supabase caído
  if (
    raw.includes('fetch') ||
    raw.includes('network') ||
    raw.includes('failed to fetch') ||
    raw.includes('load failed') ||
    e?.code === 'PGRST000' ||
    e?.code === 'PGRST001'
  ) {
    return new BackendError('network');
  }
  return new BackendError('unknown', e?.message);
}

export function friendlyError(error: unknown): string {
  const code = error instanceof BackendError ? error.code : 'unknown';
  const detail = error instanceof Error ? error.message : '';
  switch (code) {
    case 'locked':
      return '🔒 Este regalito aún no se puede abrir.';
    case 'bad_code':
      return 'Ese código de dueño no es correcto.';
    case 'not_found':
      return 'No encontramos ese árbol o regalo.';
    case 'rate_limited':
      return '¡Calma! Demasiados regalos seguidos. Espera unos segundos.';
    case 'too_many':
      return 'Este árbol ya está lleno de regalos (máximo 150).';
    case 'invalid':
      return detail && detail !== 'invalid' ? `Revisa los datos: ${detail}` : 'Revisa los datos e intenta de nuevo.';
    case 'network':
      return 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.';
    default:
      return 'Algo salió mal. Intenta de nuevo.';
  }
}
