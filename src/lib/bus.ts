// Mini bus de toasts y emojis flotantes (sin contexto de React, más simple).

export interface ToastItem {
  id: number;
  text: string;
}

type ToastListener = (t: ToastItem) => void;
let toastListeners: ToastListener[] = [];
let toastSeq = 0;

export function toast(text: string) {
  const item: ToastItem = { id: ++toastSeq, text };
  toastListeners.forEach((l) => l(item));
}

export function subscribeToast(l: ToastListener) {
  toastListeners.push(l);
  return () => {
    toastListeners = toastListeners.filter((x) => x !== l);
  };
}

type FloatHandler = (emoji: string) => void;
let floatHandler: FloatHandler | null = null;

export function setFloatHandler(h: FloatHandler | null) {
  floatHandler = h;
}

export function floatEmoji(emoji: string) {
  floatHandler?.(emoji);
}
