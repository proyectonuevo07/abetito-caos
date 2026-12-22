import type { BgId } from './types';
import { BACKGROUNDS } from './presets';

/* -------------------------------------------------------------------------- */
/*  Historia 9:16 (imagen y video en loop)                                    */
/* -------------------------------------------------------------------------- */

export interface StoryInput {
  canvas: HTMLCanvasElement;
  title: string;
  message: string;
  slug: string;
  link: string;
  bg: BgId;
  brand: string;
}

/** Dibuja un cuadro completo de historia 1080×1920 (escalable a 720×1280). */
function drawStoryFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  input: StoryInput,
  src: HTMLCanvasElement,
) {
  const k = W / 1080;
  const bg = BACKGROUNDS[input.bg] ?? BACKGROUNDS.pastel;
  const dark = bg.dark;
  const [c1, c2, c3] = bg.poster;

  // Fondo
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.55, c2);
  grad.addColorStop(1, c3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Estrellitas en fondos oscuros (deterministas para que el video no parpadee)
  if (dark) {
    let seed = 24681357;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 130; i++) {
      const x = rnd() * W;
      const y = rnd() * H * 0.82;
      const r = (rnd() * 2.4 + 0.6) * k;
      ctx.fillStyle = `rgba(255,255,255,${0.16 + rnd() * 0.5})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Render 3D en la parte superior
  if (src.width > 0 && src.height > 0) {
    const boxW = W;
    const boxH = Math.round(H * 0.68);
    const scale = Math.min(boxW / src.width, boxH / src.height);
    const dw = src.width * scale;
    const dh = src.height * scale;
    try {
      ctx.drawImage(src, (W - dw) / 2, (boxH - dh) / 2 - H * 0.015, dw, dh);
    } catch {
      /* si el navegador bloquea el canvas, seguimos con el fondo */
    }
  }

  // Degradado inferior para leer el texto
  const shadeStart = H * 0.48;
  const shade = ctx.createLinearGradient(0, shadeStart, 0, H);
  if (dark) {
    shade.addColorStop(0, 'rgba(4,6,18,0)');
    shade.addColorStop(0.45, 'rgba(4,6,18,0.84)');
    shade.addColorStop(1, 'rgba(4,6,18,0.97)');
  } else {
    shade.addColorStop(0, 'rgba(250,248,242,0)');
    shade.addColorStop(0.45, 'rgba(250,248,242,0.88)');
    shade.addColorStop(1, 'rgba(250,248,242,0.98)');
  }
  ctx.fillStyle = shade;
  ctx.fillRect(0, shadeStart, W, H - shadeStart);

  const ink = dark ? '#ffffff' : '#203026';
  const soft = dark ? '#e2e8f0' : '#425247';
  const faint = dark ? 'rgba(255,255,255,0.62)' : 'rgba(32,48,38,0.58)';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Título
  const rawName = input.title.trim() || 'Mi árbol';
  const title = rawName.toLowerCase().startsWith('el árbol de') ? rawName : `El árbol de ${rawName}`;
  const titleSize = fitFont(ctx, title, 600, 84 * k, 42 * k, W - 120 * k, FONT_DISPLAY);
  const titleY = Math.round(H * 0.14);
  ctx.save();
  ctx.shadowColor = dark ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.7)';
  ctx.shadowBlur = 18 * k;
  ctx.fillStyle = ink;
  ctx.font = `700 ${titleSize}px ${FONT_DISPLAY}`;
  ctx.fillText(title, W / 2, titleY);
  ctx.restore();  // Mensaje (máx. 2 líneas)
  let cursor = titleY + 22 * k;
  const message = input.message.trim();
  let consumed = 0;
  if (message) {
    ctx.font = `500 ${Math.round(34 * k)}px ${FONT_BODY}`;
    const lines = wrapLines(ctx, message, W - 150 * k, 2);
    ctx.fillStyle = soft;
    lines.forEach((line, i) => {
      ctx.fillText(line, W / 2, cursor + (34 + i * 44) * k);
    });
    consumed = 34 * k + lines.length * 44 * k;
  }

  // Regalitos decorativos
  const giftsY = Math.round(H * 0.79);
  const giftColors = ['#e86a7a','#7bc89a','#f3c45a','#8fb7ff','#f0a3c2','#ff9f7a'];
  const ribbonColors = ['#fff3bf','#ffffff','#d94f5c','#ffe08a','#8b5cf6','#ffffff'];
  const total = 6;
  const gw = 46 * k;
  const gap = 18 * k;
  const startX = W/2 - ((total*gw + (total-1)*gap)/2);
  for(let i=0;i<total;i++){
    const gx = startX + i*(gw+gap);
    const gy = giftsY + (i%2===0?0:-7*k);
    const gh = gw*0.78;
    ctx.fillStyle = giftColors[i];
    roundRect(ctx, gx, gy, gw, gh, 6*k); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    roundRect(ctx, gx, gy, gw, gh*0.28, 6*k); ctx.fill();
    ctx.fillStyle = ribbonColors[i];
    ctx.fillRect(gx + gw*0.42, gy, gw*0.16, gh);
    ctx.fillRect(gx, gy + gh*0.38, gw, gh*0.16);
    ctx.beginPath(); ctx.ellipse(gx+gw*0.35, gy-4*k, gw*0.16, gw*0.1, -0.4, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(gx+gw*0.65, gy-4*k, gw*0.16, gw*0.1, 0.4, 0, Math.PI*2); ctx.fill();
  }

  // Píldora con el link
  const pillTop = cursor + consumed + 20 * k;
  const pillH = 88 * k;
  const cleanLink = input.link.replace(/^https?:\/\//, '');
  let linkSize = Math.round(34 * k);
  ctx.font = `600 ${linkSize}px ${FONT_BODY}`;
  const maxTextW = W - 250 * k;
  while (ctx.measureText(cleanLink).width > maxTextW && linkSize > 20 * k) {
    linkSize -= 2;
    ctx.font = `600 ${linkSize}px ${FONT_BODY}`;
  }
  const linkTextW = ctx.measureText(cleanLink).width;
  const pillW = Math.min(W - 100 * k, Math.max(linkTextW + 76 * k, 360 * k));
  const pillX = (W - pillW) / 2;
  roundRect(ctx, pillX, pillTop, pillW, pillH, pillH / 2);
  ctx.fillStyle = dark ? 'rgba(255,255,255,0.16)' : '#2f6b4f';
  ctx.fill();
  if (dark) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2 * k;
    ctx.stroke();
  }
  ctx.fillStyle = dark ? '#ffd166' : '#f7f3e8';
  ctx.textBaseline = 'middle';
  ctx.fillText(cleanLink, W / 2, pillTop + pillH / 2 + 1 * k);
  ctx.textBaseline = 'alphabetic';

  // Llamada a la acción y marca
  const ctaY = pillTop + pillH + 52 * k;
  ctx.fillStyle = ink;
  ctx.font = `600 ${Math.round(30 * k)}px ${FONT_BODY}`;
  ctx.fillText('Toca el link de mi historia y déjame un regalo', W / 2, ctaY);

  ctx.fillStyle = faint;
  ctx.font = `500 ${Math.round(25 * k)}px ${FONT_BODY}`;
  ctx.fillText(`${input.brand} · árbol 3D`, W / 2, ctaY + 48 * k);
}

/** Crea el canvas de historia 9:16 (1080×1920) con el cuadro actual del árbol. */
export function makeStoryCanvas(input: StoryInput): HTMLCanvasElement | null {
  if (!input.canvas || input.canvas.width === 0 || input.canvas.height === 0) return null;
  const W = 1080;
  const H = 1920;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  drawStoryFrame(ctx, W, H, input, input.canvas);
  return c;
}

/** Devuelve la imagen de historia como PNG (Blob). */
export function storyImageBlob(input: StoryInput): Promise<Blob | null> {
  return new Promise((resolve) => {
    const c = makeStoryCanvas(input);
    if (!c) {
      resolve(null);
      return;
    }
    try {
      c.toBlob((blob) => resolve(blob), 'image/png');
    } catch {
      resolve(null);
    }
  });
}

export function storyImageFile(input: StoryInput): Promise<File | null> {
  return storyImageBlob(input).then((blob) => {
    if (!blob) return null;
    try {
      return new File([blob], `historia-${input.slug}.png`, { type: 'image/png' });
    } catch {
      return null;
    }
  });
}

/** URL de datos para previsualizar la historia dentro del modal. */
export function storyImageDataUrl(input: StoryInput): string | null {
  const c = makeStoryCanvas(input);
  if (!c) return null;
  try {
    return c.toDataURL('image/png');
  } catch {
    return null;
  }
}

/* ----------------------------- video loop 9:16 ---------------------------- */

const VIDEO_MIMES = [
  'video/mp4;codecs=avc1.42E01E',
  'video/mp4;codecs=avc1',
  'video/mp4',
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
];

export function pickStoryVideoMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const m of VIDEO_MIMES) {
    try {
      if (MediaRecorder.isTypeSupported(m)) return m;
    } catch {
      /* probamos el siguiente */
    }
  }
  return null;
}

export interface StoryClock {
  /**
   * Instante (performance.now()) en que arranca el vaivén. La escena 3D y el
   * compositor comparten este objeto: mientras valga 0 (o esté en el futuro) el
   * árbol se queda quieto en su pose inicial.
   */
  startAt: number;
}

export type StoryVideoPhase = 'arming' | 'sweeping' | 'closing';

export interface StoryVideoOptions extends StoryInput {
  /** Lienzo visible 9:16 (ya montado en el DOM) donde se compone cada cuadro. */
  out: HTMLCanvasElement;
  /** Reloj compartido con la escena 3D (el mismo objeto que usa SweepTurntable). */
  clock: StoryClock;
  /** Duración total del loop en ms (ida + vuelta). Por defecto 7200. */
  durationMs?: number;
  onProgress?: (progress: number, phase: StoryVideoPhase) => void;
}

export interface StoryVideoResult {
  blob: Blob;
  mime: string;
  ext: 'mp4' | 'webm';
  durationMs: number;
}

/**
 * Graba un video vertical (720×1280) de ~7 s que va y regresa (boomerang):
 * el árbol gira en un sentido y luego regresa al punto exacto de inicio, así
 * el final coincide con el primer cuadro y se puede repetir en loop sin corte.
 *
 * El canvas de salida debe estar visible en el DOM: los canvas fuera de
 * pantalla no producen cuadros para captureStream().
 */
export async function recordStoryVideo(opts: StoryVideoOptions): Promise<StoryVideoResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Tu navegador no soporta grabación de video');
  }
  if (!opts.canvas || opts.canvas.width === 0 || opts.canvas.height === 0) {
    throw new Error('El árbol todavía no está listo');
  }
  const out = opts.out;
  if (!out || !out.isConnected) {
    throw new Error('No se pudo preparar la vista previa del video');
  }
  const W = 720;
  const H = 1280;
  if (out.width !== W) out.width = W;
  if (out.height !== H) out.height = H;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('No se pudo crear el lienzo del video');
  if (typeof out.captureStream !== 'function') {
    throw new Error('Tu navegador no soporta captura de video');
  }

  drawStoryFrame(ctx, W, H, opts, opts.canvas);
  // Preferimos captura manual (requestFrame) para que cada cuadro compuesto
  // llegue al grabador aunque el equipo vaya lento. Si el navegador no la
  // soporta, captureStream(30) toma los cuadros automáticamente.
  const probe = out.captureStream(0);
  const probeTrack = probe.getVideoTracks()[0] as (MediaStreamTrack & { requestFrame?: () => void }) | undefined;
  let stream: MediaStream;
  let requestFrame: (() => void) | null = null;
  if (probeTrack && typeof probeTrack.requestFrame === 'function') {
    stream = probe;
    requestFrame = () => probeTrack.requestFrame?.();
  } else {
    probe.getTracks().forEach((t) => t.stop());
    stream = out.captureStream(30);
  }

  let recorder: MediaRecorder | null = null;
  let mime = '';
  for (const m of VIDEO_MIMES) {
    try {
      if (!MediaRecorder.isTypeSupported(m)) continue;
      const candidate = new MediaRecorder(stream, { mimeType: m, videoBitsPerSecond: 5_000_000 });
      recorder = candidate;
      mime = m;
      break;
    } catch {
      recorder = null;
    }
  }
  if (!recorder) {
    stream.getTracks().forEach((t) => t.stop());
    throw new Error('Tu navegador no puede grabar en ningún formato de video');
  }

  const chunks: Blob[] = [];
  let gotFirstChunk = false;
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
      gotFirstChunk = true;
    }
  };
  const stopped = new Promise<void>((resolve) => {
    recorder!.onstop = () => resolve();
  });

  const total = Math.max(2400, opts.durationMs ?? 7200);
  // Colita final: el árbol ya está quieto en su ángulo inicial, así el último
  // cuadro (y el loop) coincide con el primero aunque haya pocos cuadros.
  const tailMs = 320;

  // El grabador solo empieza a sellar el tiempo cuando recibe sus primeros
  // cuadros; en equipos lentos eso puede tardar. Mantenemos el árbol en su pose
  // inicial y pintamos cuadros estáticos hasta que la captura arranque, y hasta
  // entonces fijamos el reloj compartido. Así el video siempre empieza Y termina
  // en el mismo ángulo (loop sin salto) y dura lo que debe, aunque el equipo
  // vaya justo de fps.
  opts.clock.startAt = 0;
  recorder.start(200);
  const armStart = performance.now();
  const armMax = 2400;
  await new Promise<void>((resolve) => {
    const armTick = () => {
      drawStoryFrame(ctx, W, H, opts, opts.canvas);
      requestFrame?.();
      const now = performance.now();
      if ((gotFirstChunk && now - armStart >= 260) || now - armStart >= armMax) {
        resolve();
        return;
      }
      window.requestAnimationFrame(armTick);
    };
    opts.onProgress?.(0, 'arming');
    window.requestAnimationFrame(armTick);
  });
  opts.clock.startAt = performance.now() + 140;

  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = performance.now() - opts.clock.startAt;
      const progress = Math.min(1, Math.max(0, elapsed / total));
      drawStoryFrame(ctx, W, H, opts, opts.canvas);
      requestFrame?.();
      if (elapsed >= total + tailMs) {
        // Último cuadro fijo (ya con el árbol de vuelta en su posición inicial),
        // con un respiro para que el grabador lo alcance a sellar.
        opts.onProgress?.(progress, 'closing');
        drawStoryFrame(ctx, W, H, opts, opts.canvas);
        requestFrame?.();
        window.setTimeout(resolve, 160);
        return;
      }
      opts.onProgress?.(progress, 'sweeping');
      window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  });

  recorder.stop();
  await stopped;
  stream.getTracks().forEach((t) => t.stop());

  return {
    blob: new Blob(chunks, { type: mime.split(';')[0] }),
    mime,
    ext: mime.includes('mp4') ? 'mp4' : 'webm',
    durationMs: total,
  };
}

export interface PosterInput {
  canvas: HTMLCanvasElement;
  title: string;
  message: string;
  slug: string;
  bg: BgId;
  brand: string;
}

const FONT_DISPLAY = 'Fraunces, Georgia, serif';
const FONT_BODY = 'Inter, system-ui, sans-serif';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length + 2) {
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[\s.,;:!?]+$/, '')}…`;
  }
  return lines;
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  startSize: number,
  minSize: number,
  maxWidth: number,
  family: string,
) {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 4;
  }
  return size;
}

