// The settings of the duels (Fischer against Spassky, 1972). Same rules as worlds.js: drawn by code, build(g, geos) -> update(time, dt, win).
import * as T from './three.js';
import { std, mesh, put, many, points, tube, floor, rnd, windowTex } from './worlds.js';

const BLUE = '#3f7dff', RED = '#ff4a35', glowMat = (color, opacity) => new T.MeshBasicMaterial({ color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
const smooth = k => k * k * (3 - 2 * k), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// a beam of light from (x, y, z) down to the floor, leaning by lean
const beam = (x, y, z, r, len, color, op = .1) => { const geo = new T.CylinderGeometry(r * .12, r, len, 28, 1, true); geo.translate(0, -len / 2, 0); const m = mesh(geo, glowMat(color, op), x, y, z); return m; };
const slab = (w, h, d, r = .3) => { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b - r); s.lineTo(a, -b - r); s.quadraticCurveTo(a + r, -b - r, a + r, -b); s.lineTo(a + r, b); s.quadraticCurveTo(a + r, b + r, a, b + r); s.lineTo(-a, b + r); s.quadraticCurveTo(-a - r, b + r, -a - r, b); s.lineTo(-a - r, -b); s.quadraticCurveTo(-a - r, -b - r, -a, -b - r); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -d / 2); return g; };
const helix = (n, r, h, seg) => { const p = []; for (let i = 0; i <= seg; i++) { const k = i / seg; p.push([Math.cos(k * n * 6.283) * r, k * h, Math.sin(k * n * 6.283) * r]); } return p; };

/* choosing a side: two giant Kings, blue light against red light */
function face(g, geos) {
  g.add(floor('#0a1a2a', -5, .5));
  const a = mesh(geos.k, std('#20242e', .35, .1), -11.5, -5, -14), b = mesh(geos.k, std('#c4ab80', .45), 11.5, -5, -14), tall = innerWidth / innerHeight < .9; for (const k of [a, b]) { k.scale.setScalar(tall ? 5.6 : 8.6); if (tall) k.position.set(Math.sign(k.position.x) * 5.4, -5, -11); } g.add(a, b);
  const la = new T.PointLight(BLUE, 1500, 60), lb = new T.PointLight(RED, 1100, 60); la.position.set(-15, 5, -6); lb.position.set(17, 7, -9); g.add(la, lb);
  const beams = []; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const m = beam(s * (7 + i * 5), 24, -22 - i * 2, 3.4, 32, s < 0 ? BLUE : RED, .13); m.rotation.z = s * .1; m.userData.a = i; beams.push(m); g.add(m); }
  const ga = points([-15, 5, -26], BLUE, 44, { opacity: .55 }), gb = points([15, 5, -26], RED, 44, { opacity: .55 }); g.add(ga, gb);
  return t => { beams.forEach((m, i) => { m.rotation.z = (i & 1 ? 1 : -1) * (.1 + Math.sin(t * .5 + m.userData.a) * .12); }); };
}

