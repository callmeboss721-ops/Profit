import React, { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';

/* OS EMPIRE 3D World — real interactive 3D islands (React Three Fiber).
   Tap an island to open its screen. Drag to orbit. Tap water to release. */

const ISLANDS = [
  { id: 'transactions', name: 'CYBER CITY', sub: 'รายรับ · รายจ่าย', pos: [-5.4, 0, -3.2], tone: '#35d0f5', kind: 'city' },
  { id: 'wallets', name: 'EMPIRE ISLAND', sub: 'กระเป๋าเงิน', pos: [5.4, 0, -3.2], tone: '#f2c14e', kind: 'vault' },
  { id: 'goals', name: 'PARADISE', sub: 'เป้าหมาย', pos: [-5.4, 0, 3.8], tone: '#3fdc97', kind: 'goal' },
  { id: 'ai', name: 'TECH ISLAND', sub: 'AI CFO', pos: [5.4, 0, 3.8], tone: '#a78bfa', kind: 'ai' },
];

function Platform({ size }) {
  return (
    <group>
      <mesh position={[0, -0.22, 0]}>
        <boxGeometry args={[size, 0.45, size]} />
        <meshStandardMaterial color="#e9eef7" roughness={0.4} metalness={0.05} />
      </mesh>
      <mesh position={[0, -0.46, 0]}>
        <boxGeometry args={[size * 1.02, 0.09, size * 1.02]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.4} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Coin({ position, radius = 0.42 }) {
  const ref = useRef();
  useFrame((_, d) => { if (ref.current) ref.current.rotation.y += d * 1.1; });
  return (
    <mesh ref={ref} position={position}>
      <cylinderGeometry args={[radius, radius, radius * 0.16, 36]} />
      <meshStandardMaterial color="#f2c14e" metalness={0.9} roughness={0.2} emissive="#7a5a00" emissiveIntensity={0.25} />
    </mesh>
  );
}

function CityIsland() {
  const towers = [
    [1.3, 1.9, 1.0, -1.2, -1.0], [-1.1, 1.4, 0.85, -0.9, 1.3],
    [-0.2, 2.3, 0.8, 1.3, 0.9], [1.0, 1.05, 0.75, 0.2, -1.4],
    [-1.45, 1.0, 0.7, 1.45, -0.6], [0.6, 1.4, 0.65, -1.45, 0.45],
  ];
  return (
    <group>
      <Platform size={4.2} />
      {towers.map((tw, i) => (
        <mesh key={i} position={[tw[3], tw[1] / 2, tw[4]]}>
          <boxGeometry args={[tw[2], tw[1], tw[2]]} />
          <meshStandardMaterial color={i % 2 ? '#d6e6fb' : '#9cc8f5'} roughness={0.25} metalness={0.35} emissive="#35d0f5" emissiveIntensity={0.12} />
        </mesh>
      ))}
      <group position={[0.1, 0, 0.1]}>
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[1.5, 0.9, 1.2]} />
          <meshStandardMaterial color="#ffffff" roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.05, 0]}>
          <boxGeometry args={[1.8, 0.26, 1.4]} />
          <meshStandardMaterial color="#e5e7eb" />
        </mesh>
      </group>
      <Coin position={[0.1, 1.8, 0.1]} />
    </group>
  );
}

