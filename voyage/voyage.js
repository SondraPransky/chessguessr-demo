// Le Voyage: 550 years of chess on one board, inside Chessguessr. Loaded only when the visitor opens it (site/src/app.js, openVoyage).
// The same engine tells the duels (duel.js): choose a side, take the real decisions, play the famous moves.
// One stop = arrive (the setting) -> the game plays itself -> the visitor finds the famous move -> the setting answers.
import * as T from './three.js';
import { STOPS, UI } from './stops.js';
import { WORLDS as TRAVEL } from './worlds.js';
import { SETS } from './sets.js';
import { scenes, DUEL_UI } from './duel.js';

const WORLDS = { ...TRAVEL, ...SETS };

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
const ease = k => 1 - Math.pow(1 - k, 3), inOut = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sq = a => (8 - +a[1]) * 8 + a.charCodeAt(0) - 97, X = i => (i & 7) - 3.5, ZZ = i => (i >> 3) - 3.5;
const parse = f => { const b = []; for (const c of f) { if (c === '/') continue; if (/\d/.test(c)) for (let i = 0; i < +c; i++) b.push(null); else b.push((c < 'a' ? 'w' : 'b') + c.toLowerCase()); } return b; };

/* ---------- where a piece may go (so the board can show it; good enough for one move, no castling or en passant) ---------- */
function targets(b, f) {
  const p = b[f], c = p[0], out = [], x = f & 7, y = f >> 3, on = (i, j) => i >= 0 && i < 8 && j >= 0 && j < 8;
  const ray = (dx, dy, n) => { for (let k = 1; k <= n && on(x + dx * k, y + dy * k); k++) { const t = (y + dy * k) * 8 + x + dx * k; if (b[t] && b[t][0] === c) break; out.push(t); if (b[t]) break; } };
  const R = [[1, 0], [-1, 0], [0, 1], [0, -1]], B = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  switch (p[1]) {
    case 'r': R.forEach(d => ray(...d, 7)); break; case 'b': B.forEach(d => ray(...d, 7)); break; case 'q': R.concat(B).forEach(d => ray(...d, 7)); break; case 'k': R.concat(B).forEach(d => ray(...d, 1)); break;
    case 'n': [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(d => ray(...d, 1)); break;
    default: { const d = c === 'w' ? -1 : 1, one = f + d * 8; if (on(x, y + d) && !b[one]) { out.push(one); const two = one + d * 8; if (y === (c === 'w' ? 6 : 1) && !b[two]) out.push(two); } for (const s of [-1, 1]) if (on(x + s, y + d) && b[one + s] && b[one + s][0] !== c) out.push(one + s); }
  }
  return out;
}
const legal = (b, f) => targets(b, f).filter(t => { const n = b.slice(), c = b[f][0]; n[t] = n[f]; n[f] = null; const k = n.indexOf(c + 'k'); return !n.some((p, i) => p && p[0] !== c && targets(n, i).includes(k)); });

/* ---------- the pieces: turned wood (lathe), the Knight is carved from a profile ---------- */
function pieceGeos() {
  const foot = r => [[0, 0], [r, 0], [r, .07], [r * .97, .12], [r * .84, .16], [r * .86, .21], [r * .7, .27]];
  const lathe = pts => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 40), ball = (r, y, a = 0, n = 12) => { const o = []; for (let i = 0; i <= n; i++) { const t = lerp(a, Math.PI, i / n); o.push([Math.max(0, Math.sin(t) * r), y - Math.cos(t) * r]); } return o; };
  const merge = list => { const pos = [], nor = []; for (let g of list) { if (g.index) g = g.toNonIndexed(); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); } const m = new T.BufferGeometry(); m.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return m; };
  const at = (g, x, y, z) => { g.translate(x, y, z); return g; };
  const g = {};
  g.p = lathe([...foot(.31), [.17, .4], [.125, .6], [.12, .66], [.2, .7], [.2, .74], [.1, .77], ...ball(.185, .92, .62)]);
  const crenel = []; for (let i = 0; i < 6; i++) { const b = new T.BoxGeometry(.13, .13, .1), a = i / 6 * Math.PI * 2; b.translate(0, 1.13, .235); b.rotateY(a); crenel.push(b); }
  g.r = merge([lathe([...foot(.36), [.24, .4], [.2, .72], [.2, .82], [.29, .88], [.3, 1.08], [.2, 1.08], [.19, .98], [0, .98]]), ...crenel]);
  g.b = merge([lathe([...foot(.34), [.18, .45], [.13, .8], [.13, .86], [.24, .9], [.24, .94], [.13, .98], [.19, 1.06], [.215, 1.16], [.18, 1.28], [.1, 1.4], [.05, 1.45], ...ball(.062, 1.49, .8, 8)]), (() => { const b = new T.BoxGeometry(.035, .26, .2); b.rotateZ(-.6); return at(b, .13, 1.27, 0); })()]);
  const tips = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; tips.push(at(new T.SphereGeometry(.05, 10, 8), Math.cos(a) * .255, 1.545, Math.sin(a) * .255)); }
  g.q = merge([lathe([...foot(.38), [.2, .5], [.135, .98], [.135, 1.04], [.27, 1.09], [.27, 1.13], [.15, 1.17], [.16, 1.25], [.27, 1.53], [.22, 1.54], [.17, 1.48], [.1, 1.56], ...ball(.075, 1.64, .7, 8)]), ...tips]);
  g.k = merge([lathe([...foot(.39), [.21, .52], [.145, 1.05], [.145, 1.11], [.28, 1.16], [.28, 1.2], [.16, 1.24], [.17, 1.32], [.25, 1.58], [.23, 1.63], [.08, 1.7], [0, 1.71]]), at(new T.BoxGeometry(.075, .28, .075), 0, 1.84, 0), at(new T.BoxGeometry(.22, .075, .075), 0, 1.86, 0)]);
  const s = new T.Shape(); s.moveTo(-.25, .25); s.lineTo(.24, .25); s.bezierCurveTo(.27, .42, .2, .5, .1, .6); s.bezierCurveTo(.06, .66, .07, .72, .12, .73); s.bezierCurveTo(.2, .73, .25, .67, .33, .66); s.bezierCurveTo(.43, .66, .47, .75, .44, .83); s.bezierCurveTo(.4, .95, .3, 1.02, .24, 1.12); s.bezierCurveTo(.2, 1.19, .13, 1.23, .08, 1.25); s.lineTo(.05, 1.4); s.lineTo(-.04, 1.26); s.bezierCurveTo(-.24, 1.18, -.36, .95, -.35, .7); s.bezierCurveTo(-.35, .52, -.28, .42, -.25, .25);
  let h = new T.ExtrudeGeometry(s, { depth: .17, bevelEnabled: true, bevelThickness: .085, bevelSize: .035, bevelSegments: 5, curveSegments: 14 }); h.translate(0, 0, -.085);
  const a = h.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), x = a.getX(i); a.setZ(i, a.getZ(i) * lerp(1.45, .72, clamp((y - .25) / .95, 0, 1)) * (x > .25 ? .82 : 1)); } h.computeVertexNormals();
  const eyes = [-1, 1].map(k => at(new T.SphereGeometry(.03, 8, 6), .17, 1.03, k * .118));
  g.n = merge([lathe([...foot(.35), [.27, .3], [0, .3]]), h, ...eyes]);
  return g;
}

