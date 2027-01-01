import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  AddEquation, BufferAttribute, BufferGeometry, DataTexture, LinearFilter,
  OneFactor, PlaneGeometry, Points, RGBAFormat, ShaderMaterial,
  UnsignedByteType, Vector2, Vector3, CustomBlending, ZeroFactor, LinearSRGBColorSpace,
} from 'three';


const GOLD = new Vector3(245 / 255, 184 / 255, 46 / 255);
const CYAN = new Vector3(63 / 255, 224 / 255, 255 / 255);

function getCount() {
  const mobile = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
  const low = (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4)
    || (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4);
  return mobile || low ? 120 : 250;
}

function blur(input, w, h, radius) {
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const n = radius * 2 + 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        const xx = x + k;
        if (xx >= 0 && xx < w) sum += input[y * w + xx];
      }
      tmp[y * w + x] = sum / n;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        const yy = y + k;
        if (yy >= 0 && yy < h) sum += tmp[yy * w + x];
      }
      out[y * w + x] = sum / n;
    }
  }
  return out;
}

function makeMask(img) {
  const w = 160;
  const h = Math.max(1, Math.round(w * img.naturalHeight / img.naturalWidth));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.drawImage(img, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  const alpha = new Float32Array(w * h);
  let opaque = 0;
  for (let i = 0; i < alpha.length; i++) {
    alpha[i] = pixels[i * 4 + 3] / 255;
    if (alpha[i] > 0.5) opaque++;
  }
  // Only overlay transparent island artwork.
  if (opaque > alpha.length * 0.97 || opaque === 0) throw new Error('Island mask unavailable');

  const protectedAlpha = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let max = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx >= 0 && xx < w && yy >= 0 && yy < h) max = Math.max(max, alpha[yy * w + xx]);
        }
      }
      protectedAlpha[y * w + x] = Math.min(1, max * 4);
    }
  }
  let halo = blur(alpha, w, h, 5);
  halo = blur(halo, w, h, 5);
  const wide = blur(halo, w, h, 10);
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < alpha.length; i++) {
    data[i * 4] = Math.round(protectedAlpha[i] * 255);
    data[i * 4 + 1] = Math.round(halo[i] * 255);
    data[i * 4 + 2] = Math.round(wide[i] * 255);
    data[i * 4 + 3] = 255;
  }
  return { w, h, aspect: img.naturalWidth / img.naturalHeight, data, protectedAlpha, halo, wide };
}

