/**
 * The app's own real-time 3D: a white scale model with soft shadows, cyan light and gold money.
 * One small engine with a few scenes, each built from the person's data.
 * Loaded on demand, so three.js is not part of the first download.
 */
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DirectionalLight,
  DoubleSide, EdgesGeometry, ExtrudeGeometry, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh,
  LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  NeutralToneMapping, OctahedronGeometry, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  Points, PointsMaterial, Raycaster, Scene, ShadowMaterial, Shape, SphereGeometry, TorusGeometry, Vector2,
  Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const CYAN = 0x12c2d6;

function materials() {
  const clay = (color, roughness = 0.72) => new MeshStandardMaterial({ color, roughness, metalness: 0.02 });
  return {
    white: clay(0xf6f8fc),
    ground: clay(0xdfe5ee),
    road: clay(0xb9c3d3, 0.9),
    wall: clay(0xc3d2e6, 0.35),
    green: clay(0xbfe3da, 0.85),
    dark: clay(0x59677f, 0.5),
    cyan: new MeshStandardMaterial({ color: CYAN, emissive: CYAN, emissiveIntensity: 0.45, roughness: 0.3 }),
    gold: new MeshStandardMaterial({ color: 0xf0b640, metalness: 0.85, roughness: 0.26 }),
    glass: new MeshPhysicalMaterial({ color: 0x8fd8ee, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.3, side: DoubleSide, depthWrite: false }),
  };
}
const paint = (color, extra) => new MeshStandardMaterial({ color: new Color(color), roughness: 0.34, metalness: 0.08, ...extra });

const add = (parent, geo, mat, x = 0, y = 0, z = 0) => {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = !mat.transparent;
  m.receiveShadow = true;
  parent.add(m);
  return m;
};
/** A soft-edged block standing on height `y`. */
const block = (parent, mat, w, h, d, x = 0, y = 0, z = 0, r = 0.03) =>
  add(parent, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 3, h / 3, d / 3)), mat, x, y + h / 2, z);
const disc = (parent, mat, r, h, x = 0, y = 0, z = 0, sides = 40) => add(parent, new CylinderGeometry(r, r, h, sides), mat, x, y + h / 2, z);
const circle = (parent, color, r, y, opacity = 0.9, tube = 0.014) => {
  const m = add(parent, new TorusGeometry(r, tube, 6, 96), new MeshBasicMaterial({ color, transparent: true, opacity }), 0, y, 0);
  m.rotation.x = Math.PI / 2;
  return m;
};
/** Many copies of one shape in a single draw call. `spots` are [x, y, z, sx, sy, sz]. */
function many(parent, geo, mat, spots) {
  const inst = new InstancedMesh(geo, mat, spots.length);
  const m = new Matrix4();
  spots.forEach(([x, y, z, sx = 1, sy = 1, sz = 1], i) => inst.setMatrixAt(i, m.makeScale(sx, sy, sz).setPosition(x, y, z)));
  inst.castShadow = inst.receiveShadow = true;
  parent.add(inst);
  return inst;
}
const trees = (parent, M, spots) => {
  many(parent, new IcosahedronGeometry(0.085, 1), M.white, spots.map(([x, z, k = 1]) => [x, 0.14 * k, z, k, k * 1.1, k]));
  many(parent, new CylinderGeometry(0.012, 0.016, 0.1, 6), M.dark, spots.map(([x, z]) => [x, 0.05, z]));
};
/** The raised board every scene stands on. */
function board(root, M, size = 3.7) {
  block(root, M.white, size + 0.3, 0.14, size + 0.3, 0, -0.34, 0, 0.06);
  block(root, M.cyan, size + 0.06, 0.035, size + 0.06, 0, -0.2, 0, 0.015);
  block(root, M.ground, size, 0.17, size, 0, -0.17, 0, 0.05);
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
  root.add(new Points(geo, new PointsMaterial({ color: CYAN, size: 0.035, transparent: true, opacity: 0.6, depthWrite: false })));
  return (t) => {
    const p = geo.attributes.position;
    for (let i = 0; i < n; i++) p.setY(i, (((i * 0.618) % 1) * height + t * 0.14) % height);
    p.needsUpdate = true;
  };
}

