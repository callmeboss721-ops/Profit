import { useRef } from 'react';
import * as THREE from 'three';
import { ISO_COLORS, ISO_MATERIALS } from '../theme';
import { useSceneState } from '../useSceneState';
import { SceneRig, type SceneProps } from './shared';

/** Goal Mountain: stepped peaks; the flag rises as interaction increases. */
export default function GoalMountain({ onPress, reduceMotion }: SceneProps) {
  const interaction = useSceneState(onPress);
  const flag = useRef<THREE.Group>(null);
  const flagCloth = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);

  return (
    <SceneRig
      interaction={interaction}
      reduceMotion={reduceMotion}
      onFrame={(level, t, delta) => {
        if (flag.current) {
          flag.current.position.y = THREE.MathUtils.damp(flag.current.position.y, 1.55 + level * 0.9, 6, delta);
        }
        if (flagCloth.current) flagCloth.current.rotation.y = Math.sin(t * 3) * 0.25;
        if (ring.current) {
          ring.current.rotation.z = t * 0.3;
          const s = 1 + Math.sin(t * 1.8) * 0.03 + level * 0.08;
          ring.current.scale.setScalar(s);
        }
      }}
    >
      <mesh position={[0, 0.55, 0]}>
        <coneGeometry args={[2.1, 1.1, 6]} />
        <meshStandardMaterial {...ISO_MATERIALS.navyBase} />
      </mesh>
      <mesh position={[0, 1.25, 0]}>
        <coneGeometry args={[1.4, 1.0, 6]} />
        <meshStandardMaterial {...ISO_MATERIALS.navyEdge} />
      </mesh>
      <mesh position={[0, 1.95, 0]}>
        <coneGeometry args={[0.75, 0.9, 6]} />
        <meshStandardMaterial color="#e8eef7" roughness={0.5} metalness={0.1} />
      </mesh>
      {/* gold path markers up the slope */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0.9 - i * 0.35, 0.35 + i * 0.45, 1.25 - i * 0.4]}>
          <sphereGeometry args={[0.08, 10, 10]} />
          <meshStandardMaterial {...ISO_MATERIALS.goldMetal} />
        </mesh>
      ))}
      {/* goal ring around the base */}
      <mesh ref={ring} position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.45, 0.035, 8, 48]} />
        <meshStandardMaterial {...ISO_MATERIALS.cyanEmissive} toneMapped={false} />
      </mesh>
      {/* flag pole + cloth */}
      <group ref={flag} position={[0, 1.55, 0]}>
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.9, 6]} />
          <meshStandardMaterial {...ISO_MATERIALS.goldMetal} />
        </mesh>
        <mesh ref={flagCloth} position={[0.26, 0.72, 0]}>
          <boxGeometry args={[0.5, 0.3, 0.02]} />
          <meshStandardMaterial color={ISO_COLORS.gold} emissive={ISO_COLORS.gold} emissiveIntensity={0.35} metalness={0.6} roughness={0.35} />
        </mesh>
      </group>
    </SceneRig>
  );
}
