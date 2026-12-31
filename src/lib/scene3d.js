/**
 * The app's own real-time 3D: black marble hex plinths, gold trim, cyan light.
 * One small engine with a few scenes, each built from the person's data.
 * Loaded on demand, so three.js is not part of the first download.
 */
import {
  ACESFilmicToneMapping, AdditiveBlending, AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture,
  Color, CylinderGeometry, DirectionalLight, DoubleSide, EdgesGeometry, Group, IcosahedronGeometry,
  LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  OctahedronGeometry, PerspectiveCamera, PMREMGenerator, Points, PointsMaterial, Raycaster, Scene,
  SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const CYAN = 0x5fdcff;
const GOLD = 0xe4b75a;

function marbleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#141b2c';
  g.fillRect(0, 0, 256, 256);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = `rgba(190, 210, 245, ${0.07 + rnd() * 0.22})`;
    g.lineWidth = 0.5 + rnd() * 1.3;
    let x = rnd() * 256;
    let y = rnd() * 256;
    let a = rnd() * 6.28;
    g.beginPath();
    g.moveTo(x, y);
    for (let j = 0; j < 14; j++) {
      a += (rnd() - 0.5) * 1.3;
      x += Math.cos(a) * 14;
      y += Math.sin(a) * 14;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function materials() {
  return {
    marble: new MeshStandardMaterial({ map: marbleTexture(), metalness: 0.35, roughness: 0.22 }),
    obsidian: new MeshStandardMaterial({ color: 0x1a2236, metalness: 0.75, roughness: 0.2 }),
    gold: new MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.24 }),
    cyan: new MeshBasicMaterial({ color: CYAN }),
    glass: new MeshPhysicalMaterial({ color: 0x9fe8ff, metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.22, side: DoubleSide, depthWrite: false }),
  };
}

const add = (parent, geo, mat, y = 0) => {
  const m = new Mesh(geo, mat);
  m.position.y = y;
  parent.add(m);
  return m;
};
/** A hexagonal slab with its top face at `top`. */
const hex = (parent, mat, r, h, top, sides = 6) => add(parent, new CylinderGeometry(r, r * 1.03, h, sides), mat, top - h / 2);
const hexRing = (parent, mat, r, y, tube = 0.025, sides = 6) => {
  const m = add(parent, new TorusGeometry(r, tube, 6, sides), mat, y);
  m.rotation.x = Math.PI / 2;
  // Line the ring's corners up with the cylinder's.
  m.rotation.z = Math.PI / 6 + Math.PI / 3;
  return m;
};
const circle = (parent, color, r, y, opacity = 0.9, tube = 0.012) => {
  const m = add(parent, new TorusGeometry(r, tube, 6, 96), new MeshBasicMaterial({ color, transparent: true, opacity }), y);
  m.rotation.x = Math.PI / 2;
  return m;
};

function plinth(root, M, r = 2.5) {
  hex(root, M.obsidian, r + 0.22, 0.22, -0.34);
  hexRing(root, M.gold, r + 0.23, -0.34, 0.03);
  hex(root, M.marble, r, 0.34, 0);
  hexRing(root, M.gold, r, 0, 0.035);
  hexRing(root, M.cyan, r * 0.8, 0.008, 0.014);
}

function motes(root, n, radius, height) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996;
    const d = radius * Math.sqrt((i + 0.5) / n);
    pos.set([Math.cos(a) * d, ((i * 0.618) % 1) * height, Math.sin(a) * d], i * 3);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  const points = new Points(geo, new PointsMaterial({ color: 0x9fe8ff, size: 0.045, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false }));
  root.add(points);
  return (t) => {
    const p = geo.attributes.position;
    for (let i = 0; i < n; i++) p.setY(i, (((i * 0.618) % 1) * height + t * 0.18) % height);
    p.needsUpdate = true;
  };
}