/* the playing hall: rows of spectators in the dark. gold = crowning night, clap = the hall applauds */
const salle = ({ clap = false, gold = false }) => (g, geos) => {
  g.add(floor(gold ? '#4a3210' : '#13273a'));
  const r = rnd(1972), N = 330, body = many(new T.LatheGeometry([[0, 0], [1.02, 0], [1.1, .9], [1, 1.7], [.62, 2.1], [.3, 2.3], [0, 2.32]].map(p => new T.Vector2(...p)), 14), std('#ffffff', .95), N), head = many(new T.SphereGeometry(.56, 14, 10), std('#ffffff', .85), N), hair = many(new T.SphereGeometry(.62, 18, 8, 0, 6.2832, 0, 1.3), std('#ffffff', 1), N), seat = [], c = new T.Color();
  for (let row = 0; row < 9; row++) for (let i = 0; i < 34 && seat.length < N; i++) { const x = (i - 16.5) * 2.5 + (row & 1) * 1.25 + (r() - .5) * .3, z = -13 - row * 3 - Math.cos(x * .05) * 1.5; if (r() > .05) seat.push([x, -5 + row * 1.35, z, r() * 6.28, .92 + r() * .16]); }
  body.count = head.count = hair.count = seat.length; seat.forEach((s, i) => { body.setColorAt(i, c.setHSL(r() > .8 ? r() : gold ? .08 : .6, .3, .015 + r() * .05)); head.setColorAt(i, c.setHSL(.06, .4, .09 + r() * .12)); hair.setColorAt(i, c.setHSL(.07, .35, .008 + r() * r() * .12)); });
  const place = (t, w) => { seat.forEach(([x, y, z, p, s], i) => { const up = w * (.5 + Math.abs(Math.sin(t * 6 + p)) * .5) * (clap || gold ? 1 : .15); put(body, i, x, y + up, z, s, s, s); put(head, i, x + Math.sin(t * .4 + p) * .06, y + 2.72 * s + up, z, s, s * 1.12, s); put(hair, i, x + Math.sin(t * .4 + p) * .06, y + 2.72 * s + up, z, s, s * 1.12, s, 0, -.42); }); body.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = hair.instanceMatrix.needsUpdate = true; };
  g.add(body, head, hair);
  const steps = std(gold ? '#38260c' : '#0e2132', .9); for (let i = 0; i < 9; i++) { const s = mesh(new T.BoxGeometry(96, 1.35, 3.2), steps, 0, -5.7 + i * 1.35, -13 - i * 3); g.add(s); }
  // projectors on a rail
  const rail = std('#0a141d', .6, .5), lamps = [], beams = []; g.add(mesh(new T.BoxGeometry(54, .35, .35), rail, 0, 17, -13));
  for (let i = 0; i < 9; i++) { const x = -22 + i * 5.5; g.add(mesh(new T.CylinderGeometry(.5, .75, 1.5, 14), rail, x, 16.2, -13)); lamps.push(x, 15.4, -13); const b = beam(x, 15.6, -13, 3, 22, gold ? '#ffcf5a' : '#cfe4ff', gold ? .13 : .055); b.userData.i = i; beams.push(b); g.add(b); }
  g.add(points(lamps, gold ? '#ffe09a' : '#eaf4ff', 5, { opacity: .9 }));
  // the television cameras that Fischer could not stand
  const cams = []; if (!gold) for (const s of [-1, 1]) { const k = new T.Group(); k.position.set(s * 10.4, 0, -6.5); k.rotation.y = -s * .6; const m = std('#5d6b78', .45, .4), dk = std('#1a2229', .5, .4); k.add(mesh(slab(1.7, 1.6, 2.8, .2), m, 0, 2.2, 0)); const lens = mesh(new T.CylinderGeometry(.5, .62, 1.6, 20), dk, 0, 2.2, 2.1); lens.rotation.x = Math.PI / 2; k.add(lens); for (const [x, z] of [[-1.5, -1], [1.5, -1], [0, 1.5]]) k.add(tube([[0, 1.2, 0], [x, -5, z]], .13, dk, 2)); const red = points([.55, 3.35, 1.2], '#ff2a1a', 1.8); k.add(red); cams.push(red); g.add(k); }
  const F = 70, fl = []; for (let i = 0; i < F; i++) { const s = seat[Math.floor(r() * seat.length)]; fl.push(s[0], s[1] + 3, s[2] + 1); } const flash = points(fl, '#ffffff', 4.5, { vertexColors: true }), fc = new Float32Array(F * 3), ph = Array.from({ length: F }, () => r() * 20); flash.geometry.setAttribute('color', new T.BufferAttribute(fc, 3)); g.add(flash);
  const C = gold ? 520 : 0, conf = C && many(new T.PlaneGeometry(.26, .4), new T.MeshStandardMaterial({ color: '#ffd23a', side: T.DoubleSide, roughness: .35, metalness: .5, emissive: '#8a5a00' }), C), cp = []; if (C) { for (let i = 0; i < C; i++) cp.push([r() * 46 - 23, 16 + r() * 26, r() * -22 + 4, r() * 6, 2 + r() * 3]); conf.visible = false; g.add(conf); }
  place(0, 0); let moved = 0;
  return (t, dt, w) => {
    const k = clap ? Math.max(.55, w) : w; if (k > 0 || t - moved > .25) { place(t, k); moved = t; }
    beams.forEach(b => { b.rotation.z = Math.sin(t * .35 + b.userData.i) * (.06 + w * .28); b.rotation.x = -.12; }); cams.forEach(c => { c.visible = Math.sin(t * 4) > -.4; });
    for (let i = 0; i < F; i++) { const v = (w > 0 || clap) && (t * 1.9 + ph[i]) % 3 < .09 ? 1 : 0; fc[i * 3] = fc[i * 3 + 1] = fc[i * 3 + 2] = v; } flash.geometry.attributes.color.needsUpdate = true;
    if (C && w > 0) { conf.visible = true; cp.forEach((p, i) => { p[1] -= dt * p[4]; p[3] += dt * 3; if (p[1] < -5) p[1] = 20; put(conf, i, p[0] + Math.sin(p[3]) * .6, p[1], p[2], 1, 1, 1, p[3], p[3] * .7, 0); }); conf.instanceMatrix.needsUpdate = true; }
  };
};

