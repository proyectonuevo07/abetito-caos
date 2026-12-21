import type { FormEvent, ReactNode } from 'react';
import { useState } from 'react';
import type { GiftInput, GiftTypeId, SongId } from '../lib/types';
import {
  GIFT_TYPES,
  GIFT_TYPE_MAP,
  RIBBON_COLORS,
  SONGS,
  WRAP_COLORS,
} from '../lib/presets';
import { friendlyError } from '../lib/errors';
import { getSavedName, saveName } from '../lib/code';
import { audio } from '../lib/audio';

interface GiftFormProps {
  onSubmit: (input: GiftInput) => Promise<void>;
  maxedOut?: boolean;
  /** Contenido extra debajo del botón (p. ej. "Ahora haz el tuyo") una vez dejado un regalo. */
  createdSlot?: ReactNode;
}

export function GiftForm({ onSubmit, maxedOut = false, createdSlot }: GiftFormProps) {
  const [name, setName] = useState(getSavedName());
  const [message, setMessage] = useState('');
  const [type, setType] = useState<GiftTypeId>('normal');
  const [wrap, setWrap] = useState('rojo');
  const [ribbon, setRibbon] = useState('dorado');
  const [song, setSong] = useState<SongId>('navidad');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [okFlash, setOkFlash] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const t = GIFT_TYPE_MAP[type];
  const showWrap = type === 'normal' || type === 'musica';
  const showRibbon = type === 'normal' || type === 'musica' || type === 'carta';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || maxedOut) return;
    const n = name.trim();
    const m = message.trim();
    if (!n) {
      setError('Pon tu nombre para que sepan de quién es el regalo 😉');
      setAttempt((a) => a + 1);
      return;
    }
    if (!m) {
      setError('Escribe un mensajito secreto 💌');
      setAttempt((a) => a + 1);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        author_name: n,
        message: m,
        gift_type: type,
        wrap_color: wrap,
        ribbon_color: ribbon,
        song: type === 'musica' ? song : null,
      });
      saveName(n);
      setMessage('');
      setOkFlash(true);
      window.setTimeout(() => setOkFlash(false), 3200);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={`gift-form ${maxedOut ? 'is-maxed' : ''}`} onSubmit={handleSubmit}>
      <div className="panel-head">
        <h2>🎁 Deja tu regalo</h2>
        <p className="panel-sub">
          Elige cómo se ve, escribe tu mensaje secreto y aparecerá <b>al instante</b> debajo del árbol.
          Todos verán tu nombre, pero nadie podrá leer el mensaje hasta que se abra. 🤫
        </p>
      </div>

      {maxedOut && (
        <div className="notice notice-warn">😅 Este árbol ya está lleno (150 regalos). ¡Ya no caben más!</div>
      )}

      <div className="field">
        <label className="field-label" htmlFor="gift-name">
          Tu nombre <span className="muted">(visible para todos)</span>
        </label>
        <input
          id="gift-name"
          className="input"
          maxLength={24}
          placeholder="Ej. Mine"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="off"
        />
      </div>

      <div className="field">
        <span className="field-label">Elige tu regalo</span>
        <div className="gift-type-grid">
          {GIFT_TYPES.map((gt) => {
            const active = type === gt.id;
            return (
              <button
                key={gt.id}
                type="button"
                className={`gift-type-card ${active ? 'is-active' : ''}`}
                style={{ ['--gt-color' as string]: gt.color }}
                onClick={() => {
                  setType(gt.id);
                  audio.unlock();
                  audio.play('click');
                }}
                aria-pressed={active}
              >
                <span className="gt-emoji">{gt.emoji}</span>
                <span className="gt-text">
                  <span className="gt-label">{gt.label}</span>
                  <span className="gt-desc">{gt.desc}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {type === 'musica' && (
        <div className="field">
          <span className="field-label">¿Qué cancioncita suena al abrirlo?</span>
          <div className="chips">
            {SONGS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`chip ${song === s.id ? 'is-active' : ''}`}
                onClick={() => setSong(s.id)}
              >
                {s.emoji} {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {showWrap && (
        <div className="field">
          <span className="field-label">Color del envoltorio</span>
          <div className="swatches">
            {WRAP_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`swatch ${wrap === c.id ? 'is-active' : ''}`}
                style={{ background: c.hex }}
                title={c.label}
                aria-label={`Envoltorio ${c.label}`}
                onClick={() => setWrap(c.id)}
              />
            ))}
          </div>
        </div>
      )}

      {showRibbon && (
        <div className="field">
          <span className="field-label">{type === 'carta' ? 'Color del sello' : 'Color del moño y listón'}</span>
          <div className="swatches">
            {RIBBON_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`swatch swatch-ribbon ${ribbon === c.id ? 'is-active' : ''}`}
                style={{ background: c.hex }}
                title={c.label}
                aria-label={`Listón ${c.label}`}
                onClick={() => setRibbon(c.id)}
              />
            ))}
          </div>
        </div>
      )}

      {!showWrap && !showRibbon && (
        <div className="notice notice-soft">
          {t.emoji} <b>{t.label}</b>: este regalo tiene su estilo propio, no necesita colores. 😎
        </div>
      )}

      <div className="field">
        <label className="field-label" htmlFor="gift-message">
          Tu mensaje secreto
        </label>
        <textarea
          id="gift-message"
          className="input textarea"
          rows={4}
          maxLength={600}
          placeholder="Escribe algo bonito, chistoso o una amenaza navideña… 👀"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <div className="field-foot">
          <span className="muted">
            {type === 'bomba'
              ? '💣 Al abrirlo: explosión de confeti y temblor de pantalla.'
              : type === 'carbon'
                ? '🪨 Para recordarle que se portó mal jaja.'
                : type === 'dorado'
                  ? '✨ Brilla y suelta chispas doradas.'
                  : 'Se abrirá en la fecha que puso el dueño del árbol.'}
          </span>
          <span className="muted">{message.length}/600</span>
        </div>
      </div>

      {error && (
        <div key={attempt} className="form-error">
          {error}
        </div>
      )}
      {okFlash && <div className="form-ok">✨ ¡Listo! Tu regalo ya está bajo el árbol. ¿Otro más?</div>}

      <button className="btn btn-primary btn-big btn-block" type="submit" disabled={busy || maxedOut}>
        {busy ? 'Poniendo tu regalo…' : maxedOut ? 'Árbol lleno' : `🎁 Poner mi ${t.label.toLowerCase()} bajo el árbol`}
      </button>

      {createdSlot}
    </form>
  );
}
