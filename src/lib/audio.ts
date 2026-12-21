// Música y efectos de sonido 100% generados con Web Audio API (sin archivos
// ni derechos de autor). "Jingle Bells" es dominio público (1857).

import type { MusicId, SongId } from './types';

export type SfxName =
  | 'click'
  | 'pop'
  | 'open'
  | 'boom'
  | 'womp'
  | 'sparkle'
  | 'magic'
  | 'success'
  | 'whoosh'
  | 'locked';

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** 'C4' → 60, 'F#5' → 78 */
export function noteToMidi(name: string): number {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  if (!m) return 60;
  let semi = SEMI[m[1]];
  if (m[2] === '#') semi += 1;
  if (m[2] === 'b') semi -= 1;
  const octave = parseInt(m[3], 10);
  return 12 * (octave + 1) + semi;
}

const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function envGain(
  ctx: AudioContext,
  dest: AudioNode,
  t: number,
  attack: number,
  peak: number,
  decay: number,
): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  g.connect(dest);
  return g;
}

function makeSynth(ctx: AudioContext, dest: AudioNode) {
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const bell = (t: number, midi: number, dur = 0.6, vol = 0.2) => {
    const f = midiHz(midi);
    const g = envGain(ctx, dest, t, 0.004, vol, dur);
    const o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = f;
    o1.connect(g);
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = f * 2.76;
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.32, t);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.45);
    o2.connect(g2);
    g2.connect(g);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.06);
    o2.stop(t + dur + 0.06);
  };

  const tone = (
    t: number,
    midi: number,
    dur: number,
    vol = 0.14,
    type: OscillatorType = 'triangle',
    cutoff = 2400,
  ) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = midiHz(midi);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cutoff;
    const g = envGain(ctx, dest, t, 0.012, vol, dur);
    o.connect(lp);
    lp.connect(g);
    o.start(t);
    o.stop(t + dur + 0.1);
  };

  const bass = (t: number, midi: number, dur: number, vol = 0.24) => {
    const f = midiHz(midi);
    const g = envGain(ctx, dest, t, 0.01, vol, dur);
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    o.connect(g);
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = f / 2;
    const g2 = envGain(ctx, dest, t, 0.01, vol * 0.6, dur);
    o2.connect(g2);
    o.start(t);
    o2.start(t);
    o.stop(t + dur + 0.1);
    o2.stop(t + dur + 0.1);
  };

  const pad = (t: number, midis: number[], dur: number, vol = 0.05) => {
    for (const m of midis) {
      for (const det of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = midiHz(m);
        o.detune.value = det;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 720;
        lp.Q.value = 0.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.5);
        g.gain.setValueAtTime(vol, t + Math.max(0.65, dur - 0.45));
        g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.45);
        o.connect(lp);
        lp.connect(g);
        g.connect(dest);
        o.start(t);
        o.stop(t + dur + 0.55);
      }
    }
  };

  const noise = (
    t: number,
    dur = 0.06,
    vol = 0.1,
    filterType: BiquadFilterType = 'highpass',
    freq = 6000,
    q = 0.7,
  ) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = envGain(ctx, dest, t, 0.003, vol, dur);
    src.connect(f);
    f.connect(g);
    src.start(t, Math.random() * 0.4, Math.min(dur + 0.12, 0.95));
  };

  const kick = (t: number, vol = 0.36) => {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    const g = envGain(ctx, dest, t, 0.004, vol, 0.26);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.32);
  };

  const boing = (t: number, base = 180, vol = 0.2) => {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(base, t);
    o.frequency.exponentialRampToValueAtTime(base * 3.1, t + 0.1);
    o.frequency.exponentialRampToValueAtTime(base * 1.35, t + 0.34);
    const g = envGain(ctx, dest, t, 0.006, vol, 0.38);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.45);
  };

  return { bell, tone, bass, pad, noise, kick, boing };
}

type Synth = ReturnType<typeof makeSynth>;

interface TrackDef {
  bpm: number;
  /** duración del loop en "ticks" (1 tick = 1 corchea = 0.5 tiempos) */
  loopTicks: number;
  events: Map<number, ((t: number) => void)[]>;
}