/* New York, June 1972: the airliner leaves without him */
function aeroport(g) {
  g.add(floor('#2b2440', -5, .55));
  const r = rnd(4), white = std('#f1f3f7', .32, .15), blue = std('#1c4fb8', .4, .2), grey = std('#8b93a5', .35, .5), P = new T.Group(), L = 15;
  const fus = new T.LatheGeometry([[0, -L], [.35, -L + .4], [1.1, -L + 4], [1.75, -L + 8], [1.85, 0], [1.85, L - 5], [1.6, L - 2.4], [1, L - .7], [.45, L - .1], [0, L]].map(p => new T.Vector2(...p)), 28); fus.rotateZ(-Math.PI / 2); P.add(mesh(fus, white));
  const stripe = mesh(new T.CylinderGeometry(1.875, 1.875, 19, 28, 1, true, .95, .42), blue, .5, 0, 0); stripe.rotation.z = -Math.PI / 2; P.add(stripe);
  const wing = (pts, th, m) => { const s = new T.Shape(); pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); return new T.Mesh(new T.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 2 }), m); };
  for (const s of [-1, 1]) { const w = wing([[3.4, 0], [-1.6, 0], [-6.6, 12], [-4.8, 12]], .22, white); w.rotation.x = s * (Math.PI / 2 - .07); w.position.set(0, -.8, s * 1.2); P.add(w); const h = wing([[1.4, 0], [-1.2, 0], [-3, 4.6], [-1.9, 4.6]], .14, white); h.rotation.x = s * (Math.PI / 2 - .1); h.position.set(-12.2, .6, s * .4); P.add(h);
    for (const [x, z] of [[.8, 4.4], [-1.6, 8]]) { const e = mesh(new T.CylinderGeometry(.62, .46, 2.9, 18), grey, x, -1.7, s * z); e.rotation.z = -Math.PI / 2; P.add(e); } }
  const fin = wing([[-10.4, 1.2], [-13.4, 1.2], [-15.4, 6.6], [-13.7, 6.6]], .22, blue); fin.position.z = -.1; P.add(fin);
  const wp = []; for (let x = -9; x < 10; x += .72) wp.push(x, .55, 1.86); P.add(points(wp, '#ffe2a4', .85)); const strobe = points([-14.6, 6.9, 0, 3, -2, 0], '#ff5a4a', 4); P.add(strobe);
  P.position.set(1, -1.6, -17); P.rotation.y = -.16; g.add(P);
  const lamps = []; for (let i = 0; i < 30; i++) for (const z of [-11, -24]) lamps.push(-52 + i * 3.6, -4.7, z); g.add(points(lamps, '#7fb0ff', 1.9)); const mid = []; for (let i = 0; i < 26; i++) mid.push(-50 + i * 4, -4.7, -17.5); g.add(points(mid, '#ffd48a', 1.5));
  const dark = std('#2c2546', .9, 0, { emissive: '#fff', emissiveMap: windowTex(24, 6, .55, 3), emissiveIntensity: .9 }), term = mesh(new T.BoxGeometry(64, 5, 5), dark, 8, -2.5, -40), tw = mesh(new T.CylinderGeometry(1.1, 1.7, 15, 12), std('#40365f', .9), -23, 2.5, -36), cab = mesh(new T.CylinderGeometry(3.2, 2.2, 3, 12), new T.MeshBasicMaterial({ color: '#ffd89a' }), -23, 11, -36), roof = mesh(new T.CylinderGeometry(2.8, 3.4, .7, 12), std('#221b38'), -23, 12.8, -36); g.add(term, tw, cab, roof);
  const st = []; for (let i = 0; i < 180; i++) st.push(r() * 130 - 65, 16 + r() * 40, -60); g.add(points(st, '#fff', .5, { opacity: .6 }));
  return (t, dt, w) => { strobe.visible = (t % 1.3) < .16; const k = w * w * w; P.position.x = 1 + k * 74; P.position.y = -1.6 + Math.max(0, w - .5) ** 2 * 82; P.rotation.z = smooth(clamp((w - .42) * 3, 0, 1)) * .24; };
}

