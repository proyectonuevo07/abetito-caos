import { useEffect, useState, type FormEvent } from 'react';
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

const EXTRAS = [
  { emoji: '🎲', title: 'Modo caos', desc: 'Cada pocos segundos pasa algo raro: terremoto, fiebre disco, árbol gigante, invasión alien, lluvia de emojis…' },
  { emoji: '💣', title: 'Regalo bomba', desc: 'Al abrirlo: ¡BOOM! Confeti, temblor de pantalla y susto garantizado.' },
  { emoji: '🪨', title: 'Carbón', desc: 'Para dejar clarito que se portó mal… pero con mensajito secreto.' },
  { emoji: '🎵', title: 'Regalos musicales', desc: 'Navideña, lo-fi o caos chiptune: al abrirlo suena una cancioncita.' },
  { emoji: '💌', title: 'Cartas y dorados', desc: 'Sobres con sello y cajas legendarias que brillan solitas.' },
  { emoji: '🔴', title: 'Tiempo real', desc: 'Pones tu regalo y aparece al instante debajo del árbol para todos.' },
  { emoji: '👀', title: 'Nombres a la vista', desc: 'Todos ven quién dejó cada regalo. Los mensajes siguen siendo secretos hasta abrirlos.' },
  { emoji: '🎨', title: 'Más personalización', desc: '6 formas, 12 paletas, 12 copetes, 8 fondos, luces, nieve, partículas y música.' },
  { emoji: '📸', title: 'Postal PNG', desc: 'Descarga una postal de tu árbol para presumirlo en tus historias.' },
  { emoji: '👽', title: 'Huevos de pascua', desc: '7 clics en el árbol o el código Konami… y descubres qué pasa.' },
];

const STEPS = [
  { n: '1', emoji: '🎨', title: 'Elige y personaliza', desc: 'Forma, paleta, copete, adornos, luces, fondo, nieve, música… o pulsa “Sorpréndeme” y que pase lo que tenga que pasar.' },
  { n: '2', emoji: '🔗', title: 'Comparte tu link', desc: 'Te damos un link público y un código secreto de dueño. Mándalo por WhatsApp o ponlo en tus historias.' },
  { n: '3', emoji: '🎁', title: 'Todos dejan regalos', desc: 'Tus amigos entran, dejan su regalo con mensaje y lo ven aparecer en vivo. Se abren el 25 de diciembre… o cuando tú digas.' },
];

export function Home() {
  const navigate = useNavigate();
  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState('');
  const [codeBusy, setCodeBusy] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [demoIdx, setDemoIdx] = useState(0);
  const [myTrees, setMyTrees] = useState<TreeRecord[]>([]);
  const demo = PRESETS[demoIdx % PRESETS.length];

  useEffect(() => {
    const id = window.setInterval(() => setDemoIdx((i) => (i + 1) % PRESETS.length), 7500);
    return () => window.clearInterval(id);
  }, []);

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
          <a href="#como" className="nav-link">Cómo funciona</a>
          <a href="#extras" className="nav-link">Extras random</a>
          <button className="btn btn-ghost btn-sm" onClick={() => { setCodeError(null); setCodeOpen(true); }}>
            🔑 Abrir con código
          </button>
        </nav>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="hero-badges">
              <span className="pill pill-live"><span className="live-dot" /> Navidad 3D en tiempo real</span>
              {backendMode === 'local' && (
                <span className="pill pill-warn" title="Configura Supabase para compartir tu árbol con un link real.">
                  🟡 Modo demo local
                </span>
              )}
            </div>
            <h1 className="hero-title">
              Tu arbolito 3D,<br />
              lleno de regalos <span className="grad-text">y caos.</span>
            </h1>
            <p className="hero-sub">
              {BRAND_TAGLINE}. Ármalo a tu estilo, compártelo con un link y deja que tus amigos le
              llenen de regalos, bombas, cartas, carbón y mensajes secretos… <b>en vivo</b>.
            </p>
            <div className="hero-cta">
              <Link to="/crear" className="btn btn-primary btn-big">
                🎄 Crear mi árbol
              </Link>
              <button className="btn btn-secondary btn-big" onClick={() => { setCodeError(null); setCodeOpen(true); }}>
                🔑 Abrir con mi código
              </button>
            </div>
            <p className="hero-note">
              Gratis y sin registro · Se comparte con un link · Los regalos se abren el 25 de diciembre (o cuando tú digas)
            </p>
          </div>

          <div className="hero-stage-wrap">
            <div className="hero-stage">
              <TreeScene
                key={demo.id}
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
                <span className="glass-pill">🎁 8 regalos de ejemplo</span>
                <span className="glass-pill">{demo.emoji} {demo.label}</span>
              </div>
              <div className="hero-stage-bottom">
                <span className="glass-pill">👆 Arrástralo para girarlo · toca el árbol</span>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="como">
          <h2 className="section-title">¿Cómo funciona? <span className="muted">(súper fácil)</span></h2>
          <div className="steps-grid">
            {STEPS.map((s) => (
              <article key={s.n} className="step-card glass">
                <div className="step-num">{s.n}</div>
                <div className="step-emoji">{s.emoji}</div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="extras">
          <h2 className="section-title">Cosas random que lo hacen único 🤪</h2>
          <p className="section-sub">Todo esto viene incluido. Sí, hasta lo del carbón.</p>
          <div className="extras-grid">
            {EXTRAS.map((x) => (
              <article key={x.title} className="extra-card glass">
                <div className="extra-emoji">{x.emoji}</div>
                <h3>{x.title}</h3>
                <p>{x.desc}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="band glass">
            <div className="band-copy">
              <h2>¿Ya tienes tu árbol? 🔑</h2>
              <p>Entra con tu código de dueño para editar el diseño, abrir regalos antes que nadie o borrar regalos.</p>
              {myTrees.length > 0 && (
                <div className="my-trees">
                  <span className="muted">En este navegador:</span>
                  {myTrees.map((t) => (
                    <Link key={t.slug} to={`/t/${t.slug}`} className="chip">
                      🎄 {t.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <form className="code-form" onSubmit={openByCode}>
              <input
                className="input code-input"
                placeholder="ABCD-2345"
                value={code}
                maxLength={9}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setCode(normalizeCode(e.target.value))}
                aria-label="Código de dueño"
              />
              <button className="btn btn-primary" type="submit" disabled={codeBusy}>
                {codeBusy ? 'Buscando…' : 'Entrar'}
              </button>
              {codeError && <div className="form-error">{codeError}</div>}
            </form>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div>
          <b>{BRAND}</b> · {BRAND_TAGLINE}
        </div>
        <div className="muted">
          Hecho con Three.js + Supabase · {backendMode === 'local' ? 'modo demo local (los datos viven en este navegador)' : 'conectado a Supabase'}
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
