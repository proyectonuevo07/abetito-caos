import { Link } from 'react-router-dom';
import { BRAND } from '../lib/brand';

export function Brand({ small = false }: { small?: boolean }) {
  return (
    <Link to="/" className={`brand ${small ? 'brand-sm' : ''}`} aria-label={`${BRAND} — inicio`}>
      <span className="brand-tree" aria-hidden="true">
        🎄
      </span>
      <span className="brand-name">{BRAND}</span>
    </Link>
  );
}
