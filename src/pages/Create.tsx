import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Brand } from '../components/Brand';
import { Modal } from '../components/Modal';
import { TreeScene } from '../components/scene/TreeScene';
import { backend, backendMode } from '../lib/backend';
import { friendlyError } from '../lib/errors';
import { getOwnerCode, saveOwnerCode } from '../lib/code';
import {
  BACKGROUNDS,
  BASES,
  DEFAULT_CONFIG,
  LIGHT_COLORS,
  LIGHT_MODES,
  LIGHT_STYLES,
  MUSIC_OPTIONS,
  ORNAMENT_OPTIONS,
  PALETTES,
  PARTICLES,
  PRESETS,
  SHAPES,
  TOPPERS,
  formatDateLong,
  makeRandomConfig,
  nextChristmas,
  resolveConfig,
  toLocalInputValue,
  type PresetDef,
} from '../lib/presets';
import type {
  BgId,
  LightColorId,
  MusicId,
  PaletteId,
  TreeConfig,
  TreeInput,
} from '../lib/types';
import { audio } from '../lib/audio';
import { fireConfetti } from '../lib/confetti';
import { copyText, shareLink } from '../lib/clipboard';
import { toast } from '../lib/bus';

type OpenMode = 'xmas' | 'now' | 'custom';

function Section({
  emoji,
  title,
  children,
  right,
}: {
  emoji: string;
  title: string;
  children: ReactNode;
  right?: ReactNode;
}) {
  return (
    <section className="ed-section">
      <div className="ed-section-head">
        <h3>
          <span className="ed-section-emoji">{emoji}</span> {title}
        </h3>
        {right}
      </div>
      {children}
    </section>
  );
}