/** A tower with floor ledges and window posts, a coloured crown and a lit footing. */
function tower(parent, M, { w, h, color, x, z }) {
  const lot = new Group();
  lot.position.set(x, 0, z);
  parent.add(lot);
  block(lot, M.white, 0.9, 0.05, 0.9, 0, 0, 0, 0.02);
  const foot = block(lot, paint(color, { emissive: new Color(color), emissiveIntensity: 0.35 }), w + 0.16, 0.04, w + 0.16, 0, 0.05, 0, 0.015);
  const body = new Group();
  body.position.y = 0.09;
  lot.add(body);
  const wall = paint(0xbccce2);
  const core = add(body, new BoxGeometry(w - 0.06, h, w - 0.06), wall, 0, h / 2, 0);
  const floors = Math.max(2, Math.round(h / 0.13));
  const ledge = paint(0xf6f8fc, { roughness: 0.7 });
  many(body, new BoxGeometry(w, 0.028, w), ledge, Array.from({ length: floors }, (_, i) => [0, (h * (i + 1)) / floors - 0.014, 0]));
  const posts = [];
  for (let i = 0; i <= 4; i++) {
    const at = -w / 2 + (w * i) / 4;
    for (const side of [-w / 2 + 0.012, w / 2 - 0.012]) posts.push([at, h / 2, side], [side, h / 2, at]);
  }
  many(body, new BoxGeometry(0.022, h, 0.022), ledge, posts);
  const crown = paint(color, { emissive: new Color(color), emissiveIntensity: 0.25 });
  block(body, crown, w + 0.04, 0.06, w + 0.04, 0, h, 0, 0.02);
  block(body, M.white, w * 0.55, 0.07, w * 0.4, -w * 0.1, h + 0.06, -w * 0.1);
  disc(body, M.white, 0.05, 0.08, w * 0.25, h + 0.06, w * 0.22, 12);
  return { lot, body, core, lit: [wall, ledge, crown], foot, top: h + 0.2 };
}

