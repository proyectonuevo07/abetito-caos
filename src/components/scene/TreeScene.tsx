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
}

function CameraRig({ interactive, autoRotate, speed }: CameraRigProps) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();
  const inited = useRef(false);

  useEffect(() => {
    if (inited.current) return;
    inited.current = true;
    const aspect = size.width / Math.max(1, size.height);
    const k = aspect >= 1.2 ? 1 : Math.min(1.95, (1.2 / aspect) * 0.95);
    camera.position.set(0, 3.2 * k, 11.5 * k);
    camera.lookAt(0, 2.6, 0);
    controls.current?.update();
  }, [camera, size]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={[0, 2.6, 0]}
      enablePan={false}
      enableZoom={interactive}
      enableRotate={interactive}
      minDistance={5.5}
      maxDistance={22}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI / 2 - 0.03}
      autoRotate={autoRotate}
      autoRotateSpeed={speed}
      enableDamping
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
}: TreeSceneProps) {
  const cfg = useMemo(() => resolveConfig({ ...config, ...(override ?? {}) }), [config, override]);
  const bg = BACKGROUNDS[cfg.background];
  const mobile = useMemo(() => isMobileViewport(), []);
  const rotateSpeed = effect === 'giro' ? 9 : 0.85;
  const shouldRotate = cfg.autoRotate && !storySweep;
  const dark = bg.dark;

  return (
    <div
      className={`tree-scene ${className}`}
      style={{ background: bg.css }}
      data-effect={effect ?? undefined}
    >
      <Canvas
        shadows
        dpr={[1, mobile ? 1.4 : 1.75]}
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
        <CameraRig interactive={interactive} autoRotate={shouldRotate} speed={rotateSpeed} />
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
          <Tree config={cfg} seed={seed} effect={effect} onTreeClick={onTreeClick} />
          {gifts && gifts.length > 0 && (
            <GiftsPile
              gifts={gifts}
              hoveredId={hoveredId}
              finish={cfg.ornamentFinish}
              onGiftHover={onGiftHover}
              onGiftClick={onGiftClick}
              dropAt={giftDropAt}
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
