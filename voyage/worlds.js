// The 12 settings that rise around the board. Everything is drawn by code: no image, no model file.
// Each build(g) fills group g and may return update(time, dt, win): win goes from 0 to 1 once the move is found.
// The board is at the origin (8 x 8 units); the visitor looks towards -z.
import * as T from './three.js';

export const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export const std = (color, rough = .8, metal = 0, extra = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
export const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), Z = new T.Vector3(), E = new T.Euler();
export const put = (inst, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) => { inst.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Z.set(sx, sy, sz))); };
export const many = (geo, mat, n) => { const i = new T.InstancedMesh(geo, mat, n); i.frustumCulled = false; return i; };

let _soft;
const soft = () => {   // round soft glow, for lights, fog and spray
  if (_soft) return _soft;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (_soft = new T.CanvasTexture(c));
};
export const points = (pos, color, size, opt = {}) => {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  const p = new T.Points(g, new T.PointsMaterial({ color, size, map: soft(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, ...opt })); p.frustumCulled = false; return p;
};
export const tube = (pts, r, mat, seg = 40) => new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), seg, r, 6), mat);
export const floor = (color, y = -5, rough = .9) => { const f = mesh(new T.CircleGeometry(90, 48), std(color, rough), 0, y, 0); f.rotation.x = -Math.PI / 2; f.userData.still = true; return f; };

/* 1475: a silk-merchants' hall, twisted Gothic columns */
function valence(g) {
  g.add(floor('#a8672a'));
  const stone = std('#edc48b', .85), geo = new T.CylinderGeometry(1, 1, 22, 72, 70), a = geo.attributes.position;
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), y = a.getY(i), r = Math.hypot(x, z); if (r < .01) continue; const th = Math.atan2(z, x), k = 1 + .17 * Math.cos(6 * (th + y * .16)); a.setX(i, x * k); a.setZ(i, z * k); }
  geo.computeVertexNormals();
  const cap = new T.CylinderGeometry(1.7, 1.1, 1, 8), base = new T.CylinderGeometry(1.3, 1.7, 1.2, 8);
  const xs = [-20, -10.5, 10.5, 20], zs = [-7, -18, -29];
  zs.forEach(z => xs.forEach(x => { const c = new T.Group(); c.position.set(x, 0, z); c.add(mesh(geo, stone, 0, 6, 0), mesh(cap, stone, 0, 17, 0), mesh(base, stone, 0, -4.4, 0));
    // palm-like ribs that leave each column
    for (let k = 0; k < 8; k++) { const t = k / 8 * Math.PI * 2 + .39, dx = Math.cos(t), dz = Math.sin(t); c.add(tube([[0, 17, 0], [dx * 1.4, 20.5, dz * 1.4], [dx * 4.6, 23.5, dz * 4.6], [dx * 9, 24.6, dz * 9]], .2, stone, 14)); }
    g.add(c); }));
  const sun = points([0, 9, -38], '#ffdf9a', 46, { opacity: .75 }); g.add(sun);
  const r = rnd(7), dust = []; for (let i = 0; i < 240; i++) dust.push(r() * 36 - 18, r() * 16 - 3, r() * -24 + 8);
  const d = points(dust, '#fff0c4', .16, { opacity: .8 }); g.add(d);
  return (t, dt, w) => { d.position.y = Math.sin(t * .2) * .8; d.rotation.y = Math.sin(t * .05) * .1; sun.material.opacity = .6 + w * .4; sun.material.size = 46 + w * 26; };
}

