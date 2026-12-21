import type { KeyboardEvent } from 'react';
import type { GiftRecord } from '../lib/types';
import { formatDateLong, GIFT_TYPE_MAP } from '../lib/presets';
import { timeAgo } from '../lib/random';

interface GiftCardProps {
  gift: GiftRecord;
  message?: string;
  canOpen: boolean;
  openAt: string;
  isOwner: boolean;
  highlighted: boolean;
  onHover: (id: string | null) => void;
  onOpen: (gift: GiftRecord) => void;
  onDelete?: (gift: GiftRecord) => void;
}

export function GiftCard({
  gift,
  message,
  canOpen,
  openAt,
  isOwner,
  highlighted,
  onHover,
  onOpen,
  onDelete,
}: GiftCardProps) {
  const t = GIFT_TYPE_MAP[gift.gift_type] ?? GIFT_TYPE_MAP.normal;
  const unlocked = message !== undefined;

  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen(gift);
    }
  };

  return (
    <article
      className={`gift-card ${highlighted ? 'is-hover' : ''} ${unlocked ? 'is-open' : ''} ${gift.opened_at ? 'is-opened' : ''}`}
      style={{ ['--gt-color' as string]: t.color }}
      onMouseEnter={() => onHover(gift.id)}
      onMouseLeave={() => onHover(null)}
      onClick={() => onOpen(gift)}
      onKeyDown={onKey}
      role="button"
      tabIndex={0}
      aria-label={`Regalo de ${gift.author_name}: ${t.label}${unlocked ? '. Abierto' : canOpen ? '. Toca para abrir' : '. Secreto'}`}
    >
      <div className="gift-emoji" aria-hidden="true">
        {t.emoji}
      </div>
      <div className="gift-main">
        <div className="gift-top">
          <strong className="gift-author">De: {gift.author_name}</strong>
          <span className="gift-time">{timeAgo(gift.created_at)}</span>
        </div>
        <div className="gift-meta">
          <span className="gift-type-label">{t.label}</span>
          {unlocked ? (
            <span className="badge badge-open">✨ Abierto</span>
          ) : canOpen ? (
            <span className="badge badge-ready">👆 Toca para abrir</span>
          ) : (
            <span className="badge badge-locked">🔒 Se abre el {formatDateLong(openAt)}</span>
          )}
        </div>
        {unlocked ? (
          <p className="gift-message">“{message}”</p>
        ) : (
          <p className="gift-hint">
            {gift.opened_at
              ? 'Ya fue abierto por el dueño 👑 · tu turno el día de la apertura'
              : canOpen
                ? 'Mensaje secreto listo para revelarse'
                : 'Mensaje secreto… 🤫'}
          </p>
        )}
      </div>
      {isOwner && onDelete && (
        <button
          type="button"
          className="icon-btn gift-del"
          title="Borrar regalo"
          aria-label={`Borrar regalo de ${gift.author_name}`}
          onClick={(e) => {
            e.stopPropagation();
            onDelete(gift);
          }}
        >
          🗑️
        </button>
      )}
    </article>
  );
}