/** Each builder fills `root` and returns { picks, tick, first }. `picks` carry userData.info and userData.mark. */
const BUILDERS = {
  // The bare board, for the still behind drawn page scenes (scripts/make-v41-plinth.mjs).
  plinth(root, M) {
    board(root, M, 3.2);
    return { picks: [], tick() {} };
  },

  // A district of this month's money: the bank in the middle, one tower per spending category around it.
  city(root, M, d) {
    const R = 1.06; // distance between lots
    board(root, M, 3.7);
    // Streets with lane marks.
    const dashes = [];
    for (const at of [-R / 2, R / 2]) {
      block(root, M.road, 0.16, 0.012, 3.66, at, -0.002, 0, 0.004);
      block(root, M.road, 3.66, 0.013, 0.16, 0, -0.002, at, 0.004);
      for (let k = -1.7; k <= 1.7; k += 0.2) dashes.push([at, 0.012, k, 1, 1, 6], [k, 0.012, at, 6, 1, 1]);
    }
    many(root, new BoxGeometry(0.012, 0.004, 0.012), M.white, dashes);

    const picks = [];
    const rise = [];
    const towers = d.towers || [];
    const top = Math.max(1, ...towers.map((t) => t.value));

    // The bank: today's spendable money, a gold coin turning over it.
    block(root, M.white, 0.9, 0.05, 0.9);
    block(root, M.white, 0.74, 0.06, 0.62, 0, 0.05);
    const hall = block(root, M.white, 0.6, 0.3, 0.34, 0, 0.11, -0.07);
    const columns = [];
    for (let i = 0; i < 5; i++) columns.push([-0.26 + i * 0.13, 0.26, 0.18]);
    many(root, new CylinderGeometry(0.028, 0.032, 0.3, 12), M.white, columns);
    block(root, M.white, 0.68, 0.06, 0.52, 0, 0.41);
    const roof = add(root, new CylinderGeometry(0.02, 0.4, 0.17, 4), M.cyan, 0, 0.555, 0);
    roof.rotation.y = Math.PI / 4;
    roof.scale.z = 0.72;
    const coin = new Group();
    coin.position.y = 1.0;
    root.add(coin);
    add(coin, new CylinderGeometry(0.2, 0.2, 0.055, 40), M.gold).rotation.x = Math.PI / 2;
    add(coin, new TorusGeometry(0.135, 0.018, 8, 40), M.gold, 0, 0, 0.03);
    const coinRing = circle(root, CYAN, 0.32, 1.0, 0.7, 0.008);
    hall.userData = { info: d.core, mark: { x: 0, z: 0, w: 0.8, h: 0.66, top: 1.25, box: false } };
    picks.push(hall);

    // Six lots around it for the six biggest categories.
    const LOTS = [[-R, -R], [0, -R], [R, -R], [-R, 0], [R, 0], [-R, R]];
    const WIDTH = [0.5, 0.44, 0.52, 0.46, 0.48, 0.42];
    let first = hall;
    LOTS.forEach(([x, z], i) => {
      const t = towers[i];
      if (!t) {
        // An empty lot waiting to be built on.
        block(root, M.white, 0.9, 0.05, 0.9, x, 0, z, 0.02);
        block(root, M.green, 0.62, 0.02, 0.62, x, 0.05, z, 0.01);
        trees(root, M, [[x - 0.17, z - 0.12], [x + 0.16, z + 0.15, 1.25], [x + 0.12, z - 0.18, 0.8]]);
        return;
      }
      const h = 0.3 + 1.25 * Math.sqrt(t.value / top);
      const made = tower(root, M, { w: WIDTH[i], h, color: t.color, x, z });
      made.core.userData = { info: t, lit: made.lit, mark: { x, z, w: WIDTH[i] + 0.12, h: h + 0.2, top: made.top + 0.09 } };
      picks.push(made.core);
      made.body.scale.y = 0.001;
      rise.push([made.body, 0.15 + i * 0.1]);
      if (first === hall) first = made.core;
    });

    // The other two lots: a park with a pond, and homes that appear as entries are recorded.
    block(root, M.white, 0.9, 0.05, 0.9, 0, 0, R, 0.02);
    block(root, M.green, 0.8, 0.02, 0.8, 0, 0.05, R, 0.01);
    disc(root, M.white, 0.22, 0.03, 0.08, 0.06, R);
    disc(root, M.cyan, 0.17, 0.035, 0.08, 0.06, R);
    block(root, M.white, 0.9, 0.05, 0.9, R, 0, R, 0.02);
    const homes = Math.max(1, Math.min(9, Math.ceil((d.entries || 0) / 3)));
    for (let i = 0; i < homes; i++) {
      const x = R + ((i % 3) - 1) * 0.26;
      const z = R + (Math.floor(i / 3) - 1) * 0.26;
      block(root, M.white, 0.17, 0.12 + (i % 3) * 0.035, 0.17, x, 0.05, z, 0.015);
      block(root, i % 4 === 1 ? M.cyan : M.wall, 0.19, 0.025, 0.19, x, 0.17 + (i % 3) * 0.035, z, 0.008);
    }
    const green = [[-0.33, R - 0.3], [-0.31, R + 0.02, 1.2], [-0.29, R + 0.31, 0.85], [0.33, R + 0.3], [0.34, R - 0.29, 0.9], [R + 0.27, -R + 1.25]];
    for (let k = -1.62; k <= 1.65; k += 0.27) if (Math.abs(Math.abs(k) - R / 2) > 0.18) green.push([k, 1.75, 0.65], [-1.75, k, 0.65], [k, -1.75, 0.65], [1.75, k, 0.65]);
    trees(root, M, green);

    // Traffic: a few cars circling the streets.
    const cars = Array.from({ length: 8 }, (_, i) => {
      const car = block(root, i % 3 === 0 ? M.cyan : i % 3 === 1 ? M.gold : M.dark, 0.13, 0.055, 0.07, 0, 0.012, 0, 0.018);
      return [car, i % 2 ? R / 2 : -R / 2, i < 4, (i * 0.91) % 3.4];
    });
    const drift = motes(root, 24, 1.9, 2.2);
    return {
      picks,
      first,
      tick(t, age) {
        coin.rotation.y = t * 1.2;
        coin.position.y = 1.0 + Math.sin(t * 1.6) * 0.05;
        coinRing.rotation.x = Math.PI / 2 + Math.sin(t * 0.8) * 0.3;
        coinRing.position.y = coin.position.y;
        for (const [body, delay] of rise) {
          const k = Math.min(1, Math.max(0, (age - delay) / 0.9));
          body.scale.y = Math.max(0.001, 1 - (1 - k) ** 3);
        }
        cars.forEach(([car, lane, alongX, from], i) => {
          const at = ((from + t * (0.22 + (i % 3) * 0.05)) % 3.4) - 1.7;
          car.position.x = alongX ? at : lane + 0.04;
          car.position.z = alongX ? lane + 0.04 : -at;
          car.rotation.y = alongX ? 0 : Math.PI / 2;
        });
        drift(t);
      },
    };
  },

  // Money in and money out this month as two glossy ribbons, daily spending as glass columns.
  graph(root, M, d) {
    board(root, M, 3.4);
    const picks = [];
    const n = d.income.length; // one point a day, month to date
    const cols = d.days.length;
    const X = (i, of = n) => -1.35 + (2.7 * i) / Math.max(1, of - 1);
    const top = Math.max(1, ...d.income, ...d.expense);
    const rise = [];
    const ribbon = (values, color, z, info) => {
      const shape = new Shape();
      shape.moveTo(X(0), 0);
      const Y = (v) => 0.07 + 1.25 * (v / top);
      shape.lineTo(X(0), Y(values[0]));
      for (let i = 1; i < n; i++) {
        const mid = (X(i - 1) + X(i)) / 2;
        shape.bezierCurveTo(mid, Y(values[i - 1]), mid, Y(values[i]), X(i), Y(values[i]));
      }
      shape.lineTo(X(n - 1), 0);
      const geo = new ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.028, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 10 });
      const mat = paint(color, { roughness: 0.22, emissive: new Color(color), emissiveIntensity: 0.14 });
      const m = add(root, geo, mat, 0, 0, z);
      m.userData = { info, lit: [mat], mark: { x: X(n - 1), z: z + 0.1, w: 0.3, h: Y(values[n - 1]), top: Y(values[n - 1]) + 0.08 } };
      m.scale.y = 0.001;
      rise.push([m, rise.length * 0.18]);
      picks.push(m);
      return m;
    };
    ribbon(d.income, 0x16c4b4, -0.34, d.inInfo);
    const out = ribbon(d.expense, 0x8a5cf0, 0.1, d.outInfo);
    const most = Math.max(1, ...d.days.map((x) => x.value));
    const glass = paint(0x8fb8f0, { transparent: true, opacity: 0.62, roughness: 0.12 });
    d.days.forEach((day, i) => {
      const bar = block(root, glass.clone(), Math.min(0.12, 2.2 / cols), 0.1 + 1.0 * (day.value / most), 0.12, X(i, cols), 0, -0.95);
      bar.userData = { info: day, lit: [bar.material], mark: { x: X(i, cols), z: -0.95, w: 0.2, h: 0.1 + day.value / most, top: 0.2 + day.value / most } };
      picks.push(bar);
    });
    // One ring per big category, its arc showing the share of this month's spending.
    (d.shares || []).slice(0, 3).forEach((c, i) => {
      const x = -0.95 + i * 0.95;
      add(root, new TorusGeometry(0.23, 0.062, 14, 48), M.white, x, 0.065, 1.02).rotation.x = Math.PI / 2;
      const arc = add(root, new TorusGeometry(0.23, 0.075, 14, 48, Math.max(0.15, c.share) * Math.PI * 2), paint(c.color), x, 0.09, 1.02);
      arc.rotation.x = -Math.PI / 2;
      arc.userData = { info: c, mark: { x, z: 1.02, w: 0.6, h: 0.2, top: 0.3 } };
      picks.push(arc);
    });
    return {
      picks,
      first: out,
      tick(t, age) {
        for (const [m, delay] of rise) {
          const k = Math.min(1, Math.max(0, (age - delay) / 1));
          m.scale.y = Math.max(0.001, 1 - (1 - k) ** 3);
        }
      },
    };
  },

  // A strongroom with one stack of coins per wallet around it.
  vault(root, M, d) {
    board(root, M, 3.4);
    disc(root, M.white, 1.0, 0.08);
    circle(root, CYAN, 0.92, 0.09, 1, 0.016);
    const core = block(root, M.white, 1.05, 1.0, 0.9, 0, 0.08, 0, 0.14);
    block(root, M.cyan, 1.09, 0.04, 0.94, 0, 0.26, 0, 0.015);
    const wheel = new Group();
    wheel.position.set(0, 0.66, 0.47);
    root.add(wheel);
    add(wheel, new TorusGeometry(0.27, 0.04, 10, 40), M.gold);
    for (let i = 0; i < 3; i++) add(wheel, new CylinderGeometry(0.022, 0.022, 0.56, 8), M.gold).rotation.z = (i * Math.PI) / 3;
    add(wheel, new SphereGeometry(0.08, 16, 12), M.cyan);
    core.userData = { info: d.core, mark: { x: 0, z: 0, w: 1.2, h: 1.0, top: 1.16 } };
    const picks = [core];
    const items = (d.wallets || []).slice(0, 5);
    const top = Math.max(1, ...items.map((w) => w.value));
    items.forEach((w, i) => {
      const a = (i / Math.max(1, items.length)) * Math.PI * 2 + 0.5;
      const x = Math.cos(a) * 1.35;
      const z = Math.sin(a) * 1.35;
      const n = 1 + Math.round(8 * Math.sqrt(Math.max(0, w.value) / top));
      disc(root, paint(w.color, { emissive: new Color(w.color), emissiveIntensity: 0.3 }), 0.31, 0.04, x, 0, z);
      for (let k = 0; k < n; k++) {
        const coin = disc(root, M.gold, 0.23, 0.07, x, 0.04 + k * 0.085, z, 28);
        coin.userData = { info: w, mark: { x, z, w: 0.62, h: n * 0.085, top: 0.12 + n * 0.085 } };
        picks.push(coin);
      }
    });
    trees(root, M, [[-1.45, -1.45], [-1.22, -1.5, 0.8], [1.45, 1.45], [1.5, 1.2, 0.8], [-1.48, 1.45, 1.1], [1.45, -1.48]]);
    const drift = motes(root, 20, 1.8, 2.2);
    return {
      picks,
      tick(t) {
        wheel.rotation.z = t * 0.5;
        drift(t);
      },
    };
  },

  // A crystal that fills with gold up to the share of the saving goals reached.
  crystal(root, M, d) {
    board(root, M, 2.9);
    disc(root, M.white, 1.05, 0.1);
    disc(root, M.cyan, 0.85, 0.03, 0, 0.1);
    disc(root, M.white, 0.72, 0.14, 0, 0.1);
    const H = 2.0;
    const shell = add(root, new CylinderGeometry(0.56, 0.56, H, 6), M.glass, 0, 0.26 + H / 2, 0);
    shell.userData = { info: d.core, mark: { x: 0, z: 0, w: 1.3, h: H, top: 0.26 + H + 0.1 } };
    shell.add(new LineSegments(new EdgesGeometry(shell.geometry), new LineBasicMaterial({ color: 0x2aa9c4, transparent: true, opacity: 0.8 })));
    const pct = Math.max(0.04, Math.min(1, d.pct || 0));
    const fill = add(root, new CylinderGeometry(0.49, 0.49, H * pct, 6), paint(0xffc24a, { metalness: 0.5, emissive: 0x9a6200, emissiveIntensity: 0.4 }), 0, 0.26 + (H * pct) / 2, 0);
    for (let i = 1; i < 4; i++) add(root, new TorusGeometry(0.565, 0.012, 6, 6), M.gold, 0, 0.26 + (H * i) / 4, 0).rotation.set(Math.PI / 2, 0, Math.PI / 2);
    const cap = add(root, new OctahedronGeometry(0.24), M.gold, 0, 0.26 + H + 0.38, 0);
    trees(root, M, [[-1.2, -1.2], [1.2, 1.2], [-1.25, 1.15, 0.8], [1.15, -1.22, 1.2]]);
    const drift = motes(root, 30, 1.4, 2.8);
    return {
      picks: [shell],
      tick(t, age) {
        const k = 1 - (1 - Math.min(1, age / 1.4)) ** 3;
        fill.scale.y = Math.max(0.001, k);
        fill.position.y = 0.26 + (H * pct * k) / 2;
        cap.rotation.y = t;
        cap.position.y = 0.26 + H + 0.38 + Math.sin(t * 1.5) * 0.06;
        drift(t);
      },
    };
  },

  // The assistant: a lit core inside a glass sphere, with data orbiting it.
  orb(root, M, d) {
    board(root, M, 2.9);
    disc(root, M.white, 0.95, 0.1);
    disc(root, M.cyan, 0.7, 0.03, 0, 0.1);
    disc(root, M.white, 0.55, 0.16, 0, 0.1);
    const ball = new Group();
    ball.position.y = 1.45;
    root.add(ball);
    const core = add(ball, new IcosahedronGeometry(0.42, 0), paint(0x34cde8, { emissive: 0x0b85a6, emissiveIntensity: 0.6 }));
    ball.add(new LineSegments(new EdgesGeometry(new IcosahedronGeometry(0.66, 1)), new LineBasicMaterial({ color: 0xc9902a, transparent: true, opacity: 0.8 })));
    const wire = ball.children[ball.children.length - 1];
    const glass = add(ball, new SphereGeometry(0.88, 40, 28), M.glass);
    glass.userData = { info: d.core, mark: { x: 0, z: 0, w: 1.8, h: 1.7, top: 2.4 } };
    const orbits = [[1.15, 0.3, CYAN], [1.32, -0.55, 0xc9902a], [1.48, 0.9, 0x8a5cf0]].map(([r, tilt, color]) => {
      const g = new Group();
      g.rotation.set(tilt, 0, tilt / 2);
      ball.add(g);
      circle(g, color, r, 0, 0.7, 0.009);
      return [add(g, new SphereGeometry(0.075, 14, 12), paint(color)), r];
    });
    trees(root, M, [[-1.2, -1.2], [1.2, 1.2], [-1.25, 1.15, 0.8], [1.15, -1.22, 1.2]]);
    const drift = motes(root, 36, 1.5, 2.8);
    return {
      picks: [glass],
      tick(t, age, busy) {
        const speed = busy ? 3.2 : 1;
        core.rotation.set(t * 0.6 * speed, t * 0.8 * speed, 0);
        wire.rotation.y = -t * 0.35 * speed;
        core.scale.setScalar(1 + Math.sin(t * 2.4 * speed) * 0.08);
        orbits.forEach(([dot, r], i) => dot.position.set(Math.cos(t * (0.8 + i * 0.25) * speed + i) * r, 0, Math.sin(t * (0.8 + i * 0.25) * speed + i) * r));
        ball.position.y = 1.45 + Math.sin(t * 1.2) * 0.06;
        drift(t);
      },
    };
  },
};