/* the call: a giant telephone that rings; the receiver lifts, then goes back down */
const telephone = (hue, dim) => g => {
  g.add(floor(dim, -5, .6));
  const red = new T.MeshPhysicalMaterial({ color: hue, roughness: .22, clearcoat: 1, clearcoatRoughness: .12 }), ivory = std('#f4ead6', .4), dk = std('#1d0c0c', .5), K = new T.Group(); K.position.set(0, -5, -17); K.scale.setScalar(1.22); g.add(K);
  const s = new T.Shape(); s.moveTo(-6.4, 0); s.lineTo(6.4, 0); s.bezierCurveTo(7, 0, 7.1, .9, 6.8, 1.5); s.lineTo(4.4, 6.6); s.bezierCurveTo(4.1, 7.3, 3.5, 7.5, 2.8, 7.5); s.lineTo(-2.8, 7.5); s.bezierCurveTo(-3.5, 7.5, -4.1, 7.3, -4.4, 6.6); s.lineTo(-6.8, 1.5); s.bezierCurveTo(-7.1, .9, -7, 0, -6.4, 0);
  const body = new T.ExtrudeGeometry(s, { depth: 5.6, bevelEnabled: true, bevelSize: .35, bevelThickness: .4, bevelSegments: 6, curveSegments: 14 }), a = body.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), z = a.getZ(i); if (z > 1) a.setZ(i, z - clamp(y / 7.5, 0, 1) * 3.2); } body.computeVertexNormals(); body.translate(0, .4, -2.6); K.add(mesh(body, red));
  const D = new T.Group(); D.position.set(0, 3.7, 2.05); D.rotation.x = -.42; K.add(D); const disc = (r1, h, m, z) => { const c = mesh(new T.CylinderGeometry(r1, r1, h, 44), m, 0, 0, z); c.rotation.x = Math.PI / 2; return c; }; D.add(disc(2.75, .3, ivory, .1)); const ring = new T.Group(); ring.add(disc(2.45, .22, red, .32)); for (let i = 0; i < 10; i++) { const t = .55 + i * .5, h = mesh(new T.CylinderGeometry(.35, .35, .1, 20), ivory, Math.cos(t) * 1.75, Math.sin(t) * 1.75, .46); h.rotation.x = Math.PI / 2; ring.add(h); } ring.add(disc(.95, .16, ivory, .48)); D.add(ring);
  for (const x of [-3.2, 3.2]) K.add(mesh(slab(1.1, 1.5, 2.2, .2), red, x, 8.4, -1.6));
  const H = new T.Group(); H.position.set(0, 9.5, -1.6); K.add(H); H.add(tube([[-5.2, .1, 0], [-3.6, 1, 0], [0, 1.35, 0], [3.6, 1, 0], [5.2, .1, 0]], .82, red, 40)); for (const x of [-1, 1]) { const c = mesh(new T.CylinderGeometry(1.05, 1.55, 1.7, 30), red, x * 5.3, -.5, 0); c.rotation.z = x * .16; H.add(c); H.add(mesh(new T.CylinderGeometry(1.56, 1.5, .25, 30), dk, x * 5.42, -1.35, 0)); }
  const cord = tube(helix(17, .42, 12, 260), .13, red, 520); cord.rotation.z = Math.PI / 2 - .12; cord.position.set(-6.6, .8, 3); K.add(cord);
  const halo = points([0, 6, -30], hue, 60, { opacity: .4 }); g.add(halo);
  return (t, dt, w) => { const ringing = w === 0 && t % 3.2 < 1.5, q = ringing ? Math.sin(t * 70) * .045 : 0, up = Math.sin(Math.PI * smooth(clamp(w * 1.15, 0, 1))); K.rotation.z = q; H.position.y = 9.5 + up * 3.4 + (ringing ? Math.abs(Math.sin(t * 55)) * .22 : 0); H.rotation.z = up * .42 + q; ring.rotation.z = -Math.sin(clamp(w, 0, 1) * Math.PI) * 2.6; halo.material.size = 60 + (ringing ? 14 : 0) + w * 20; };
};