/** Compone una "postal" 1080×1350 con el render 3D actual y la descarga como PNG. */
export function downloadPoster(input: PosterInput): boolean {
  const W = 1080;
  const H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return false;

  const bg = BACKGROUNDS[input.bg] ?? BACKGROUNDS.pastel;
  const dark = bg.dark;
  const [c1, c2, c3] = bg.poster;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.55, c2);
  grad.addColorStop(1, c3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Estrellitas decorativas (solo en fondos oscuros)
  if (dark) {
    let seed = 1234567;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 110; i++) {
      const x = rnd() * W;
      const y = rnd() * H * 0.8;
      const r = rnd() * 2.4 + 0.6;
      ctx.fillStyle = `rgba(255,255,255,${0.18 + rnd() * 0.5})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Render 3D (canvas transparente) ajustado a la parte superior
  const src = input.canvas;
  if (src.width > 0 && src.height > 0) {
    const boxW = W;
    const boxH = Math.round(H * 0.8);
    const scale = Math.min(boxW / src.width, boxH / src.height);
    const dw = src.width * scale;
    const dh = src.height * scale;
    try {
      ctx.drawImage(src, (W - dw) / 2, (boxH - dh) / 2, dw, dh);
    } catch {
      /* si el navegador bloquea el canvas, seguimos con el fondo */
    }
  }

  // Degradado inferior para que se lea el texto
  const shade = ctx.createLinearGradient(0, H * 0.6, 0, H);
  if (dark) {
    shade.addColorStop(0, 'rgba(4,6,18,0)');
    shade.addColorStop(0.42, 'rgba(4,6,18,0.84)');
    shade.addColorStop(1, 'rgba(4,6,18,0.97)');
  } else {
    shade.addColorStop(0, 'rgba(250,248,242,0)');
    shade.addColorStop(0.42, 'rgba(250,248,242,0.86)');
    shade.addColorStop(1, 'rgba(250,248,242,0.98)');
  }
  ctx.fillStyle = shade;
  ctx.fillRect(0, H * 0.6, W, H * 0.4);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  const ink = dark ? '#ffffff' : '#203026';
  const soft = dark ? '#e2e8ff' : '#425247';
  const faint = dark ? 'rgba(255,255,255,0.6)' : 'rgba(32,48,38,0.55)';

  // Marca
  ctx.fillStyle = dark ? '#ffd166' : '#2f6b4f';
  ctx.font = `600 30px ${FONT_BODY}`;
  ctx.fillText(`🎄 ${input.brand} · árbol 3D`, W / 2, H - 262);

  // Título
  const title = input.title.trim() || 'Mi árbol';
  const titleSize = fitFont(ctx, title, 600, 82, 42, W - 140, FONT_DISPLAY);
  ctx.fillStyle = ink;
  ctx.font = `600 ${titleSize}px ${FONT_DISPLAY}`;
  ctx.fillText(title, W / 2, H - 168);

  // Mensaje
  const message = input.message.trim();
  if (message) {
    ctx.font = `500 34px ${FONT_BODY}`;
    const lines = wrapLines(ctx, message, W - 170, 2);
    ctx.fillStyle = soft;
    const startY = H - 108 - (lines.length - 1) * 22;
    lines.forEach((line, i) => ctx.fillText(line, W / 2, startY + i * 44));
  }

  // Pie
  ctx.fillStyle = faint;
  ctx.font = `500 24px ${FONT_BODY}`;
  ctx.fillText('Haz tu propio arbolito y déjame un regalo ✨', W / 2, H - 40);

  // Marco redondeado
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.16)' : 'rgba(32,48,38,0.14)';
  ctx.lineWidth = 3;
  roundRect(ctx, 26, 26, W - 52, H - 52, 40);
  ctx.stroke();

  try {
    const a = document.createElement('a');
    a.download = `arbolito-${input.slug}.png`;
    a.href = c.toDataURL('image/png');
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  } catch {
    return false;
  }
}