/** Each builder fills `root` and returns { picks, tick }. `picks` are tappable meshes carrying userData.info. */
const BUILDERS = {
  // The bare plinth, for the still behind drawn page scenes (scripts/make-v40-plinth.mjs).
  plinth(root, M) {
    plinth(root, M);
    return { picks: [], tick() {} };
  },

  // A skyline of this month's spending: one tower per category, taller for more money.
  city(root, M, d) {
    plinth(root, M);
    const picks = [];
    const rise = [];
    // The core: today's spendable money, as a floating crystal over a gold dais.
    hex(root, M.obsidian, 0.62, 0.3, 0.3);
    hexRing(root, M.gold, 0.62, 0.3);
    const core = add(root, new OctahedronGeometry(0.42), new MeshStandardMaterial({ color: 0xffd776, metalness: 1, roughness: 0.12, emissive: 0x8a5a00, emissiveIntensity: 0.7 }), 1.25);
    core.scale.y = 1.5;
    core.userData.info = d.core;
    picks.push(core);
    const halo = circle(root, CYAN, 0.68, 1.25, 0.8);
    const towers = d.towers || [];
    const top = Math.max(1, ...towers.map((t) => t.value));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const g = new Group();
      g.position.set(Math.cos(a) * 1.55, 0, Math.sin(a) * 1.55);
      root.add(g);
      const t = towers[i];
      if (!t) {
        // An empty lot waiting to be built on.
        hex(g, M.obsidian, 0.34, 0.08, 0.08);
        hexRing(g, M.cyan, 0.34, 0.085, 0.01);
        continue;
      }
      const h = 0.45 + 1.55 * Math.sqrt(t.value / top);
      const body = new Group();
      g.add(body);
      const shaft = hex(body, M.obsidian, 0.34, h, h);
      shaft.userData.info = t;
      picks.push(shaft);
      for (let y = 0.22; y < h - 0.08; y += 0.22) hexRing(body, new MeshBasicMaterial({ color: new Color(t.color), transparent: true, opacity: 0.55 }), 0.352, y, 0.008);
      hexRing(body, M.gold, 0.34, h, 0.026);
      hex(body, new MeshStandardMaterial({ color: new Color(t.color), emissive: new Color(t.color), emissiveIntensity: 0.9 }), 0.2, 0.07, h + 0.07);
      body.scale.y = 0.001;
      rise.push([body, i * 0.09]);
      const link = add(root, new CylinderGeometry(0.012, 0.012, 1.1, 5), M.cyan, 0.02);
      link.position.set(Math.cos(a) * 0.95, 0.012, Math.sin(a) * 0.95);
      link.rotation.set(0, -a, Math.PI / 2);
    }
    // One small gold block on the rim for every entry recorded, so the city grows with use.
    for (let i = 0; i < Math.min(d.entries || 0, 30); i++) {
      const a = (i / 30) * Math.PI * 2;
      hex(root, M.gold, 0.05, 0.08 + (i % 3) * 0.05, 0.08 + (i % 3) * 0.05).position.set(Math.cos(a) * 2.12, (0.08 + (i % 3) * 0.05) / 2, Math.sin(a) * 2.12);
    }
    const drift = motes(root, 46, 2.2, 2.6);
    return {
      picks,
      tick(t, age) {
        core.rotation.y = t * 0.9;
        core.position.y = 1.25 + Math.sin(t * 1.6) * 0.07;
        halo.rotation.x = Math.PI / 2 + Math.sin(t * 0.8) * 0.35;
        for (const [body, delay] of rise) {
          const k = Math.min(1, Math.max(0, (age - delay) / 0.9));
          body.scale.y = Math.max(0.001, 1 - (1 - k) ** 3);
        }
        drift(t);
      },
    };
  },

  // One floating gold-rimmed disc stack per wallet around a hex strongroom.
  vault(root, M, d) {
    plinth(root, M);
    const core = new Group();
    core.position.y = 0.95;
    root.add(core);
    const body = hex(core, M.obsidian, 0.85, 1.1, 0.55);
    body.userData.info = d.core;
    hexRing(core, M.gold, 0.86, 0.55, 0.05);
    hexRing(core, M.gold, 0.88, -0.55, 0.05);
    hexRing(core, M.cyan, 0.88, 0, 0.016);
    const wheel = new Group();
    wheel.position.set(0, 0, 0.78);
    core.add(wheel);
    add(wheel, new TorusGeometry(0.3, 0.045, 10, 40), M.gold);
    for (let i = 0; i < 3; i++) add(wheel, new CylinderGeometry(0.025, 0.025, 0.62, 8), M.gold).rotation.z = (i * Math.PI) / 3;
    add(wheel, new SphereGeometry(0.08, 16, 12), M.cyan);
    const picks = [body];
    const items = (d.wallets || []).slice(0, 5);
    const top = Math.max(1, ...items.map((w) => w.value));
    const stacks = items.map((w, i) => {
      const a = (i / Math.max(1, items.length)) * Math.PI * 2 + 0.5;
      const g = new Group();
      g.position.set(Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75);
      root.add(g);
      const n = 1 + Math.round(7 * Math.sqrt(Math.max(0, w.value) / top));
      for (let k = 0; k < n; k++) {
        const coin = add(g, new CylinderGeometry(0.27, 0.27, 0.085, 32), M.gold, 0.06 + k * 0.115);
        coin.userData.info = w;
        picks.push(coin);
      }
      circle(g, new Color(w.color), 0.36, 0.02, 1, 0.018);
      return g;
    });
    const ring = circle(root, CYAN, 1.3, 0.95, 0.5);
    const drift = motes(root, 30, 2.2, 2.4);
    return {
      picks,
      tick(t) {
        core.position.y = 0.95 + Math.sin(t * 1.3) * 0.08;
        wheel.rotation.z = t * 0.5;
        ring.rotation.x = Math.PI / 2 + Math.sin(t * 0.7) * 0.25;
        stacks.forEach((g, i) => { g.position.y = 0.06 + Math.sin(t * 1.7 + i * 1.4) * 0.05; });
        drift(t);
      },
    };
  },

  // A crystal that fills with gold light up to the share of the saving goals reached.
  crystal(root, M, d) {
    plinth(root, M, 2.0);
    hex(root, M.obsidian, 0.9, 0.26, 0.26);
    hexRing(root, M.gold, 0.9, 0.26);
    const H = 2.2;
    const shell = add(root, new CylinderGeometry(0.62, 0.62, H, 6), M.glass, 0.4 + H / 2);
    shell.userData.info = d.core;
    const edges = new LineSegments(new EdgesGeometry(shell.geometry), new LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.8 }));
    shell.add(edges);
    const pct = Math.max(0.04, Math.min(1, d.pct || 0));
    const fill = add(root, new CylinderGeometry(0.54, 0.54, H * pct, 6), new MeshStandardMaterial({ color: 0xffc95a, metalness: 0.6, roughness: 0.2, emissive: 0xb87400, emissiveIntensity: 0.85 }), 0.4 + (H * pct) / 2);
    const cap = add(root, new OctahedronGeometry(0.3), M.gold, 0.4 + H + 0.45);
    for (let i = 1; i < 4; i++) hexRing(root, M.gold, 0.63, 0.4 + (H * i) / 4, 0.012);
    const shards = [0, 1, 2, 3, 4].map((i) => {
      const s = add(root, new OctahedronGeometry(0.14 + (i % 2) * 0.06), M.gold);
      return [s, (i / 5) * Math.PI * 2];
    });
    const drift = motes(root, 40, 1.6, 3.2);
    return {
      picks: [shell],
      tick(t, age) {
        const k = 1 - (1 - Math.min(1, age / 1.4)) ** 3;
        fill.scale.y = Math.max(0.001, k);
        fill.position.y = 0.4 + (H * pct * k) / 2;
        cap.rotation.y = t;
        cap.position.y = 0.4 + H + 0.45 + Math.sin(t * 1.5) * 0.07;
        shards.forEach(([s, a], i) => {
          s.position.set(Math.cos(a + t * 0.35) * 1.35, 0.9 + (i % 3) * 0.55 + Math.sin(t * 1.3 + i) * 0.1, Math.sin(a + t * 0.35) * 1.35);
          s.rotation.y = t + i;
        });
        drift(t);
      },
    };
  },

  // The assistant: a lit core inside a glass sphere, with data orbiting it.
  orb(root, M, d) {
    plinth(root, M, 2.0);
    hex(root, M.obsidian, 0.8, 0.3, 0.3);
    hexRing(root, M.gold, 0.8, 0.3);
    const ball = new Group();
    ball.position.y = 1.6;
    root.add(ball);
    const core = add(ball, new IcosahedronGeometry(0.46, 0), new MeshStandardMaterial({ color: 0x7fe4ff, metalness: 0.5, roughness: 0.15, emissive: 0x1590c8, emissiveIntensity: 0.9 }));
    const wire = new LineSegments(new EdgesGeometry(new IcosahedronGeometry(0.72, 1)), new LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.75 }));
    ball.add(wire);
    const glass = add(ball, new SphereGeometry(0.95, 40, 28), M.glass);
    glass.userData.info = d.core;
    const orbits = [[1.25, 0.3, CYAN], [1.45, -0.55, GOLD], [1.65, 0.9, CYAN]].map(([r, tilt, color]) => {
      const g = new Group();
      g.rotation.set(tilt, 0, tilt / 2);
      ball.add(g);
      circle(g, color, r, 0, 0.55, 0.008);
      const dot = add(g, new SphereGeometry(0.07, 12, 10), new MeshBasicMaterial({ color }));
      return [dot, r];
    });
    const drift = motes(root, 50, 1.8, 3.2);
    return {
      picks: [glass],
      tick(t, age, busy) {
        const speed = busy ? 3.2 : 1;
        core.rotation.set(t * 0.6 * speed, t * 0.8 * speed, 0);
        wire.rotation.y = -t * 0.35 * speed;
        core.scale.setScalar(1 + Math.sin(t * 2.4 * speed) * 0.08);
        orbits.forEach(([dot, r], i) => dot.position.set(Math.cos(t * (0.8 + i * 0.25) * speed + i) * r, 0, Math.sin(t * (0.8 + i * 0.25) * speed + i) * r));
        ball.position.y = 1.6 + Math.sin(t * 1.2) * 0.07;
        drift(t);
      },
    };
  },
};