/* one hour on the clock, and an empty chair */
const chairParts = () => { const l = []; const add = (geo, x, y, z, rx = 0, ry = 0, rz = 0) => l.push([geo, x, y, z, rx, ry, rz]);
  add(slab(4.6, 1.1, 4.1, .5), 0, 0, 0, Math.PI / 2 * 0 + 0); add(slab(4.4, 2.5, .8, .6), 0, 2.7, -2.1, -.12); add(slab(4.2, 2.5, .8, .6), 0, 5.4, -2.5, -.17);
  for (const s of [-1, 1]) { add(slab(.75, .5, 3.6, .2), s * 2.7, 2.1, -.1); add(new T.CylinderGeometry(.14, .14, 1.9, 10), s * 2.7, 1.1, 1.2); add(new T.CylinderGeometry(.14, .14, 1.9, 10), s * 2.7, 1.1, -1.2); }
  add(new T.CylinderGeometry(.32, .38, 2.4, 14), 0, -1.7, 0); for (let i = 0; i < 4; i++) { const t = i / 4 * 6.283 + .5; add(new T.BoxGeometry(2.9, .28, .5), Math.cos(t) * 1.35, -3, Math.sin(t) * 1.35, 0, -t); add(new T.SphereGeometry(.34, 12, 8), Math.cos(t) * 2.7, -3.3, Math.sin(t) * 2.7); } return l; };
