import { useRef } from 'react';
import * as THREE from 'three';
import { ISO_COLORS, ISO_MATERIALS } from '../theme';
import { useSceneState } from '../useSceneState';
import { SceneRig, type SceneProps } from './shared';

/** AI Sphere: glowing core with orbiting rings that spin faster on hover/press. */
export default function AISphere({ onPress, reduceMotion }: SceneProps) {
  const interaction = useSceneState(onPress);
  const core = useRef<THREE.Mesh>(null);
  const coreMat = useRef<THREE.MeshStandardMaterial>(null);
  const ringA = useRef<THREE.Mesh>(null);
  const ringB = useRef<THREE.Mesh>(null);
  const ringC = useRef<THREE.Mesh>(null);
  const spin = useRef(0);

  return (
    <SceneRig
      interaction={interaction}
      reduceMotion={reduceMotion}
      onFrame={(level, t, delta) => {
        const speed = reduceMotion ? 0 : 0.5 + level * 2.2;
        spin.current += delta * speed;
        if (ringA.current) ringA.current.rotation.z = spin.current;
        if (ringB.current) ringB.current.rotation.x = spin.current * 0.8;
        if (ringC.current) ringC.current.rotation.y = -spin.current * 0.6;
        const pulse = 1 + Math.sin(t * 2.2) * 0.04 + level * 0.12 + (interaction.state === 'pressed' ? 0.08 : 0);
        if (core.current) core.current.scale.setScalar(pulse);
        if (coreMat.current) coreMat.current.emissiveIntensity = 0.9 + Math.sin(t * 2.2) * 0.25 + level * 1.6;
      }}
    >
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.9, 1.1, 0.45, 24]} />
        <meshStandardMaterial {...ISO_MATERIALS.navyEdge} />
      </mesh>
      <mesh position={[0, 0.49, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.9, 0.04, 8, 40]} />
        <meshStandardMaterial {...ISO_MATERIALS.goldMetal} />
      </mesh>
      <group position={[0, 1.55, 0]}>
        <mesh ref={core}>
          <sphereGeometry args={[0.62, 32, 32]} />
          <meshStandardMaterial
            ref={coreMat}
            color={ISO_COLORS.cyan}
            emissive={ISO_COLORS.cyan}
            emissiveIntensity={0.9}
            roughness={0.2}
            metalness={0.1}
            toneMapped={false}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.8, 16, 16]} />
          <meshStandardMaterial color={ISO_COLORS.cyan} transparent opacity={0.12} depthWrite={false} />
        </mesh>
        <mesh ref={ringA} rotation={[Math.PI / 2.4, 0, 0]}>
          <torusGeometry args={[1.15, 0.035, 8, 64]} />
          <meshStandardMaterial {...ISO_MATERIALS.goldMetal} />
        </mesh>
        <mesh ref={ringB} rotation={[0, Math.PI / 3, Math.PI / 5]}>
          <torusGeometry args={[1.35, 0.025, 8, 64]} />
          <meshStandardMaterial {...ISO_MATERIALS.cyanEmissive} toneMapped={false} />
        </mesh>
        <mesh ref={ringC} rotation={[Math.PI / 2, Math.PI / 6, 0]}>
          <torusGeometry args={[1.55, 0.02, 8, 64]} />
          <meshStandardMaterial {...ISO_MATERIALS.goldMetal} />
        </mesh>
      </group>
    </SceneRig>
  );
}