const FRAMING = { plinth: [8.6, 4.9, 0], city: [9.3, 5.3, 0.4], vault: [8.6, 4.8, 0.5], crystal: [9.4, 3.9, 1.35], orb: [9.4, 4.0, 1.25] };

/**
 * Draws one scene into `canvas`. Drag sideways to turn it, tap an object to read it.
 * Returns { dispose, setBusy }.
 */
export function mountScene(canvas, { variant, data, onPick, stopped }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  const key = new DirectionalLight(0xffe3b0, 1.6);
  key.position.set(4, 6, 3);
  const rim = new DirectionalLight(0x4fc8ff, 1.8);
  rim.position.set(-5, 3, -4);
  scene.add(key, rim, new AmbientLight(0x8090c0, 0.35));

  const root = new Group();
  scene.add(root);
  const M = materials();
  const built = BUILDERS[variant](root, M, data);

  const [dist, height, look] = FRAMING[variant];
  const camera = new PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, height, dist);
  camera.lookAt(0, look, 0);

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let angle = 0.35;
  let spin = still ? 0 : 0.12;
  let drag = null;
  let busy = false;
  let seen = true;
  let raf = 0;
  let last = 0;
  let age = still ? 9 : 0;
  let clock = 0;
  let dirty = true;

  const fit = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the whole plinth in view on narrow stages.
    camera.zoom = Math.min(1, camera.aspect / 1.15);
    camera.updateProjectionMatrix();
    dirty = true;
  };

  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    // About 30 frames a second is smooth for slow motion and easy on the battery.
    if (dt < 0.03) return;
    last = now;
    if (!seen || document.hidden || stopped?.()) return;
    if (still && !dirty) return;
    if (!still) {
      clock += dt;
      age += dt;
      if (!drag) {
        angle += spin * dt;
        spin += (0.12 - spin) * Math.min(1, dt * 1.5);
      }
    }
    root.rotation.y = angle;
    built.tick(clock, age, busy);
    renderer.render(scene, camera);
    dirty = false;
  };

  const ray = new Raycaster();
  const down = (e) => {
    drag = { x: e.clientX, from: e.clientX, y: e.clientY, at: now() };
    canvas.setPointerCapture?.(e.pointerId);
  };
  const now = () => performance.now();
  const move = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    angle += dx * 0.011;
    spin = Math.max(-3, Math.min(3, dx * 0.2));
    drag.x = e.clientX;
    dirty = true;
  };
  const up = (e) => {
    if (!drag) return;
    const tap = Math.abs(e.clientX - drag.from) < 8 && Math.abs(e.clientY - drag.y) < 8 && now() - drag.at < 600;
    drag = null;
    if (!tap) return;
    spin = 0;
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(built.picks, false)[0];
    onPick?.(hit?.object.userData.info || null);
  };
  const cancel = () => { drag = null; };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', cancel);

  const io = new IntersectionObserver(([en]) => { seen = en.isIntersecting; dirty = true; });
  io.observe(canvas);
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  fit();
  raf = requestAnimationFrame(frame);

  return {
    setBusy(v) { busy = v; dirty = true; },
    dispose() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', cancel);
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (o.material) {
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