class TrackBuilder {
  events = new Map<number, ((t: number) => void)[]>();
  constructor(
    public bpm: number,
    public loopBeats: number,
    public s: Synth,
  ) {}
  put(beat: number, fn: (t: number) => void) {
    const key = Math.round(beat * 2);
    const arr = this.events.get(key) ?? [];
    arr.push(fn);
    this.events.set(key, arr);
  }
  melody(startBeat: number, notes: [string, number][], vol = 0.2, kind: 'bell' | 'chip' = 'bell') {
    let b = startBeat;
    for (const [name, beats] of notes) {
      const midi = noteToMidi(name);
      const at = b;
      if (kind === 'bell') this.put(at, (t) => this.s.bell(t, midi, 0.4 + beats * 0.4, vol));
      else this.put(at, (t) => this.s.tone(t, midi, Math.max(0.08, beats * 0.42), vol, 'square', 2800));
      b += beats;
    }
  }
  build(): TrackDef {
    return { bpm: this.bpm, loopTicks: Math.round(this.loopBeats * 2), events: this.events };
  }
}

const JINGLE_A: [string, number][] = [
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', 0.5],
  ['E4', 4],
  ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', 0.5],
  ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 0.5], ['E4', 0.5],
  ['E4', 1], ['D4', 1], ['D4', 1], ['E4', 1],
  ['D4', 2], ['G4', 2],
];

const JINGLE_B: [string, number][] = [
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', 0.5],
  ['E4', 4],
  ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', 0.5],
  ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 0.5], ['E4', 0.5],
  ['G4', 1], ['G4', 1], ['F4', 1], ['D4', 1],
  ['C4', 4],
];

const JINGLE_ROOTS = [48, 48, 48, 48, 53, 53, 48, 55, 48, 48, 48, 48, 53, 53, 55, 48];

function buildTrack(id: MusicId, ctx: AudioContext, dest: AudioNode): TrackDef | null {
  if (id === 'ninguna') return null;
  const s = makeSynth(ctx, dest);

  if (id === 'navidad') {
    const tb = new TrackBuilder(132, 64, s);
    tb.melody(0, JINGLE_A, 0.21, 'bell');
    tb.melody(32, JINGLE_B, 0.21, 'bell');
    for (let bar = 0; bar < 16; bar++) {
      const root = JINGLE_ROOTS[bar];
      const b = bar * 4;
      tb.put(b, (t) => s.bass(t, root - 12, 0.8, 0.22));
      tb.put(b + 2, (t) => s.bass(t, root - 12 + 7, 0.7, 0.16));
      tb.put(b, (t) => s.kick(t, 0.14));
      tb.put(b + 2, (t) => s.kick(t, 0.14));
      for (let e = 0; e < 8; e++) {
        const accent = e % 2 === 0 && (e === 0 || e === 4);
        tb.put(b + e * 0.5, (t) => s.noise(t, 0.035, accent ? 0.055 : 0.03, 'highpass', 6800));
      }
    }
    return tb.build();
  }

  if (id === 'lofi') {
    const tb = new TrackBuilder(76, 16, s);
    const chords = [
      [48, 52, 55, 59], // Cmaj7
      [45, 48, 52, 55], // Am7
      [41, 45, 48, 52], // Fmaj7
      [43, 47, 50, 53], // G7
    ];
    const roots = [36, 33, 29, 31];
    for (let bar = 0; bar < 4; bar++) {
      const b = bar * 4;
      const chord = chords[bar];
      tb.put(b, (t) => s.pad(t, chord, 4, 0.05));
      tb.put(b, (t) => s.bass(t, roots[bar] + 12, 1.7, 0.25));
      tb.put(b + 2.5, (t) => s.bass(t, roots[bar] + 19, 1.1, 0.16));
      tb.put(b, (t) => s.kick(t, 0.3));
      tb.put(b + 2.5, (t) => s.kick(t, 0.22));
      tb.put(b + 2, (t) => s.noise(t, 0.09, 0.06, 'bandpass', 1800, 0.9));
      for (let e = 0; e < 8; e++) {
        tb.put(b + e * 0.5, (t) => s.noise(t, 0.025, e % 2 === 0 ? 0.028 : 0.016, 'highpass', 8500));
      }
    }
    const mel: [number, string][] = [
      [0.5, 'E4'], [1.5, 'G4'], [2.5, 'B4'], [3.5, 'G4'],
      [4.5, 'A4'], [5.5, 'C5'], [6.5, 'B4'], [7.25, 'G4'],
      [8.5, 'A4'], [9.5, 'F4'], [10.5, 'E4'], [11.5, 'C4'],
      [12.5, 'D4'], [13.5, 'B4'], [14.25, 'G4'], [15.0, 'D4'],
    ];
    for (const [beat, name] of mel) {
      const midi = noteToMidi(name);
      tb.put(beat, (t) => s.bell(t, midi, 1.5, 0.11));
    }
    return tb.build();
  }

  // caos: chiptune bouncy y tontorrón
  const tb = new TrackBuilder(168, 8, s);
  const bassLine = [36, 48, 36, 43, 36, 39, 36, 43, 36, 48, 36, 43, 41, 44, 43, 47];
  for (let i = 0; i < 16; i++) {
    const m = bassLine[i];
    tb.put(i * 0.5, (t) => s.tone(t, m, 0.2, 0.1, 'square', 900));
  }
  const lead = [72, 76, 79, 84, 83, 79, 76, 79, 72, 75, 78, 82, 81, 78, 75, 74];
  for (let i = 0; i < 16; i++) {
    const m = lead[i];
    tb.put(i * 0.5, (t) => s.tone(t, m, 0.16, 0.055, 'square', 3200));
  }
  for (let beat = 0; beat < 8; beat++) {
    tb.put(beat, (t) => s.kick(t, beat % 2 === 0 ? 0.26 : 0.16));
    if (beat % 2 === 1) tb.put(beat, (t) => s.noise(t, 0.06, 0.07, 'bandpass', 2200, 0.8));
  }
  tb.put(3.5, (t) => s.boing(t, 170, 0.2));
  tb.put(7.5, (t) => s.boing(t, 230, 0.2));
  return tb.build();
}