/* 1851: gas lamps in the fog */
function londres(g) {
  g.add(floor('#4a5a4c'));
  const r = rnd(21), iron = std('#1d2a26', .5, .6), brick = std('#46554c', 1), win = new T.MeshBasicMaterial({ color: '#ffd98a', toneMapped: false });
  const houses = many(new T.BoxGeometry(1, 1, 1), brick, 40), panes = many(new T.PlaneGeometry(.8, 1.5), win, 60); let n = 0, k = 0;
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
    const h = 11 + r() * 6, z = -4 - i * 5, x = side * (15 + r()); put(houses, n++, x, h / 2 - 5, z, 6, h, 4.7); put(houses, n++, x + side, h - 4, z + 1, 1, 2.4, .8);
    for (let f = 0; f < 3; f++) if (r() > .35) put(panes, k++, x - side * 3.03, -1 + f * 3.1, z + (r() > .5 ? 1.1 : -1.1), 1, 1, 1, -side * Math.PI / 2);
  }
  houses.count = n; panes.count = k; g.add(houses, panes);
  const lamps = [], post = new T.CylinderGeometry(.09, .16, 9, 8), head = new T.CylinderGeometry(.5, .28, .95, 6), hat = new T.CylinderGeometry(.05, .62, .5, 6), glow = new T.MeshBasicMaterial({ color: '#fff0bd', fog: false, toneMapped: false });
  for (const [x, z] of [[-8.5, -5], [8.5, -5], [-9.5, -15], [9.5, -15], [-10, -27], [10, -27]]) { const l = new T.Group(); l.position.set(x, 0, z); l.add(mesh(post, iron, 0, -.5, 0), mesh(head, glow, 0, 4.5, 0), mesh(hat, iron, 0, 5.2, 0)); g.add(l); lamps.push(x, 4.5, z); }
  const halo = points(lamps, '#ffcf78', 9, { opacity: .75 }); g.add(halo);
  const fogP = []; for (let i = 0; i < 46; i++) fogP.push(r() * 60 - 30, r() * 7 - 4, -r() * 34 - 3);
  const fog = points(fogP, '#9fb09c', 17, { opacity: .13, blending: 1 }); g.add(fog);
  return (t, dt, w) => { fog.position.x = Math.sin(t * .07) * 6; halo.material.size = 9 + w * 7 + Math.sin(t * 9) * .15 + Math.sin(t * 5.3) * .2; };
}

/* 1858: the opera; the curtain opens when the move is found */
function paris(g) {
  g.add(floor('#3d0710'));
  const velvet = std('#b3122a', .62, 0, { side: T.DoubleSide }), gold = std('#e6b04c', .3, .85), cloth = () => {
    const geo = new T.PlaneGeometry(26, 30, 170, 12), a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i); a.setZ(i, Math.sin(x * 2.1 + Math.sin(y * .22) * .5) * .75 + Math.sin(x * .8) * .4); } geo.computeVertexNormals(); return geo; };
  const L = mesh(cloth(), velvet, -12.4, 9, -15), Rr = mesh(cloth(), velvet, 12.4, 9, -14.6); g.add(L, Rr);
  // the auditorium behind it: balconies and their lights
  const lights = [];
  for (let k = 0; k < 4; k++) { const rad = 20 + k * 1.4, y = -1 + k * 4.4, tor = new T.Mesh(new T.TorusGeometry(rad, .55, 8, 60, Math.PI), k % 2 ? std('#7d0f1f', .7) : gold); tor.rotation.x = -Math.PI / 2; tor.position.set(0, y, -20); g.add(tor);
    for (let i = 1; i < 24; i++) { const t = i / 24 * Math.PI; lights.push(Math.cos(t) * (rad - .7), y + 1.1, -20 - Math.sin(t) * (rad - .7)); } }
  const lit = points(lights, '#ffd48a', 2.4); g.add(lit);
  const val = new T.PlaneGeometry(60, 5, 200, 6), v = val.attributes.position;
  for (let i = 0; i < v.count; i++) { const x = v.getX(i), y = v.getY(i); v.setZ(i, Math.sin(x * 1.7) * .5); if (y < 0) v.setY(i, y - Math.abs(Math.sin(x * .32)) * 2.4); } val.computeVertexNormals();
  g.add(mesh(val, velvet, 0, 17, -13)); const fringe = []; for (let x = -30; x <= 30; x += .8) fringe.push([x, 14.3 - Math.abs(Math.sin(x * .32)) * 2.4, -12.6]); g.add(tube(fringe, .16, gold, 260));
  const foot = []; for (let i = 0; i < 13; i++) foot.push(-15 + i * 2.5, -4, -11.5); const f = points(foot, '#ffbf66', 5, { opacity: .8 }); g.add(f);
  return (t, dt, w) => { const o = w * w * (3 - 2 * w); L.scale.x = 1 - o * .62; Rr.scale.x = 1 - o * .62; L.position.x = -12.4 - o * 9.5; Rr.position.x = 12.4 + o * 9.5; lit.material.opacity = .25 + o * .75; lit.material.size = 1.6 + o * 1.6 + Math.sin(t * 3) * .08; };
}