const chair = mat => { const c = new T.Group(); for (const [geo, x, y, z, rx, ry, rz] of chairParts()) { const m = mesh(geo, geo.type === 'ExtrudeGeometry' ? mat[0] : mat[1], x, y, z); m.rotation.set(rx, ry, rz); c.add(m); } return c; };
function horloge(g) {
  g.add(floor('#152c3c', -5, .5));
  const wood = std('#6b3f1f', .45), cream = std('#f3e8cf', .6), ink = std('#16222b', .5), red = std('#e2281d', .4, 0, { emissive: '#7a0c06' }), R = 11, C = new T.Group(); C.position.set(0, 8.2, -25); g.add(C);
  const cyl = (r, h, m, z) => { const c = mesh(new T.CylinderGeometry(r, r, h, 72), m, 0, 0, z); c.rotation.x = Math.PI / 2; return c; }; C.add(cyl(R + 1.1, 2, wood, -1), cyl(R, .3, cream, .1));
  for (let i = 0; i < 60; i++) { const t = i / 60 * 6.283, big = i % 5 === 0, m = mesh(new T.BoxGeometry(big ? .5 : .16, big ? 1.7 : .7, .12), ink, Math.sin(t) * (R - (big ? 1.4 : .9)), Math.cos(t) * (R - (big ? 1.4 : .9)), .35); m.rotation.z = -t; C.add(m); }
  const hand = (w, l, m, z) => { const h = new T.Group(), b = mesh(new T.BoxGeometry(w, l, .2), m, 0, l / 2 - .8, z); h.add(b); C.add(h); return h; }, H = hand(.75, 6, ink, .55), M = hand(.45, 9.4, ink, .8), S = hand(.14, 9.8, red, 1.05); C.add(cyl(.6, 1.3, red, .7));
  const flag = new T.Group(); flag.position.set(-1.5, R - 1.2, .75); flag.add(mesh(new T.BoxGeometry(2.6, .5, .16), red, 1.2, 0, 0)); C.add(flag);
  const ch = chair([std('#14171c', .32, .1), std('#aab4bf', .25, .8)]); ch.scale.setScalar(1.18); ch.position.set(0, -.9, -11.2); ch.rotation.y = .3; g.add(ch); const sp = beam(0, 21, -11.2, 5.4, 26, '#fff1cf', .12); g.add(sp); const l = new T.PointLight('#fff1cf', 260, 26); l.position.set(0, 9, -7); g.add(l);
  let t0 = null; return (t, dt, w) => { if (t0 === null) t0 = t; const k = clamp((t - t0) / 40, 0, .93), m = k + (1 - k) * smooth(clamp(w * 1.1, 0, 1)); M.rotation.z = -m * 6.283; H.rotation.z = -(5 + m) / 12 * 6.283; S.rotation.z = -Math.floor(t * 2) / 60 * 6.283; flag.rotation.z = m > .9 && m < .999 ? .25 : 0; if (w > .85) flag.rotation.z = -Math.min(1.45, (w - .85) * 12); ch.rotation.y = .3 + Math.sin(t * .3) * .16; };
}

