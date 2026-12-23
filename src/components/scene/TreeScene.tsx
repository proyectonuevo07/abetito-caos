import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { CaosEffectId, GiftRecord, TreeConfig } from '../../lib/types';
import { BACKGROUNDS, resolveConfig } from '../../lib/presets';
import { isMobileViewport } from '../../lib/perf';
import { Tree } from './Tree';
import { GiftsPile } from './GiftsPile';
import { DiscoLights, ExtraParticles, Ground, Snow } from './Ambient';

interface CameraRigProps {
  interactive: boolean;
  autoRotate: boolean;
  speed: number;
  /** Encuadre perfecto para la foto que se comparte (de frente y con zoom). */
  poster?: boolean;
}

/** Encuadre de postal: de frente, un poco más cerca que la vista normal. */
function posterFraming(aspect: number) {
  // Mismo ajuste por aspecto que la vista normal, con un ligero zoom (0.92).
  const k = aspect >= 1.2 ? 1 : Math.min(1.95, (1.2 / aspect) * 0.95);
  return {
    pos: [0, 3.2 * k, 10.6 * k] as [number, number, number],
    target: [0, 2.55, 0] as [number, number, number],
  };
}

function CameraRig({ interactive, autoRotate, speed, poster = false }: CameraRigProps) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();
  const inited = useRef(false);
  const saved = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);

  useEffect(() => {
    if (inited.current) return;
    inited.current = true;
    const aspect = size.width / Math.max(1, size.height);
    const k = aspect >= 1.2 ? 1 : Math.min(1.95, (1.2 / aspect) * 0.95);
    camera.position.set(0, 3.2 * k, 11.5 * k);
    camera.lookAt(0, 2.6, 0);
    controls.current?.update();
  }, [camera, size]);

  // Encuadre de postal: guarda la vista del usuario, se pone de frente con zoom
  // y al terminar la devuelve tal cual.
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    if (poster) {
      if (!saved.current) {
        saved.current = { pos: camera.position.clone(), target: c.target.clone() };
      }
      const aspect = size.width / Math.max(1, size.height);
      const cam = posterFraming(aspect);
      camera.position.set(...cam.pos);
      c.target.set(...cam.target);
      c.update();
    } else if (saved.current) {
      camera.position.copy(saved.current.pos);
      c.target.copy(saved.current.target);
      c.update();
      saved.current = null;
    }
  }, [poster, camera, size]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={[0, 2.6, 0]}
      enablePan={false}
      enableZoom={interactive && !poster}
      enableRotate={interactive && !poster}
      minDistance={5.5}
      maxDistance={22}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI / 2 - 0.03}
      autoRotate={autoRotate}
      autoRotateSpeed={speed}
      enableDamping={!poster}
      dampingFactor={0.08}
      rotateSpeed={0.75}
      zoomSpeed={0.8}
    />
  );
}

/** Vaivén suave del árbol para el video de historia (ida y vuelta exactas). */
export interface StorySweep {
  /** Instante (performance.now()) en que arranca el movimiento. */
  startAt: number;
  durationMs: number;
  /** Ángulo máximo (radianes) hacia cada lado. */
  range: number;
  /** Cambia en cada grabación. */
  runId: number;
}

/**
 * Gira el contenido (árbol, regalos, suelo, partículas) sobre su eje Y con un
 * perfil de campana: arranca en 0, llega a -range a la mitad y vuelve a 0 justo
 * al terminar. Así el primer y el último cuadro del video son idénticos.
 */
function SweepTurntable({ sweep, children }: { sweep: StorySweep | null; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    if (!sweep) {
      if (g.rotation.y !== 0) g.rotation.y = 0;
      return;
    }
    // Mientras startAt sea 0 (o esté en el futuro) el árbol espera en su pose
    // inicial; el vaivén arranca cuando el grabador fija el reloj compartido.
    const p =
      !sweep.startAt || sweep.startAt <= 0
        ? 0
        : Math.min(1, Math.max(0, (performance.now() - sweep.startAt) / sweep.durationMs));
    const s = Math.sin(Math.PI * p);
    g.rotation.y = -sweep.range * s * s;
  });
  return <group ref={ref}>{children}</group>;
}