/* 1912: gold coins fall when the move is found */
function breslau(g) {
  g.add(floor('#173150'));
  const wall = std('#2f5580', .9), glass = new T.MeshBasicMaterial({ color: '#a9d0ee' }), s = new T.Shape();
  s.moveTo(-3.6, 0); s.lineTo(3.6, 0); s.lineTo(3.6, 26); s.lineTo(-3.6, 26); const h = new T.Shape(); h.moveTo(-2.3, 3); h.lineTo(2.3, 3); h.lineTo(2.3, 14); h.absarc(0, 14, 2.3, 0, Math.PI, false); s.holes.push(h);
  const bay = new T.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false, curveSegments: 20 }), pane = new T.PlaneGeometry(4.7, 14.5), bar = new T.BoxGeometry(.16, 14, .16), bh = new T.BoxGeometry(4.6, .16, .16);
  for (let i = -3; i <= 3; i++) { const b = new T.Group(); b.position.set(i * 7.2, -5, -17 + Math.abs(i) * 2.2); b.rotation.y = -i * .3; b.add(mesh(bay, wall), mesh(pane, glass, 0, 9.6, .3), mesh(bar, wall, 0, 9.5, .5)); for (let k = 0; k < 4; k++) b.add(mesh(bh, wall, 0, 5.6 + k * 2.8, .5)); g.add(b); }
  const N = 420, coins = many(new T.CylinderGeometry(.24, .24, .045, 22), std('#ffc93d', .25, .95, { emissive: '#7a4a00', emissiveIntensity: .35 }), N), r = rnd(12), c = [];
  for (let i = 0; i < N; i++) { const a = r() * 6.283, d = 5 + Math.pow(r(), .7) * 13; c.push({ x: Math.cos(a) * d, z: Math.sin(a) * d - 2, y: 14 + r() * 34, v: 0, s: 4 + r() * 8, a: r() * 6, rest: Math.hypot(Math.cos(a) * d, Math.sin(a) * d - 2) < 6.9 ? -.42 : -4.95 }); }
  g.add(coins); coins.visible = false;
  return (t, dt, w) => { if (w <= 0) return; coins.visible = true; const q = Math.min(dt, .04);
    c.forEach((o, i) => { if (o.y > o.rest || Math.abs(o.v) > .4) { o.v -= 15 * q; o.y += o.v * q; o.a += o.s * q; if (o.y < o.rest) { o.y = o.rest; o.v = Math.abs(o.v) > 2 ? -o.v * .32 : 0; } }
      const flat = o.y <= o.rest + .01 ? 0 : 1; put(coins, i, o.x, o.y + flat * .1, o.z, 1, 1, 1, i, flat * o.a, 0); }); coins.instanceMatrix.needsUpdate = true; };
}