/* the back room: four walls, one lamp, a ping-pong table and one camera under a blanket */
function petite(g) {
  g.add(floor('#5a4a38', -5, .8));
  const wall = std('#3f6b66', .95), low = std('#6e4a2b', .7), trim = std('#8c6238', .6), W = [], side = s => { const w = new T.Group(); w.add(mesh(new T.BoxGeometry(.6, 16, 34), wall, 0, 6.5, -4), mesh(new T.BoxGeometry(.9, 5.2, 34), low, 0, -2.4, -4), mesh(new T.BoxGeometry(1.1, .3, 34), trim, 0, .3, -4)); w.userData.s = s; W.push(w); g.add(w); };
  side(-1); side(1); const back = new T.Group(); back.add(mesh(new T.BoxGeometry(60, 16, .6), wall, 0, 6.5, 0), mesh(new T.BoxGeometry(60, 5.2, .9), low, 0, -2.4, 0), mesh(new T.BoxGeometry(60, .3, 1.1), trim, 0, .3, 0)); g.add(back);
  const door = new T.Group(); door.add(mesh(new T.BoxGeometry(5, 11, .3), std('#7c5230', .6), 0, .5, .6), mesh(new T.SphereGeometry(.28, 14, 10), std('#e4bf62', .25, .9), 1.9, 0, 1)); door.position.x = -7.4; back.add(door);
  const tt = new T.Group(), green = std('#1f7d55', .5), wht = std('#fff', .6); tt.add(mesh(new T.BoxGeometry(9, .3, 5), green, 0, -1.4, 0), mesh(new T.BoxGeometry(9, .32, .1), wht, 0, -1.39, 0), mesh(new T.BoxGeometry(.06, .9, 5.4), wht, 0, -.8, 0)); for (const x of [-3.8, 3.8]) for (const z of [-2, 2]) tt.add(mesh(new T.CylinderGeometry(.13, .13, 3.4, 8), std('#23302c', .5), x, -3.2, z)); tt.position.set(6.6, 0, -9.5); tt.rotation.y = -.12; g.add(tt); const ball = mesh(new T.SphereGeometry(.24, 14, 10), wht, 8.5, -1, -9); g.add(ball);
  const cam = new T.Group(), cloth = std('#8d4a3a', 1); cam.position.set(-9.3, 0, -7.4); cam.rotation.y = .7; const bl = new T.SphereGeometry(1.7, 26, 18), p = bl.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + .07 * Math.sin(Math.atan2(z, x) * 9) + (y < 0 ? .18 : 0); p.setXYZ(i, x * f, y * (y < 0 ? 1.5 : .85), z * f * 1.15); } bl.computeVertexNormals(); cam.add(mesh(bl, cloth, 0, 2, 0)); const lens = mesh(new T.CylinderGeometry(.55, .68, 1.5, 20), std('#14181c', .3, .5), 0, 2.2, 2.2); lens.rotation.x = Math.PI / 2; cam.add(lens); for (const [x, z] of [[-1.5, -1], [1.5, -1], [0, 1.5]]) cam.add(tube([[0, 1, 0], [x, -5, z]], .13, std('#20272d', .5, .4), 2)); g.add(cam);
  const L = new T.Group(); L.add(mesh(new T.CylinderGeometry(.35, 2.6, 1.5, 32, 1, true), std('#e9b23c', .5, 0, { side: T.DoubleSide }), 0, 0, 0), mesh(new T.SphereGeometry(.7, 16, 12), new T.MeshBasicMaterial({ color: '#fff3d0', toneMapped: false }), 0, -.3, 0), tube([[0, .7, 0], [0, 14, 0]], .06, std('#111'), 2)); const co = beam(0, 0, 0, 8, 13, '#ffe0a0', .07); L.add(co); L.position.set(0, 11.5, -4); g.add(L); const pl = new T.PointLight('#ffdc9c', 500, 44); pl.position.set(0, 9.5, -3); g.add(pl);
  let t0 = null; return (t, dt, w) => { if (t0 === null) t0 = t; const k = smooth(clamp((t - t0 - 1.5) / 5, 0, 1)); W.forEach(o => { o.position.x = o.userData.s * (24 - k * 10.5); }); back.position.z = -21 + k * 6.5; L.rotation.z = Math.sin(t * 1.1) * .05; L.rotation.x = Math.cos(t * .9) * .03; ball.position.y = -1.05 + Math.abs(Math.sin(t * 3.4)) * w * 3.2; pl.intensity = 500 + w * 350; };
}