export interface TreeSceneProps {
  config: TreeConfig;
  gifts?: GiftRecord[];
  interactive?: boolean;
  effect?: CaosEffectId | null;
  override?: Partial<TreeConfig> | null;
  onGiftClick?: (g: GiftRecord) => void;
  onGiftHover?: (id: string | null) => void;
  onTreeClick?: () => void;
  onCreated?: (gl: THREE.WebGLRenderer, canvas: HTMLCanvasElement) => void;
  seed?: string;
  hoveredId?: string | null;
  className?: string;
  /** Instante (performance.now()) en que cada regalo nuevo debe caer. */
  giftDropAt?: Record<string, number>;
  /** Activa el vaivén de grabación para la historia en video. */
  storySweep?: StorySweep | null;
  /**
   * Pose de postal: cámara de frente con zoom, todas las luces encendidas y el
   * copete quieto de frente. Se usa solo para capturar la foto que se comparte.
   */
  posterMode?: boolean;
}

export function TreeScene({
  config,
  gifts,
  interactive = true,
  effect = null,
  override = null,
  onGiftClick,
  onGiftHover,
  onTreeClick,
  onCreated,
  seed = 'abetito',
  hoveredId = null,
  className = '',
  giftDropAt,
  storySweep = null,
  posterMode = false,
}: TreeSceneProps) {
  const cfg = useMemo(() => resolveConfig({ ...config, ...(override ?? {}) }), [config, override]);
  const bg = BACKGROUNDS[cfg.background];
  const mobile = useMemo(() => isMobileViewport(), []);
  const rotateSpeed = effect === 'giro' ? 9 : 0.85;
  const shouldRotate = cfg.autoRotate && !storySweep && !posterMode;
  const dark = bg.dark;

  return (
    <div
      className={`tree-scene ${className}`}
      style={{ background: bg.css }}
      data-effect={effect ?? undefined}
    >
      <Canvas
        shadows
        dpr={posterMode ? 2.5 : [1, mobile ? 1.4 : 1.75]}
        performance={{ min: 0.5 }}
        gl={{
          antialias: !mobile,
          alpha: true,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
        }}
        camera={{ fov: 38, near: 0.1, far: 300, position: [0, 3.2, 11.5] }}
        onCreated={(state) => {
          state.gl.toneMapping = THREE.ACESFilmicToneMapping;
          state.gl.toneMappingExposure = dark ? 1.08 : 1.0;
          onCreated?.(state.gl, state.gl.domElement);
        }}
      >
        <CameraRig interactive={interactive} autoRotate={shouldRotate} speed={rotateSpeed} poster={posterMode} />
        <ambientLight intensity={dark ? 0.72 : 0.85} />
        <hemisphereLight args={dark ? ['#c9d8ff', '#352249', 0.75] : ['#ffffff', '#e9e3d4', 0.85]} />
        <directionalLight
          position={[5.5, 9.5, 6.5]}
          intensity={dark ? 2.0 : 1.55}
          castShadow
          shadow-mapSize-width={mobile ? 512 : 1024}
          shadow-mapSize-height={mobile ? 512 : 1024}
          shadow-camera-near={1}
          shadow-camera-far={30}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={8}
          shadow-camera-bottom={-4}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-6, 4, -5]} intensity={dark ? 0.5 : 0.32} color={dark ? '#ff8fab' : '#f5d9c8'} />
        <DiscoLights active={effect === 'disco'} />

        {bg.stars >= 0.3 && (
          <Stars
            radius={80}
            depth={45}
            count={Math.round(bg.stars * (mobile ? 700 : 1400))}
            factor={3.4}
            saturation={0}
            fade
            speed={0.5}
          />
        )}

        <SweepTurntable sweep={storySweep}>
          <Tree config={cfg} seed={seed} effect={effect} onTreeClick={onTreeClick} posterMode={posterMode} />
          {gifts && gifts.length > 0 && (
            <GiftsPile
              gifts={gifts}
              hoveredId={hoveredId}
              finish={cfg.ornamentFinish}
              onGiftHover={onGiftHover}
              onGiftClick={onGiftClick}
              dropAt={giftDropAt}
              showNames={!posterMode}
            />
          )}
          <Ground config={cfg} />
          <Snow intensity={cfg.snow} />
          <ExtraParticles kind={cfg.particles} palette={cfg.palette} density={cfg.particleDensity} />
        </SweepTurntable>
      </Canvas>
    </div>
  );
}
