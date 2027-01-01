import { useRef } from 'react';
import * as THREE from 'three';
import { ISO_COLORS, ISO_MATERIALS } from '../theme';
import { useSceneState } from '../useSceneState';
import { SceneRig, type SceneProps } from './shared';

/** Vault: gold-trimmed safe; the door swings open slightly on press. */
export default function Vault({ onPress, reduceMotion }: SceneProps) {
  const interaction = useSceneState(onPress);
  const door = useRef<THREE.Group>(null);
  const wheel = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.MeshStandardMaterial>(null);

  return (
    <SceneRig
      interaction={interaction}
      reduceMotion={reduceMotion}
      onFrame={(level, t, delta) => {
        if (door.current) {
          const target = interaction.state === 'pressed' ? -0.7 : -level * 0.12;
          door.current.rotation.y = THREE.MathUtils.damp(door.current.rotation.y, target, 7, delta);
        }
        if (wheel.current) wheel.current.rotation.z = t * 0.4 + level * 1.2;
        if (glow.current) {
          glow.current.emissiveIntensity = 0.6 + Math.sin(t * 2) * 0.2 + level * 1.8;
        }
      }}
    >
      {/* safe body */}
      <mesh position={[0, 1.05, 0]}>
        <boxGeometry args={[2.4, 2.0, 1.8]} />
        <meshStandardMaterial {...ISO_MATERIALS.navyEdge} />
      </mesh>
      {/* gold frame on the front face */}
      <mesh position={[0, 1.05, 0.91]}>
        <boxGeometry args={[2.1, 1.7, 0.04]} />
        <meshStandardMaterial {...ISO_MATERIALS.goldMetal} />
      </mesh>
      {/* inner glow revealed when the door opens */}
      <mesh position={[0, 1.05, 0.935]}>
        <planeGeometry args={[1.7, 1.35]} />
        <meshStandardMaterial ref={glow} color={ISO_COLORS.cyan} emissive={ISO_COLORS.cyan} emissiveIntensity={0.6} toneMapped={false} />
      </mesh>
      {/* door hinged on its left edge */}
      <group ref={door} position={[-0.95, 1.05, 0.95]}>
        <mesh position={[0.95, 0, 0.06]}>
          <boxGeometry args={[1.9, 1.55, 0.12]} />
          <meshStandardMaterial {...ISO_MATERIALS.navyBase} />
        </mesh>
        <mesh ref={wheel} position={[0.95, 0, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.36, 0.06, 10, 28]} />
          <meshStandardMaterial {...ISO_MATERIALS.goldMetal} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0.95, 0, 0.15]} rotation={[0, 0, (i * Math.PI) / 3]}>
            <boxGeometry args={[0.7, 0.05, 0.05]} />
            <meshStandardMaterial {...ISO_MATERIALS.goldMetal} />
          </mesh>
        ))}
      </group>
      {/* feet */}
      {[-0.9, 0.9].map((x) => (
        <mesh key={x} position={[x, 0.08, 0.6]}>
          <cylinderGeometry args={[0.14, 0.16, 0.12, 8]} />
          <meshStandardMaterial {...ISO_MATERIALS.goldMetal} />
        </mesh>
      ))}
    </SceneRig>
  );
}
