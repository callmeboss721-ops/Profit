'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Float } from '@react-three/drei';
import { useRef, useState } from 'react';
import * as THREE from 'three';

function Zone({ position, color, scale = 1, onClick }) {
  const ref = useRef(null);
  const [active, setActive] = useState(false);

  useFrame((state) => {
    if (!ref.current) return;
    ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 0.8 + position[0]) * 0.025;

    if (active) {
      const pulse = 1 + Math.sin((state.clock.elapsedTime % 0.3) * 20) * 0.1;
      ref.current.scale.setScalar(pulse);
    } else {
      ref.current.scale.lerp(new THREE.Vector3(1, 1, 1), 0.15);
    }
  });

  return (
    <mesh
      ref={ref}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        setActive(true);
        setTimeout(() => setActive(false), 350);
        onClick?.();
      }}
    >
      <cylinderGeometry args={[0.65 * scale, 0.72 * scale, 0.9, 8]} />
      <meshStandardMaterial
        color={active ? '#ffffff' : color}
        emissive={active ? color : color}
        emissiveIntensity={active ? 0.5 : 0.08}
        roughness={0.5}
        metalness={0.2}
      />
    </mesh>
  );
}

export default function LivingIsland({ data = {}, go }) {
  const light = 0.4 + Math.min((data.runwayMonths || 1) / 3, 0.5);
  const coinScale = 0.85 + (data.savingsProgress || 0) * 0.3;

  return (
    <div className="relative w-full h-[280px] md:h-[360px] rounded-2xl overflow-hidden bg-[#07111E]">
      <Canvas camera={{ position: [4.5, 3.2, 4.5], fov: 38 }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[3, 6, 2]} intensity={light} color="#F5B82E" />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 0]}>
          <planeGeometry args={[24, 24]} />
          <meshStandardMaterial color="#061422" />
        </mesh>

        <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[2.4, 24]} />
          <meshStandardMaterial color="#0c1a2e" />
        </mesh>

        <Zone position={[0, 0.4, 0]} color="#F5B82E" scale={1.2} onClick={() => go?.('overview')} />
        <Zone position={[-1.4, 0.3, -0.6]} color="#38bdf8" scale={0.85} onClick={() => go?.('wallets')} />
        <Zone position={[1.4, 0.3, -0.6]} color="#34d399" scale={0.85} onClick={() => go?.('goals')} />
        <Zone position={[0, 0.35, 1.2]} color="#a78bfa" scale={0.9} onClick={() => go?.('ai')} />

        <Float speed={1.5} floatIntensity={0.3}>
          <mesh position={[0, 1.5, 0]} scale={coinScale}>
            <cylinderGeometry args={[0.32, 0.32, 0.06, 16]} />
            <meshStandardMaterial color="#F5B82E" metalness={0.7} roughness={0.25} />
          </mesh>
        </Float>

        <OrbitControls
          autoRotate
          autoRotateSpeed={0.3}
          enablePan={false}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 2.1}
        />
      </Canvas>

      <div className="absolute bottom-2.5 left-3 text-xs text-white/70 bg-black/40 backdrop-blur-sm px-2.5 py-1 rounded-lg">
        {data.transactions || 0} รายการ · {(data.runwayMonths || 0).toFixed(1)} เดือน
      </div>
    </div>
  );
}
