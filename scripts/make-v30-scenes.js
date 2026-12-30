// Renders the page scenes (public/assets/ui/v30). Bundle with three, open in a browser, call art(name).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture;
const M = (c, ro = 0.4, me = 0, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: ro, metalness: me, side: THREE.DoubleSide, ...o });
const GOLD = () => M('#ffc244', 0.24, 1);
const at = (m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
const box = (w, h, d, m, rad = 0.05) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 5, Math.min(rad, w / 2.01, h / 2.01, d / 2.01)), m);
const cyl = (a, b, h, m, n = 48) => new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, n), m);
const ball = (a, m) => new THREE.Mesh(new THREE.SphereGeometry(a, 40, 28), m);
const tor = (a, b, m, arc = Math.PI * 2) => new THREE.Mesh(new THREE.TorusGeometry(a, b, 24, 160, arc), m);
const G = (...x) => { const g = new THREE.Group(); if (x.length) g.add(...x); return g; };
const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const plate = (w, h, d, t, side = '#ffffff', ro = 0.5, me = 0) => { const m = M(side, ro, me); const f = new THREE.MeshPhysicalMaterial({ map: t, roughness: ro, metalness: me }); return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [m, m, m, m, f, f]); };
const rr = (c, x, y, w, h, q) => { c.beginPath(); c.roundRect(x, y, w, h, q); };
const note = (a, b, val) => tex(720, 330, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.5;
  for (let i = 0; i < 26; i++) { c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, h / 2 + Math.sin(x / 60 + i * 0.35) * (20 + i * 5)); c.stroke(); }
  c.strokeStyle = 'rgba(255,240,190,.9)'; c.lineWidth = 7; rr(c, 16, 16, w - 32, h - 32, 14); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.88)'; c.beginPath(); c.arc(w / 2, h / 2, 88, 0, 7); c.fill();
  c.fillStyle = b; c.font = '700 120px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('฿', w / 2, h / 2 + 6);
  c.fillStyle = '#fff'; c.font = '700 62px sans-serif'; c.fillText(val, 108, 72); c.fillText(val, w - 108, h - 66);
});
const S = {
  fan() { // banknotes fanned out behind the card deck
    const g = G(); const pal = [['#1f9d6b', '#0b5a3e'], ['#c98b1c', '#7a4d08'], ['#0f8f86', '#07504f'], ['#7ac06a', '#2f7a35']]; const v = ['1000', '500', '100', '50'];
    const N = 13; for (let i = 0; i < N; i++) { const a = (i / (N - 1) - 0.5) * 3.7; const t = note(...pal[i % 4], v[i % 4]); t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; const p = plate(0.92, 2.1, 0.012, t, '#dfeee4', 0.55); const h = G(at(p, 0, 1.28, 0, 0, 0.1)); h.rotation.z = -a; h.position.z = i * 0.03; g.add(h); }
    return { g, w: 1040, h: 1040, fov: 24, z: 11.6, y: 0.2 };
  },
  mountain() {
    const geo = new THREE.PlaneGeometry(12, 5, 74, 30).rotateX(-Math.PI / 2); const p = geo.attributes.position; let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const pk = [[0, 0, 3.1, 1.75], [-2.4, -0.5, 1.75, 1.35], [2.5, -0.6, 1.95, 1.4], [-4.4, -0.7, 1.35, 1.3], [4.7, -0.6, 1.3, 1.4], [1.2, 0.7, 1.15, 0.8], [-1.2, 0.8, 1.0, 0.8]];
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i), y = 0; pk.forEach(([a, b, h, w]) => { const d = Math.hypot(x - a, (z - b) * 1.15) / w; y = Math.max(y, h * Math.max(0, 1 - d)); }); const e = y > 3 ? 0 : 1; p.setXYZ(i, x + (rnd() - 0.5) * 0.13 * e, y + (rnd() - 0.5) * 0.2 * e * Math.min(1, y + 0.15), z + (rnd() - 0.5) * 0.13); }
    const n = geo.toNonIndexed(); n.computeVertexNormals(); const q = n.attributes.position, col = []; const c = new THREE.Color();
    for (let i = 0; i < q.count; i += 3) { const y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3 + (rnd() - 0.5) * 0.25; c.set(y > 2.05 ? '#fff3d2' : y > 1.45 ? '#f0bd55' : y > 0.8 ? '#b9771f' : y > 0.35 ? '#7b4a17' : '#4b2d12'); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); }
    n.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(n, M('#ffffff', 0.7, 0.05, { vertexColors: true, flatShading: true }));
    const pole = cyl(0.025, 0.025, 0.75, GOLD()); const fl = new THREE.Shape(); fl.moveTo(0, 0); fl.quadraticCurveTo(0.3, 0.1, 0.62, -0.16); fl.lineTo(0, -0.36);
    const flag = new THREE.Mesh(new THREE.ExtrudeGeometry(fl, { depth: 0.02, bevelEnabled: false }), M('#e11d48', 0.45));
    return { g: G(m, at(pole, 0, 3.35, 0), at(flag, 0.02, 3.7, 0)), w: 1290, h: 600, fov: 24, z: 12.6, y: 1.62, cy: 2.5 };
  },
  gyro(k) { const R = [2.35, 1.98, 1.62][k]; const m = M(['#8b5cf6', '#d9b04c', '#38bdf8'][k], 0.16, 0.9); const g = G(tor(R, 0.055, m)); for (let i = 0; i < [3, 5, 2][k]; i++) { const a = (i / [3, 5, 2][k]) * Math.PI * 2 + k; g.add(at(ball([0.17, 0.1, 0.14][k], M(['#c4b5fd', '#ffe08a', '#a5f3fc'][k], 0.12, 0.3, { emissive: ['#7c3aed', '#a16207', '#0891b2'][k], emissiveIntensity: 0.7 })), Math.cos(a) * R, Math.sin(a) * R, 0)); } return { g, w: 760, h: 760, fov: 24, z: 12.6, y: 0 }; },
  printer() {
    const b = box(3.2, 1.05, 1.2, M('#0e7490', 0.3, 0.35, { clearcoat: 1 }), 0.24); const slot = box(2.5, 0.12, 0.2, M('#04121a', 0.6), 0.05); const lip = box(2.72, 0.07, 0.12, GOLD(), 0.03);
    const led = at(ball(0.07, M('#86efac', 0.3, 0, { emissive: '#22c55e', emissiveIntensity: 2 })), 1.25, 0.2, 0.62); const roll = at(cyl(0.5, 0.5, 2.3, M('#f8fafc', 0.8)), 0, 0.55, -0.1, 0, 0, Math.PI / 2);
    const btn = at(cyl(0.11, 0.11, 0.08, GOLD()), 0.9, 0.2, 0.6, Math.PI / 2);
    return { g: G(roll, b, at(slot, 0, -0.32, 0.56), at(lip, 0, -0.22, 0.62), led, btn), w: 640, h: 340, fov: 20, z: 6.1, y: 0.5, cy: 0.2 };
  },
  clock() {
    const g = G(at(cyl(1.9, 1.9, 0.3, M('#9f1239', 0.25, 0.5, { clearcoat: 1 }), 120), 0, 0, 0, Math.PI / 2), at(tor(1.86, 0.11, GOLD()), 0, 0, 0.15), at(cyl(1.7, 1.7, 0.04, M('#fff7f3', 0.55), 120), 0, 0, 0.16, Math.PI / 2));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const big = i % 3 === 0; g.add(at(box(big ? 0.11 : 0.06, big ? 0.34 : 0.2, 0.06, big ? GOLD() : M('#881337', 0.4), 0.02), Math.sin(a) * 1.42, Math.cos(a) * 1.42, 0.2, 0, 0, -a)); }
    for (const s of [-1, 1]) g.add(at(G(at(new THREE.Mesh(new THREE.SphereGeometry(0.55, 40, 20, 0, 7, 0, Math.PI / 2), GOLD()), 0, 0, 0)), s * 1.2, 1.72, 0, 0, 0, -s * 0.6), at(cyl(0.07, 0.1, 0.6, GOLD()), s * 1.15, -1.95, 0, 0, 0, s * 0.5));
    return { g, w: 520, h: 560, fov: 18, z: 14.6, y: 0, cy: 0.02 };
  },
  calendar() {
    const g = G(at(box(2.9, 2.9, 0.22, M('#e2e8f0', 0.7), 0.12), 0.08, -0.08, -0.16), box(2.9, 2.9, 0.16, M('#fffdfb', 0.65), 0.12), at(box(2.9, 0.86, 0.2, M('#e11d48', 0.3, 0.1, { clearcoat: 1 }), 0.12), 0, 1.02, 0.03));
    for (let i = 0; i < 6; i++) g.add(at(tor(0.2, 0.05, GOLD()), -1.1 + i * 0.44, 1.5, 0.05, 0, Math.PI / 2.3));
    return { g, w: 440, h: 460, fov: 18, z: 11.4, y: 0.25, cy: 0.12 };
  },
  track() {
    const a = tor(2.3, 0.3, M('#065f46', 0.35, 0.3, { clearcoat: 1 })); a.scale.z = 0.35; const e1 = at(tor(2.62, 0.05, GOLD()), 0, 0, 0.08), e2 = at(tor(1.98, 0.05, GOLD()), 0, 0, 0.08); const g = G(a, e1, e2);
    for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; const s = new THREE.Shape(); s.moveTo(-0.1, -0.13); s.lineTo(0.12, 0); s.lineTo(-0.1, 0.13); s.lineTo(-0.03, 0); g.add(at(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), M('#6ee7b7', 0.3, 0, { emissive: '#10b981', emissiveIntensity: 0.9 })), Math.cos(t) * 2.3, Math.sin(t) * 2.3, 0.1, 0, 0, t + Math.PI / 2)); }
    g.rotation.x = -1.08; return { g, w: 760, h: 400, fov: 18, z: 10.4, y: 0 };
  },
  island() {
    const rock = new THREE.IcosahedronGeometry(1.7, 3); const p = rock.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = Math.sin(x * 5 + z * 3) * 0.1 + Math.sin(z * 7 + y * 4) * 0.08; if (y > 0) y *= 0.1; else y = y * 1.0 + n; p.setXYZ(i, x * (1 + n * 0.4), y, z * (1 + n * 0.4)); } rock.computeVertexNormals();
    const g = G(new THREE.Mesh(rock, M('#8a5a34', 0.85, 0, { flatShading: true })), at(cyl(1.74, 1.55, 0.26, M('#5fbf5a', 0.75, 0, { flatShading: true }), 26), 0, 0.12, 0));
    const tree = (x, z, s) => { const t = G(at(cyl(0.06, 0.09, 0.6, M('#7a4a22', 0.8)), 0, 0.3, 0)); [[0, 0.85, 0, 0.42], [0.26, 0.68, 0.08, 0.28], [-0.25, 0.72, 0, 0.3]].forEach(([a, b, c, q]) => t.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(q, 1), M('#2f9e52', 0.7, 0, { flatShading: true })), a, b, c))); t.scale.setScalar(s); return at(t, x, 0.22, z); };
    const roof = at(new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.5, 4), M('#ea580c', 0.5)), 0, 0.86, 0, 0, Math.PI / 4); const house = at(G(at(box(0.8, 0.66, 0.7, M('#fff4e0', 0.6), 0.04), 0, 0.3, 0), roof, at(box(0.2, 0.36, 0.05, M('#92400e', 0.6), 0.02), 0.05, 0.18, 0.36), at(box(0.16, 0.16, 0.05, M('#fde68a', 0.3, 0, { emissive: '#f59e0b', emissiveIntensity: 1 }), 0.02), -0.24, 0.36, 0.36)), 0.35, 0.24, 0.15, 0, -0.35);
    g.add(house, tree(-0.85, 0.1, 1.15), tree(1.2, -0.25, 0.75), tree(-0.2, -0.8, 0.9)); for (let i = 0; i < 6; i++) g.add(at(cyl(0.12, 0.12, 0.05, M('#f1f5f9', 0.6)), 0.4 - i * 0.16, 0.26, 0.62 + i * 0.15));
    g.rotation.x = 0.24; return { g, w: 640, h: 560, fov: 20, z: 11.6, y: 0.1 };
  },
  wallet() {
    const L = M('#6b3a1e', 0.55, 0, { clearcoat: 0.4 }); const g = G(at(box(3.5, 2.2, 0.14, L, 0.2), 0, 0.12, -0.35));
    [['#1f9d6b', '#0b5a3e', '1000', -0.35, 1.0, 0.1], ['#c98b1c', '#7a4d08', '500', 0.2, 1.16, -0.05], ['#0f8f86', '#07504f', '100', 0.5, 0.9, -0.16]].forEach(([a, b, v, x, y, z], i) => g.add(at(plate(3.0, 1.38, 0.02, note(a, b, v)), x * 0.5, y, -0.22 + i * 0.05, 0, 0, z)));
    [['#1d4ed8', -0.7, 0.78, 0.06], ['#111827', 0.45, 0.68, -0.04]].forEach(([c, x, y, z], i) => g.add(at(G(box(1.6, 1.0, 0.04, M(c, 0.25, 0.4, { clearcoat: 1 }), 0.1), at(box(0.26, 0.2, 0.05, GOLD(), 0.03), -0.5, 0.18, 0.02)), x, y, 0.0 + i * 0.06, 0, 0, z)));
    g.add(at(box(3.6, 1.55, 0.2, M('#8a4b26', 0.5, 0, { clearcoat: 0.5 }), 0.2), 0, -0.3, 0.2)); const st = M('#f0c27b', 0.6); for (let i = 0; i < 22; i++) g.add(at(box(0.1, 0.022, 0.02, st, 0.01), -1.58 + i * 0.15, 0.37, 0.31), at(box(0.1, 0.022, 0.02, st, 0.01), -1.58 + i * 0.15, -0.97, 0.31));
    g.add(at(box(0.8, 0.5, 0.14, M('#6b3a1e', 0.5), 0.14), 1.55, -0.3, 0.34), at(ball(0.15, GOLD()), 1.4, -0.3, 0.44)); g.rotation.set(0.05, -0.28, 0.04); return { g, w: 640, h: 520, fov: 20, z: 12.2, y: 0.2, cy: 0.42 };
  },
  shelf() { const W = M('#a16207', 0.5, 0.1, { clearcoat: 0.5 }), D = M('#4a2c0a', 0.8); const g = G(at(box(5.4, 2.8, 0.1, D, 0.04), 0, 0, -0.75)); for (const y of [-1.4, 0, 1.4]) g.add(at(box(5.6, 0.13, 1.4, W, 0.05), 0, y, 0)); for (let i = 0; i < 5; i++) g.add(at(box(0.13, 2.8, 1.36, W, 0.05), -2.7 + i * 1.35, 0, 0)); g.add(at(box(5.62, 0.05, 0.05, GOLD(), 0.02), 0, 1.4, 0.7), at(box(5.62, 0.05, 0.05, GOLD(), 0.02), 0, 0, 0.7), at(box(5.62, 0.05, 0.05, GOLD(), 0.02), 0, -1.4, 0.7)); return { g, w: 800, h: 430, fov: 26, z: 7.7, y: 0 }; },
  passport() {
    const t = tex(700, 960, (c, w, h) => { const q = c.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#1e3a8a'); q.addColorStop(1, '#0b1d4d'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2cf73'; c.lineWidth = 8; rr(c, 36, 36, w - 72, h - 72, 30); c.stroke(); c.lineWidth = 3; for (let i = 0; i < 36; i++) { c.beginPath(); c.ellipse(w / 2, 420, 190, 70, (i / 36) * Math.PI, 0, 7); c.stroke(); } c.fillStyle = '#132c6e'; c.beginPath(); c.arc(w / 2, 420, 82, 0, 7); c.fill(); c.fillStyle = '#ffe08a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 84px sans-serif'; c.fillText('CE', w / 2, 426); c.font = '600 58px sans-serif'; c.fillText('CE EMPIRE', w / 2, 170); c.font = '500 44px sans-serif'; c.fillText('PASSPORT', w / 2, 740); rr(c, w / 2 - 44, 810, 88, 60, 10); c.lineWidth = 6; c.stroke(); c.beginPath(); c.arc(w / 2, 840, 14, 0, 7); c.stroke(); });
    const tk = tex(420, 960, (c, w, h) => { c.fillStyle = '#fff7e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#2563eb'; c.fillRect(0, 0, w, 150); c.fillStyle = '#94a3b8'; for (let i = 0; i < 6; i++) c.fillRect(50, 210 + i * 60, 180 + ((i * 53) % 130), 20); c.fillStyle = '#0f172a'; for (let i = 0; i < 34; i++) c.fillRect(50 + i * 9.6, 690, 3 + ((i * 7) % 5), 190); });
    const g = G(at(plate(1.35, 3.0, 0.03, tk), 0.62, 0.62, -0.18, 0, 0, -0.2), box(2.32, 3.16, 0.1, M('#0b1d4d', 0.5), 0.08), at(plate(2.3, 3.14, 0.02, t, '#0b1d4d', 0.45, 0.15), 0, 0, 0.055), at(box(2.24, 3.08, 0.12, M('#fff', 0.8), 0.04), 0.03, -0.03, -0.08)); g.rotation.set(-0.12, -0.42, 0.14); return { g, w: 480, h: 560, fov: 20, z: 12.4, y: 0.1, cy: 0.22 };
  },
  padlock() {
    const sh = new THREE.Shape(); sh.moveTo(0, 2.0); sh.bezierCurveTo(0.7, 1.55, 1.3, 1.5, 1.75, 1.45); sh.bezierCurveTo(1.8, -0.3, 1.2, -1.5, 0, -2.1); sh.bezierCurveTo(-1.2, -1.5, -1.8, -0.3, -1.75, 1.45); sh.bezierCurveTo(-1.3, 1.5, -0.7, 1.55, 0, 2.0);
    const ex = (d, m, s) => { const q = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 5, curveSegments: 40 }), m); q.scale.set(s, s, 1); return q; };
    const g = G(at(ex(0.2, GOLD(), 1), 0, 0, -0.75), at(ex(0.2, M('#4338ca', 0.2, 0.55, { clearcoat: 1 }), 0.87), 0, 0, -0.62)); const st = M('#e2e8f0', 0.18, 1);
    g.add(at(tor(0.52, 0.12, st, Math.PI), 0, 0.42, 0.1), at(cyl(0.12, 0.12, 0.5, st), -0.52, 0.2, 0.1), at(cyl(0.12, 0.12, 0.5, st), 0.52, 0.2, 0.1), at(box(1.6, 1.2, 0.56, GOLD(), 0.2), 0, -0.5, 0.1), at(cyl(0.16, 0.16, 0.06, M('#1e1b4b', 0.4)), 0, -0.4, 0.39, Math.PI / 2), at(box(0.13, 0.4, 0.06, M('#1e1b4b', 0.4), 0.03), 0, -0.6, 0.39)); g.rotation.set(0.04, -0.3, 0); return { g, w: 480, h: 540, fov: 20, z: 13, y: 0.1 };
  },
  bin() { const m = M('#64748b', 0.3, 0.7); const g = G(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.85, 2.3, 60, 1, true), m), at(tor(1.16, 0.07, M('#cbd5e1', 0.2, 1)), 0, 1.15, 0, Math.PI / 2), at(cyl(0.85, 0.85, 0.06, m), 0, -1.12, 0)); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; g.add(at(box(0.07, 2.0, 0.05, M('#94a3b8', 0.25, 0.8), 0.02), Math.cos(a) * 1.02, -0.02, Math.sin(a) * 1.02, 0, -a + Math.PI / 2, 0)); }
    [[-0.5, 1.25, 0.2, 0.42], [0.35, 1.32, 0.3, 0.46], [0, 1.45, -0.35, 0.44]].forEach(([x, y, z, s], i) => { const b = new THREE.IcosahedronGeometry(s, 2); const p = b.attributes.position; for (let k = 0; k < p.count; k++) { const f = 1 + Math.sin(p.getX(k) * 13 + p.getY(k) * 9 + i) * 0.1 + Math.sin(p.getZ(k) * 17) * 0.08; p.setXYZ(k, p.getX(k) * f, p.getY(k) * f, p.getZ(k) * f); } b.computeVertexNormals(); g.add(at(new THREE.Mesh(b, M(['#fef3c7', '#ffffff', '#dbeafe'][i], 0.8, 0, { flatShading: true })), x, y, z)); }); g.rotation.x = 0.28; return { g, w: 440, h: 520, fov: 20, z: 11.6, y: 0.1, cy: 0.25 }; },
  plane() { const tri = (a, m) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(a.flat(), 3)); b.computeVertexNormals(); return new THREE.Mesh(b, m); }; const n = [2.2, 0, 0], w = M('#ffffff', 0.4, 0, { clearcoat: 0.6 }), s = M('#7dd3fc', 0.45); const g = G(tri([n, [-1.6, 0.25, 1.7], [-1.2, 0, 0.22]], w), tri([n, [-1.2, 0, -0.22], [-1.6, 0.25, -1.7]], w), tri([n, [-1.2, 0, 0.22], [-1.35, -0.75, 0]], s), tri([n, [-1.35, -0.75, 0], [-1.2, 0, -0.22]], s)); g.rotation.set(0.85, 0.35, 0.42); return { g, w: 560, h: 480, fov: 20, z: 13.4, y: 0, cy: -0.35 }; },
  phone() {
    const slip = (c1) => tex(330, 560, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = c1; c.fillRect(0, 0, w, 110); c.fillStyle = '#fff'; c.beginPath(); c.arc(w / 2, 56, 30, 0, 7); c.fill(); c.strokeStyle = c1; c.lineWidth = 9; c.beginPath(); c.moveTo(w / 2 - 13, 56); c.lineTo(w / 2 - 3, 67); c.lineTo(w / 2 + 15, 44); c.stroke(); c.fillStyle = '#0f172a'; c.font = '700 54px sans-serif'; c.textAlign = 'center'; c.fillText('฿', w / 2, 190); c.fillStyle = '#cbd5e1'; for (let i = 0; i < 4; i++) c.fillRect(40, 232 + i * 42, 250 - ((i * 47) % 90), 16); c.fillStyle = '#0f172a'; for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) if ((a * 7 + b * 5 + a * b) % 3) c.fillRect(110 + a * 12, 420 + b * 12, 12, 12); });
    const g = G(); [['#16a34a', -1.5, 0.1, 0.3], ['#7c3aed', 1.5, 0.12, -0.3], ['#2563eb', -0.95, 0.35, 0.16], ['#ea580c', 0.98, 0.35, -0.16]].forEach(([c, x, y, z], i) => g.add(at(plate(1.36, 2.3, 0.02, slip(c)), x, y, -0.5 + i * 0.07, 0, 0, z)));
    const scr = tex(420, 860, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#0e7490'); q.addColorStop(1, '#082f49'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.strokeStyle = '#67e8f9'; c.lineWidth = 12; [[70, 200, 1, 1], [350, 200, -1, 1], [70, 660, 1, -1], [350, 660, -1, -1]].forEach(([x, y, a, b]) => { c.beginPath(); c.moveTo(x + 70 * a, y); c.lineTo(x, y); c.lineTo(x, y + 70 * b); c.stroke(); }); });
    g.add(at(box(1.62, 3.2, 0.2, M('#0f172a', 0.25, 0.7), 0.1), 0, 0, 0.1), at(box(1.68, 3.26, 0.14, GOLD(), 0.07), 0, 0, 0.08), at(plate(1.46, 3.0, 0.02, scr, '#000', 0.25), 0, 0, 0.21), at(plate(0.86, 1.46, 0.02, slip('#16a34a')), 0, 0, 0.26)); return { g, w: 620, h: 500, fov: 20, z: 11.2, y: 0 };
  },
  docs() {
    const pg = tex(700, 960, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1e40af'; c.fillRect(60, 70, 330, 34); c.fillStyle = '#cbd5e1'; for (let i = 0; i < 4; i++) c.fillRect(60, 140 + i * 40, 560 - i * 50, 16); [150, 240, 190, 320, 270, 390].forEach((v, i) => { c.fillStyle = i % 2 ? '#2563eb' : '#93c5fd'; c.fillRect(70 + i * 94, 780 - v, 62, v); }); c.fillStyle = '#cbd5e1'; c.fillRect(60, 830, 580, 14); c.fillRect(60, 866, 360, 14); });
    const g = G(); [[-0.55, -0.02, 0.2], [0.5, 0.02, -0.16], [0, 0, 0.03]].forEach(([x, y, z], i) => g.add(at(plate(2.2, 3.0, 0.03, pg), x, y, i * 0.1, 0, 0, z))); const rib = M('#1d4ed8', 0.4); g.add(at(box(0.3, 0.95, 0.05, rib, 0.02), 0.62, -1.55, 0.34, 0, 0, -0.2), at(box(0.3, 0.95, 0.05, rib, 0.02), 1.02, -1.55, 0.34, 0, 0, 0.2)); const s = new THREE.Shape(); for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, q = i % 2 ? 0.6 : 0.52; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); } g.add(at(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelSize: 0.02, bevelThickness: 0.02 }), GOLD()), 0.82, -1.05, 0.32), at(tor(0.38, 0.035, GOLD()), 0.82, -1.05, 0.44)); g.rotation.set(-0.1, -0.24, 0.03); return { g, w: 520, h: 540, fov: 20, z: 12.4, y: 0, cy: -0.2 };
  },
};
window.names = ['fan', 'mountain', 'gyro0', 'gyro1', 'gyro2', 'printer', 'clock', 'calendar', 'track', 'island', 'wallet', 'shelf', 'passport', 'padlock', 'bin', 'plane', 'phone', 'docs'];
window.art = (n) => {
  const k = /^gyro(\d)$/.exec(n); const o = k ? S.gyro(+k[1]) : S[n](); const s = new THREE.Scene(); s.environment = env; s.environmentIntensity = 0.75;
  const l = new THREE.DirectionalLight('#fff2d6', 2.6); l.position.set(-4, 6, 7); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, far: 30 }); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; l.shadow.radius = 5; const l2 = new THREE.DirectionalLight('#8fd3ff', 1); l2.position.set(6, -2, 3); s.add(l, l2, o.g);
  o.g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); const cam = new THREE.PerspectiveCamera(o.fov, o.w / o.h, 0.1, 60); cam.position.set(0, (o.cy || 0) + o.y, o.z); cam.lookAt(0, o.cy || 0, 0);
  r.setSize(o.w, o.h); r.toneMappingExposure = 1.0; r.render(s, cam); return r.domElement.toDataURL('image/png');
};