// duel: null for the Voyage; { side: 'f' | 's' | undefined, i, made } to tell Fischer against Spassky (made: which decisions were the real ones)
export function openVoyage({ lang, sound, start, duel = null, onClose, onPlay, onStop }) {
  const L = UI[lang] ? lang : 'en', V = DUEL_UI[L], U = duel ? { ...UI[L], close: V.close, back: V.back } : UI[L], tx = o => o[L] || o.en, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let list = duel ? [] : STOPS, made = (duel && duel.made) || {};
  const root = document.createElement('div'); root.className = 'vy'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', duel ? 'Fischer – Spassky, 1972' : 'Le Voyage'); root.tabIndex = -1;
  root.innerHTML = `<canvas class="vy-c" role="img"></canvas><div class="vy-shade"></div>
    <div class="vy-top"><button type="button" class="vy-ico vy-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <ol class="vy-line"></ol><button type="button" class="vy-ico vy-b"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button></div>
    <div class="vy-panel"><p class="vy-place"></p><h2></h2><p class="vy-who"></p><p class="vy-txt" aria-live="polite"></p><p class="vy-tip" aria-live="polite"></p><div class="vy-act"><button type="button" class="btn big vy-go"></button><button type="button" class="btn big vy-go vy-two"></button><button type="button" class="link-btn vy-alt"></button></div></div>
    <div class="vy-sides" hidden><h2></h2><button type="button" data-side="f"><b></b><span></span></button><button type="button" data-side="s"><b></b><span></span></button></div>`;
  const $ = s => root.querySelector(s), canvas = $('canvas'), go = $('.vy-go'), two = $('.vy-two'), sides = $('.vy-sides'), alt = $('.vy-alt'), panel = $('.vy-panel');
  canvas.setAttribute('aria-label', U.board); $('.vy-x').setAttribute('aria-label', U.close); $('.vy-b').setAttribute('aria-label', U.back);
  const drawLine = () => { $('.vy-line').innerHTML = list.map((s, i) => `<li><button type="button" data-i="${i}" aria-label="${tx(s.place)}"><i></i><span>${s.mark ? tx(s.mark) : s.year}</span></button></li>`).join(''); $('.vy-line').hidden = !list.length; }; drawLine();

  const ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });   // throws without WebGL: the caller tells the visitor
  document.body.appendChild(root); const back = document.activeElement; document.documentElement.classList.add('vy-on'); root.focus();
  let dpr = Math.min(devicePixelRatio || 1, 2); ren.setPixelRatio(dpr); ren.outputColorSpace = T.SRGBColorSpace; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .1, 260); scene.fog = new T.Fog('#061d2c', 20, 70);
  const stage = new T.Group(); scene.add(stage);

  // reflections for the varnish: a small bright room, rendered once
  { const s = new T.Scene(), pm = new T.PMREMGenerator(ren); s.background = new T.Color('#3a3f46'); const box = (w, h, x, y, z, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v, v * .96), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; box(9, 5, 0, 8, 2, 7); box(3, 8, -8, 2, 2, 4); box(3, 8, 8, 3, -3, 3); box(14, 3, 0, 1, -9, 1.6); scene.environment = pm.fromScene(s, .03).texture; scene.environmentIntensity = .55; pm.dispose(); }
  const key = new T.DirectionalLight('#fff', 3), hemi = new T.HemisphereLight('#fff', '#444', 1); key.position.set(-6, 13, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .02; Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 2, far: 30 }); stage.add(key, key.target); scene.add(hemi);

  const sky = new T.Mesh(new T.SphereGeometry(200, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { lo: { value: new T.Color() }, hi: { value: new T.Color() } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 lo,hi;void main(){float k=smoothstep(-.02,.55,normalize(p).y);gl_FragColor=vec4(mix(lo,hi,k),1.);\n#include <colorspace_fragment>\n}' })); scene.add(sky);

  /* the board: the same brown as in the game */
  const boardG = new T.Group(); scene.add(boardG);
  { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 64; i++) { const px = (i & 7) * 128, py = (i >> 3) * 128, li = ((i & 7) + (i >> 3)) % 2 === 0; x.fillStyle = li ? '#f0d9b5' : '#b58863'; x.fillRect(px, py, 128, 128); x.save(); x.beginPath(); x.rect(px, py, 128, 128); x.clip(); for (let k = 0; k < 26; k++) { x.strokeStyle = li ? `rgba(150,105,55,${.05 + r() * .09})` : `rgba(80,42,18,${.06 + r() * .13})`; x.lineWidth = .6 + r() * 2; const y = py + r() * 128, w = r() * 9; x.beginPath(); x.moveTo(px, y); x.bezierCurveTo(px + 40, y + w, px + 90, y - w, px + 128, y + w / 2); x.stroke(); } x.restore(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const top = new T.Mesh(new T.PlaneGeometry(8, 8), new T.MeshStandardMaterial({ map: t, color: '#b8ada0', roughness: .5, envMapIntensity: .5 })); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; boardG.add(top);
    const wood = new T.MeshStandardMaterial({ color: '#5b341c', roughness: .4 }); const frame = new T.Shape([[-4.5, -4.5], [4.5, -4.5], [4.5, 4.5], [-4.5, 4.5]].map(p => new T.Vector2(...p))); frame.holes.push(new T.Shape([[-4, -4], [4, -4], [4, 4], [-4, 4]].map(p => new T.Vector2(...p))));
    const f = new T.Mesh(new T.ExtrudeGeometry(frame, { depth: .3, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 3 }), wood); f.rotation.x = -Math.PI / 2; f.position.y = -.3; f.castShadow = f.receiveShadow = true; boardG.add(f); }
  const plinthM = new T.MeshStandardMaterial({ color: '#888', roughness: .7 }), plinth = new T.Mesh(new T.CylinderGeometry(7.1, 7.5, 5, 72), plinthM); plinth.position.y = -2.9; plinth.receiveShadow = true; scene.add(plinth);

  const geos = pieceGeos(), mat = { w: new T.MeshPhysicalMaterial({ color: '#ead6b0', roughness: .4, clearcoat: .5, clearcoatRoughness: .25 }), b: new T.MeshPhysicalMaterial({ color: '#2a1c18', roughness: .3, clearcoat: .7, clearcoatRoughness: .2 }) };
  const lit = new T.MeshPhysicalMaterial({ color: '#ffd30e', roughness: .35, emissive: '#7a5c00' });
  let board = parse(START), men = [];   // men: { m: mesh, c: 'wq', at: square }
  const make = (c, i) => { const m = new T.Mesh(geos[c[1]], mat[c[0]]); m.castShadow = m.receiveShadow = true; m.scale.setScalar(1.08); m.position.set(X(i), 0, ZZ(i)); if (c[1] === 'n') m.rotation.y = (c[0] === 'w' ? 1 : -1) * Math.PI / 2 - .25; scene.add(m); const o = { m, c, at: i }; m.userData.o = o; return o; };
  board.forEach((c, i) => c && men.push(make(c, i)));
  const manAt = i => men.find(o => o.at === i);

  /* the giant year */
  const yc = document.createElement('canvas'); yc.width = 1400; yc.height = 520; const yx = yc.getContext('2d'), yt = new T.CanvasTexture(yc); yt.colorSpace = T.SRGBColorSpace; const year = new T.Mesh(new T.PlaneGeometry(16, 5.95), new T.MeshBasicMaterial({ map: yt, transparent: true, fog: false, toneMapped: false, depthWrite: false })); year.renderOrder = 5; const yearG = new T.Group(); year.position.set(0, 4.2, -9.5); yearG.add(year); scene.add(yearG);
  const fam = getComputedStyle(document.body).fontFamily; let shown = 0;
  const drawYear = v => { v = Math.round(v); if (v === shown) return; shown = v; yx.clearRect(0, 0, 1400, 520); yx.fillStyle = '#fff'; yx.font = `800 560px ${fam}`; yx.textAlign = 'center'; yx.textBaseline = 'middle'; try { yx.letterSpacing = '-22px'; } catch {} yx.fillText(v, 690, 285, 1380); yt.needsUpdate = true; };
  // the score of the match, Fischer first; an empty score leaves the setting alone
  let flip = 1, big = 1; const drawScore = v => { shown = v || '-'; big = v ? 1 : 0; yx.clearRect(0, 0, 1400, 520); if (!v) return; yx.fillStyle = '#fff'; yx.textAlign = 'center'; yx.textBaseline = 'middle'; try { yx.letterSpacing = '-8px'; } catch {} yx.fillStyle = 'rgba(3, 16, 26, .74)'; yx.beginPath(); yx.roundRect(10, 10, 1380, 500, 70); yx.fill(); yx.fillStyle = '#fff'; yx.font = `800 290px ${fam}`; const [a, b] = v.split(' – '); yx.fillText(a, 365, 195, 540); yx.fillText(b, 1035, 195, 540); yx.fillRect(672, 188, 56, 22); try { yx.letterSpacing = '0px'; } catch {} yx.font = `700 92px ${fam}`; yx.fillText('Fischer', 365, 415); yx.fillText('Spassky', 1035, 415); yt.needsUpdate = true; };
  const turnScore = v => guard(tween(800, k => { flip = Math.abs(1 - 2 * k) || .001; if (k >= .5 && shown !== v) drawScore(v); }));

  /* marks on squares */
  const flat = (geo, color, op) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color, transparent: true, opacity: op, fog: false, toneMapped: false, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; boardG.add(m); return m; };
  const from = flat(new T.PlaneGeometry(1, 1), '#ffd30e', .55), to = flat(new T.PlaneGeometry(1, 1), '#ffd30e', .55), dots = [...Array(28)].map(() => flat(new T.CircleGeometry(.17, 24), '#1d5c3a', .75)), rings = [...Array(8)].map(() => flat(new T.RingGeometry(.4, .49, 32), '#1d5c3a', .85));
  const mark = (m, i, y = .012) => { m.visible = i != null; if (i != null) m.position.set(X(i), y, ZZ(i)); };
  const clearMarks = () => { mark(from); mark(to); dots.forEach(d => mark(d)); rings.forEach(d => mark(d)); };

  /* ---------- sound: made in the browser, no audio file ---------- */
  let ac = null, amb = null; const audio = () => { if (!sound()) return null; if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } } if (ac.state === 'suspended') ac.resume(); return ac; };
  const noise = c => { const b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .04 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 6; } return b; };
  const knock = (v = .5) => { const c = audio(); if (!c) return; const n = c.sampleRate * .06 | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 5); const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = 650 + Math.random() * 350; f.Q.value = 1.4; g.gain.value = v; s.buffer = b; s.connect(f).connect(g).connect(c.destination); s.start(); };
  const chord = notes => { const c = audio(); if (!c) return; notes.forEach((h, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * .11; o.type = 'triangle'; o.frequency.value = h; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + 2.4); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 2.5); }); };
  const ambient = h => { const c = audio(); if (!c) return; if (amb) { const a = amb; a.g.gain.linearRampToValueAtTime(0, c.currentTime + 1.4); setTimeout(() => { try { a.s.stop(); a.l.stop(); } catch {} }, 1600); amb = null; } if (!h) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); s.buffer = noise(c); s.loop = true; f.type = 'lowpass'; f.frequency.value = h[0]; g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(h[1], c.currentTime + 2); l.frequency.value = h[2]; lg.gain.value = h[0] * .45; l.connect(lg).connect(f.frequency); s.connect(f).connect(g).connect(c.destination); s.start(); l.start(); amb = { s, g, l }; };

  const later = (d, fn) => { const c = audio(); if (c) fn(c, c.currentTime + d); };
  const burst = (d, v, f, len = .03) => later(d, (c, t) => { const n = c.sampleRate * len | 0, b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); q.type = 'bandpass'; q.frequency.value = f; g.gain.value = v; s.buffer = b; s.connect(q).connect(g).connect(c.destination); s.start(t); });
  const fx = {
    ring: () => { for (let i = 0; i < 26; i++) later(i * .055, (c, t) => { [1180, 1490].forEach(h => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = h; g.gain.setValueAtTime(.045, t); g.gain.exponentialRampToValueAtTime(.0001, t + .16); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .18); }); }); },
    tick: () => burst(0, .35, 2400, .02),
    applause: () => { for (let i = 0; i < 420; i++) { const d = Math.random() * 5; burst(d, .16 * Math.min(1, d * 3) * (1 - d / 5.4), 900 + Math.random() * 1500); } },
    jet: () => later(0, (c, t) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise(c); f.type = 'lowpass'; f.frequency.setValueAtTime(200, t); f.frequency.exponentialRampToValueAtTime(2600, t + 2); f.frequency.exponentialRampToValueAtTime(160, t + 3.9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + 1.6); g.gain.linearRampToValueAtTime(0, t + 3.9); s.connect(f).connect(g).connect(c.destination); s.start(t); s.stop(t + 4); }),
  };
  const repeat = (name, every) => still || guard((async () => { while (!winning) { fx[name](); await wait(every); } })());

  /* ---------- timing: every wait belongs to a run; changing stop cancels the older run ---------- */
  let run = 0, tweens = [], dead = false, clock = 0; const STOP = Symbol('stop');
  const tween = (ms, fn, e = inOut) => { const r = run; if (still) ms = Math.min(ms, 1); return new Promise((ok, no) => tweens.push({ r, t: 0, ms, fn, e, ok, no })); };
  const wait = ms => tween(ms, () => {}); const step = ms => { const now = tweens; tweens = []; for (const w of now) { if (w.r !== run) { w.no(STOP); continue; } w.t += ms; const k = Math.min(1, w.t / Math.max(1, w.ms)); w.fn(w.e(k)); if (k < 1) tweens.push(w); else w.ok(); } };
  const guard = p => p.catch(e => { if (e !== STOP) throw e; });

  /* ---------- camera ---------- */
  const eye = { az: .5, el: .3, r: 20, y: 1.5 }, aim = { ...eye }; let pull = 1.6, side = 0, drift = 0, drag = 0, px = 0, shiftX = 0, shiftY = 0, W = 1, H = 1, tall = false, centre = false;
  const VIEW = { arrive: [.3, .2, 1.34, 2.7], play: [-.22, .52, 1.06, .5], ask: [0, 1.16, 1, 0], win: [-.2, .25, 1.3, 2.7], end: [.7, .34, 1.7, 2], choose: [.1, .43, 1.3, 2.3], side: [0, .17, 1.62, 3.1] };
  const look = v => { const [a, e, r, y] = VIEW[v]; aim.az = side + a; aim.el = tall && v === 'ask' ? 1.2 : e; aim.y = y; aim.k = r; drift = v === 'ask' ? 0 : 1; };
  const fit = () => { W = root.clientWidth; H = root.clientHeight; tall = W / H < .9; ren.setPixelRatio(dpr); ren.setSize(W, H, false); cam.aspect = W / H; cam.fov = tall ? 48 : 34; const free = tall ? 1 : Math.min(1, (W - 400) / W), th = Math.tan(cam.fov * Math.PI / 360), byW = 5.35 / (th * cam.aspect * free), byH = (tall ? 5.1 / .56 : 5.35) / th; pull = Math.max(byW, byH) + (tall ? 2.2 : .8); shiftX = tall || centre ? 0 : Math.min(230, W * .15); shiftY = tall && !centre ? H * .15 : 0; cam.setViewOffset(W, H, -shiftX, shiftY, W, H); };
  addEventListener('resize', fit);

  /* ---------- worlds ---------- */
  let world = null, win = 0, winning = false; const lo = new T.Color(), hi = new T.Color(), cA = new T.Color();
  const dispose = g => g.traverse(o => { if (o.geometry && !Object.values(geos).includes(o.geometry)) o.geometry.dispose(); [].concat(o.material || []).forEach(m => { if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); }); });
  function raise(name, yr, score) {   // score: undefined shows the year
    const W0 = WORLDS[name], old = world, g = new T.Group(), up = W0.build(g, geos) || (() => {}); stage.add(g); win = 0; winning = false; world = { g, up, W: W0 }; up(clock, 0, 0);
    const kids = g.children.map((c, i) => ({ c, y: c.position.y, d: c.userData.still ? 0 : Math.min(.5, i * .035) })), y0 = typeof shown === 'number' && shown || yr - 1, digits = score === undefined, turn = !digits && shown !== (score || '-'), a = { lo: lo.clone(), hi: hi.clone(), k: key.color.clone(), p: key.intensity, y: year.material.color.clone(), n: scene.fog.near0 || 20, f: scene.fog.far0 || 70, pl: plinthM.color.clone() }, b = { lo: new T.Color(W0.low), hi: new T.Color(W0.high), k: new T.Color(W0.key), y: new T.Color(W0.year) }, first = !old;
    kids.forEach(k => { k.c.position.y = k.y - 40; });
    if (old) guard(tween(900, k => { old.g.position.y = -42 * k; }, k => k * k).then(() => 0));
    ambient(W0.hum);
    return tween(first ? 1600 : 2300, k => {
      if (old && k > .45 && old.g.parent) { stage.remove(old.g); dispose(old.g); }
      lo.lerpColors(a.lo, b.lo, first ? 1 : k); hi.lerpColors(a.hi, b.hi, first ? 1 : k); key.color.lerpColors(a.k, b.k, k); key.intensity = lerp(a.p, W0.power, k); year.material.color.lerpColors(a.y, b.y, k); scene.fog.near0 = lerp(a.n, W0.fog[0], k); scene.fog.far0 = lerp(a.f, W0.fog[1], k); plinthM.color.lerpColors(a.pl, cA.copy(b.hi).lerp(b.lo, .5), k);
      if (digits) { flip = big = 1; drawYear(lerp(y0, yr, k)); } else if (turn) { flip = first ? 1 : Math.abs(1 - 2 * k) || .001; if ((first || k > .5) && shown !== (score || '-')) drawScore(score); } kids.forEach(o => { const q = clamp((k - o.d) / (1 - o.d), 0, 1); o.c.position.y = o.y - 40 * (1 - ease(q)); });
    }, k => k).then(() => { kids.forEach(o => { o.c.position.y = o.y; }); flip = 1; });
  }

  /* ---------- pieces in motion ---------- */
  const hop = (o, i, ms, h = .5) => { const a = o.m.position.clone(); o.at = i; return tween(ms, k => { o.m.position.set(lerp(a.x, X(i), k), Math.sin(k * Math.PI) * h + a.y * (1 - k), lerp(a.z, ZZ(i), k)); }); };
  const gone = (o, ms) => { men = men.filter(x => x !== o); const s = o.m.position.clone(), d = Math.sign(s.x || 1) * 3, r = run; let done = false; const end = () => { if (!done) { done = true; scene.remove(o.m); } }; tween(ms, k => { o.m.position.set(s.x + d * k, s.y + Math.sin(k * 2.2) * 1.6, s.z); o.m.scale.setScalar(1.08 * (1 - k)); }, k => k).then(end, end); };
  function setBoard(b, ms) {   // the pieces of the last game fly back to their squares for the next one
    let free = men.slice(); const jobs = [], next = [];
    b.forEach((c, i) => { if (c) { const o = manAt(i); if (o && o.c === c && free.includes(o)) { free = free.filter(x => x !== o); next.push(o); b[i] = { c, o }; } } });
    b.forEach((c, i) => { if (typeof c !== 'string') return; const k = free.findIndex(o => o.c === c); let o; if (k >= 0) o = free.splice(k, 1)[0]; else { o = make(c, i); o.m.position.set(X(i), 9 + Math.random() * 5, ZZ(i)); } next.push(o); jobs.push([o, i]); });
    free.forEach(o => gone(o, 400)); men = next; board = b.map(c => (c ? c.c || c : null)); men.forEach(o => { o.m.scale.setScalar(1.08); o.m.material = mat[o.c[0]]; });
    return Promise.all(jobs.map(([o, i], n) => hop(o, i, ms * (.6 + (n % 7) * .06), 1.4)).concat(next.filter(o => !jobs.some(j => j[0] === o)).map(o => hop(o, o.at, 200, 0))));
  }
  function move(u, ms, h) {
    const f = sq(u), t = sq(u.slice(2)), o = manAt(f), hit = manAt(t), jobs = []; if (!o) return Promise.resolve();
    if (o.c[1] === 'k' && Math.abs(f - t) === 2) { const r = manAt(t > f ? t + 1 : t - 2), d = t > f ? t - 1 : t + 1; if (r) { board[d] = r.c; board[r.at] = null; jobs.push(hop(r, d, ms, .9)); } }
    let cap = hit; if (o.c[1] === 'p' && (f & 7) !== (t & 7) && !hit) { const e = f - (f & 7) + (t & 7); cap = manAt(e); board[e] = null; }
    if (cap) gone(cap, Math.max(260, ms)); board[t] = u[4] ? o.c[0] + u[4] : o.c; board[f] = null; if (u[4]) { o.c = board[t]; o.m.geometry = geos[u[4]]; }
    jobs.push(hop(o, t, ms, h ?? (o.c[1] === 'n' ? .9 : .22))); mark(from, f); mark(to, t); return Promise.all(jobs).then(() => knock(h ? 1 : .35));
  }

  /* ---------- the panel ---------- */
  let cur = 0, phase = '', miss = 0, onGo = null, onTwo = null, onAlt = null;
  const say = (st, txt, { act, alt: al, pair, tip = '', head = true, verdict = '' } = {}) => {
    panel.classList.toggle('brief', !head); $('.vy-place').textContent = tx(st.place); $('h2').textContent = tx(st.title); $('.vy-who').textContent = verdict || st.players; panel.classList.toggle('told', !!verdict); $('.vy-txt').textContent = txt; $('.vy-tip').textContent = tip;
    if (pair) act = pair[0]; go.hidden = !act; if (act) { go.textContent = act[0]; onGo = act[1]; } two.hidden = !pair; if (pair) { two.textContent = pair[1][0]; onTwo = pair[1][1]; } alt.hidden = !al; if (al) { alt.textContent = al[0]; onAlt = al[1]; }
    panel.classList.remove('in'); void panel.offsetWidth; panel.classList.add('in');
  };
  go.addEventListener('click', () => onGo && onGo()); two.addEventListener('click', () => onTwo && onTwo()); alt.addEventListener('click', () => onAlt && onAlt());

  function visit(i) {
    run++; step(0); cur = i; const st = list[i], ms = st.moves.split(' '); phase = 'arrive'; clearMarks(); unlift(); note(i);
    root.querySelectorAll('.vy-line li').forEach((l, k) => { l.className = k === i ? 'on' : k < i ? 'past' : ''; l.firstChild.toggleAttribute('aria-current', k === i); }); $('.vy-b').hidden = i === 0 && !duel; sides.hidden = true; panel.hidden = false; if (centre) { centre = false; fit(); }
    side = (st.near ? st.near === 'b' : st.ply % 2) ? Math.PI : 0; aim.az = side; stage.rotation.y = side + .16; look(st.choose && st.g ? 'choose' : 'arrive'); panel.dataset.step = 'arrive';
    if (st.choose) say(st, tx(st.intro), { pair: st.choose.map((c, k) => [tx(c), () => decide(st, ms, k)]), tip: st.q ? tx(st.q) : '' }); else say(st, tx(st.intro), { act: [U.watch, () => play(st, ms)] });
    go.disabled = two.disabled = true; const W0 = WORLDS[st.world], ply = st.choose && st.g ? st.ply : 0;
    guard(Promise.all([raise(st.world, st.year, duel && st.score ? st.score[0] : undefined), setBoard(replay(ms, ply), 1300)]).then(() => { go.disabled = two.disabled = false; if (ply) { const u = ms[ply - 1]; mark(from, sq(u)); mark(to, sq(u.slice(2))); } if (W0.ring) repeat('ring', 3200); if (W0.tick) repeat('tick', 500); if (st.choose) root.focus({ preventScroll: true }); else if (document.activeElement === root || document.activeElement === document.body) go.focus({ preventScroll: true }); }));
  }
  // a decision: the visitor chooses, then sees what he really did
  function decide(st, ms, k) {
    if (phase !== 'arrive') return; phase = 'win'; const ok = k === st.real, H = V[duel.side]; if (!st.guess) { made[st.id] = ok; note(cur); }
    audio(); knock(.4); clearMarks(); look('win'); panel.dataset.step = 'win'; winning = true; if (WORLDS[st.world].win) fx[WORLDS[st.world].win](); else chord(ok ? [392, 523, 659] : [330, 392]); reveal(st);
    const last = cur === list.length - 1, verdict = (st.guess ? (ok ? V.right : V.no) : (ok ? V.same : V.other).replace('{h}', H));
    say(st, tx(st.after), { act: [U.next, () => (last ? end() : visit(cur + 1))], verdict }); go.focus({ preventScroll: true });
    if (st.show) guard((async () => { await wait(900); for (let i = 0; i < st.show; i++) { await move(ms[st.ply + i], 800, 1); await wait(500); } })());
  }
  const reveal = st => { if (duel && st.score && st.score[1]) guard(wait(1400).then(() => turnScore(st.score[1]))); };
  const note = i => (duel ? onStop(i, duel.side, made) : onStop(i));

  /* choosing a side: the whole screen is two buttons */
  function pickSide() {
    run++; step(0); phase = 'side'; clearMarks(); unlift(); list = []; drawLine(); $('.vy-b').hidden = true; panel.hidden = true; sides.hidden = false; centre = true; fit();
    side = -Math.PI / 2; aim.az = side; eye.az = side; stage.rotation.y = side; look('side'); made = {}; note(-1); guard(Promise.all([raise('face', 1972, ''), setBoard(parse(START), 1300)]).then(() => 0));
    sides.querySelector('button').focus({ preventScroll: true });
  }
  if (duel) { sides.querySelector('h2').textContent = V.sideH; sides.querySelectorAll('button').forEach(b => { const k = b.dataset.side; b.querySelector('b').textContent = V[k]; b.querySelector('span').textContent = V[k + 'Sub']; const lean = d => { if (phase === 'side') aim.az = side + d * (k === 'f' ? .14 : -.14); }; b.addEventListener('pointerenter', () => lean(1)); b.addEventListener('pointerleave', () => lean(0)); b.addEventListener('click', () => { audio(); knock(.6); enter(k, 0); }); }); }
  function enter(k, i) { duel.side = k; list = scenes(k); drawLine(); visit(clamp(i | 0, 0, list.length - 1)); }

  function play(st, ms) {
    phase = 'play'; look('play'); panel.dataset.step = 'play'; audio();
    const jump = () => { run++; step(0); const b = replay(ms, st.ply); guard(setBoard(b, 500).then(() => ask(st, ms))); if (st.ply) { mark(from, sq(ms[st.ply - 1])); mark(to, sq(ms[st.ply - 1].slice(2))); } };
    say(st, '', { alt: [U.skip, jump] });
    guard((async () => { await wait(500); for (let i = 0; i < st.ply; i++) { const left = st.ply - i, d = left <= 4 ? 480 : left <= 10 ? 260 : clamp(5200 / st.ply, 55, 230); await move(ms[i], d); if (left <= 4) await wait(140); } await wait(450); ask(st, ms); })());
  }
  const replay = (ms, n) => { let b = parse(START); for (let i = 0; i < n; i++) { const u = ms[i], f = sq(u), t = sq(u.slice(2)), p = b[f]; if (p[1] === 'k' && Math.abs(f - t) === 2) { const r = t > f ? t + 1 : t - 2; b[t > f ? t - 1 : t + 1] = b[r]; b[r] = null; } if (p[1] === 'p' && (f & 7) !== (t & 7) && !b[t]) b[f - (f & 7) + (t & 7)] = null; b[t] = u[4] ? p[0] + u[4] : p; b[f] = null; } return b; };
  const hero = st => st.players.split(' – ')[st.ply % 2].split(' ').pop();
  function ask(st, ms) {
    phase = 'ask'; miss = 0; look('ask'); panel.dataset.step = 'ask';
    say(st, tx(st.ask), { alt: [U.show, () => found(st, ms, true)], tip: U.tap, head: false });
  }
  function found(st, ms, shownIt) {
    if (phase !== 'ask') return; phase = 'win'; unlift(); clearMarks(); look('win'); say(st, shownIt ? U.shown : U.good, { head: false }); panel.dataset.step = 'win';
    guard((async () => {
      await wait(shownIt ? 500 : 120); await move(ms[st.ply], still ? 1 : 950, 1.5); winning = true; if (WORLDS[st.world].win) fx[WORLDS[st.world].win](); else chord(shownIt ? [262, 392] : [392, 523, 659, 784]); reveal(st);
      const last = cur === list.length - 1; say(st, tx(st.after), { act: [U.next, () => (last ? end() : visit(cur + 1))] }); go.focus({ preventScroll: true });
      if (st.rest) { await wait(2200); for (let i = st.ply + 1; i < (st.rest > 1 ? st.rest : ms.length); i++) { await move(ms[i], 420); await wait(ms.length - i < 4 ? 420 : 210); } }
    })());
  }
  function end() {
    run++; step(0); phase = 'end'; clearMarks(); look(duel ? 'win' : 'end'); panel.dataset.step = 'end'; guard(setBoard(parse(START), 1200)); if (duel) return endDuel();
    say({ place: { [L]: 'Chessguessr' }, title: { [L]: U.endT }, players: '' }, U.endP, { act: [U.endGo, () => { close(); onPlay(); }], alt: [U.endHome, () => close()] }); onStop(-1); go.focus({ preventScroll: true });
  }

  function endDuel() {
    const o = duel.side === 'f' ? 's' : 'f', m = list.filter(s => made[s.id] !== undefined), n = m.filter(s => made[s.id]).length, tally = m.length ? V.tally.replace('{h}', V[duel.side]).replace('{n}', n).replace('{m}', m.length) + ' ' : ''; $('.vy-b').hidden = false;
    say({ place: { [L]: 'Reykjavik, 1972' }, title: { [L]: V.endT }, players: '' }, tally + V.endP.replace('{o}', V[o]), { act: [V.again.replace('{o}', V[o]), () => { made = {}; enter(o, 0); }], alt: [V.home, () => close()] }); note(-1); go.focus({ preventScroll: true });
  }

  /* ---------- playing on the board: tap then tap, or drag ---------- */
  const ray = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0), v2 = new T.Vector2(), hitP = new T.Vector3(); let held = null, moves = [], down = null;
  const aimAt = e => { const r = canvas.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(v2, cam); };
  const cell = () => { if (!ray.ray.intersectPlane(ground, hitP)) return null; const c = Math.floor(hitP.x + 4), r = Math.floor(hitP.z + 4); return c >= 0 && c < 8 && r >= 0 && r < 8 ? r * 8 + c : null; };
  const pick = () => { const h = ray.intersectObjects(men.map(o => o.m), false)[0]; return h ? h.object.userData.o : manAt(cell()); };
  function unlift() { if (held) { held.m.position.set(X(held.at), 0, ZZ(held.at)); held = null; } moves = []; }
  function lift(o) { unlift(); clearMarks(); held = o; o.m.position.y = .35; mark(from, o.at); moves = legal(board, o.at); let a = 0, b = 0; moves.forEach(t => (board[t] ? mark(rings[b++ % 8], t, .014) : mark(dots[a++ % 28], t, .014))); }
  function drop(t) {
    const st = list[cur], ms = st.moves.split(' '), u = ms[st.ply], o = held; if (t == null || t === o.at || !moves.includes(t)) return false;
    if (sq(u) === o.at && sq(u.slice(2)) === t) { found(st, ms, false); return true; }
    miss++; const a = o.at; held = null; moves = []; clearMarks(); knock(.3); const p = o.m.position.clone(); guard(tween(260, k => o.m.position.set(lerp(p.x, X(t), k), .2, lerp(p.z, ZZ(t), k))).then(() => tween(380, k => o.m.position.set(lerp(X(t), X(a), k), .2 * (1 - k), lerp(ZZ(t), ZZ(a), k)))));
    if (navigator.vibrate) try { navigator.vibrate(40); } catch {}
    $('.vy-tip').textContent = miss > 1 ? U.wrong2 : U.wrong.replace('{p}', hero(st)); if (miss > 1) manAt(sq(u)).m.material = lit; return true;
  }
  canvas.addEventListener('pointerdown', e => {
    down = { x: e.clientX, y: e.clientY, d0: drag, id: e.pointerId, piece: false, far: false, again: false }; try { canvas.setPointerCapture(e.pointerId); } catch {}
    if (phase !== 'ask') return; aimAt(e); const c = cell(); if (held && c != null && moves.includes(c)) { down.piece = true; down.to = c; return; }
    const o = pick(); if (o && o.c[0] === (list[cur].ply % 2 ? 'b' : 'w')) { down.again = held === o; if (held !== o) lift(o); down.piece = true; } else if (o && held && moves.includes(o.at)) { down.piece = true; down.to = o.at; }
  });
  canvas.addEventListener('pointermove', e => {
    px = (e.clientX / W - .5) * (e.pointerType === 'mouse' ? 1 : 0); if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 8) down.far = true;
    if (down.piece && held && down.far && down.to == null) { aimAt(e); if (ray.ray.intersectPlane(ground, hitP)) held.m.position.set(clamp(hitP.x, -4.4, 4.4), .45, clamp(hitP.z, -4.4, 4.4)); } else if (!down.piece && phase !== 'ask') drag = clamp(down.d0 - dx / W * 2.4, -1, 1);
  });
  const up = e => { if (!down) return; const d = down; down = null; if (phase !== 'ask' || !d.piece || !held || e.type === 'pointercancel') { if (held && e.type === 'pointercancel') held.m.position.set(X(held.at), .35, ZZ(held.at)); return; }
    if (d.to != null) { drop(d.to); return; } if (d.far) { aimAt(e); if (!drop(cell())) held.m.position.set(X(held.at), .35, ZZ(held.at)); } else if (d.again) { unlift(); clearMarks(); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  /* ---------- drawing ---------- */
  let last = performance.now(), slow = 0, raf = 0, frames = 0;
  function frame(ms, draw = true) {
    const dt = Math.min(.05, ms / 1000); clock += dt; step(Math.min(ms, 60));
    if (winning && win < 1) win = Math.min(1, win + (still ? 1 : dt / 2.4));
    if (world) world.up(clock, dt, win);
    if (!down) drag *= Math.pow(.25, dt); const k = still ? 1 : 1 - Math.exp(-dt * 2.6); for (const q of ['el', 'y']) eye[q] = lerp(eye[q], aim[q], k); eye.az += (aim.az - eye.az) * k; eye.k = lerp(eye.k || 2, aim.k, k);
    const az = eye.az + drag + (still ? 0 : drift * Math.sin(clock * .16) * .1) - px * .12 * drift, r = pull * eye.k; cam.position.set(Math.sin(az) * Math.cos(eye.el) * r, eye.y + Math.sin(eye.el) * r, Math.cos(az) * Math.cos(eye.el) * r); cam.lookAt(0, eye.y, 0); yearG.rotation.y = az;
    const base = r - 13; scene.fog.color.copy(lo); scene.fog.near = (scene.fog.near0 || 20) + base; scene.fog.far = (scene.fog.far0 || 70) + base; sky.material.uniforms.lo.value.copy(lo); sky.material.uniforms.hi.value.copy(hi); hemi.color.copy(lo).lerp(cA.set('#fff'), .55); hemi.groundColor.copy(hi); hemi.intensity = 1.25;
    const wide = 2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect * (r + 9.5) * (tall ? .9 : 1 - 420 / W); year.scale.setScalar(Math.min(.98, wide / 13.4)); year.position.y = 1.35 + 2.7 * year.scale.x; year.scale.y *= flip; year.material.opacity = big * clamp(1.25 - Math.max(0, eye.el - .5) * 2.6, 0, 1);
    if (draw) ren.render(scene, cam);
  }
  function loop(now) { if (dead) return; raf = requestAnimationFrame(loop); const ms = now - last; last = now; if (document.hidden) return; frame(ms);
    if (++frames > 40 && dpr > 1) { slow = ms > 30 ? slow + 1 : Math.max(0, slow - .5); if (slow > 25) { dpr = Math.max(1, dpr - .5); slow = 0; frames = 0; fit(); } } }   // slower devices get fewer pixels, not fewer images

  function close() { if (dead) return; dead = true; run++; step(0); cancelAnimationFrame(raf); removeEventListener('resize', fit); document.removeEventListener('keydown', keys, true); ambient(null); if (ac) setTimeout(() => ac.close(), 1700); if (world) dispose(world.g); ren.dispose(); ren.forceContextLoss(); root.remove(); document.documentElement.classList.remove('vy-on'); if (back && back.focus) back.focus({ preventScroll: true }); onClose(); }
  const keys = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { const f = [...root.querySelectorAll('button')].filter(b => b.offsetParent && !b.disabled), i = f.indexOf(document.activeElement); if (!f.length) return; if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } };
  document.addEventListener('keydown', keys, true); $('.vy-x').addEventListener('click', close); $('.vy-b').addEventListener('click', () => { if (phase !== 'end' && cur === 0 && duel) pickSide(); else visit(phase === 'end' ? cur : cur - 1); }); $('.vy-line').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) visit(+b.dataset.i); });

  fit(); eye.k = 2.2; if (!duel) visit(clamp(start | 0, 0, STOPS.length - 1)); else if (duel.side) enter(duel.side, duel.i); else pickSide(); raf = requestAnimationFrame(t => { last = t; loop(t); });
  // frame / hold / hide / project: to step the scene by hand (screenshots, cover picture, checks)
  return { close, visit, frame, state: () => ({ cur, phase, win, men: men.length, board: board.map(c => c || '.').join(' ') }), hold: () => cancelAnimationFrame(raf), hide: v => { panel.hidden = v; root.querySelector('.vy-top').hidden = v; root.querySelector('.vy-shade').hidden = v; }, project: i => { const p = new T.Vector3(X(i), 0, ZZ(i)).project(cam), r = canvas.getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }, get list() { return list; }, STOPS };
}