export const windowTex = (cols, rows, on, seed, a = '#ffd28a', b = '#ff9d5c', dark = '#000') => {
  const c = document.createElement('canvas'), r = rnd(seed); c.width = cols * 8; c.height = rows * 12; const x = c.getContext('2d'); x.fillStyle = dark; x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if (r() < on) { x.fillStyle = r() > .3 ? a : b; x.globalAlpha = .45 + r() * .55; x.fillRect(i * 8 + 2, j * 12 + 3, 4, 6); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
};
/* 1956: Manhattan at night, every window lights up */
function newyork56(g) {
  g.add(floor('#1c1238', -14));
  const r = rnd(56), mats = [1, 2, 3].map(k => { const m = std('#3b2a63', .8, .1, { emissive: '#ffffff', emissiveMap: windowTex(10, 26, .42, k * 31), emissiveIntensity: .8 }); return m; }), top = std('#2c1f4e', .9);
  const box = new T.BoxGeometry(1, 1, 1);
  const add = (x, z, w, h, d) => { const b = new T.Group(), m = mats[Math.floor(r() * 3)], mm = [m, m, top, top, m, m]; b.position.set(x, 0, z); const main = mesh(box, mm, 0, h / 2 - 14, 0); main.scale.set(w, h, d); b.add(main); if (h > 24) { const u = mesh(box, mm, 0, h - 14 + h * .11, 0); u.scale.set(w * .62, h * .22, d * .62); const s = mesh(new T.CylinderGeometry(.03, .22, 6, 6), top, 0, h * 1.22 - 11, 0); b.add(u, s); } g.add(b); };
  for (let i = 0; i < 9; i++) add(-28 + i * 7 + r() * 2, -17 - r() * 4, 4.6 + r() * 1.6, Math.abs(i - 4) < 1.5 ? 11 + r() * 3 : 19 + r() * 13, 5);
  for (let i = 0; i < 9; i++) add(-40 + i * 10, -30 - r() * 6, 7, 24 + r() * 17, 6);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(s * (17 + r() * 3), -9 + i * 8, 6, 15 + r() * 8, 6);
  return (t, dt, w) => mats.forEach((m, i) => { m.emissiveIntensity = .75 + w * 1.5 + Math.sin(t * 1.3 + i * 2) * .05; });
}

/* 1972: Iceland, basalt columns under the summer light */
function reykjavik(g) {
  g.add(floor('#a9c3cc'));
  const r = rnd(72), list = [];
  for (let q = -22; q <= 22; q++) for (let p = -18; p <= 6; p++) { const x = q * 1.74 + (p & 1) * .87, z = p * 1.5 - 4, d = Math.hypot(x, z * .95); if (d < 11.5 || d > 29 || z > 9) continue; const back = Math.max(0, -z / 16); list.push([x, z, Math.max(1, (d - 10) * .3 * (.55 + back * .8) + r() * 2.4 + Math.abs(x) * .16 + Math.sin(x * .5) * 1.1)]); }
  const i = many(new T.CylinderGeometry(.99, .99, 1, 6), std('#4a565e', .85, .05, { flatShading: true }), list.length), col = new T.Color(); g.add(i);
  list.forEach((c, k) => i.setColorAt(k, col.setHSL(.55, .1 + r() * .08, .5 + r() * .5)));
  const draw = (t, w) => { list.forEach(([x, z, h], k) => { const y = h + (w > 0 && w < 1 ? Math.sin(Math.max(0, w * 9 - Math.hypot(x, z) * .22)) * (1 - w) * 2.2 : 0); put(i, k, x, y / 2 - 5, z, 1, y, 1, .5236); }); i.instanceMatrix.needsUpdate = true; };
  draw(0, 0); const sun = points([-17, 12, -44], '#fff6dc', 40, { opacity: .85 }); g.add(sun); let last = 0;
  return (t, dt, w) => { if (w !== last) draw(t, w); last = w; };
}

/* 1985: the organ pipes of the concert hall */
function moscou85(g) {
  g.add(floor('#8e1a14'));
  const pipe = std('#ffe6c4', .28, .55), dark = std('#5a0d0a', .8), list = [];
  for (let b = -4; b <= 4; b++) for (let k = -4; k <= 4; k++) { const x = b * 6.1 + k * .64, h = 20 - Math.abs(b) * 1.7 - Math.abs(k) * (b % 2 ? -.9 : 1.1); list.push([x, h, -18 + Math.abs(b) * 1.1 + Math.abs(k) * .12]); }
  const tubes = many(new T.CylinderGeometry(.27, .27, 1, 16), pipe, list.length), feet = many(new T.CylinderGeometry(.27, .07, 1.5, 16), pipe, list.length), mouths = many(new T.BoxGeometry(.3, .28, .1), dark, list.length); g.add(tubes, feet, mouths);
  const steps = [0, 1, 2, 3].map(k => { const s = mesh(new T.BoxGeometry(62 - k * 2, 1.1, 5), std(k % 2 ? '#a5231a' : '#c93426', .8), 0, -4.4 + k * 1.1, -12 - k * 2); g.add(s); return s; });
  return (t, dt, w) => { list.forEach(([x, h, z], k) => { const up = w * Math.max(0, Math.sin(t * 2.4 - Math.abs(x) * .28)) * 1.6, y = .6; put(tubes, k, x, y + (h + up) / 2, z, 1, h + up, 1); put(feet, k, x, y - .75, z); put(mouths, k, x, y + .45, z + .24); }); tubes.instanceMatrix.needsUpdate = feet.instanceMatrix.needsUpdate = mouths.instanceMatrix.needsUpdate = true; };
}

/* 1997: the machine */
function newyork97(g) {
  g.add(floor('#071f7a', -5, .35));
  const r = rnd(97), racks = many(new T.BoxGeometry(3.6, 13, 3), std('#0a1238', .35, .5), 40), pos = [], ph = []; let n = 0;
  const rack = (x, z, ry) => { put(racks, n++, x, 1.5, z, 1, 1, 1, ry); const c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i < 6; i++) for (let j = 0; j < 22; j++) if (r() > .3) { const lx = -1.4 + i * .56, lz = 1.54; pos.push(x + lx * c + lz * s, -4 + j * .54, z - lx * s + lz * c); ph.push(r() * 6.28); } };
  for (let i = 0; i < 9; i++) rack(-17.2 + i * 4.3, -17 + Math.pow(Math.abs(i - 4), 1.6) * .55, -(i - 4) * .1);
  for (let k = 0; k < 4; k++) { rack(-17 - k * .4, -7 + k * 4.4, Math.PI / 2); rack(17 + k * .4, -7 + k * 4.4, -Math.PI / 2); }
  racks.count = n; g.add(racks);
  const p = points(pos, '#ffffff', 1.05, { vertexColors: true }), col = new Float32Array(pos.length); p.geometry.setAttribute('color', new T.BufferAttribute(col, 3)); g.add(p);
  return (t, dt, w) => { for (let i = 0; i < ph.length; i++) { const on = Math.max(w * (.75 + .25 * Math.sin(t * 6 + ph[i])), Math.sin(t * (1.2 + ph[i] * .5) + ph[i] * 7) > .15 ? 1 : .07); col[i * 3] = on * .45; col[i * 3 + 1] = on * .8; col[i * 3 + 2] = on; } p.geometry.attributes.color.needsUpdate = true; };
}

