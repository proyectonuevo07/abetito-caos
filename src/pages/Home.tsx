import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Brand } from '../components/Brand';
import { Modal } from '../components/Modal';
import { TreeScene } from '../components/scene/TreeScene';
import { BRAND, BRAND_TAGLINE } from '../lib/brand';
import { backend, backendMode } from '../lib/backend';
import { friendlyError } from '../lib/errors';
import { getMyTrees, normalizeCode, saveOwnerCode } from '../lib/code';
import { PRESETS } from '../lib/presets';
import type { GiftRecord, TreeRecord } from '../lib/types';
import { fireConfetti } from '../lib/confetti';
import { audio } from '../lib/audio';

const DEMO_GIFTS: GiftRecord[] = [
  { id: 'demo-ana', tree_id: 'demo', author_name: 'Ana', gift_type: 'normal', wrap_color: 'rosa', ribbon_color: 'blanco', song: null, created_at: '2026-12-20T10:00:00.000Z', opened_at: null },
  { id: 'demo-beto', tree_id: 'demo', author_name: 'Beto', gift_type: 'bomba', wrap_color: 'rojo', ribbon_color: 'negro', song: null, created_at: '2026-12-20T10:05:00.000Z', opened_at: null },
  { id: 'demo-sofi', tree_id: 'demo', author_name: 'Sofi', gift_type: 'dorado', wrap_color: 'dorado', ribbon_color: 'blanco', song: null, created_at: '2026-12-20T10:10:00.000Z', opened_at: null },
  { id: 'demo-luis', tree_id: 'demo', author_name: 'Luis', gift_type: 'musica', wrap_color: 'morado', ribbon_color: 'dorado', song: 'navidad', created_at: '2026-12-20T10:15:00.000Z', opened_at: null },
  { id: 'demo-karla', tree_id: 'demo', author_name: 'Karla', gift_type: 'carta', wrap_color: 'blanco', ribbon_color: 'rojo', song: null, created_at: '2026-12-20T10:20:00.000Z', opened_at: null },
  { id: 'demo-tu', tree_id: 'demo', author_name: 'Tú 👀', gift_type: 'carbon', wrap_color: 'negro', ribbon_color: 'plata', song: null, created_at: '2026-12-20T10:25:00.000Z', opened_at: null },
  { id: 'demo-luna', tree_id: 'demo', author_name: 'Luna', gift_type: 'normal', wrap_color: 'cian', ribbon_color: 'rosa', song: null, created_at: '2026-12-20T10:30:00.000Z', opened_at: null },
  { id: 'demo-max', tree_id: 'demo', author_name: 'Max', gift_type: 'normal', wrap_color: 'naranja', ribbon_color: 'negro', song: null, created_at: '2026-12-20T10:35:00.000Z', opened_at: null },
];