function seededRandom(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const maskChunk = `
uniform sampler2D uMask;
uniform vec2 uScale;
uniform vec2 uResolution;

vec2 imageUV(vec2 screen) {
  return (screen - 0.5) * uScale + 0.5;
}

vec4 sampleMask(vec2 p) {
  if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) return vec4(0.0);
  return texture2D(uMask, p);
}

float edgeFade(vec2 s) {
  return smoothstep(0.0, 0.045, s.x) * smoothstep(0.0, 0.045, 1.0 - s.x)
    * smoothstep(0.0, 0.045, s.y) * smoothstep(0.0, 0.045, 1.0 - s.y);
}
`;

const particleVertex = `
attribute vec4 aSeed;
uniform float uTime;
uniform float uDpr;
uniform vec2 uScale;
uniform vec2 uSway;
uniform vec2 uView;
varying vec4 vSeed;

void main() {
  float phase = aSeed.x * 6.2831853;
  vec2 p = position.xy;
  p.x += sin(uTime * (0.22 + aSeed.y * 0.18) + phase) * 0.008;
  p.y += cos(uTime * (0.18 + aSeed.y * 0.16) + phase * 1.7) * 0.010;
  p += uSway * (0.55 + position.z * 0.45);
  vec2 screen = (p - 0.5) / uScale + 0.5;
  gl_Position = vec4(screen.x * 2.0 - 1.0, 1.0 - screen.y * 2.0, 0.0, 1.0);
  float responsive = clamp(uView.x / 428.0, 0.78, 1.15);
  gl_PointSize = aSeed.z * responsive * uDpr;
  vSeed = aSeed;
}
`;

const particleFragment = `
${maskChunk}
uniform float uTime;
uniform float uFade;
uniform float uBloom;
uniform vec3 uGold;
uniform vec3 uCyan;
varying vec4 vSeed;

void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  if (r >= 1.0) discard;
  vec2 screen = vec2(gl_FragCoord.x / uResolution.x, 1.0 - gl_FragCoord.y / uResolution.y);
  vec4 mask = sampleMask(imageUV(screen));
  float sprite = (exp(-r * r * 4.5) * (1.0 - smoothstep(0.55, 1.0, r)));
  float twinkle = 0.48 + 0.52 * (0.5 + 0.5 * sin(uTime * (0.65 + vSeed.y * 0.75) + vSeed.x * 18.0));
  float alpha = sprite * twinkle * (vSeed.z > 8.0 ? 0.30 : 0.78);
  alpha *= (1.0 - mask.r) * edgeFade(screen) * uFade;
  vec3 color = vSeed.w > 0.30 ? uGold : uCyan;
  vec3 light = color * alpha;
  if (uBloom > 0.5 && vSeed.y > 0.5) {
    float core = exp(-r * r * 12.0) * (1.0 - smoothstep(0.55, 1.0, r));
    core *= twinkle * (1.0 - mask.r) * edgeFade(screen) * uFade;
    light = max(light, mix(color, vec3(1.0), 0.3) * core * 0.95);
  }
  gl_FragColor = vec4(light, 0.0);
}
`;

const glowVertex = `
varying vec2 vScreen;
void main() {
  vScreen = vec2(position.x + 0.5, 0.5 - position.y);
  gl_Position = vec4(position.x * 2.0, position.y * 2.0, 0.0, 1.0);
}
`;

const glowFragment = `
${maskChunk}
uniform float uTime;
uniform float uFade;
uniform vec3 uGold;
uniform vec3 uCyan;
varying vec2 vScreen;

void main() {
  vec2 p = imageUV(vScreen);
  vec4 mask = sampleMask(p);
  float breathe = 0.82 + 0.18 * sin(uTime * 0.75);
  vec2 g = (p - vec2(0.5, 0.94)) / vec2(0.58, 0.24);
  float beneath = exp(-dot(g, g) * 2.0) * smoothstep(0.55, 0.85, p.y);
  vec2 c = (p - vec2(0.5, 0.46)) / vec2(0.57, 0.48);
  float cyanField = exp(-dot(c, c) * 1.6);
  float rim = mask.g * smoothstep(0.48, 0.9, p.y);
  float lowerGold = beneath * 0.24 + rim * 0.15;
  float cyanHalo = cyanField * (0.045 + mask.b * 0.065) + mask.g * (1.0 - smoothstep(0.55, 0.9, p.y)) * 0.085;
  vec3 light = (uGold * lowerGold + uCyan * cyanHalo) * breathe;
  light *= (1.0 - mask.r) * edgeFade(vScreen) * uFade;
  gl_FragColor = vec4(light, 0.0);
}
`;

// Add light without dimming the artwork underneath the transparent canvas.
const blending = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  toneMapped: false,
  blending: CustomBlending,
  blendEquation: AddEquation,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  blendEquationAlpha: AddEquation,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
};