/* 1999: the North Sea in January */
function wijk(g) {
  const geo = new T.PlaneGeometry(130, 90, 90, 64), a = geo.attributes.position, sea = mesh(geo, std('#3f6670', .32, .15, { flatShading: true }), 0, -4.4, -22); sea.rotation.x = -Math.PI / 2; g.add(sea);
  const x0 = Float32Array.from({ length: a.count }, (_, i) => a.getX(i)), y0 = Float32Array.from({ length: a.count }, (_, i) => a.getY(i)), r = rnd(99), sn = [];
  for (let i = 0; i < 500; i++) sn.push(r() * 60 - 30, r() * 22 - 5, r() * -36 + 10); const snow = points(sn, '#ffffff', .3, { opacity: .9, blending: 1 }); g.add(snow);
  const wood = std('#54473a', .95), piles = many(new T.CylinderGeometry(.42, .5, 1, 10), wood, 44); let n = 0; for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const h = 6.5 + r() * 1.6; put(piles, n++, s * (10 + i * .22), h / 2 - 7 + i * -.03, 2 - i * 1.7, 1, h, 1); } g.add(piles);
  return (t, dt, w) => { const k = 1 + w * 1.15; for (let i = 0; i < a.count; i++) { const x = x0[i], y = y0[i]; a.setZ(i, k * (Math.sin(y * .24 + t * 1.1) * 1.0 + Math.sin(x * .19 + y * .33 + t * .8) * .75 + Math.sin(x * .53 - y * .21 + t * 1.7) * .32)); } a.needsUpdate = true;
    const s = snow.geometry.attributes.position; for (let i = 0; i < s.count; i++) { let x = s.getX(i) + dt * (7 + w * 9 + (i % 5)), y = s.getY(i) - dt * (1.6 + (i % 3) * .5); if (x > 30) x -= 60; if (y < -5) y += 22; s.setX(i, x); s.setY(i, y); } s.needsUpdate = true; };
}

/* 2002: a giant Queen; the giant black King falls */
function moscou02(g, geos) {
  g.add(floor('#3a1240'));
  const q = new T.Group(), k = new T.Group(); q.add(mesh(geos.q, std('#ffeaf6', .35))); q.scale.setScalar(9.4); q.position.set(-11, -5, -19);
  const kb = mesh(geos.k, std('#2b0c33', .4)); kb.scale.setScalar(7.6); k.add(kb); k.position.set(12, -5, -18); g.add(q, k);
  const halo = points([-13, 7, -30], '#ff9adf', 50, { opacity: .5 }); g.add(halo);
  const line = many(geos.p, std('#8a3f8f', .6), 26); for (let i = 0; i < 26; i++) { const t = i / 25 * Math.PI, R = 27; put(line, i, Math.cos(t) * R, -5, -Math.sin(t) * R - 4, 4.6, 4.6, 4.6); } g.add(line);
  return (t, dt, w) => { const f = w * w * w; k.rotation.z = -f * 1.45; k.position.y = -5 + Math.sin(Math.min(1, f) * Math.PI) * .6; halo.material.opacity = .4 + w * .6; halo.material.size = 50 + w * 24; };
}

