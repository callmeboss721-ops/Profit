import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ISO_COLORS, ISO_MATERIALS } from '../theme';
import { useSceneState } from '../useSceneState';
import { SceneRig, type SceneProps } from './shared';

type Building = { x: number; z: number; w: number; h: number; gold: boolean };

const BUILDINGS: Building[] = [
  { x: 0, z: 0, w: 0.9, h: 2.4, gold: true },
  { x: -1.2, z: 0.3, w: 0.7, h: 1.5, gold: false },
  { x: 1.15, z: -0.2, w: 0.75, h: 1.8, gold: false },
  { x: -0.4, z: -1.2, w: 0.65, h: 1.2, gold: false },
  { x: 0.7, z: 1.15, w: 0.6, h: 1.0, gold: true },
  { x: -1.5, z: -0.9, w: 0.55, h: 0.8, gold: false },
  { x: 1.6, z: 0.9, w: 0.5, h: 0.7, gold: false },
];

/** City Overview: skyline on an island; windows light up on hover/press. */
export default function CityOverview({ onPress, reduceMotion }: SceneProps) {
  const interaction = useSceneState(onPress);
  const windows = useRef<THREE.MeshStandardMaterial[]>([]);
  const beacon = useRef<THREE.Mesh>(null);

  const windowSlots = useMemo(
    () =>
      BUILDINGS.flatMap((b, bi) => {
        const rows = Math.max(1, Math.floor(b.h / 0.38));
        return Array.from({ length: rows }, (_, r) => ({
          key: `${bi}-${r}`,
          pos: [b.x, 0.3 + r * 0.36, b.z + b.w / 2 + 0.011] as [number, number, number],
          w: b.w * 0.55,
        }));
      }),
    [],
  );

  return (
    <SceneRig
      interaction={interaction}
      reduceMotion={reduceMotion}
      onFrame={(level, t) => {
        const idle = 0.35 + Math.sin(t * 1.6) * 0.15;
        const flash = interaction.state === 'pressed' ? 1.2 : 0;
        windows.current.forEach((m, i) => {
          if (!m) return;
          const wave = 0.5 + 0.5 * Math.sin(t * 2 + i * 0.9);
          m.emissiveIntensity = idle * wave + level * 1.6 + flash;
        });
        if (beacon.current) beacon.current.rotation.y = t * 0.8;
      }}
    >
      {BUILDINGS.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2 + 0.03, b.z]}>
          <boxGeometry args={[b.w, b.h, b.w]} />
          <meshStandardMaterial {...(b.gold ? ISO_MATERIALS.goldMetal : ISO_MATERIALS.navyEdge)} />
        </mesh>
      ))}
      {windowSlots.map((w, i) => (
        <mesh key={w.key} position={w.pos}>
          <planeGeometry args={[w.w, 0.14]} />
          <meshStandardMaterial
            ref={(m) => {
              if (m) windows.current[i] = m;
            }}
            color={ISO_COLORS.cyan}
            emissive={ISO_COLORS.cyan}
            emissiveIntensity={0.3}
            toneMapped={false}
          />
        </mesh>
      ))}
      {/* gold spire + beacon on the tallest tower */}
      <mesh position={[0, 2.75, 0]}>
        <coneGeometry args={[0.18, 0.6, 6]} />
        <meshStandardMaterial {...ISO_MATERIALS.goldMetal} />
      </mesh>
      <mesh ref={beacon} position={[0, 3.12, 0]}>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshStandardMaterial {...ISO_MATERIALS.cyanEmissive} toneMapped={false} />
      </mesh>
    </SceneRig>
  );
}