/* the search: an armchair under X-ray, and what was found in the lights */
function rayons(g) {
  g.add(floor('#021018', -5, .5));
  const X = (color, k) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(color) }, k: { value: k }, scan: { value: 0 } }, vertexShader: 'varying vec3 n,v;varying float y;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-m.xyz;y=(modelMatrix*vec4(position,1.)).y;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 n,v;varying float y;uniform vec3 c;uniform float k,scan;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.6);float s=exp(-abs(y-scan)*1.4);gl_FragColor=vec4(c*(f*k+.05+s*.9),1.);\n#include <colorspace_fragment>\n}' });
  const m = X('#4fc4ff', .8), inner = X('#d8f6ff', 1.2), C = chair([m, inner]); C.scale.setScalar(1.6); C.position.set(0, 1, -14); g.add(C);
  for (let i = 0; i < 9; i++) { const s = tube(helix(5, .3, .95, 60), .05, inner, 90); s.position.set(-1.5 + (i % 3) * 1.5, -.5, -1.3 + Math.floor(i / 3) * 1.2); C.add(s); }
  const bar = mesh(new T.PlaneGeometry(22, .16), glowMat('#8fe2ff', .9), 0, 0, -13); g.add(bar);
  const fly = new T.Group(), fm = X('#ffc94a', .75); const el = (sx, sy, sz, x, y, z) => { const e = mesh(new T.SphereGeometry(1, 20, 14), fm, x, y, z); e.scale.set(sx, sy, sz); return e; }; fly.add(el(.62, .58, .6, 1.5, .1, 0), el(.85, .75, .75, .35, .1, 0), el(1.35, .72, .78, -1.5, 0, 0), el(.3, .34, .26, 1.85, .3, .4), el(.3, .34, .26, 1.85, .3, -.4)); for (const s of [-1, 1]) { const w = el(1.75, .03, .72, -1.4, .85, s * 1.15); w.rotation.y = s * .38; fly.add(w); for (let i = 0; i < 3; i++) fly.add(tube([[.7 - i * .5, -.4, s * .5], [1 - i * .8, -.5, s * 1.6], [1.1 - i * 1.05, -1.5, s * 2.1]], .06, fm, 10)); }
  const F = [fly, fly.clone()]; F.forEach((f, i) => { f.visible = false; g.add(f); f.userData.x = i ? 8.6 : -6.4; });
  const grid = []; for (let i = -12; i <= 12; i++) { grid.push(i * 2.4, -5, -24, i * 2.4, 22, -24, -29, 8 + i * 1.2, -24, 29, 8 + i * 1.2, -24); } const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(grid, 3)); g.add(new T.LineSegments(gg, new T.LineBasicMaterial({ color: '#0d4058' })));
  return (t, dt, w) => { const y = 5 + Math.sin(t * .9) * 8.5; m.uniforms.scan.value = inner.uniforms.scan.value = y; fm.uniforms.scan.value = -99; bar.position.y = y; C.rotation.y = .5 + t * .16; F.forEach((f, i) => { f.visible = w > 0; const k = clamp(w * 1.7 - i * .3, 0, 1), b = 1 - (1 - k) ** 3; f.position.set(f.userData.x, 22 - b * 16.5 + Math.sin(t * 1.4 + i * 2) * .5, -9); f.scale.setScalar(1.35); f.rotation.set(Math.PI + (1 - b) * 6 + Math.sin(t + i) * .15, (i ? 2.5 : .6) + (1 - b) * 4, .2); }); };
}

export const SETS = {
  face: { build: face, low: '#0c2438', high: '#030d16', key: '#ffffff', power: 1.5, year: '#ffffff', fog: [30, 90], hum: [160, .09, .07] },
  aeroport: { build: aeroport, low: '#e8805a', high: '#2c2258', key: '#ffd9b8', power: 2.8, year: '#ffffff', fog: [30, 100], hum: [240, .14, .1], win: 'jet' },
  salle: { build: salle({}), low: '#1d4460', high: '#071826', key: '#f4f8ff', power: 3, year: '#ffffff', fog: [22, 74], hum: [420, .05, .09] },
  gala: { build: salle({ clap: true }), low: '#2a5a7c', high: '#0a2032', key: '#fff6e4', power: 3.2, year: '#ffffff', fog: [24, 80], hum: [420, .05, .09], win: 'applause' },
  sacre: { build: salle({ gold: true }), low: '#8a5a16', high: '#2a1804', key: '#ffeec4', power: 3.2, year: '#ffd76a', fog: [26, 84], hum: [420, .05, .09], win: 'applause' },
  telephone: { build: telephone('#e0241b', '#5a0f0c'), low: '#8f1712', high: '#2f0504', key: '#fff0e2', power: 3.1, year: '#ffe9d9', fog: [30, 90], hum: [150, .08, .06], ring: true },
  telephonesoir: { build: telephone('#1f56d8', '#0c1c46'), low: '#173a8c', high: '#050d2a', key: '#eaf1ff', power: 3, year: '#ffffff', fog: [30, 90], hum: [150, .08, .06], ring: true },
  horloge: { build: horloge, low: '#2a5063', high: '#0b1c28', key: '#fff1d8', power: 2.7, year: '#ffffff', fog: [30, 90], hum: [130, .07, .06], tick: true },
  petite: { build: petite, low: '#24403c', high: '#0f1f1d', key: '#ffe6bd', power: 2.4, year: '#ffffff', fog: [34, 90], hum: [200, .09, .05] },
  rayons: { build: rayons, low: '#04212f', high: '#010a10', key: '#d6f2ff', power: 2.3, year: '#bfeaff', fog: [34, 100], hum: [90, .16, .5] },
};