/* 2016: the bridge next to the playing hall, blue hour */
function newyork16(g) {
  const water = floor('#1c3a6e', -7, .25); g.add(water);
  const stone = std('#23365f', .9), steel = std('#1a2b4f', .7), s = new T.Shape(); s.moveTo(-4.6, 0); s.lineTo(4.6, 0); s.lineTo(4.2, 25); s.lineTo(-4.2, 25);
  for (const c of [-2, 2]) { const h = new T.Shape(); h.moveTo(c - 1.15, 8.6); h.lineTo(c + 1.15, 8.6); h.lineTo(c + 1.15, 17); h.quadraticCurveTo(c + 1, 19.4, c, 20.6); h.quadraticCurveTo(c - 1, 19.4, c - 1.15, 17); s.holes.push(h); }
  const tw = new T.ExtrudeGeometry(s, { depth: 2.6, bevelEnabled: true, bevelSize: .22, bevelThickness: .22, bevelSegments: 1 }), lights = [], seg = [];
  // the bridge crosses behind the board, slightly turned
  const B = new T.Group(); B.position.set(0, -7, -21); B.rotation.y = .16; g.add(B);
  const TX = 15, H = 24.4, low = 9.6, Y = x => { const d = Math.abs(x); return d <= TX ? low + (H - low) * (d / TX) ** 2 : H - (d - TX) * .62; };
  for (const x of [-TX, TX]) { const t = mesh(tw, stone, x - 1.3, 0, 0); t.rotation.y = Math.PI / 2; B.add(t); const cap = mesh(new T.BoxGeometry(3.6, .8, 10), stone, x, 25.2, 0); B.add(cap); }
  const deck = mesh(new T.BoxGeometry(110, .9, 7), steel, 0, 8, 0); B.add(deck);
  for (const z of [-3.4, 3.4]) { const pts = []; for (let x = -38; x <= 38; x += 1) pts.push([x, Math.max(8.4, Y(x)), z]); B.add(tube(pts, .15, steel, 160)); for (let x = -36; x <= 36; x += 1.1) { seg.push(x, 8, z, x, Math.max(8.4, Y(x)), z); } for (let x = -37; x <= 37; x += 1.85) lights.push(x, Math.max(8.6, Y(x)), z); }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(seg, 3)); B.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#33507f' })));
  const L = points(lights, '#ffffff', 1.5, { vertexColors: true }), col = new Float32Array(lights.length); L.geometry.setAttribute('color', new T.BufferAttribute(col, 3)); B.add(L);
  const r = rnd(16), far = std('#2a457c', 1, 0, { emissive: '#fff', emissiveMap: windowTex(8, 22, .4, 5, '#ffe0b0', '#ffc27a'), emissiveIntensity: .7 }); for (let i = 0; i < 16; i++) { const h = 14 + r() * 24, b = mesh(new T.BoxGeometry(4 + r() * 2, h, 4), far, -46 + i * 6, h / 2 - 7, -46 - r() * 6); g.add(b); }
  return (t, dt, w) => { for (let i = 0; i < lights.length / 3; i++) { const x = lights[i * 3], p = w > 0 ? Math.max(.45 + w * .4, Math.sin(t * 3 - Math.abs(x) * .22)) : .45; col[i * 3] = p; col[i * 3 + 1] = p * .82; col[i * 3 + 2] = p * .55; } L.geometry.attributes.color.needsUpdate = true; L.material.size = 1.5 + w * 1.1; };
}

