import { useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ISO_MATERIALS } from '../theme';
import type { SceneInteraction } from '../useSceneState';

export type SceneProps = {
  onPress?: () => void;
  /** Freeze idle motion (prefers-reduced-motion). */
  reduceMotion?: boolean;
};

/** Floating hexagonal island base shared by all scenes. */
export function IslandBase() {
  return (
    <group>
      <mesh position={[0, -0.38, 0]}>
        <cylinderGeometry args={[3.1, 2.35, 0.7, 6]} />
        <meshStandardMaterial {...ISO_MATERIALS.navyBase} />
      </mesh>
      <mesh position={[0, -0.02, 0]}>
        <cylinderGeometry args={[3.12, 3.12, 0.06, 6]} />
        <meshStandardMaterial {...ISO_MATERIALS.goldMetal} />
      </mesh>
      <mesh position={[0, 0.015, 0]}>
        <cylinderGeometry args={[2.95, 2.95, 0.04, 6]} />
        <meshStandardMaterial {...ISO_MATERIALS.navyEdge} />
      </mesh>
    </group>
  );
}

/**
 * Interactive root around the island + content.
 * Idle: gentle bob. Hover: lift. Pressed: squash.
 * `onFrame` lets each scene drive its own parts from the damped level (0..1).
 */
export function SceneRig({
  interaction,
  reduceMotion = false,
  onFrame,
  children,
}: {
  interaction: SceneInteraction;
  reduceMotion?: boolean;
  onFrame?: (level: number, t: number, delta: number) => void;
  children: ReactNode;
}) {
  const group = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    const g = group.current;
    if (!g) return;
    const level = interaction.step(delta);
    const t = reduceMotion ? 0 : clock.elapsedTime;
    const pressed = interaction.state === 'pressed';
    g.position.y = Math.sin(t * 1.1) * 0.06 + level * 0.1 - (pressed ? 0.06 : 0);
    g.scale.y = THREE.MathUtils.damp(g.scale.y, pressed ? 0.92 : 1, 12, delta);
    const xz = pressed ? 1.04 : 1;
    g.scale.x = THREE.MathUtils.damp(g.scale.x, xz, 12, delta);
    g.scale.z = g.scale.x;
    onFrame?.(level, t, delta);
  });

  return (
    <group ref={group} {...interaction.bind}>
      <IslandBase />
      {children}
    </group>
  );
}
