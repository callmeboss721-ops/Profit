import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrthographicCamera, OrbitControls } from '@react-three/drei';
import { ISO_COLORS } from './theme';

export type IsoCanvasProps = {
  children: ReactNode;
  /** Orthographic zoom (pixels per world unit). Default 48. */
  zoom?: number;
  /** Enable OrbitControls for development only. Default false (locked view). */
  orbit?: boolean;
  /** Upper dpr bound; clamped to [1, 1.75]. */
  maxDpr?: number;
  className?: string;
  style?: CSSProperties;
};

/** True isometric direction: equal on all axes. */
export const ISO_CAMERA_POSITION: [number, number, number] = [10, 10, 10];

function LockedCamera({ zoom, orbit }: { zoom: number; orbit: boolean }) {
  const ref = useRef<THREE.OrthographicCamera>(null);
  useEffect(() => {
    ref.current?.lookAt(0, 0, 0);
    ref.current?.updateProjectionMatrix();
  }, [zoom]);
  return (
    <>
      <OrthographicCamera
        ref={ref}
        makeDefault
        position={ISO_CAMERA_POSITION}
        zoom={zoom}
        near={0.1}
        far={100}
      />
      {orbit ? <OrbitControls enablePan={false} /> : null}
    </>
  );
}

/** Pauses rendering while the tab is hidden. */
function VisibilityPause({ onChange }: { onChange: (visible: boolean) => void }) {
  useEffect(() => {
    const handler = () => onChange(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, [onChange]);
  return null;
}

/**
 * Orthographic canvas locked to a true isometric angle.
 * Renders continuously while on screen and visible, otherwise on demand.
 */
export default function IsoCanvas({
  children,
  zoom = 48,
  orbit = false,
  maxDpr = 1.75,
  className,
  style,
}: IsoCanvasProps) {
  const host = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const el = host.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const active = inView && tabVisible;
  const dprMax = Math.min(1.75, Math.max(1, maxDpr));

  return (
    <div ref={host} className={className} style={{ width: '100%', height: '100%', ...style }}>
      <Canvas
        orthographic
        dpr={[1, dprMax]}
        frameloop={active ? 'always' : 'demand'}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        camera={{ position: ISO_CAMERA_POSITION, zoom }}
        style={{ background: ISO_COLORS.navy }}
      >
        <color attach="background" args={[ISO_COLORS.navy]} />
        <VisibilityPause onChange={setTabVisible} />
        <LockedCamera zoom={zoom} orbit={orbit} />
        {children}
      </Canvas>
    </div>
  );
}