function Atmosphere({ data, count }) {
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const elapsed = useRef(0);

  const resources = useMemo(() => {
    const texture = new DataTexture(data.data, data.w, data.h, RGBAFormat, UnsignedByteType);
    texture.flipY = false;
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearFilter;
    texture.needsUpdate = true;

    const uniforms = {
      uMask: { value: texture },
      uScale: { value: new Vector2(1, 1) },
      uResolution: { value: new Vector2(1, 1) },
      uView: { value: new Vector2(1, 1) },
      uSway: { value: new Vector2(0, 0) },
      uTime: { value: 0 },
      uFade: { value: 0 },
      uBloom: { value: count > 120 ? 1 : 0 },
      uDpr: { value: 1 },
      uGold: { value: GOLD },
      uCyan: { value: CYAN },
    };

    const random = seededRandom(2027);
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const midBand = i < Math.round(count * 0.68);
      let x = 0;
      let y = 0;
      let best = -1;
      let found = 0;
      // Spread particles evenly while keeping most of them around the island.
      for (let attempt = 0; attempt < 300 && found < 7; attempt++) {
        const cx = 0.01 + random() * 0.98;
        const cy = midBand ? 0.38 + random() * 0.59 : 0.07 + random() * 0.88;
        const ix = Math.min(data.w - 1, Math.floor(cx * data.w));
        const iy = Math.min(data.h - 1, Math.floor(cy * data.h));
        const index = iy * data.w + ix;
        if (data.protectedAlpha[index] > 0.05) continue;
        const proximity = Math.min(1, data.wide[index] * 2.2);
        if (random() > 0.45 + 0.55 * proximity) continue;
        found++;
        let nearest = 1;
        for (let j = 0; j < i; j++) {
          const dx = cx - positions[j * 3];
          const dy = cy - positions[j * 3 + 1];
          nearest = Math.min(nearest, dx * dx + dy * dy);
        }
        if (nearest > best) {
          best = nearest;
          x = cx;
          y = cy;
        }
      }
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = random();
      const orb = random() < 0.07;
      seeds[i * 4] = random();
      seeds[i * 4 + 1] = random();
      seeds[i * 4 + 2] = orb ? 9 + random() * 4 : 3.2 + Math.pow(random(), 1.3) * 3.8;
      seeds[i * 4 + 3] = random();
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('aSeed', new BufferAttribute(seeds, 4));
    const particleMaterial = new ShaderMaterial({ ...blending, uniforms, vertexShader: particleVertex, fragmentShader: particleFragment });
    const points = new Points(geometry, particleMaterial);
    points.frustumCulled = false;
    points.renderOrder = 1;
    const plane = new PlaneGeometry(1, 1);
    const glowMaterial = new ShaderMaterial({ ...blending, uniforms, vertexShader: glowVertex, fragmentShader: glowFragment });
    return { texture, uniforms, geometry, particleMaterial, points, plane, glowMaterial };
  }, [data, count]);

  useEffect(() => () => {
    resources.texture.dispose();
    resources.geometry.dispose();
    resources.particleMaterial.dispose();
    resources.plane.dispose();
    resources.glowMaterial.dispose();
  }, [resources]);

  useFrame((state, delta) => {
    elapsed.current += Math.min(delta, 0.1);
    const t = elapsed.current;
    const u = resources.uniforms;
    const aspect = size.width / Math.max(1, size.height);
    if (aspect > data.aspect) u.uScale.value.set(1, data.aspect / aspect);
    else u.uScale.value.set(aspect / data.aspect, 1);
    state.gl.getDrawingBufferSize(u.uResolution.value);
    u.uView.value.set(size.width, size.height);
    u.uDpr.value = dpr || 1;
    u.uTime.value = t;
    u.uFade.value = Math.min(1, t / 1.2);
    u.uSway.value.set(Math.sin(t * 0.32) * 0.007, Math.cos(t * 0.27) * 0.004);
  });

  return (
    <>
      <mesh geometry={resources.plane} material={resources.glowMaterial} frustumCulled={false} renderOrder={0} />
      <primitive object={resources.points} />
    </>
  );
}

const LivingIslandBloom = lazy(() => import('./LivingIslandBloom'));

export default function LivingIslandWebGL({ imageSrc = '/assets/ui/v51/gold-city.webp' }) {
  const host = useRef(null);
  const [data, setData] = useState(null);
  const [count, setCount] = useState(getCount);
  const [inView, setInView] = useState(true);
  const [visible, setVisible] = useState(() => !document.hidden);
  const [lost, setLost] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      try {
        setData(makeMask(img));
      } catch {
        setData(null);
      }
    };
    img.onerror = () => { if (!cancelled) setData(null); };
    img.src = imageSrc;
    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
    };
  }, [imageSrc]);

  useEffect(() => {
    const queries = [window.matchMedia('(max-width: 767px), (pointer: coarse)')];
    const updateCount = () => setCount(getCount());
    queries.forEach((q) => q.addEventListener('change', updateCount));
    const updateVisibility = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', updateVisibility);
    let io;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.01 });
      io.observe(host.current);
    }
    const el = host.current;
    const onLost = () => setLost(true);
    el.addEventListener('webglcontextlost', onLost, true);
    return () => {
      queries.forEach((q) => q.removeEventListener('change', updateCount));
      document.removeEventListener('visibilitychange', updateVisibility);
      io?.disconnect();
      el.removeEventListener('webglcontextlost', onLost, true);
    };
  }, []);

  return (
    <div ref={host} data-island-webgl="" data-particles={count} data-bloom={count > 120 ? 'true' : 'false'} data-active={inView && visible ? 'true' : 'false'}
      aria-hidden="true" className="absolute inset-0 pointer-events-none" style={{ pointerEvents: 'none' }}>
      {data && !lost && (
        <Canvas
          orthographic
          dpr={[1, 1.5]}
          frameloop={inView && visible ? 'always' : 'never'}
          gl={{ alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }}
          onCreated={({ gl }) => {
            gl.setClearColor(0x000000, 0);
            // These shaders already output display-referred colors.
            gl.outputColorSpace = LinearSRGBColorSpace;
          }}
          style={{ background: 'transparent', pointerEvents: 'none' }}
        >
          <Atmosphere data={data} count={count} />
          {count > 120 && (
            <Suspense fallback={null}>
              <LivingIslandBloom />
            </Suspense>
          )}
        </Canvas>
      )}
    </div>
  );
}
