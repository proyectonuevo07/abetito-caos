import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Brand } from '../components/Brand';
import { GiftForm } from '../components/GiftForm';
import { Modal } from '../components/Modal';
import { TreeScene, type StorySweep } from '../components/scene/TreeScene';
import { MAX_VISIBLE_GIFTS } from '../components/scene/GiftsPile';
import { backend, backendMode } from '../lib/backend';
import { BackendError, friendlyError } from '../lib/errors';
import { forgetOwnerCode, getOwnerCode, normalizeCode, saveOwnerCode } from '../lib/code';
import {
  CAOS_EFFECTS,
  CAOS_MAP,
  GIFT_TYPE_MAP,
  REACTION_EMOJIS,
  formatDateLong,
  resolveConfig,
} from '../lib/presets';
import { BRAND } from '../lib/brand';
import type { CaosEffectId, GiftInput, GiftRecord, TreeConfig, TreeRecord } from '../lib/types';
import { audio } from '../lib/audio';
import { burstFromElement, fireConfetti, rainConfetti } from '../lib/confetti';
import {
  downloadPoster,
  pickStoryVideoMime,
  recordStoryVideo,
  storyImageDataUrl,
  storyImageFile,
  type StoryVideoPhase,
} from '../lib/poster';
import { isMobileViewport } from '../lib/perf';
import { copyText, shareLink } from '../lib/clipboard';
import { setFloatHandler, toast } from '../lib/bus';
import { timeAgo } from '../lib/random';

/** Vaivén de la historia en video: duración del loop y ángulo hacia cada lado. */
const STORY_VIDEO_MS = 7200;
const STORY_SWEEP_RANGE = 1.35;

/**
 * Regalitos de muestra para la foto que se comparte: si el árbol todavía no
 * tiene regalos (recién creado), la postal se ve llena y variada como el inicio.
 */
const POSTER_GIFTS: GiftRecord[] = [
  { id: 'poster-1', tree_id: 'poster', author_name: 'Ana', gift_type: 'normal', wrap_color: 'rosa', ribbon_color: 'blanco', song: null, created_at: '2026-12-20T10:00:00.000Z', opened_at: null },
  { id: 'poster-2', tree_id: 'poster', author_name: 'Beto', gift_type: 'bomba', wrap_color: 'rojo', ribbon_color: 'negro', song: null, created_at: '2026-12-20T10:05:00.000Z', opened_at: null },
  { id: 'poster-3', tree_id: 'poster', author_name: 'Sofi', gift_type: 'dorado', wrap_color: 'dorado', ribbon_color: 'blanco', song: null, created_at: '2026-12-20T10:10:00.000Z', opened_at: null },
  { id: 'poster-4', tree_id: 'poster', author_name: 'Luis', gift_type: 'musica', wrap_color: 'morado', ribbon_color: 'dorado', song: 'navidad', created_at: '2026-12-20T10:15:00.000Z', opened_at: null },
  { id: 'poster-5', tree_id: 'poster', author_name: 'Karla', gift_type: 'carta', wrap_color: 'blanco', ribbon_color: 'rojo', song: null, created_at: '2026-12-20T10:20:00.000Z', opened_at: null },
  { id: 'poster-6', tree_id: 'poster', author_name: 'Luna', gift_type: 'normal', wrap_color: 'cian', ribbon_color: 'rosa', song: null, created_at: '2026-12-20T10:30:00.000Z', opened_at: null },
  { id: 'poster-7', tree_id: 'poster', author_name: 'Max', gift_type: 'normal', wrap_color: 'naranja', ribbon_color: 'negro', song: null, created_at: '2026-12-20T10:35:00.000Z', opened_at: null },
  { id: 'poster-8', tree_id: 'poster', author_name: 'Tu 😈', gift_type: 'carbon', wrap_color: 'negro', ribbon_color: 'plata', song: null, created_at: '2026-12-20T10:40:00.000Z', opened_at: null },
];

interface StoryVideoState {
  url: string;
  file: File;
  ext: 'mp4' | 'webm';
  mime: string;
}

interface FloatItem {
  id: number;
  emoji: string;
  left: number;
  drift: number;
  scale: number;
}

let floatSeq = 0;