/** Per scene: half the width and half the height to keep in view, the height looked at, and the camera's elevation. */
const FRAMING = {
  plinth: [2.55, 1.6, -0.1, 33],
  city: [2.8, 2.15, 0.25, 36],
  graph: [2.25, 1.65, 0.45, 24],
  vault: [2.3, 1.55, 0.3, 32],
  crystal: [2.0, 1.95, 1.1, 22],
  orb: [2.0, 1.75, 1.0, 22],
};

/**
 * Draws one scene into `canvas`. Drag sideways to turn it, tap an object to read it.
 * The chosen object glows, and `onAnchor(x, y)` follows its top so a label can sit there.
 * Returns { dispose, setBusy }.
 */
export function mountScene(canvas, { variant, data, onPick, onAnchor, stopped }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  // Shadows are redrawn every other frame: the model turns slowly enough that this is not seen.
  renderer.shadowMap.autoUpdate = false;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.45;
  const key = new DirectionalLight(0xfff1dc, 2.1);
  key.position.set(-3.5, 6, 2.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 16 });
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.015;
  scene.add(key, new HemisphereLight(0xeaf4ff, 0x8695b0, 0.85));
  // The soft shadow the whole board casts on the page behind it.
  const floor = new Mesh(new PlaneGeometry(14, 14), new ShadowMaterial({ opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.62;
  floor.receiveShadow = true;
  scene.add(floor);

  const root = new Group();
  scene.add(root);
  const M = materials();
  const built = BUILDERS[variant](root, M, data);

  const [halfW, halfH, look, lift] = FRAMING[variant];
  const camera = new PerspectiveCamera(22, 1, 0.1, 80);

  // A halo of light around whatever is chosen.
  const halo = new Group();
  halo.visible = false;
  root.add(halo);
  const haloBox = add(halo, new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.14, depthWrite: false, blending: AdditiveBlending }));
  const haloEdge = new LineSegments(new EdgesGeometry(haloBox.geometry), new LineBasicMaterial({ color: 0x00b4d8 }));
  halo.add(haloEdge);
  let chosen = null;
  const choose = (mesh) => {
    for (const m of chosen?.userData.lit || []) {
      if (m.userData.was) { m.emissive.copy(m.userData.was[0]); m.emissiveIntensity = m.userData.was[1]; }
    }
    chosen = mesh || null;
    for (const m of chosen?.userData.lit || []) {
      m.userData.was = [m.emissive.clone(), m.emissiveIntensity];
      m.emissive.set(CYAN);
      m.emissiveIntensity = 0.42;
    }
    const mark = chosen?.userData.mark;
    halo.visible = Boolean(mark) && mark.box !== false;
    if (mark) {
      halo.position.set(mark.x, mark.h / 2 + 0.05, mark.z);
      halo.scale.set(mark.w, mark.h, mark.w);
    }
    onPick?.(chosen?.userData.info || null);
    dirty = true;
  };
  const point = new Vector3();
  const follow = () => {
    const mark = chosen?.userData.mark;
    if (!mark || !onAnchor) return;
    point.set(mark.x, mark.top, mark.z).applyMatrix4(root.matrixWorld).project(camera);
    onAnchor(((point.x + 1) / 2) * canvas.clientWidth, ((1 - point.y) / 2) * canvas.clientHeight);
  };

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sway = variant === 'graph';
  let angle = sway ? -0.42 : Math.PI / 4 - 0.12;
  let spin = still || sway ? 0 : 0.05;
  let drag = null;
  let busy = false;
  let seen = true;
  let raf = 0;
  let last = 0;
  let age = still ? 9 : 0;
  let clock = 0;
  let frames = 0;
  let dirty = true;

  const fit = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Pull back until both the width and the height fit.
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(halfW / (tan * camera.aspect), halfH / tan);
    const rad = (lift * Math.PI) / 180;
    camera.position.set(0, look + dist * Math.sin(rad), dist * Math.cos(rad));
    camera.lookAt(0, look, 0);
    camera.updateProjectionMatrix();
    dirty = true;
  };

  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const gap = Math.min(0.5, (now - last) / 1000);
    const dt = Math.min(0.1, gap);
    // About 30 frames a second is smooth for slow motion and easy on the battery.
    if (dt < 0.03) return;
    last = now;
    if (!seen || document.hidden || stopped?.()) return;
    if (still && !dirty) return;
    if (!still) {
      clock += dt;
      // The build-up runs on real time, so it finishes on a slow phone too.
      age += gap;
      if (!drag) {
        angle += spin * dt;
        spin += ((sway ? 0 : 0.05) - spin) * Math.min(1, dt * 1.5);
        if (sway) angle += (-0.42 + Math.sin(clock * 0.35) * 0.14 - angle) * Math.min(1, dt * 0.8);
      }
    }
    root.rotation.y = angle;
    built.tick(clock, age, busy);
    frames += 1;
    renderer.shadowMap.needsUpdate = dirty || age < 2.5 || frames % 2 === 0;
    renderer.render(scene, camera);
    follow();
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
    choose(hit?.object);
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
  choose(built.first);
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