function Range({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="range-wrap">
      <input
        type="range"
        className="range"
        min={0}
        max={100}
        step={1}
        value={value}
        disabled={disabled}
        style={{ ['--fill' as string]: `${value}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="Densidad"
      />
      <span className="range-value">{value}%</span>
    </div>
  );
}

export function Create() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editSlug = params.get('editar');
  const presetParam = params.get('preset');
  const initialPreset = !editSlug ? PRESETS.find((p) => p.id === presetParam) : undefined;

  const [title, setTitle] = useState('Mi árbol');
  const [message, setMessage] = useState('');
  const [config, setConfig] = useState<TreeConfig>(() => (initialPreset ? { ...initialPreset.config } : { ...DEFAULT_CONFIG }));
  const [openMode, setOpenMode] = useState<OpenMode>('xmas');
  const [customDate, setCustomDate] = useState(() => toLocalInputValue(nextChristmas()));
  const [loading, setLoading] = useState(!!editSlug);
  const [editing, setEditing] = useState(false);
  const [editCode, setEditCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ slug: string; code: string } | null>(null);
  const [resultOpen, setResultOpen] = useState(false);
  const [previewing, setPreviewing] = useState<MusicId | null>(null);

  const update = (patch: Partial<TreeConfig>) => setConfig((c) => ({ ...c, ...patch }));

  /* -------- cargar árbol existente (modo edición) -------- */
  useEffect(() => {
    if (!editSlug) return;
    const code = getOwnerCode(editSlug);
    if (!code) {
      toast('No tienes el código de dueño de este árbol en este navegador 🙈');
      navigate('/');
      return;
    }
    let alive = true;
    backend
      .getTree(editSlug)
      .then((tree) => {
        if (!alive) return;
        if (!tree) {
          toast('No encontramos ese árbol');
          navigate('/');
          return;
        }
        setTitle(tree.title);
        setMessage(tree.message);
        setConfig(resolveConfig(tree.config));
        setEditCode(code);
        setEditing(true);
        const d = new Date(tree.open_at);
        const xmas = nextChristmas();
        if (d.getTime() <= Date.now() + 30_000) {
          setOpenMode('now');
        } else if (
          d.getFullYear() === xmas.getFullYear() &&
          d.getMonth() === xmas.getMonth() &&
          d.getDate() === xmas.getDate()
        ) {
          setOpenMode('xmas');
        } else {
          setOpenMode('custom');
          setCustomDate(toLocalInputValue(d));
        }
        setLoading(false);
      })
      .catch((e) => {
        if (!alive) return;
        toast(friendlyError(e));
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [editSlug, navigate]);

  /* -------- detener música de prueba al salir -------- */
  useEffect(() => {
    return () => {
      audio.setAmbient(null);
    };
  }, []);

  const paletteKeys = useMemo(() => Object.keys(PALETTES) as PaletteId[], []);
  const lightKeys = useMemo(() => Object.keys(LIGHT_COLORS) as LightColorId[], []);
  const bgKeys = useMemo(() => Object.keys(BACKGROUNDS) as BgId[], []);

  const applyPreset = (p: PresetDef) => {
    setConfig({ ...p.config });
    audio.unlock();
    audio.play('click');
    if (previewing) {
      const next = p.config.music === 'ninguna' ? null : p.config.music;
      audio.setAmbient(next);
      setPreviewing(next);
    }
  };

  const randomize = () => {
    const next = makeRandomConfig();
    setConfig(next);
    audio.unlock();
    audio.play('magic');
    if (previewing) {
      const track = next.music === 'ninguna' ? null : next.music;
      audio.setAmbient(track);
      setPreviewing(track);
    }
    toast('🎲 ¡Sorpresa! A ver qué salió…');
  };

  const togglePreview = () => {
    if (config.music === 'ninguna') return;
    audio.unlock();
    if (previewing === config.music) {
      audio.setAmbient(null);
      setPreviewing(null);
    } else {
      audio.setAmbient(config.music);
      setPreviewing(config.music);
      audio.play('click');
    }
  };

  const resolveOpenAt = (): string => {
    if (openMode === 'now') return new Date().toISOString();
    if (openMode === 'xmas') return nextChristmas().toISOString();
    const d = new Date(customDate);
    return Number.isNaN(d.getTime()) ? nextChristmas().toISOString() : d.toISOString();
  };

  const handleSubmit = async () => {
    if (busy || loading || result) return;
    setBusy(true);
    const cleanTitle = (title.trim() || 'Mi árbol').slice(0, 40);
    const input: TreeInput = {
      title: cleanTitle,
      message: message.trim().slice(0, 200),
      config,
      open_at: resolveOpenAt(),
    };
    try {
      if (editing && editSlug && editCode) {
        await backend.updateTree(editSlug, editCode, input);
        audio.unlock();
        audio.play('success');
        toast('✅ Cambios guardados');
        navigate(`/t/${editSlug}`);
      } else {
        const res = await backend.createTree(input);
        saveOwnerCode(res.slug, res.code);
        audio.unlock();
        audio.play('success');
        setResult(res);
        setResultOpen(true);
        fireConfetti({ count: 170, power: 17 });
        window.setTimeout(() => fireConfetti({ count: 110, power: 15, angle: 38, spread: 80, x: window.innerWidth * 0.12 }), 260);
        window.setTimeout(() => fireConfetti({ count: 110, power: 15, angle: -38, spread: 80, x: window.innerWidth * 0.88 }), 380);
      }
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="editor-page">
        <header className="topbar">
          <Brand />
        </header>
        <div className="center-state">
          <div className="loader">🎄</div>
          <p>Cargando tu arbolito…</p>
        </div>
      </div>
    );
  }

  const link = result ? shareLink(result.slug) : '';
  const waText = result
    ? `🎄 ¡Mira mi arbolito "${title.trim() || 'Mi árbol'}" y déjame un regalo! 👉 ${link}`
    : '';

  return (
    <div className="editor-page">
      <header className="topbar">
        <Brand />
        <div className="topbar-right">
          {backendMode === 'local' && (
            <span className="pill pill-warn" title="Los datos solo viven en este navegador. Configura Supabase para compartir.">
              🟡 Modo demo local
            </span>
          )}
          {editing && <span className="pill pill-edit">✏️ Editando tu árbol</span>}
          <Link to={editing && editSlug ? `/t/${editSlug}` : '/'} className="btn btn-ghost btn-sm">
            ← Volver
          </Link>
        </div>
      </header>

      <div className="editor-grid">
        <section className="editor-stage-wrap">
          <div className="editor-stage">
            <TreeScene
              config={config}
              interactive
              seed="editor"
              className="editor-canvas"
              onTreeClick={() => {
                audio.unlock();
                audio.play('pop');
              }}
            />
            <div className="stage-badge glass-pill">👆 Arrástralo para girarlo</div>
          </div>
          <div className="editor-tip glass">
            💡 <b>Tip:</b> empieza con un preset o “Sorpréndeme” y luego cambia solo lo que quieras. Cada cambio se ve al instante aquí al lado.
          </div>
        </section>

        <section className="editor-panel glass">
          <Section emoji="📝" title="Lo básico">
            <div className="field">
              <label className="field-label" htmlFor="tree-title">
                Nombre de tu árbol
              </label>
              <input
                id="tree-title"
                className="input"
                maxLength={32}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. El árbol de Mine"
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="tree-msg">
                Mensaje para tus amigos <span className="muted">(opcional)</span>
              </label>
              <input
                id="tree-msg"
                className="input"
                maxLength={140}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ej. ¡Dejen sus regalitos! 🎁"
              />
            </div>
            <div className="field">
              <span className="field-label">¿Cuándo se abren los regalos?</span>
              <div className="seg seg-3">
                {(
                  [
                    { id: 'xmas', label: '🎄 25 de diciembre' },
                    { id: 'now', label: '🔓 Abrir ya' },
                    { id: 'custom', label: '📅 Otra fecha' },
                  ] as { id: OpenMode; label: string }[]
                ).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    className={`seg-btn ${openMode === o.id ? 'is-active' : ''}`}
                    onClick={() => setOpenMode(o.id)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
              {openMode === 'custom' && (
                <input
                  type="datetime-local"
                  className="input"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                />
              )}
              <p className="hint">
                {openMode === 'xmas'
                  ? `Se abrirán el ${formatDateLong(nextChristmas().toISOString())}. `
                  : openMode === 'now'
                    ? 'Cualquiera podrá abrir los regalos desde ya. '
                    : 'Elige el día y la hora exactos. '}
                Tú, con tu código de dueño, siempre puedes abrirlos antes. 😉
              </p>
            </div>
          </Section>

          <Section emoji="⚡" title="Presets" right={<button type="button" className="btn btn-random btn-sm" onClick={randomize}>🎲 Sorpréndeme</button>}>
            <div className="chips">
              {PRESETS.map((p) => (
                <button key={p.id} type="button" className="chip" onClick={() => applyPreset(p)}>
                  {p.emoji} {p.label}
                </button>
              ))}
            </div>
          </Section>

          <Section emoji="🌲" title="Forma del árbol">
            <div className="opt-grid opt-grid-3">
              {SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`opt-card ${config.shape === s.id ? 'is-active' : ''}`}
                  onClick={() => update({ shape: s.id })}
                  title={s.hint}
                >
                  <span className="opt-emoji">{s.emoji}</span>
                  <span className="opt-label">{s.label}</span>
                  <span className="opt-hint">{s.hint}</span>
                </button>
              ))}
            </div>
          </Section>

          <Section emoji="🎨" title="Paleta de colores">
            <div className="palette-grid">
              {paletteKeys.map((id) => {
                const p = PALETTES[id];
                return (
                  <button
                    key={id}
                    type="button"
                    className={`palette-btn ${config.palette === id ? 'is-active' : ''}`}
                    onClick={() => update({ palette: id })}
                    aria-pressed={config.palette === id}
                    title={p.label}
                  >
                    <span
                      className="palette-dot"
                      style={{
                        background: `linear-gradient(135deg, ${p.foliage[0]} 0 34%, ${p.foliage[1] ?? p.foliage[0]} 34% 67%, ${p.glow} 67% 100%)`,
                      }}
                    />
                    <span className="palette-name">{p.label}</span>
                  </button>
                );
              })}
            </div>
          </Section>

          <Section emoji="👑" title="Copete (lo de arriba)">
            <div className="chips">
              {TOPPERS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`chip ${config.topper === t.id ? 'is-active' : ''}`}
                  onClick={() => update({ topper: t.id })}
                >
                  <span className="chip-emoji">{t.emoji}</span> {t.label}
                </button>
              ))}
            </div>
          </Section>

          <Section emoji="🔮" title="Adornos">
            <div className="seg seg-wrap">
              {ORNAMENT_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={`seg-btn ${config.ornaments === o.id ? 'is-active' : ''}`}
                  onClick={() => update({ ornaments: o.id })}
                >
                  {o.emoji} {o.label}
                </button>
              ))}
            </div>
            <div className="field field-range">
              <span className="field-label">¿Cuántos adornos?</span>
              <Range
                value={config.ornamentDensity}
                onChange={(v) => update({ ornamentDensity: v })}
                disabled={config.ornaments === 'ninguno'}
              />
            </div>
          </Section>

          <Section emoji="💡" title="Luces">
            <div className="seg seg-3">
              {LIGHT_STYLES.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className={`seg-btn ${config.lightStyle === l.id ? 'is-active' : ''}`}
                  onClick={() => update({ lightStyle: l.id })}
                >
                  {l.emoji} {l.label}
                </button>
              ))}
            </div>
            {config.lightStyle !== 'ninguna' && (
              <>
                <div className="field">
                  <span className="field-label">Animación de las luces</span>
                  <div className="seg seg-4 seg-wrap">
                    {LIGHT_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={`seg-btn ${config.lightMode === m.id ? 'is-active' : ''}`}
                        onClick={() => update({ lightMode: m.id })}
                        title={m.hint}
                      >
                        {m.emoji} {m.label}
                      </button>
                    ))}
                  </div>
                  <p className="hint">{LIGHT_MODES.find((m) => m.id === config.lightMode)?.hint}</p>
                </div>
                <div className="field">
                  <span className="field-label">Color de las luces</span>
                  <div className="chips">
                    {lightKeys.map((k) => {
                      const lc = LIGHT_COLORS[k];
                      return (
                        <button
                          key={k}
                          type="button"
                          className={`chip chip-light ${config.lightColor === k ? 'is-active' : ''}`}
                          onClick={() => update({ lightColor: k })}
                        >
                          <span className="light-dots" aria-hidden="true">
                            {lc.colors.slice(0, 3).map((c) => (
                              <span key={c} style={{ background: c }} />
                            ))}
                          </span>
                          {lc.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </Section>

          <Section emoji="🌿" title="Base del árbol">
            <div className="chips">
              {BASES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={`chip ${config.base === b.id ? 'is-active' : ''}`}
                  onClick={() => update({ base: b.id })}
                  title={b.hint}
                >
                  {b.emoji} {b.label}
                </button>
              ))}
            </div>
            <p className="hint">
              {BASES.find((b) => b.id === config.base)?.hint}. Es el tapete circular donde se apoya tu
              árbol y quedan los regalos.
            </p>
          </Section>

          <Section emoji="🌌" title="Ambiente y fondo">
            <div className="bg-grid">
              {bgKeys.map((id) => {
                const b = BACKGROUNDS[id];
                return (
                  <button
                    key={id}
                    type="button"
                    className={`bg-btn ${config.background === id ? 'is-active' : ''}`}
                    style={{ background: b.css }}
                    onClick={() => update({ background: id })}
                    aria-pressed={config.background === id}
                    title={b.label}
                  >
                    <span className="bg-emoji">{b.emoji}</span>
                    <span className="bg-name">{b.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="field field-range">
              <span className="field-label">❄️ Nieve</span>
              <Range value={config.snow} onChange={(v) => update({ snow: v })} />
            </div>

            <div className="field">
              <span className="field-label">Partículas extra</span>
              <div className="chips">
                {PARTICLES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`chip ${config.particles === p.id ? 'is-active' : ''}`}
                    onClick={() => update({ particles: p.id })}
                  >
                    {p.emoji} {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field field-range">
              <span className="field-label">✨ Densidad de partículas</span>
              <Range
                value={config.particleDensity}
                onChange={(v) => update({ particleDensity: v })}
                disabled={config.particles === 'ninguna'}
              />
              <p className="hint">Bájala para que las partículas no tapen tu arbolito.</p>
            </div>
          </Section>

          <Section emoji="🎵" title="Música">
            <div className="music-list">
              {MUSIC_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`music-btn ${config.music === m.id ? 'is-active' : ''}`}
                  onClick={() => {
                    if (previewing) {
                      const track = m.id === 'ninguna' ? null : m.id;
                      audio.setAmbient(track);
                      setPreviewing(track);
                    }
                    update({ music: m.id });
                  }}
                >
                  <span className="music-emoji">{m.emoji}</span> {m.label}
                </button>
              ))}
            </div>
            <div className="music-actions">
              {config.music !== 'ninguna' && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={togglePreview}>
                  {previewing === config.music ? '⏹ Detener prueba' : '▶️ Probar música'}
                </button>
              )}
              <span className="hint">Sonidos generados en vivo (sin derechos de autor). En el árbol, cada quien decide si prende la música.</span>
            </div>
          </Section>

          <Section emoji="🔄" title="Extra">
            <label className="switch-row">
              <span>
                <b>Girar solito</b>
                <span className="hint">El árbol gira despacito cuando nadie lo está moviendo.</span>
              </span>
              <span className="switch">
                <input
                  type="checkbox"
                  checked={config.autoRotate}
                  onChange={(e) => update({ autoRotate: e.target.checked })}
                />
                <span className="switch-track" />
              </span>
            </label>
          </Section>

          <div className="editor-cta glass-strong">
            {result ? (
              <>
                <div className="cta-done">✅ ¡Creado! Tu árbol ya está listo para recibir regalos.</div>
                <div className="cta-row">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setResultOpen(true)}
                  >
                    🔗 Ver link y código
                  </button>
                  <button type="button" className="btn btn-primary" onClick={() => navigate(`/t/${result.slug}`)}>
                    Ir a mi árbol →
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-big btn-block"
                  onClick={handleSubmit}
                  disabled={busy}
                >
                  {busy ? 'Un momento…' : editing ? '💾 Guardar cambios' : '✨ Crear mi árbol'}
                </button>
                <p className="cta-note">
                  {editing
                    ? 'Los cambios se ven al instante para todos.'
                    : 'Gratis y sin registro · te damos tu link y tu código secreto'}
                </p>
              </>
            )}
          </div>
        </section>
      </div>

      <Modal open={!!result && resultOpen} onClose={() => setResultOpen(false)} className="result-modal">
        {result && (
          <div className="result">
            <div className="result-emoji">🎉</div>
            <h3>¡Tu árbol está listo!</h3>
            <p className="panel-sub">
              Comparte tu link con tus amigos para que le dejen regalos. Guarda tu código de dueño: con él
              puedes editar el diseño, abrir regalos antes y moderar.
            </p>

            <div className="result-block">
              <span className="field-label">🔗 Link para compartir</span>
              <div className="copy-row">
                <input className="input" readOnly value={link} onFocus={(e) => e.target.select()} />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={async () => {
                    const ok = await copyText(link);
                    toast(ok ? '📋 Link copiado' : 'No se pudo copiar, cópialo a mano 🙈');
                  }}
                >
                  Copiar
                </button>
              </div>
            </div>

            <div className="result-block">
              <span className="field-label">🔑 Tu código de dueño (¡no lo compartas!)</span>
              <div className="copy-row">
                <div className="code-display">{result.code}</div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={async () => {
                    const ok = await copyText(result.code);
                    toast(ok ? '🔑 Código copiado' : 'No se pudo copiar, apúntalo a mano 🙈');
                  }}
                >
                  Copiar
                </button>
              </div>
              <p className="hint">También lo guardamos en este navegador. Si cambias de dispositivo, entra con “Abrir con mi código”.</p>
            </div>

            <div className="result-actions">
              <a
                className="btn btn-whatsapp"
                href={`https://wa.me/?text=${encodeURIComponent(waText)}`}
                target="_blank"
                rel="noreferrer"
              >
                💬 Compartir por WhatsApp
              </a>
              <button
                type="button"
                className="btn btn-primary btn-big"
                onClick={() => navigate(`/t/${result.slug}`)}
              >
                Ir a mi árbol →
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setResultOpen(false)}>
                Seguir aquí un momento
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