/* 2026: the lake and its water jet */
function geneve(g) {
  const lake = floor('#0a3350', -5, .18); g.add(lake); const r = rnd(26);
  const ridge = (z, h, color, seed) => { const q = rnd(seed), s = new T.Shape(); s.moveTo(-80, -6); let y = h * .6; for (let x = -80; x <= 80; x += 4) { y = h * (.55 + .45 * Math.sin(x * .07 + seed)) + (q() - .5) * h * .45; s.lineTo(x, y); } s.lineTo(80, -6); g.add(mesh(new T.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false }), new T.MeshBasicMaterial({ color, fog: false }), 0, 0, z)); };
  ridge(-52, 15, '#124463', 4); ridge(-46, 9, '#0c344e', 9);
  const city = []; for (let i = 0; i < 230; i++) { const x = r() * 100 - 50; city.push(x, -4.4 + r() * r() * 2.6, -42 + r() * 2); } const c = points(city, '#ffd98f', 1.15); g.add(c);
  const refl = points(city.map((v, i) => i % 3 === 1 ? -5.2 : i % 3 === 2 ? v + 6 : v), '#ffd98f', 1.8, { opacity: .25 }); g.add(refl);
  const N = 3600, seed = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) seed[i] = Math.random();
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3)); geo.setAttribute('s', new T.BufferAttribute(seed, 4));
  const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, h: { value: 1 }, map: { value: soft() }, px: { value: 1 } },
    vertexShader: 'uniform float t,h,px;attribute vec4 s;varying float a;void main(){float L=4.1;float k=fract(s.x+t/L);float T=k*L;float v=(18.6-s.y*2.2)*h;float y=v*T-4.6*T*T;float w=T*T*(.42+s.z*.95);vec3 p=vec3(w*.95+(s.w-.5)*(.3+T*.9),max(y,0.)-5.,(s.y-.5)*(.3+T*.9));a=(1.-k)*.62*step(-.01,y)+.03;vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=px*(26.+T*62.)/-m.z*6.;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform sampler2D map;varying float a;void main(){gl_FragColor=vec4(.93,.98,1.,texture2D(map,gl_PointCoord).a*a*.8);}' });
  const jet = new T.Points(geo, mat); jet.position.set(-9.6, 0, -22); jet.frustumCulled = false; g.add(jet);
  return (t, dt, w) => { mat.uniforms.t.value = t; mat.uniforms.h.value = 1 + w * .22; mat.uniforms.px.value = Math.min(devicePixelRatio || 1, 2) * innerHeight / 900; };
}

// low / high: sky colours (low is also the fog); key: main light; year: the giant digits; hum: ambient sound [filter Hz, volume, pulse Hz]
export const WORLDS = {
  valence: { build: valence, low: '#dc9f4d', high: '#a5622a', key: '#ffe2ae', power: 3.2, year: '#8a4517', fog: [16, 58], hum: [380, .05, .08] },
  londres: { build: londres, low: '#7c8f7a', high: '#3f5148', key: '#ffe6b8', power: 2.7, year: '#dfe6cb', fog: [8, 42], hum: [240, .09, .1] },
  paris: { build: paris, low: '#5b0a18', high: '#2c040c', key: '#ffd9a0', power: 3.2, year: '#f0bd5e', fog: [24, 80], hum: [300, .04, .07] },
  breslau: { build: breslau, low: '#2b5077', high: '#15304f', key: '#e6f1ff', power: 2.8, year: '#ffcb45', fog: [22, 70], hum: [320, .04, .06] },
  newyork56: { build: newyork56, low: '#5b3a80', high: '#1d1440', key: '#ffd7b0', power: 2.8, year: '#ffb070', fog: [22, 72], hum: [180, .12, .13] },
  reykjavik: { build: reykjavik, low: '#d8e8ec', high: '#8fb4c2', key: '#fff4dc', power: 3.4, year: '#ffffff', fog: [18, 66], hum: [620, .1, .16] },
  moscou85: { build: moscou85, low: '#cb3224', high: '#8a1812', key: '#fff0d8', power: 3, year: '#ffe9cf', fog: [26, 80], hum: [140, .13, .05] },
  newyork97: { build: newyork97, low: '#1846cf', high: '#071a78', key: '#dfe9ff', power: 2.8, year: '#a9c6ff', fog: [22, 70], hum: [110, .16, .9] },
  wijk: { build: wijk, low: '#b5c7cb', high: '#6d8790', key: '#f3f7ff', power: 2.9, year: '#f4f9f8', fog: [16, 60], hum: [520, .16, .14] },
  moscou02: { build: moscou02, low: '#71297a', high: '#31103a', key: '#ffe3f4', power: 3, year: '#ffa9e4', fog: [24, 74], hum: [260, .05, .06] },
  newyork16: { build: newyork16, low: '#e79a6b', high: '#294a86', key: '#ffe1c4', power: 2.9, year: '#ffd6a8', fog: [30, 96], hum: [420, .1, .11] },
  geneve: { build: geneve, low: '#0f4060', high: '#04141f', key: '#e8f4ff', power: 2.9, year: '#ffd30e', fog: [34, 110], hum: [900, .09, .2] },
};