function VaultIsland() {
  const door = useRef();
  useFrame((s) => { if (door.current) door.current.rotation.y = -0.9 + Math.sin(s.clock.elapsedTime * 0.8) * 0.28; });
  const stacks = [[-0.5, 6], [0.25, 8], [1.0, 5]];
  return (
    <group>
      <Platform size={3.8} />
      <mesh position={[0.3, 1.1, -0.2]}>
        <boxGeometry args={[2.0, 1.8, 1.7]} />
        <meshStandardMaterial color="#eef2f9" roughness={0.35} />
      </mesh>
      <mesh position={[0.3, 1.1, 0.68]}>
        <boxGeometry args={[1.5, 1.3, 0.05]} />
        <meshStandardMaterial color="#0e7490" emissive="#22d3ee" emissiveIntensity={0.55} />
      </mesh>
      <group ref={door} position={[-0.85, 1.1, 0.82]}>
        <mesh>
          <boxGeometry args={[0.26, 1.6, 1.4]} />
          <meshStandardMaterial color="#ffffff" roughness={0.3} />
        </mesh>
        <mesh position={[0.19, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.3, 0.06, 10, 24]} />
          <meshStandardMaterial color="#f2c14e" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
      {stacks.map((st, i) => (
        <group key={i} position={[st[0], 0, 0.85]}>
          {Array.from({ length: st[1] }).map((_, j) => (
            <mesh key={j} position={[0, 0.06 + j * 0.11, 0]}>
              <cylinderGeometry args={[0.24, 0.24, 0.1, 20]} />
              <meshStandardMaterial color="#f2c14e" metalness={0.9} roughness={0.22} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function GoalIsland() {
  const flag = useRef();
  useFrame((s) => { if (flag.current) flag.current.rotation.y = Math.sin(s.clock.elapsedTime * 1.4) * 0.25; });
  const tiers = [[2.4, 0.3], [1.75, 0.9], [1.2, 1.4], [0.75, 1.85], [0.42, 2.15]];
  const crystals = [[-1.5, 0.55, 0.9], [1.3, 0.45, -1.1], [0.4, 0.4, 1.5]];
  return (
    <group>
      <Platform size={3.8} />
      {tiers.map((tr, i) => (
        <mesh key={i} position={[0, tr[1], -0.3]}>
          <cylinderGeometry args={[tr[0] * 0.62, tr[0] * 0.7, 0.6, 10]} />
          <meshStandardMaterial color="#eef2f9" roughness={0.5} flatShading />
        </mesh>
      ))}
      <group ref={flag} position={[0, 2.7, -0.3]}>
        <mesh position={[0, 0.26, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.65, 8]} />
          <meshStandardMaterial color="#f2c14e" metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh position={[0.24, 0.42, 0]}>
          <boxGeometry args={[0.46, 0.28, 0.03]} />
          <meshStandardMaterial color="#f2c14e" metalness={0.85} roughness={0.3} side={2} />
        </mesh>
      </group>
      <group position={[1.45, 0, 0.85]}>
        <mesh position={[0, 0.7, 0]}>
          <cylinderGeometry args={[0.5, 0.46, 1.25, 22]} />
          <meshStandardMaterial color="#a5f3fc" transparent opacity={0.55} roughness={0.1} />
        </mesh>
        <mesh position={[0, 1.38, 0]}>
          <cylinderGeometry args={[0.52, 0.52, 0.15, 22]} />
          <meshStandardMaterial color="#f2c14e" metalness={0.95} roughness={0.2} />
        </mesh>
      </group>
      {crystals.map((cr, i) => (
        <mesh key={i} position={[cr[0], cr[1] + 0.25, cr[2]]} rotation={[0, i, 0]}>
          <octahedronGeometry args={[0.24]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.9} transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function AiIsland() {
  const sphere = useRef();
  const rings = useRef();
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (sphere.current) sphere.current.position.y = 2.25 + Math.sin(t * 1.2) * 0.14;
    if (rings.current) rings.current.rotation.y = t * 0.5;
  });
  return (
    <group>
      <Platform size={3.8} />
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[1.0, 1.2, 1.1, 28]} />
        <meshStandardMaterial color="#eef2f9" roughness={0.35} />
      </mesh>
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.64, 0.45, Math.sin(a) * 0.64]}>
            <boxGeometry args={[0.07, 0.32, 0.07]} />
            <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.9} />
          </mesh>
        );
      })}
      <mesh ref={sphere} position={[0, 2.25, 0]}>
        <sphereGeometry args={[0.9, 40, 40]} />
        <meshStandardMaterial color="#0ea5e9" transparent opacity={0.6} roughness={0.05} metalness={0.2} emissive="#0284c7" emissiveIntensity={0.5} />
      </mesh>
      <group position={[0, 2.25, 0]}>
        {[0.32, 0.5, 0.68, 0.45, 0.6, 0.36].map((h, i) => (
          <mesh key={i} position={[-0.38 + i * 0.15, -0.5 + h / 2, 0.24]}>
            <boxGeometry args={[0.08, h, 0.08]} />
            <meshStandardMaterial color="#e0f2fe" emissive="#7dd3fc" emissiveIntensity={0.7} />
          </mesh>
        ))}
      </group>
      <group ref={rings} position={[0, 2.25, 0]} rotation={[0.5, 0, 0.25]}>
        {[1.25, 1.5].map((r, k) => (
          <group key={k} rotation={[0, k ? Math.PI / 2.6 : 0, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[r, 0.02, 8, 56]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.3} />
            </mesh>
            <mesh position={[r, 0, 0]}>
              <sphereGeometry args={[0.07, 14, 14]} />
              <meshStandardMaterial color="#f2c14e" metalness={0.95} roughness={0.2} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function IslandNode({ island, onSelect }) {
  const [hover, setHover] = useState(false);
  const g = useRef();
  useFrame((s) => {
    if (!g.current) return;
    const target = hover ? 1.07 : 1;
    const k = 0.12;
    g.current.scale.x += (target - g.current.scale.x) * k;
    g.current.scale.y = g.current.scale.z = g.current.scale.x;
    g.current.position.y = Math.sin(s.clock.elapsedTime * 0.9 + island.pos[0]) * 0.16;
  });
  return (
    <group position={island.pos}>
      <group
        ref={g}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = 'auto'; }}
        onClick={(e) => { e.stopPropagation(); onSelect(island); }}
      >
        {island.kind === 'city' && <CityIsland />}
        {island.kind === 'vault' && <VaultIsland />}
        {island.kind === 'goal' && <GoalIsland />}
        {island.kind === 'ai' && <AiIsland />}
      </group>
    </group>
  );
}

export default function EmpireWorld3D({ go }) {
  const [yaw, setYaw] = useState(0);
  const [auto, setAuto] = useState(true);
  const drag = useRef(null);

  const onDown = (e) => { drag.current = { x: e.clientX, yaw }; setAuto(false); };
  const onMove = (e) => {
    if (!drag.current) return;
    setYaw(drag.current.yaw + (e.clientX - drag.current.x) * 0.005);
  };
  const onUp = () => { drag.current = null; };

  return (
    <section
      aria-label="OS EMPIRE 3D world"
      style={{ position: 'relative', height: 'clamp(260px, 38vh, 360px)', borderRadius: 18, overflow: 'hidden', background: 'radial-gradient(120% 100% at 50% 0%, #0d2a52 0%, #071224 60%, #040b18 100%)', touchAction: 'pan-y' }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerLeave={onUp}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 8.5, 15.5], fov: 40 }}
        gl={{ antialias: true, powerPreference: 'low-power' }}
        onPointerMissed={() => setAuto(true)}
      >
        <ambientLight intensity={0.75} />
        <directionalLight position={[8, 14, 6]} intensity={1.2} />
        <pointLight position={[0, 4, 0]} intensity={18} color="#38bdf8" distance={28} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.5, 0]}>
          <circleGeometry args={[40, 48]} />
          <meshStandardMaterial color="#0b1f3a" roughness={0.15} metalness={0.6} />
        </mesh>
        <SpinGroup yaw={yaw} auto={auto} setYaw={setYaw}>
          {ISLANDS.map((isl) => (
            <IslandNode key={isl.id} island={isl} onSelect={(i) => go && go(i.id)} />
          ))}
        </SpinGroup>
      </Canvas>

      <div style={{ position: 'absolute', top: 10, left: 12 }}>
        <div style={{ color: '#fff', fontWeight: 800, letterSpacing: '0.08em', fontSize: 12, textShadow: '0 2px 10px rgba(0,0,0,.8)' }}>LIVE WORLD</div>
        <div style={{ color: 'rgba(148,197,255,.75)', fontSize: 9, letterSpacing: '0.2em' }}>FOUR ISLANDS · ONE EMPIRE</div>
      </div>

      <div style={{ position: 'absolute', bottom: 8, insetInline: 8, display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
        {ISLANDS.map((isl) => (
          <button
            key={isl.id}
            type="button"
            onClick={() => go && go(isl.id)}
            aria-label={'Open ' + isl.name}
            style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1,
              padding: '5px 10px', borderRadius: 10, border: '1px solid rgba(255,255,255,.14)',
              background: 'rgba(7,18,36,.72)', color: '#fff', cursor: 'pointer',
            }}
          >
            <b style={{ fontSize: 10, letterSpacing: '0.06em' }}>{isl.name}</b>
            <small style={{ fontSize: 9, color: isl.tone }}>{isl.sub}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

function SpinGroup({ yaw, auto, setYaw, children }) {
  const g = useRef();
  useFrame((_, d) => {
    if (!g.current) return;
    if (auto) setYaw((y) => y + d * 0.08);
    g.current.rotation.y += (yaw - g.current.rotation.y) * 0.15;
  });
  return <group ref={g}>{children}</group>;
}
