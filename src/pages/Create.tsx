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
  ORNAMENT_FINISHES,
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

  const [title, setTitle] = useState('Mi Ã¡rbol');
  const [message, setMessage] = useState('');
  const [config, setConfig] = useState<TreeConfig>(() => (initialPreset ? { ...initialPreset.config } : { ...DEFAULT_CONFIG }));
  const [loading, setLoading] = useState(!!editSlug);
  const [editing, setEditing] = useState(false);
  const [editCode, setEditCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ slug: string; code: string } | null>(null);
  const [resultOpen, setResultOpen] = useState(false);
  const [previewing, setPreviewing] = useState<MusicId | null>(null);

  const update = (patch: Partial<TreeConfig>) => setConfig((c) => ({ ...c, ...patch }));

  /* -------- cargar Ã¡rbol existente (modo ediciÃ³n) -------- */
  useEffect(() => {
    if (!editSlug) return;
    const code = getOwnerCode(editSlug);
    if (!code) {
      toast('No tienes el cÃ³digo de dueÃ±o de este Ã¡rbol en este navegador ðŸ™ˆ');
      navigate('/');
      return;
    }
    let alive = true;
    backend
      .getTree(editSlug)
      .then((tree) => {
        if (!alive) return;
        if (!tree) {
          toast('No encontramos ese Ã¡rbol');
          navigate('/');
          return;
        }
        setTitle(tree.title);
        setMessage(tree.message);
        setConfig(resolveConfig(tree.config));
        setEditCode(code);
        setEditing(true);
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

  /* -------- detener mÃºsica de prueba al salir -------- */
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
    toast('ðŸŽ² Â¡Sorpresa! A ver quÃ© saliÃ³â€¦');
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

  const handleSubmit = async () => {
    if (busy || loading || result) return;
    setBusy(true);
    const cleanTitle = (title.trim() || 'Mi Ã¡rbol').slice(0, 40);
    const input: TreeInput = {
      title: cleanTitle,
      message: message.trim().slice(0, 200),
      config,
      open_at: nextChristmas().toISOString(),
    };
    try {
      if (editing && editSlug && editCode) {
        await backend.updateTree(editSlug, editCode, input);
        audio.unlock();
        audio.play('success');
        toast('âœ… Cambios guardados');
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
          <div className="loader">ðŸŽ„</div>
          <p>Cargando tu arbolitoâ€¦</p>
        </div>
      </div>
    );
  }

  const link = result ? shareLink(result.slug) : '';
  const waText = result
    ? `ðŸŽ„ Â¡Mira mi arbolito "${title.trim() || 'Mi Ã¡rbol'}" y dÃ©jame un regalo! ðŸ‘‰ ${link}`
    : '';

  return (
    <div className="editor-page">
      <header className="topbar">
        <Brand />
        <div className="topbar-right">
          {backendMode === 'local' && (
            <span className="pill pill-warn" title="Los datos solo viven en este navegador. Configura Supabase para compartir.">
              ðŸŸ¡ Modo demo local
            </span>
          )}
          {editing && <span className="pill pill-edit">âœï¸ Editando tu Ã¡rbol</span>}
          <Link to={editing && editSlug ? `/t/${editSlug}` : '/'} className="btn btn-ghost btn-sm">
            â† Volver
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
            <div className="stage-badge glass-pill">ðŸ‘† ArrÃ¡stralo para girarlo</div>
          </div>
          <div className="editor-tip glass">
            ðŸ’¡ <b>Tip:</b> empieza con un preset o â€œSorprÃ©ndemeâ€ y luego cambia solo lo que quieras. Cada cambio se ve al instante aquÃ­ al lado.
          </div>
        </section>

        <section className="editor-panel glass">
          <Section emoji="ðŸ“" title="Lo bÃ¡sico">
            <div className="field">
              <label className="field-label" htmlFor="tree-title">
                Nombre de tu Ã¡rbol
              </label>
              <input
                id="tree-title"
                className="input"
                maxLength={32}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. El Ã¡rbol de Mine"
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
                placeholder="Ej. Â¡Dejen sus regalitos! ðŸŽ"
              />
            </div>
            <p className="hint">Los regalos se abren el {formatDateLong(nextChristmas().toISOString())}. ðŸŽ„</p>
          </Section>

          <Section emoji="âš¡" title="Presets" right={<button type="button" className="btn btn-random btn-sm" onClick={randomize}>ðŸŽ² SorprÃ©ndeme</button>}>
            <div className="chips">
              {PRESETS.map((p) => (
                <button key={p.id} type="button" className="chip" onClick={() => applyPreset(p)}>
                  {p.emoji} {p.label}
                </button>
              ))}
            </div>
          </Section>

          <Section emoji="ðŸŒ²" title="Forma del Ã¡rbol">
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

          <Section emoji="ðŸŽ¨" title="Paleta de colores">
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

          <Section emoji="ðŸ‘‘" title="Copete (lo de arriba)">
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

          <Section emoji="ðŸ”®" title="Adornos">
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
              <span className="field-label">Â¿CuÃ¡ntos adornos?</span>
              <Range
                value={config.ornamentDensity}
                onChange={(v) => update({ ornamentDensity: v })}
                disabled={config.ornaments === 'ninguno'}
              />
            </div>
            <div className="field">
              <span className="field-label">Acabado (Ã¡rbol, adornos y regalos)</span>
              <div className="chips">
                {ORNAMENT_FINISHES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`chip ${config.ornamentFinish === f.id ? 'is-active' : ''}`}
                    onClick={() => update({ ornamentFinish: f.id })}
                    title={f.hint}
                  >
                    {f.emoji} {f.label}
                  </button>
                ))}
              </div>
              <p className="hint">{ORNAMENT_FINISHES.find((f) => f.id === config.ornamentFinish)?.hint}. Aplica al Ã¡rbol y tambiÃ©n a los regalos.</p>
            </div>
          </Section>

          <Section emoji="ðŸ’¡" title="Luces">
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
                  <span className="field-label">AnimaciÃ³n de las luces</span>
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

          <Section emoji="ðŸŒ¿" title="Base del Ã¡rbol">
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
              Ã¡rbol y quedan los regalos.
            </p>
          </Section>

          <Section emoji="ðŸŒŒ" title="Ambiente y fondo">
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
              <span className="field-label">â„ï¸ Nieve</span>
              <Range value={config.snow} onChange={(v) => update({ snow: v })} />
            </div>

            <div className="field">
              <span className="field-label">PartÃ­culas extra</span>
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
              <span className="field-label">âœ¨ Densidad de partÃ­culas</span>
              <Range
                value={config.particleDensity}
                onChange={(v) => update({ particleDensity: v })}
                disabled={config.particles === 'ninguna'}
              />
              <p className="hint">BÃ¡jala para que las partÃ­culas no tapen tu arbolito.</p>
            </div>
          </Section>

          <Section emoji="ðŸŽµ" title="MÃºsica">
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
                  {previewing === config.music ? 'â¹ Detener prueba' : 'â–¶ï¸ Probar mÃºsica'}
                </button>
              )}
              <span className="hint">Sonidos generados en vivo (sin derechos de autor). En el Ã¡rbol, cada quien decide si prende la mÃºsica.</span>
            </div>
          </Section>

          <Section emoji="ðŸ”„" title="Extra">
            <label className="switch-row">
              <span>
                <b>Girar solito</b>
                <span className="hint">El Ã¡rbol gira despacito cuando nadie lo estÃ¡ moviendo.</span>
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
                <div className="cta-done">âœ… Â¡Creado! Tu Ã¡rbol ya estÃ¡ listo para recibir regalos.</div>
                <div className="cta-row">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setResultOpen(true)}
                  >
                    ðŸ”— Ver link y cÃ³digo
                  </button>
                  <button type="button" className="btn btn-primary" onClick={() => navigate(`/t/${result.slug}`)}>
                    Ir a mi Ã¡rbol â†’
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
                  {busy ? 'Un momentoâ€¦' : editing ? 'ðŸ’¾ Guardar cambios' : 'âœ¨ Crear mi Ã¡rbol'}
                </button>
                <p className="cta-note">
                  {editing
                    ? 'Los cambios se ven al instante para todos.'
                    : 'Gratis y sin registro Â· te damos tu link y tu cÃ³digo secreto'}
                </p>
              </>
            )}
          </div>
        </section>
      </div>

      <Modal open={!!result && resultOpen} onClose={() => setResultOpen(false)} className="result-modal">
        {result && (
          <div className="result">
            <div className="result-emoji">ðŸŽ‰</div>
            <h3>Â¡Tu Ã¡rbol estÃ¡ listo!</h3>
            <p className="panel-sub">
              Comparte tu link con tus amigos para que le dejen regalos. Guarda tu cÃ³digo de dueÃ±o: con Ã©l
              puedes editar el diseÃ±o, abrir regalos antes y moderar.
            </p>

            <div className="result-block">
              <span className="field-label">ðŸ”— Link para compartir</span>
              <div className="copy-row">
                <input className="input" readOnly value={link} onFocus={(e) => e.target.select()} />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={async () => {
                    const ok = await copyText(link);
                    toast(ok ? 'ðŸ“‹ Link copiado' : 'No se pudo copiar, cÃ³pialo a mano ðŸ™ˆ');
                  }}
                >
                  Copiar
                </button>
              </div>
            </div>

            <div className="result-block">
              <span className="field-label">ðŸ”‘ Tu cÃ³digo de dueÃ±o (Â¡no lo compartas!)</span>
              <div className="copy-row">
                <div className="code-display">{result.code}</div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={async () => {
                    const ok = await copyText(result.code);
                    toast(ok ? 'ðŸ”‘ CÃ³digo copiado' : 'No se pudo copiar, apÃºntalo a mano ðŸ™ˆ');
                  }}
                >
                  Copiar
                </button>
              </div>
              <p className="hint">TambiÃ©n lo guardamos en este navegador. Si cambias de dispositivo, entra con â€œAbrir con mi cÃ³digoâ€.</p>
            </div>

            <div className="result-actions">
              <a
                className="btn btn-whatsapp"
                href={`https://wa.me/?text=${encodeURIComponent(waText)}`}
                target="_blank"
                rel="noreferrer"
              >
                ðŸ’¬ Compartir por WhatsApp
              </a>
              <button
                type="button"
                className="btn btn-primary btn-big"
                onClick={() => navigate(`/t/${result.slug}`)}
              >
                Ir a mi Ã¡rbol â†’
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setResultOpen(false)}>
                Seguir aquÃ­ un momento
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