function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`;
}

const KONAMI = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
];

export function TreeView() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tree, setTree] = useState<TreeRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [gifts, setGifts] = useState<GiftRecord[]>([]);
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [ownerCode, setOwnerCode] = useState<string | null>(() => getOwnerCode(slug));
  const [isOwner, setIsOwner] = useState(false);
  /** Código del link de dueño esperando confirmación (nunca entra solo). */
  const [ownerInvite, setOwnerInvite] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [active, setActive] = useState<{ gift: GiftRecord; message: string } | null>(null);
  const [caos, setCaos] = useState(false);
  const [effect, setEffect] = useState<{ id: CaosEffectId; key: number } | null>(null);
  const [egg, setEgg] = useState<Partial<TreeConfig> | null>(null);
  const [floaties, setFloaties] = useState<FloatItem[]>([]);
  const [ambientOn, setAmbientOn] = useState(false);
  const [muted, setMuted] = useState(audio.isMuted());
  const [ownerPanel, setOwnerPanel] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [shake, setShake] = useState(false);
  const [justGifted, setJustGifted] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [storyPreview, setStoryPreview] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoPhase, setVideoPhase] = useState<StoryVideoPhase>('arming');
  const [videoResult, setVideoResult] = useState<StoryVideoState | null>(null);
  const [storySweep, setStorySweep] = useState<StorySweep | null>(null);
  /** Pose de postal mientras se captura la foto que se comparte. */
  const [posterMode, setPosterMode] = useState(false);
  const [posterGifts, setPosterGifts] = useState<GiftRecord[] | null>(null);
  const posterBusy = useRef(false);
  /** Instante de caída para regalos recién llegados (los que ya estaban no caen). */
  const [giftDropAt, setGiftDropAt] = useState<Record<string, number>>({});
  const knownGifts = useRef<Set<string>>(new Set());
  const scheduledDrops = useRef<number[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recordCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sweepSeq = useRef(0);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const lastEffect = useRef<CaosEffectId | null>(null);
  const effectKey = useRef(0);
  const clickTimes = useRef<number[]>([]);
  const konamiPos = useRef(0);
  const eggTimer = useRef<number | null>(null);
  const shakeTimer = useRef<number | null>(null);
  const videoUrlRef = useRef<string | null>(null);

  const scheduleDrop = useCallback((id: string) => {
    if (!id || knownGifts.current.has(id)) return;
    knownGifts.current.add(id);
    const now = performance.now();
    // Varios regalos que llegan juntos caen escalonados, uno tras otro.
    scheduledDrops.current = scheduledDrops.current.filter((t) => t > now - 200);
    const at = now + 160 + scheduledDrops.current.length * 190;
    scheduledDrops.current.push(at);
    setGiftDropAt((prev) => ({ ...prev, [id]: at }));
  }, []);

  const forgetGift = (id: string) => {
    knownGifts.current.delete(id);
    setGiftDropAt((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const stripOwnerParam = () =>
    setSearchParams(
      (prev) => {
        const n = new URLSearchParams(prev);
        n.delete('owner');
        return n;
      },
      { replace: true },
    );

  // ?owner=CODE (link de dueño): NUNCA entra solo, se pide confirmar.
  // Así, si alguien comparte el link equivocado, el otro no queda como dueño.
  useEffect(() => {
    const oc = searchParams.get('owner');
    if (!oc || !slug) return;
    const code = oc.trim().toUpperCase();
    if (!code) return;
    if (getOwnerCode(slug) === code) {
      stripOwnerParam();
      return;
    }
    setOwnerInvite(code);
  }, [slug, searchParams]);

  const acceptOwnerInvite = () => {
    if (!ownerInvite) return;
    saveOwnerCode(slug, ownerInvite);
    setOwnerCode(ownerInvite);
    setOwnerInvite(null);
    stripOwnerParam();
  };

  const dismissOwnerInvite = () => {
    setOwnerInvite(null);
    stripOwnerParam();
  };

  const leaveOwner = () => {
    if (!window.confirm('¿Salir del modo dueño en este dispositivo? Puedes volver con tu código o tu link de dueño.')) return;
    forgetOwnerCode(slug);
    setOwnerCode(null);
    setIsOwner(false);
    setOwnerPanel(false);
    toast('Saliste del modo dueño');
  };

  /* ------------------------------ carga ------------------------------ */
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setLoadError(null);
    setTree(null);
    setGifts([]);
    setMessages({});
    setIsOwner(false);
    setJustGifted(false);
    knownGifts.current = new Set();
    scheduledDrops.current = [];
    setGiftDropAt({});
    setOwnerCode(getOwnerCode(slug));
    (async () => {
      try {
        const t = await backend.getTree(slug);
        if (!alive) return;
        if (!t) {
          setLoadError('not_found');
          setLoading(false);
          return;
        }
        setTree(t);
        const gs = await backend.getGifts(t);
        if (!alive) return;
        // Los regalos que ya estaban se quedan quietecitos; solo caen los nuevos.
        for (const g of gs) knownGifts.current.add(g.id);
        setGifts([...gs].sort((a, b) => a.created_at.localeCompare(b.created_at)));
        setLoading(false);
      } catch (e) {
        if (!alive) return;
        setLoadError(friendlyError(e));
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [slug]);

  /* --------------------- validar código de dueño --------------------- */
  useEffect(() => {
    let alive = true;
    if (!ownerCode) {
      setIsOwner(false);
      return;
    }
    backend
      .getTreeByCode(ownerCode)
      .then((t) => {
        if (alive) setIsOwner(!!t && t.slug === slug);
      })
      .catch(() => {
        if (alive) setIsOwner(false);
      });
    return () => {
      alive = false;
    };
  }, [ownerCode, slug]);

  /* --------------------------- reloj / fecha -------------------------- */
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  /* ------------------------- título del documento --------------------- */
  useEffect(() => {
    document.title = tree ? `${tree.title} · ${BRAND}` : `${BRAND} · Crea tu árbol y recibe regalos`;
    return () => {
      document.title = `${BRAND} · Crea tu árbol y recibe regalos`;
    };
  }, [tree?.title]);

  /* --------------------------- realtime regalos ----------------------- */
  const treeId = tree?.id ?? '';
  const treeSlug = tree?.slug ?? '';
  useEffect(() => {
    if (!treeId || !treeSlug) return;
    return backend.subscribeGifts(
      { id: treeId, slug: treeSlug },
      {
        onInsert: (g) => {
          scheduleDrop(g.id);
          setGifts((prev) =>
            prev.some((x) => x.id === g.id)
              ? prev
              : [...prev, g].sort((a, b) => a.created_at.localeCompare(b.created_at)),
          );
        },
        onUpdate: (g) =>
          setGifts((prev) => prev.map((x) => (x.id === g.id ? { ...x, ...g } : x))),
        onDelete: (id) => {
          setGifts((prev) => prev.filter((x) => x.id !== id));
          setHoveredId((h) => (h === id ? null : h));
          forgetGift(id);
          setMessages((m) => {
            if (!(id in m)) return m;
            const n = { ...m };
            delete n[id];
            return n;
          });
        },
      },
    );
  }, [treeId, treeSlug, scheduleDrop]);

  /* ------------------------- emojis flotantes ------------------------- */
  const pushFloat = useCallback((emoji: string) => {
    const id = ++floatSeq;
    const left = 12 + Math.random() * 76;
    const drift = (Math.random() - 0.5) * 90;
    const scale = 0.85 + Math.random() * 0.55;
    setFloaties((f) => [...f.slice(-26), { id, emoji, left, drift, scale }]);
    window.setTimeout(() => {
      setFloaties((f) => f.filter((x) => x.id !== id));
    }, 2800);
  }, []);

  useEffect(() => {
    setFloatHandler(pushFloat);
    return () => setFloatHandler(null);
  }, [pushFloat]);

  useEffect(() => {
    if (!treeSlug) return;
    return backend.subscribeReactions(treeSlug, (emoji) => pushFloat(emoji));
  }, [treeSlug, pushFloat]);

  useEffect(() => {
    return () => {
      audio.setAmbient(null);
      if (eggTimer.current) window.clearTimeout(eggTimer.current);
      if (shakeTimer.current) window.clearTimeout(shakeTimer.current);
      if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
    };
  }, []);

  /* ------------------------------ derivados --------------------------- */
  const sceneCfg = useMemo(() => resolveConfig(tree?.config), [tree?.config]);
  const openAtMs = tree ? new Date(tree.open_at).getTime() : Number.MAX_SAFE_INTEGER;
  const isOpenNow = !!tree && nowTick >= openAtMs;
  const canOpen = isOpenNow;
  const musicTrack = sceneCfg.music;
  const tuneOf = (g: GiftRecord): 'navidad' | 'lofi' => (g.song === 'lofi' ? 'lofi' : 'navidad');
  const link = tree ? shareLink(tree.slug) : '';

  const giftNames = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const g of gifts) {
      const name = g.author_name.trim();
      const key = name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(name);
      }
    }
    return out;
  }, [gifts]);

  const hoveredGift = hoveredId ? gifts.find((g) => g.id === hoveredId) ?? null : null;
  const lockedCount = gifts.filter((g) => messages[g.id] === undefined).length;

  const sceneOverride = useMemo<Partial<TreeConfig> | null>(() => {
    const o: Partial<TreeConfig> = {};
    let any = false;
    if (effect) {
      const id = effect.id;
      if (id === 'arcoiris') {
        o.palette = 'arcoiris';
        any = true;
      } else if (id === 'alien') {
        o.palette = 'alien';
        o.topper = 'bola';
        any = true;
      } else if (id === 'ventisca') {
        o.snow = 100;
        any = true;
      } else if (id === 'confeti') {
        o.particles = 'confeti';
        any = true;
      } else if (id === 'disco') {
        o.lightColor = 'rgb';
        any = true;
      }
    }
    if (egg) {
      Object.assign(o, egg);
      any = true;
    }
    return any ? o : null;
  }, [effect, egg]);

  /* ----------------------- abrir regalos ya abiertos ------------------ */
  useEffect(() => {
    if (!tree && !treeId) return;
    if (!tree) return;
    if (!(nowTick >= openAtMs)) return;
    const pending = gifts.filter((g) => g.opened_at && messages[g.id] === undefined);
    if (pending.length === 0) return;
    let cancelled = false;
    (async () => {
      for (const g of pending) {
        try {
          const res = await backend.openGift(tree.slug, g.id);
          if (cancelled) return;
          setMessages((m) => (m[g.id] !== undefined ? m : { ...m, [g.id]: res.message }));
          break; // el siguiente se pide en la próxima pasada
        } catch {
          break;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [gifts, messages, isOwner, ownerCode, tree, openAtMs, nowTick]);

  /* ----------------------------- modo caos ---------------------------- */
  useEffect(() => {
    if (!caos) {
      setEffect(null);
      return;
    }
    let cancelled = false;
    const timeouts: number[] = [];
    const run = () => {
      if (cancelled) return;
      const pool = CAOS_EFFECTS.map((e) => e.id).filter((id) => id !== lastEffect.current);
      const id = pool[Math.floor(Math.random() * pool.length)];
      lastEffect.current = id;
      setEffect({ id, key: ++effectKey.current });
      audio.unlock();
      audio.play(id === 'terremoto' ? 'boom' : id === 'alien' || id === 'arcoiris' ? 'magic' : 'whoosh');
      if (id === 'confeti') {
        fireConfetti({ count: 160, power: 19 });
      }
      timeouts.push(
        window.setTimeout(() => {
          if (cancelled) return;
          setEffect(null);
          timeouts.push(window.setTimeout(run, 850));
        }, 4200),
      );
    };
    run();
    return () => {
      cancelled = true;
      timeouts.forEach((t) => window.clearTimeout(t));
      setEffect(null);
    };
  }, [caos]);

  /* ------------- desplazar a la tarjeta "ahora haz el tuyo" ------------ */
  useEffect(() => {
    if (!justGifted) return;
    const id = window.setTimeout(() => {
      document.getElementById('haz-el-tuyo')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
    return () => window.clearTimeout(id);
  }, [justGifted]);

  /* --------------------------- huevos de pascua ----------------------- */
  const triggerEgg = useCallback(
    (override: Partial<TreeConfig>, msg: string, colors?: string[]) => {
      setEgg(override);
      toast(msg);
      audio.unlock();
      audio.play('magic');
      rainConfetti(2600, { rate: 85, colors });
      if (eggTimer.current) window.clearTimeout(eggTimer.current);
      eggTimer.current = window.setTimeout(() => setEgg(null), 12000);
    },
    [],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === KONAMI[konamiPos.current]) {
        konamiPos.current += 1;
        if (konamiPos.current === KONAMI.length) {
          konamiPos.current = 0;
          triggerEgg(
            { palette: 'alien', topper: 'bola', snow: 0, particles: 'burbujas' },
            '👽 ¡Los aliens secuestraron el árbol! (código Konami desbloqueado)',
            ['#8be9a8', '#7bdcff', '#b388ff', '#c8ff7b', '#59d6c8'],
          );
        }
      } else {
        konamiPos.current = key === KONAMI[0] ? 1 : 0;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerEgg]);

  const handleTreeClick = () => {
    audio.unlock();
    audio.play('pop');
    const now = performance.now();
    const arr = clickTimes.current.filter((t) => now - t < 2500);
    arr.push(now);
    clickTimes.current = arr;
    if (arr.length >= 7) {
      clickTimes.current = [];
      triggerEgg({ palette: 'arcoiris' }, '🌈 ¡MODO ARCOÍRIS SECRETO! (7 clics en el árbol)', [
        '#ff6b6b',
        '#ffb86b',
        '#ffe066',
        '#7ddf8f',
        '#6bc5ff',
        '#b58cff',
        '#ff8fd0',
      ]);
    }
  };

  /* ------------------------------ acciones ---------------------------- */
  const triggerShake = (ms = 1000) => {
    if (shakeTimer.current) window.clearTimeout(shakeTimer.current);
    setShake(false);
    shakeTimer.current = window.setTimeout(() => {
      setShake(true);
      shakeTimer.current = window.setTimeout(() => setShake(false), ms);
    }, 20);
  };

  const celebrateGift = (g: GiftRecord, light = false) => {
    const stage = stageRef.current;
    switch (g.gift_type) {
      case 'bomba':
        audio.play('boom');
        burstFromElement(stage, {
          count: light ? 140 : 280,
          power: 23,
        });
        rainConfetti(1300, { rate: 80 });
        triggerShake(1100);
        if (!light) toast('💣 ¡BOOM! Regalo bomba detonado');
        break;
      case 'carbon':
        audio.play('womp');
        if (!light) toast('🪨 ...era carbón. ¡Alguien se portó mal! 😂');
        break;
      case 'musica':
        audio.play('open');
        audio.playTune(tuneOf(g));
        if (!light) toast('🎵 ¡Suena una cancioncita para ti!');
        break;
      case 'dorado':
        audio.play('sparkle');
        burstFromElement(stage, {
          count: light ? 80 : 190,
          power: 18,
          colors: ['#ffd700', '#fff3b0', '#ffb800', '#ffffff', '#ffe066'],
        });
        if (!light) toast('✨ ¡Un regalo dorado legendario!');
        break;
      default:
        audio.play('open');
        burstFromElement(stage, { count: light ? 55 : 110, power: 15 });
        if (!light) toast('🎁 ¡Regalo abierto!');
    }
  };

  const openGiftFlow = async (g: GiftRecord) => {
    if (!tree) return;
    audio.unlock();
    // Solo se abren el 25 (o la fecha configurada). Antes: solo se ve el nombre sobre el regalo.
    if (Date.now() < openAtMs) {
      audio.play('locked');
      toast(`🎁 Este regalito se abre el ${formatDateLong(tree.open_at)}. ¡Vuelve ese día!`);
      return;
    }
    if (messages[g.id] !== undefined) {
      setActive({ gift: g, message: messages[g.id] });
      return;
    }
    try {
      const res = await backend.openGift(tree.slug, g.id);
      setMessages((m) => ({ ...m, [g.id]: res.message }));
      setGifts((prev) => prev.map((x) => (x.id === g.id ? { ...x, opened_at: res.opened_at } : x)));
      setActive({ gift: { ...g, opened_at: res.opened_at }, message: res.message });
      if (res.just_opened) celebrateGift(g, false);
    } catch (e) {
      if (e instanceof BackendError && e.code === 'locked') {
        audio.play('locked');
        toast(`🔒 Este regalito se abre el ${formatDateLong(tree.open_at)}. ¡Vuelve ese día!`);
      } else {
        toast(friendlyError(e));
      }
    }
  };

  const addGift = async (input: GiftInput) => {
    if (!tree) return;
    audio.unlock();
    const g = await backend.addGift(tree.slug, input);
    scheduleDrop(g.id);
    setGifts((prev) =>
      prev.some((x) => x.id === g.id)
        ? prev
        : [...prev, g].sort((a, b) => a.created_at.localeCompare(b.created_at)),
    );
    audio.play('pop');
    fireConfetti({
      x: window.innerWidth / 2,
      y: window.innerHeight * 0.55,
      count: 80,
      power: 14,
    });
    toast(`🎁 ¡Listo, ${g.author_name}! Tu regalo ya está bajo el árbol.`);
    setJustGifted(true);
  };

  const removeGift = async (g: GiftRecord) => {
    if (!tree || !ownerCode) return;
    if (!window.confirm(`¿Borrar el regalo de ${g.author_name}?`)) return;
    try {
      await backend.deleteGift(tree.slug, g.id, ownerCode);
      setGifts((prev) => prev.filter((x) => x.id !== g.id));
      forgetGift(g.id);
      setMessages((m) => {
        if (!(g.id in m)) return m;
        const n = { ...m };
        delete n[g.id];
        return n;
      });
      setActive(null);
      toast('🗑️ Regalo borrado');
    } catch (e) {
      toast(friendlyError(e));
    }
  };

  const openAll = async () => {
    if (!tree || !isOwner || !ownerCode) return;
    const pending = gifts.filter((g) => messages[g.id] === undefined);
    if (pending.length === 0) {
      toast('No hay regalos pendientes por abrir 🎁');
      return;
    }
    let opened = 0;
    for (const g of pending) {
      try {
        const res = await backend.openGift(tree.slug, g.id, ownerCode);
        setMessages((m) => ({ ...m, [g.id]: res.message }));
        setGifts((prev) => prev.map((x) => (x.id === g.id ? { ...x, opened_at: res.opened_at } : x)));
        if (res.just_opened) celebrateGift(g, true);
        opened += 1;
        await new Promise((r) => setTimeout(r, 550));
      } catch (e) {
        toast(friendlyError(e));
        break;
      }
    }
    if (opened > 0) {
      toast(`🎉 Abriste ${opened} regalo${opened > 1 ? 's' : ''}. ¡Todos los mensajes están en la lista!`);
      fireConfetti({ count: 200, power: 19 });
    }
  };

  const claimOwner = async () => {
    const raw = window.prompt('Escribe tu código de dueño (ej. ABCD-2345):');
    if (!raw) return;
    const code = normalizeCode(raw);
    try {
      const t = await backend.getTreeByCode(code);
      if (!t) {
        toast('❌ Código no encontrado');
        return;
      }
      if (t.slug !== slug) {
        toast('Ese código pertenece a otro árbol 🙈');
        return;
      }
      saveOwnerCode(slug, code);
      setOwnerCode(code);
      setIsOwner(true);
      audio.unlock();
      audio.play('success');
      fireConfetti({ count: 100, power: 15 });
      toast('👑 ¡Listo! Ya eres dueño de este árbol');
    } catch (e) {
      toast(friendlyError(e));
    }
  };

  const react = (emoji: string) => {
    if (!tree) return;
    pushFloat(emoji);
    backend.sendReaction(tree.slug, emoji);
    audio.unlock();
    audio.play('pop');
  };

  const toggleAmbient = () => {
    if (!tree || musicTrack === 'ninguna') return;
    audio.unlock();
    if (ambientOn) {
      audio.setAmbient(null);
      setAmbientOn(false);
    } else {
      audio.setAmbient(musicTrack);
      setAmbientOn(true);
      audio.play('click');
    }
  };

  const toggleMute = () => {
    const next = !muted;
    audio.unlock();
    audio.setMuted(next);
    setMuted(next);
  };

  /**
   * Captura el "mejor momento" del árbol para la foto: de frente, con zoom,
   * todas las luces encendidas, el copete quieto y regalitos variados si aún
   * no hay. No depende de cómo tenga la vista el usuario en ese momento.
   */
  const captureBestShot = async (): Promise<HTMLCanvasElement | null> => {
    if (posterBusy.current) return null;
    if (!canvasRef.current) return null;
    posterBusy.current = true;
    setPosterGifts(gifts.length === 0 ? POSTER_GIFTS : null);
    setPosterMode(true);
    try {
      // Que React monte la pose y la escena pinte varios cuadros (y el canvas
      // suba su resolución para que la foto no se vea pixelada).
      await new Promise((r) => window.setTimeout(r, 560));
      await new Promise<void>((r) => {
        let n = 0;
        const tick = () => {
          n += 1;
          if (n >= 3) r();
          else window.requestAnimationFrame(tick);
        };
        window.requestAnimationFrame(tick);
      });
      const src = canvasRef.current;
      if (!src || src.width === 0 || src.height === 0) return null;
      const copy = document.createElement('canvas');
      copy.width = src.width;
      copy.height = src.height;
      copy.getContext('2d')?.drawImage(src, 0, 0);
      return copy;
    } finally {
      setPosterMode(false);
      setPosterGifts(null);
      posterBusy.current = false;
    }
  };

  const poster = async () => {
    if (!tree) return;
    const shot = await captureBestShot();
    if (!shot) {
      toast('Espera a que cargue el árbol 🙈');
      return;
    }
    const bg = sceneOverride?.background ?? sceneCfg.background;
    const ok = downloadPoster({
      canvas: shot,
      title: tree.title,
      message: tree.message,
      slug: tree.slug,
      bg,
      brand: BRAND,
    });
    if (ok) {
      audio.unlock();
      audio.play('sparkle');
      toast('📸 ¡Postal descargada!');
    } else {
      toast('No se pudo crear la postal 😢');
    }
  };

  const makeStoryInput = (canvas: HTMLCanvasElement | null = canvasRef.current) => {
    if (!tree || !canvas) return null;
    const bg = sceneOverride?.background ?? sceneCfg.background;
    return {
      canvas,
      title: tree.title,
      message: tree.message,
      slug: tree.slug,
      link,
      bg,
      brand: BRAND,
    };
  };

  const openShare = async () => {
    setVideoResult(null);
    setVideoProgress(0);
    setImageBusy(false);
    const shot = await captureBestShot();
    const input = shot ? makeStoryInput(shot) : null;
    setStoryPreview(input ? storyImageDataUrl(input) : null);
    setShareOpen(true);
    audio.unlock();
    audio.play('click');
  };

  /** En celular abre el menú de compartir (Instagram, WhatsApp, guardar…); en compu descarga. */
  const shareOrDownload = async (
    file: File,
    text: string,
  ): Promise<'shared' | 'downloaded' | 'cancelled'> => {
    const mobile = isMobileViewport();
    const nav = navigator as Navigator & {
      canShare?: (data: ShareData) => boolean;
      share?: (data: ShareData) => Promise<void>;
    };
    if (mobile && typeof nav.share === 'function' && typeof nav.canShare === 'function') {
      try {
        if (nav.canShare({ files: [file] })) {
          await nav.share({ files: [file], text });
          return 'shared';
        }
      } catch (err) {
        if ((err as DOMException)?.name === 'AbortError') return 'cancelled';
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    return 'downloaded';
  };

  const shareStoryImage = async () => {
    if (!tree) return;
    setImageBusy(true);
    try {
      const shot = await captureBestShot();
      const input = shot ? makeStoryInput(shot) : null;
      if (!input) {
        toast('Espera a que cargue el árbol 🙈');
        return;
      }
      const file = await storyImageFile(input);
      if (!file) {
        toast('No se pudo crear la imagen 😢');
        return;
      }
      const res = await shareOrDownload(file, `Mira mi arbolito y déjame un regalo: ${link}`);
      if (res === 'shared') {
        audio.unlock();
        audio.play('sparkle');
        toast('📤 Historia lista para compartir');
      } else if (res === 'downloaded') {
        audio.unlock();
        audio.play('sparkle');
        toast('🖼️ Historia descargada (9:16)');
      }
    } finally {
      setImageBusy(false);
    }
  };

  const shareStoryVideo = async () => {
    if (!videoResult) return;
    setImageBusy(true);
    try {
      const res = await shareOrDownload(
        videoResult.file,
        `Mira mi arbolito y déjame un regalo: ${link}`,
      );
      if (res === 'shared') {
        audio.unlock();
        audio.play('sparkle');
        toast('📤 Video listo para tu historia');
      } else if (res === 'downloaded') {
        audio.unlock();
        audio.play('sparkle');
        toast(`🎬 Video descargado (.${videoResult.ext})`);
      }
    } finally {
      setImageBusy(false);
    }
  };

  const recordStory = async () => {
    if (!tree) return;
    const input = makeStoryInput();
    if (!input) {
      toast('Espera a que cargue el árbol 🙈');
      return;
    }
    if (!pickStoryVideoMime()) {
      toast('Tu navegador no puede grabar video; usa la imagen 9:16 🙈');
      return;
    }
    setVideoBusy(true);
    setVideoProgress(0);
    setVideoPhase('arming');
    setVideoResult(null);
    audio.unlock();
    audio.play('click');
    // Para el video también usamos el encuadre bonito: luces encendidas,
    // copete de frente y regalitos si el árbol aún no tiene.
    setPosterGifts(gifts.length === 0 ? POSTER_GIFTS : null);
    setPosterMode(true);
    try {
      await new Promise((r) => window.setTimeout(r, 380));
      // Esperamos a que se monte el canvas visible de vista previa donde se compone el video.
      let out = recordCanvasRef.current;
      for (let i = 0; i < 40 && !out; i++) {
        await new Promise<void>((r) => window.requestAnimationFrame(() => r()));
        out = recordCanvasRef.current;
      }
      if (!out) throw new Error('No se pudo preparar la vista previa del video');

      // La escena y el compositor comparten el mismo reloj mutable: la escena lo
      // lee en cada cuadro y recordStoryVideo fija sweep.startAt cuando la
      // captura ya está activa. Así el árbol arranca y termina en el mismo ángulo
      // y el loop no tiene costura aunque la compu vaya lenta.
      const durationMs = STORY_VIDEO_MS;
      const sweep: StorySweep = {
        startAt: 0,
        durationMs,
        range: STORY_SWEEP_RANGE,
        runId: ++sweepSeq.current,
      };
      setStorySweep(sweep);

      const res = await recordStoryVideo({
        ...input,
        out,
        clock: sweep,
        durationMs,
        onProgress: (p, phase) => {
          setVideoProgress(p);
          setVideoPhase((prev) => (prev === phase ? prev : phase));
        },
      });
      if (!res.blob || res.blob.size === 0) {
        throw new Error('la grabación salió vacía');
      }
      const file = new File([res.blob], `historia-${tree.slug}.${res.ext}`, {
        type: res.mime.split(';')[0],
      });
      if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
      const url = URL.createObjectURL(res.blob);
      videoUrlRef.current = url;
      setVideoResult({ url, file, ext: res.ext, mime: res.mime });
      audio.play('sparkle');
      toast(`🎬 Video loop listo (.${res.ext})`);
    } catch (e) {
      toast(e instanceof Error ? `No se pudo grabar el video: ${e.message}` : 'No se pudo grabar el video 😢');
    } finally {
      setStorySweep(null);
      setPosterMode(false);
      setPosterGifts(null);
      setVideoBusy(false);
      setVideoProgress(0);
      setVideoPhase('arming');
    }
  };

  const copyLink = async () => {
    const ok = await copyText(link);
    toast(ok ? '📋 Link copiado' : 'No se pudo copiar 🙈');
  };

  /* ------------------------------ render ------------------------------ */
  if (loading) {
    return (
      <div className="tv-page">
        <header className="topbar">
          <Brand />
        </header>
        <div className="center-state">
          <div className="loader">🎄</div>
          <p>Cargando arbolito…</p>
        </div>
      </div>
    );
  }

  if (loadError || !tree) {
    const notFound = loadError === 'not_found';
    return (
      <div className="tv-page">
        <header className="topbar">
          <Brand />
        </header>
        <div className="center-state">
          <div className="state-card glass">
            <div className="state-emoji">{notFound ? '🔍🎄' : '😵'}</div>
            <h2>{notFound ? 'No encontramos este arbolito' : 'Algo salió mal'}</h2>
            <p>{notFound ? 'Puede que el link esté mal escrito o que el árbol ya no exista.' : loadError}</p>
            <div className="cta-row">
              <Link to="/crear" className="btn btn-primary">🎄 Crear el mío</Link>
              <Link to="/" className="btn btn-secondary">Volver al inicio</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const stageClass = [
    'stage',
    effect?.id === 'terremoto' || shake ? 'fx-shake' : '',
    effect?.id === 'disco' ? 'fx-disco' : '',
    caos ? 'is-caos' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const visibleGifts = gifts.slice(0, MAX_VISIBLE_GIFTS);
  const resultingBg = sceneOverride?.background ?? sceneCfg.background;
  void resultingBg;
  const mobile = isMobileViewport();

  return (
    <div className={`tv-page ${isOwner ? 'tv-owner' : 'tv-guest'}`}>
      <header className="topbar">
        <Brand />
        <div className="topbar-right">
          {backendMode === 'local' && (
            <span
              className="pill pill-warn"
              title="Los datos solo se guardan en este navegador. Configura Supabase para compartir con un link real."
            >
              🟡 Modo demo local
            </span>
          )}
          {!isOwner && (
            <button className="btn btn-ghost btn-sm" onClick={claimOwner}>
              🔑 Soy dueño
            </button>
          )}
          <Link to="/crear" className="btn btn-primary btn-sm">
            ＋ Crear el mío
          </Link>
        </div>
      </header>

      {ownerInvite && (
        <div className="owner-invite" role="dialog" aria-label="Link de dueño">
          <div className="owner-invite-copy">
            <b>👑 Link de dueño</b>
            <span>
              Este link es privado: con él entras como dueño del árbol en este dispositivo. ¿Entrar
              como dueño?
            </span>
          </div>
          <div className="owner-invite-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={acceptOwnerInvite}>
              Sí, soy el dueño
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={dismissOwnerInvite}>
              No, solo verlo
            </button>
          </div>
        </div>
      )}

      <div className="tv-hero">
        <h1 className="tv-title">{tree.title}</h1>
        {tree.message && <p className="tv-message">{tree.message}</p>}
      </div>

      <section className="stage-wrap">
        <div ref={stageRef} className={stageClass}>
          <TreeScene
            config={sceneCfg}
            gifts={posterGifts ?? visibleGifts}
            interactive
            effect={effect?.id ?? null}
            override={sceneOverride}
            onGiftClick={openGiftFlow}
            onGiftHover={setHoveredId}
            onTreeClick={handleTreeClick}
            onCreated={(_, canvas) => {
              canvasRef.current = canvas;
            }}
            seed={tree.slug}
            hoveredId={hoveredId}
            className="stage-canvas"
            giftDropAt={posterGifts ? {} : giftDropAt}
            storySweep={storySweep}
            posterMode={posterMode}
          />

          <div className="stage-top-left">
            <div className="glass-pill live-pill">
              <span className="live-dot" /> En vivo · {gifts.length} regalo{gifts.length === 1 ? '' : 's'}
            </div>
            {isOwner && giftNames.length > 0 && (
              <div className="names-pill glass-pill" title="Personas que ya dejaron regalo">
                🎁 {giftNames.slice(0, 8).join(' · ')}
                {giftNames.length > 8 ? ` +${giftNames.length - 8}` : ''}
              </div>
            )}
          </div>

          <div className="stage-top-right">
            {musicTrack !== 'ninguna' && (
              <button
                type="button"
                className={`icon-pill ${ambientOn ? 'is-on' : ''}`}
                onClick={toggleAmbient}
                title="Prender o apagar la música ambiental"
              >
                {ambientOn ? '⏸️' : '🎵'} <span className="icon-pill-label">{ambientOn ? 'Música' : 'Poner música'}</span>
              </button>
            )}
            <button
              type="button"
              className="icon-pill"
              onClick={toggleMute}
              title={muted ? 'Quitar silencio' : 'Silenciar todo'}
              aria-label={muted ? 'Quitar silencio' : 'Silenciar todo'}
            >
              {muted ? '🔕' : '🔔'}
            </button>
            <button
              type="button"
              className="icon-pill icon-pill-share"
              onClick={openShare}
              title="Compartir tu árbol como historia (imagen o video con link)"
            >
              📤 <span className="icon-pill-label">Compartir</span>
            </button>
            <button type="button" className="icon-pill" onClick={poster} title="Descargar postal PNG de tu árbol">
              📸 <span className="icon-pill-label">Postal</span>
            </button>
            <button
              type="button"
              className={`icon-pill caos-btn ${caos ? 'is-on' : ''}`}
              onClick={() => {
                const next = !caos;
                setCaos(next);
                if (next) {
                  audio.unlock();
                  fireConfetti({ count: 90, power: 15 });
                  toast('🎲 ¡MODO CAOS ACTIVADO! Que empiece el desmadre…');
                } else {
                  toast('😌 Modo caos desactivado. Todo en calma.');
                }
              }}
              title="Cada pocos segundos pasa algo raro"
            >
              {caos ? '🛑' : '🎲'} <span className="icon-pill-label">{caos ? 'Caos: ON' : 'Modo caos'}</span>
            </button>
          </div>

          <div className="reactions" role="group" aria-label="Reacciones en vivo">
            {REACTION_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className="reaction-btn"
                onClick={() => react(emoji)}
                title="Reaccionar (lo ven todos en vivo)"
              >
                {emoji}
              </button>
            ))}
          </div>

          {effect && (
            <div key={effect.key} className="effect-badge">
              🎲 {CAOS_MAP[effect.id].emoji} {CAOS_MAP[effect.id].label}
            </div>
          )}

          {egg && !effect && (
            <div className="effect-badge effect-egg">👽✨ Huevo de pascua activo</div>
          )}

          <div className="countdown-pill glass-pill">
            {isOpenNow ? (
              lockedCount > 0 ? (
                <span className="countdown-open">🎉 ¡Ya se pueden abrir los regalos!</span>
              ) : (
                <span>🎄 {gifts.length > 0 ? '¡Todos los regalos abiertos!' : 'Los regalos se abren el ' + formatDateLong(tree.open_at)}</span>
              )
            ) : (
              <span>
                ⏳ Los regalos se abren en <b>{formatCountdown(openAtMs - nowTick)}</b>
              </span>
            )}
          </div>

          {hoveredGift ? (
            <div className="hover-chip">
              🎁 Regalo de <b>{hoveredGift.author_name}</b> · {GIFT_TYPE_MAP[hoveredGift.gift_type].label} ·{' '}
              {messages[hoveredGift.id] !== undefined
                ? 'abierto ✨ (toca para releer)'
                : canOpen
                  ? 'toca para abrir'
                  : 'mensaje secreto 🔒'}
            </div>
          ) : (
            <div className="stage-hint">
              {canOpen ? 'Arrastra para girar · toca un regalo para abrirlo' : 'Arrastra para girar · los mensajes se abren el 25'}
            </div>
          )}

          <div className="float-layer" aria-hidden="true">
            {floaties.map((f) => (
              <span
                key={f.id}
                className="floating-emoji"
                style={{
                  left: `${f.left}%`,
                  ['--drift' as string]: `${f.drift}px`,
                  ['--fscale' as string]: f.scale,
                }}
              >
                {f.emoji}
              </span>
            ))}
          </div>
        </div>
      </section>

      {isOwner && (
        <div className="owner-bar glass">
          <div className="owner-tag">
            👑 <b>Eres el dueño</b> de este árbol
          </div>
          <div className="owner-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate(`/crear?editar=${tree.slug}`)}>
              ✏️ Editar diseño
            </button>
            {isOpenNow && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={openAll}>
                🎁 Abrir todos ({lockedCount})
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOwnerPanel(true)}>
              📦 Panel
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={copyLink}>
              🔗 Copiar link
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={openShare}>
              📤 Compartir
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowCode((s) => !s)}>
              {showCode ? `🔑 ${ownerCode}` : '🔑 Ver código'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={leaveOwner}>
              🚪 Salir
            </button>
            <Link to="/crear" className="btn btn-primary btn-sm">
              🎄 Haz otro árbol
            </Link>
          </div>
        </div>
      )}

      <main className={`tv-grid ${isOwner ? 'is-owner' : 'is-guest'}`}>
        {isOwner ? (
          <section className="gift-count-card glass">
            <span className="gift-count-emoji" aria-hidden="true">🎁</span>
            <div>
              <h2>
                {gifts.length} regalo{gifts.length === 1 ? '' : 's'} bajo tu árbol
              </h2>
              <p className="panel-sub">
                {gifts.length === 0
                  ? 'Comparte tu link para que tus compas te dejen regalos.'
                  : isOpenNow
                    ? '¡Ya se pueden abrir! Toca un regalo del árbol para leer su mensaje.'
                    : `Los nombres se ven desde ya; los mensajes se revelan el ${formatDateLong(tree.open_at)}.`}
              </p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={copyLink}>
              🔗 Copiar link
            </button>
          </section>
        ) : (
          <aside className="gift-form-panel glass" id="dejar-regalo">
            <GiftForm
              onSubmit={addGift}
              maxedOut={gifts.length >= 150}
              createdSlot={
                justGifted ? (
                  <div className="new-tree-card" id="haz-el-tuyo">
                    <span className="new-tree-emoji" aria-hidden="true">🎄</span>
                    <h3>Ahora haz el tuyo</h3>
                    <p>
                      Te damos tu propio link y tu código de dueño para que tus amigos también te llenen el
                      árbol de regalos con mensajes secretos.
                    </p>
                    <div className="new-tree-actions">
                      <Link
                        to="/crear"
                        className="btn btn-primary btn-big btn-block"
                        onClick={() => {
                          audio.unlock();
                          audio.play('click');
                        }}
                      >
                        ✨ Crear mi árbol
                      </Link>
                      <button type="button" className="new-tree-later" onClick={() => setJustGifted(false)}>
                        Sigo dejando regalos aquí
                      </button>
                    </div>
                  </div>
                ) : null
              }
            />
          </aside>
        )}
      </main>

      <footer className="footer">
        <div>
          <b>{BRAND}</b> · {tree.title}
        </div>
        <div className="muted">Regalos en tiempo real · {gifts.length} bajo el árbol</div>
      </footer>

      {/* ---------- Modal: regalo revelado ---------- */}
      <Modal open={!!active} onClose={() => setActive(null)} className={`gift-modal gift-modal-${active?.gift.gift_type ?? 'normal'}`}>
        {active &&
          (() => {
            const t = GIFT_TYPE_MAP[active.gift.gift_type] ?? GIFT_TYPE_MAP.normal;
            const title =
              active.gift.gift_type === 'bomba'
                ? '💥 ¡BOOM! Tenías un regalo bomba'
                : active.gift.gift_type === 'carbon'
                  ? '🪨 ...era carbón 😈'
                  : active.gift.gift_type === 'musica'
                    ? '🎵 Un regalito musical'
                    : active.gift.gift_type === 'dorado'
                      ? '✨ ¡Un regalo dorado legendario!'
                      : active.gift.gift_type === 'carta'
                        ? '💌 Una carta para ti'
                        : '🎁 ¡Un regalo para ti!';
            return (
              <div className="gift-reveal">
                <div className="gift-reveal-emoji">{t.emoji}</div>
                <div className="gift-reveal-type">{t.label}</div>
                <h3 className="gift-reveal-title">{title}</h3>
                <p className="gift-reveal-from">
                  De parte de <b>{active.gift.author_name}</b> · {timeAgo(active.gift.created_at)}
                </p>
                <blockquote className="gift-reveal-msg">“{active.message}”</blockquote>
                {active.gift.gift_type === 'musica' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      audio.unlock();
                      audio.playTune(tuneOf(active.gift));
                    }}
                  >
                    🎵 Volver a escuchar
                  </button>
                )}
                <div className="gift-reveal-actions">
                  <button type="button" className="btn btn-primary" onClick={() => setActive(null)}>
                    Cerrar
                  </button>
                  {!isOwner && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        setActive(null);
                        document.getElementById('dejar-regalo')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }}
                    >
                      Dejar otro regalo 🎁
                    </button>
                  )}
                  {isOwner && (
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => removeGift(active.gift)}>
                      🗑️ Borrar
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
      </Modal>

      {/* ---------- Modal: panel del dueño ---------- */}
      <Modal open={ownerPanel} onClose={() => setOwnerPanel(false)} className="owner-modal">
        <div className="owner-panel">
          <div className="panel-head-row">
            <h3>📦 Panel de dueño</h3>
            <button type="button" className="icon-btn" onClick={() => setOwnerPanel(false)} aria-label="Cerrar">
              ✕
            </button>
          </div>
          <p className="panel-sub">
            Aquí ves todos los mensajes y puedes moderar. Los regalos se abren el 25 de diciembre.
          </p>
          <div className="owner-list">
            {gifts.length === 0 && <p className="muted">Todavía no hay regalos.</p>}
            {[...gifts].reverse().map((g) => {
              const t = GIFT_TYPE_MAP[g.gift_type] ?? GIFT_TYPE_MAP.normal;
              const msg = messages[g.id];
              return (
                <div key={g.id} className="owner-row">
                  <div className="owner-row-main">
                    <div className="owner-row-title">
                      <span>{t.emoji}</span> <b>{g.author_name}</b>{' '}
                      <span className="muted">
                        · {t.label} · {timeAgo(g.created_at)}
                      </span>
                    </div>
                    {msg !== undefined ? (
                      <p className="owner-row-msg">“{msg}”</p>
                    ) : (
                      <p className="owner-row-locked">🔒 Mensaje sin abrir</p>
                    )}
                  </div>
                  <div className="owner-row-actions">
                    {msg === undefined && isOpenNow && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-xs"
                        onClick={() => {
                          setOwnerPanel(false);
                          void openGiftFlow(g);
                        }}
                      >
                        Abrir
                      </button>
                    )}
                    <button type="button" className="btn btn-danger btn-xs" onClick={() => removeGift(g)}>
                      Borrar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Modal>

      {/* ---------- Modal: compartir como historia ---------- */}
      <Modal
        open={shareOpen}
        onClose={() => {
          if (!videoBusy) setShareOpen(false);
        }}
        className="share-modal"
      >
        <div className="panel-head-row">
          <h3>Compartir tu árbol</h3>
          <button
            type="button"
            className="icon-btn"
            onClick={() => {
              if (!videoBusy) setShareOpen(false);
            }}
            disabled={videoBusy}
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>
        <p className="panel-sub">
          Presume tu arbolito en tu historia con una imagen o un video corto en loop, y deja tu link
          para que te lo llenen de regalos.
        </p>

        <div className="share-layout">
          <div className={`share-preview${videoBusy ? ' is-recording' : ''}`}>
            {videoBusy ? (
              <>
                <canvas
                  ref={recordCanvasRef}
                  width={720}
                  height={1280}
                  className="share-record-canvas"
                  aria-label="Grabando el video de tu árbol"
                />
                <span className="share-rec">● REC</span>
              </>
            ) : videoResult ? (
              <video
                src={videoResult.url}
                poster={storyPreview ?? undefined}
                autoPlay
                loop
                muted
                playsInline
                controls
              />
            ) : storyPreview ? (
              <img src={storyPreview} alt="Vista previa de tu historia" />
            ) : (
              <div className="share-preview-empty">🎄</div>
            )}
            {!videoBusy && <span className="share-ratio">9:16</span>}
          </div>

          <div className="share-options">
            <div className="share-option">
              <div className="share-option-title">🖼️ Imagen para historia</div>
              <p>Tu árbol con su título y tu link, lista para subir a Instagram.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm btn-block"
                onClick={shareStoryImage}
                disabled={imageBusy || videoBusy}
              >
                {imageBusy ? 'Preparando…' : mobile ? 'Compartir / guardar imagen' : 'Descargar imagen 9:16'}
              </button>
            </div>

            <div className="share-option">
              <div className="share-option-title">🎬 Video loop (~7 s)</div>
              <p>
                El árbol gira despacio, va y regresa, y se repite sin cortes durante toda la
                historia. Ponle la música que quieras en Instagram.
              </p>
              {videoBusy ? (
                <div className="share-progress" role="status" aria-live="polite">
                  <div className="share-progress-bar">
                    <span style={{ width: `${Math.round(videoProgress * 100)}%` }} />
                  </div>
                  <span className="share-progress-text">
                    {videoPhase === 'arming'
                      ? 'Preparando la grabación…'
                      : videoPhase === 'closing' || videoProgress >= 1
                        ? 'Cerrando el loop…'
                        : videoProgress < 0.5
                          ? `Girando el árbol… ${Math.round(videoProgress * 100)}%`
                          : `Regresando al inicio… ${Math.round(videoProgress * 100)}%`}
                  </span>
                </div>
              ) : videoResult ? (
                <div className="share-video-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm btn-block"
                    onClick={shareStoryVideo}
                    disabled={imageBusy}
                  >
                    {imageBusy
                      ? 'Preparando…'
                      : mobile
                        ? `Compartir / guardar video (.${videoResult.ext})`
                        : `Descargar video (.${videoResult.ext})`}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm btn-block"
                    onClick={recordStory}
                    disabled={imageBusy}
                  >
                    🎥 Grabar otro
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm btn-block"
                  onClick={recordStory}
                  disabled={imageBusy}
                >
                  🎥 Grabar video loop
                </button>
              )}
            </div>

            <div className="share-option share-option-link">
              <div className="share-option-title">🔗 Link del árbol</div>
              <div className="share-link-row">
                <code className="share-link">{link}</code>
                <button type="button" className="btn btn-secondary btn-sm" onClick={copyLink}>
                  Copiar
                </button>
              </div>
            </div>

            <p className="share-note">
              💡 En las historias de Instagram el link no se puede tocar: agrega el sticker de
              enlace con tu URL. El video se repite solo mientras dure tu historia.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
