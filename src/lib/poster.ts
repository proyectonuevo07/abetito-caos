import type { BgId } from './types';
import { BACKGROUNDS } from './presets';

export interface PosterInput {
  canvas: HTMLCanvasElement;
  title: string;
  message: string;
  slug: string;
  bg: BgId;
  brand: string;
}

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

  const bg = BACKGROUNDS[input.bg] ?? BACKGROUNDS.noche;
  const [c1, c2, c3] = bg.poster;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.55, c2);
  grad.addColorStop(1, c3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Estrellitas decorativas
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
  shade.addColorStop(0, 'rgba(4,6,18,0)');
  shade.addColorStop(0.42, 'rgba(4,6,18,0.84)');
  shade.addColorStop(1, 'rgba(4,6,18,0.97)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, H * 0.6, W, H * 0.4);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Marca
  ctx.fillStyle = '#ffd166';
  ctx.font = '600 30px Fredoka, Nunito, sans-serif';
  ctx.fillText(`🎄 ${input.brand} · árbol 3D`, W / 2, H - 262);

  // Título
  const title = input.title.trim() || 'Mi árbol';
  const titleSize = fitFont(ctx, title, 700, 76, 40, W - 140, 'Fredoka, Nunito, sans-serif');
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${titleSize}px Fredoka, Nunito, sans-serif`;
  ctx.fillText(title, W / 2, H - 172);

  // Mensaje
  const message = input.message.trim();
  if (message) {
    ctx.font = '600 34px Nunito, sans-serif';
    const lines = wrapLines(ctx, message, W - 170, 2);
    ctx.fillStyle = '#e2e8ff';
    const startY = H - 108 - (lines.length - 1) * 22;
    lines.forEach((line, i) => ctx.fillText(line, W / 2, startY + i * 44));
  }

  // Pie
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '700 24px Nunito, sans-serif';
  ctx.fillText('Haz tu propio arbolito y déjame un regalo ✨', W / 2, H - 40);

  // Marco redondeado
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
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