export function Home() {
  const navigate = useNavigate();
  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState('');
  const [codeBusy, setCodeBusy] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [demoIdx, setDemoIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [myTrees, setMyTrees] = useState<TreeRecord[]>([]);
  const interacted = useRef(false);
  const demo = PRESETS[demoIdx % PRESETS.length];

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      if (!interacted.current) setDemoIdx((i) => (i + 1) % PRESETS.length);
    }, 8000);
    return () => window.clearInterval(id);
  }, [paused]);

  useEffect(() => {
    const slugs = getMyTrees();
    if (slugs.length === 0) return;
    let alive = true;
    Promise.all(slugs.slice(0, 6).map((s) => backend.getTree(s).catch(() => null))).then((list) => {
      if (alive) setMyTrees(list.filter((t): t is TreeRecord => !!t));
    });
    return () => {
      alive = false;
    };
  }, []);

  const openByCode = async (e: FormEvent) => {
    e.preventDefault();
    const clean = normalizeCode(code);
    if (clean.replace('-', '').length < 8) {
      setCodeError('El código tiene 8 caracteres, ej. ABCD-2345');
      return;
    }
    setCodeBusy(true);
    setCodeError(null);
    try {
      const t = await backend.getTreeByCode(clean);
      if (!t) {
        setCodeError('No encontramos ningún árbol con ese código 🤔');
        return;
      }
      saveOwnerCode(t.slug, clean);
      setCodeOpen(false);
      setCode('');
      navigate(`/t/${t.slug}`);
    } catch (err) {
      setCodeError(friendlyError(err));
    } finally {
      setCodeBusy(false);
    }
  };

  const openCode = () => {
    setCodeError(null);
    setCodeOpen(true);
  };

  return (
    <div className="home">
      <div className="home-bg" aria-hidden="true">
        <span className="blob blob-1" />
        <span className="blob blob-2" />
        <span className="blob blob-3" />
      </div>

      <header className="topbar home-topbar">
        <Brand />
        <nav className="home-nav">
          <button className="btn btn-ghost btn-sm" onClick={openCode}>
            Ya tienes un árbol
          </button>
        </nav>
      </header>

      <main className="home-main">
        <section className="hero">
          <div className="hero-copy">
            <h1 className="hero-title">
              Crea tu árbol <em>y deja que te lo llenen</em> de regalos.
            </h1>
            <p className="hero-sub">
              Elige cómo se ve, compártelo con un link y tus amigos le dejarán regalitos con mensajes
              secretos. {backendMode === 'local' && (
                <span className="pill pill-warn" title="Configura Supabase para compartir tu árbol con un link real.">
                  🟡 Modo demo local
                </span>
              )}
            </p>
          </div>

          <div className="hero-stage-wrap">
            <div
              className="hero-stage hero-disc"
              onPointerDown={() => {
                interacted.current = true;
              }}
            >
              <TreeScene
                config={demo.config}
                gifts={DEMO_GIFTS}
                interactive
                seed={`home-${demo.id}`}
                className="hero-canvas"
                onTreeClick={() => {
                  audio.unlock();
                  audio.play('pop');
                  fireConfetti({ count: 70, power: 14, emojis: ['🎉', '🎄', '✨', '🎁', '😂'] });
                }}
              />
              <div className="hero-stage-top">
                <span className="glass-pill">{demo.emoji} {demo.label}</span>
              </div>
              <div className="hero-stage-bottom">
                <span className="glass-pill">Arrástralo para girarlo ✨</span>
              </div>
            </div>
          </div>

          <div className="hero-cta">
            <Link to="/crear" className="btn btn-primary btn-big">
              Crear mi árbol
            </Link>
            <button className="btn btn-secondary btn-big" onClick={openCode}>
              ¿Ya tienes un árbol? Entra con tu código
            </button>
          </div>

          <div className="preset-section">
            <div className="preset-head">o empieza con un estilo</div>
            <div className="preset-row">
              {PRESETS.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-card ${i === demoIdx ? 'is-active' : ''}`}
                  onMouseEnter={() => {
                    interacted.current = true;
                    setPaused(true);
                    setDemoIdx(i);
                  }}
                  onMouseLeave={() => setPaused(false)}
                  onClick={() => {
                    audio.unlock();
                    audio.play('click');
                    navigate(`/crear?preset=${p.id}`);
                  }}
                >
                  <span className="preset-emoji">{p.emoji}</span>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {myTrees.length > 0 && (
            <div className="my-trees-section">
              <span className="muted">Tus árboles en este navegador:</span>
              <div className="my-trees">
                {myTrees.map((t) => (
                  <Link key={t.slug} to={`/t/${t.slug}`} className="chip">
                    🎄 {t.title}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        <div>
          <b>{BRAND}</b> · {BRAND_TAGLINE}
        </div>
        <div className="muted">
          {backendMode === 'local'
            ? 'Modo demo local: los datos viven en este navegador'
            : 'Regalos en tiempo real · gratis y sin registro'}
        </div>
      </footer>

      <Modal open={codeOpen} onClose={() => setCodeOpen(false)} className="code-modal">
        <div className="modal-head">
          <h3>🔑 Abrir con mi código</h3>
          <button className="icon-btn" onClick={() => setCodeOpen(false)} aria-label="Cerrar">✕</button>
        </div>
        <p className="panel-sub">
          Escribe el código de dueño que te dimos al crear tu árbol. Con él puedes editarlo y abrir sus regalos.
        </p>
        <form className="code-form code-form-col" onSubmit={openByCode}>
          <input
            className="input code-input"
            placeholder="ABCD-2345"
            value={code}
            maxLength={9}
            autoFocus
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => setCode(normalizeCode(e.target.value))}
            aria-label="Código de dueño"
          />
          <button className="btn btn-primary btn-big" type="submit" disabled={codeBusy}>
            {codeBusy ? 'Buscando…' : 'Entrar a mi árbol'}
          </button>
          {codeError && <div className="form-error">{codeError}</div>}
        </form>
      </Modal>
    </div>
  );
}
