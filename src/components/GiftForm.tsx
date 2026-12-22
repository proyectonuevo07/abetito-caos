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

/** Vista previa del regalito que estás armando: cambia con el tipo y los colores. */
function GiftPreview({ type, wrap, ribbon }: { type: GiftTypeId; wrap: string; ribbon: string }) {
  const box = type === 'normal' || type === 'musica';
  return (
    <svg
      viewBox="0 0 200 170"
      className="gift-preview-svg"
      role="img"
      aria-label="Así se verá tu regalo bajo el árbol"
    >
      <ellipse cx="100" cy="148" rx="56" ry="10" fill="rgba(35,52,42,0.14)" />
      {box && (
        <g>
          <rect x="54" y="80" width="92" height="60" rx="9" fill={wrap} />
          <rect x="54" y="80" width="92" height="16" rx="8" fill="#ffffff" opacity="0.2" />
          <rect x="54" y="120" width="92" height="20" rx="9" fill="#000000" opacity="0.07" />
          <rect x="45" y="68" width="110" height="20" rx="8" fill={wrap} />
          <rect x="45" y="68" width="110" height="7" rx="3.5" fill="#ffffff" opacity="0.22" />
          <rect x="94" y="68" width="12" height="72" fill={ribbon} />
          <rect x="54" y="104" width="92" height="11" fill={ribbon} />
          <ellipse cx="85" cy="61" rx="15" ry="9" fill={ribbon} transform="rotate(-20 85 61)" />
          <ellipse cx="115" cy="61" rx="15" ry="9" fill={ribbon} transform="rotate(20 115 61)" />
          <circle cx="100" cy="63" r="6" fill={ribbon} />
          {type === 'musica' && (
            <path
              d="M124 92v14.5a5.5 5.5 0 1 1-3-4.9V88l13-3v14.5a5.5 5.5 0 1 1-3-4.9V85z"
              fill="#ffffff"
              opacity="0.9"
            />
          )}
        </g>
      )}
      {type === 'carta' && (
        <g>
          <rect x="46" y="82" width="108" height="60" rx="8" fill="#fdf7e7" />
          <path d="M46 82 h108 l-54 38 z" fill="#fffdf5" opacity="0.9" />
          <path d="M46 90 L100 118 L154 90" fill="none" stroke="#e7d9b8" strokeWidth="3" />
          <circle cx="100" cy="112" r="13" fill={ribbon} />
          <path
            d="M100 106c2-4 8-3 8 1 0 4-8 7-8 7s-8-3-8-7c0-4 6-5 8-1z"
            fill="#ffffff"
            opacity="0.85"
          />
        </g>
      )}
      {type === 'dorado' && (
        <g>
          <rect x="54" y="80" width="92" height="60" rx="9" fill="#f2b807" />
          <rect x="54" y="80" width="92" height="16" rx="8" fill="#ffffff" opacity="0.3" />
          <rect x="45" y="68" width="110" height="20" rx="8" fill="#f7c948" />
          <rect x="94" y="68" width="12" height="72" fill="#fff3b0" />
          <rect x="54" y="104" width="92" height="11" fill="#fff3b0" />
          <ellipse cx="85" cy="61" rx="15" ry="9" fill="#fff3b0" transform="rotate(-20 85 61)" />
          <ellipse cx="115" cy="61" rx="15" ry="9" fill="#fff3b0" transform="rotate(20 115 61)" />
          <circle cx="100" cy="63" r="6" fill="#fff3b0" />
          {[
            [40, 50],
            [160, 55],
            [150, 130],
            [45, 130],
            [100, 38],
          ].map(([x, y], i) => (
            <path
              key={i}
              d={`M${x} ${y - 7} L${x + 2} ${y - 2} L${x + 7} ${y} L${x + 2} ${y + 2} L${x} ${y + 7} L${x - 2} ${y + 2} L${x - 7} ${y} L${x - 2} ${y - 2} Z`}
              fill="#ffd166"
              opacity="0.9"
            />
          ))}
        </g>
      )}
      {type === 'bomba' && (
        <g>
          <circle cx="100" cy="108" r="38" fill="#26262e" />
          <circle cx="88" cy="94" r="12" fill="#ffffff" opacity="0.18" />
          <rect x="94" y="64" width="12" height="10" rx="3" fill="#6b6f76" />
          <path d="M100 64 q 18 -14 24 -2" fill="none" stroke="#c9a06a" strokeWidth="4" strokeLinecap="round" />
          <circle cx="124" cy="62" r="7" fill="#ffb703" opacity="0.3" />
          <path d="M124 55 l 2 5 l 5 2 l -5 2 l -2 5 l -2 -5 l -5 -2 l 5 -2 z" fill="#ffb703" />
        </g>
      )}
      {type === 'carbon' && (
        <g>
          <path d="M66 130 L60 108 L76 92 L100 86 L124 94 L138 112 L132 130 Z" fill="#2f3136" />
          <path d="M76 92 L100 86 L110 102 L94 112 L80 108 Z" fill="#3d4046" />
          <path d="M110 102 L124 94 L138 112 L128 124 L112 118 Z" fill="#26282d" />
          <path d="M86 118 L98 114 L104 122 L92 128 Z" fill="#ff8c42" opacity="0.9" />
          <path d="M116 110 L124 108 L126 116 L118 118 Z" fill="#ffb703" opacity="0.8" />
          <circle cx="98" cy="120" r="9" fill="#ff8c42" opacity="0.22" />
        </g>
      )}
    </svg>
  );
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
  const wrapHex = WRAP_COLORS.find((c) => c.id === wrap)?.hex ?? '#e63946';
  const ribbonHex = RIBBON_COLORS.find((c) => c.id === ribbon)?.hex ?? '#ffd166';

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

      <div className="gift-preview" aria-live="polite">
        <div className="gift-preview-stage">
          <GiftPreview type={type} wrap={wrapHex} ribbon={ribbonHex} />
        </div>
        <div className="gift-preview-copy">
          <b>{t.label}</b>
          <span>Así se verá bajo el árbol</span>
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