interface Sequence {
  stop: () => void;
}

function startSequence(
  ctx: AudioContext,
  dest: AudioNode,
  trackId: MusicId,
  opts: { loop: boolean; maxTicks?: number },
): Sequence | null {
  const def = buildTrack(trackId, ctx, dest);
  if (!def) return null;
  const tickSec = 60 / def.bpm / 2;
  const startAt = ctx.currentTime + 0.14;
  let nextTick = 0;
  let stopped = false;
  const timer = window.setInterval(() => {
    if (stopped) return;
    const horizon = ctx.currentTime + 0.3;
    for (let guard = 0; guard < 96; guard++) {
      if (!opts.loop && opts.maxTicks != null && nextTick >= opts.maxTicks) {
        stopped = true;
        window.clearInterval(timer);
        break;
      }
      const time = startAt + nextTick * tickSec;
      if (time > horizon) break;
      const pos = nextTick % def.loopTicks;
      const evs = def.events.get(pos);
      if (evs) {
        for (const fn of evs) {
          try {
            fn(Math.max(time, ctx.currentTime));
          } catch {
            /* un nodo falló: seguimos con los demás */
          }
        }
      }
      nextTick++;
    }
  }, 45);
  return {
    stop: () => {
      stopped = true;
      window.clearInterval(timer);
    },
  };
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private sfxSynth: Synth | null = null;
  private ambientSeq: Sequence | null = null;
  private ambientGain: GainNode | null = null;
  private ambientId: MusicId | null = null;
  private muted = false;

  private ensure(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined);
      return this.ctx;
    }
    try {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor();
      this.ctx = ctx;
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 1;
      master.connect(ctx.destination);
      const musicBus = ctx.createGain();
      musicBus.gain.value = 0.55;
      musicBus.connect(master);
      const sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.9;
      sfxBus.connect(master);
      this.master = master;
      this.musicBus = musicBus;
      this.sfxBus = sfxBus;
      this.sfxSynth = makeSynth(ctx, sfxBus);
      return ctx;
    } catch {
      return null;
    }
  }

  /** Debe llamarse tras un gesto del usuario (click) para desbloquear el audio. */
  unlock() {
    this.ensure();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    const ctx = this.ctx;
    if (ctx && this.master) {
      this.master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.03);
    }
  }

  isMuted() {
    return this.muted;
  }

  ambientTrack(): MusicId | null {
    return this.ambientId;
  }

  setAmbient(id: MusicId | null) {
    const ctx = this.ensure();
    if (!ctx || !this.musicBus) return;
    if (this.ambientSeq) {
      this.ambientSeq.stop();
      this.ambientSeq = null;
    }
    if (this.ambientGain) {
      const old = this.ambientGain;
      old.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      window.setTimeout(() => {
        try {
          old.disconnect();
        } catch {
          /* ignore */
        }
      }, 700);
      this.ambientGain = null;
    }
    this.ambientId = id && id !== 'ninguna' ? id : null;
    if (!this.ambientId) return;
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    g.connect(this.musicBus);
    g.gain.setTargetAtTime(0.95, ctx.currentTime, 0.15);
    this.ambientGain = g;
    this.ambientSeq = startSequence(ctx, g, this.ambientId, { loop: true });
  }

  /** Reproduce una cancioncita corta (regalos musicales). */
  playTune(song: SongId) {
    const ctx = this.ensure();
    if (!ctx || !this.musicBus || this.muted) return;
    const g = ctx.createGain();
    g.gain.value = 0.9;
    g.connect(this.musicBus);
    const maxTicks = song === 'lofi' ? 16 : song === 'caos' ? 32 : 32;
    const bpm = song === 'lofi' ? 76 : song === 'caos' ? 168 : 132;
    const seq = startSequence(ctx, g, song, { loop: false, maxTicks });
    const tailMs = ((maxTicks * 60) / bpm / 2 + 2.2) * 1000;
    window.setTimeout(() => {
      seq?.stop();
      try {
        g.disconnect();
      } catch {
        /* ignore */
      }
    }, tailMs);
  }

  play(name: SfxName) {
    const ctx = this.ensure();
    if (!ctx || !this.sfxSynth || this.muted) return;
    const s = this.sfxSynth;
    const t = ctx.currentTime + 0.012;
    switch (name) {
      case 'click':
        s.tone(t, 88, 0.05, 0.06, 'sine', 3000);
        break;
      case 'pop':
        s.boing(t, 380, 0.22);
        break;
      case 'open':
        s.bell(t, 76, 0.45, 0.18);
        s.bell(t + 0.07, 83, 0.6, 0.15);
        s.noise(t, 0.06, 0.06, 'highpass', 5200);
        break;
      case 'boom':
        s.kick(t, 0.6);
        s.noise(t, 0.85, 0.42, 'lowpass', 1100, 0.8);
        s.noise(t, 0.25, 0.3, 'bandpass', 380, 0.7);
        s.boing(t, 65, 0.32);
        break;
      case 'womp':
        s.tone(t, 55, 0.28, 0.17, 'sawtooth', 520);
        s.tone(t + 0.24, 54, 0.3, 0.17, 'sawtooth', 460);
        s.tone(t + 0.5, 50, 0.55, 0.17, 'sawtooth', 380);
        break;
      case 'sparkle': {
        const notes = [96, 100, 103, 108];
        notes.forEach((m, i) => s.bell(t + i * 0.055, m, 0.4, 0.12));
        break;
      }
      case 'magic': {
        const notes = [72, 76, 79, 84, 88, 91, 96];
        notes.forEach((m, i) => s.tone(t + i * 0.05, m, 0.18, 0.1, 'triangle', 3200));
        s.bell(t + 0.4, 96, 0.7, 0.14);
        break;
      }
      case 'success': {
        const notes = [72, 76, 79, 84];
        notes.forEach((m, i) => s.bell(t + i * 0.09, m, 0.5, 0.16));
        [84, 88, 91].forEach((m, i) => s.bell(t + 0.42 + i * 0.02, m, 0.9, 0.11));
        break;
      }
      case 'whoosh':
        s.noise(t, 0.32, 0.12, 'bandpass', 1100, 1.1);
        break;
      case 'locked':
        s.tone(t, 50, 0.11, 0.14, 'square', 420);
        s.tone(t + 0.11, 48, 0.16, 0.14, 'square', 380);
        break;
      default:
        break;
    }
  }

  stopEverything() {
    const ctx = this.ctx;
    if (this.ambientSeq) {
      this.ambientSeq.stop();
      this.ambientSeq = null;
    }
    this.ambientId = null;
    if (ctx && this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      this.ambientGain = null;
    }
  }
}

export const audio = new AudioEngine();
