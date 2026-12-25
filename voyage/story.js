// The great duels: a story in pictures, inside Chesstoric. Loaded only when the visitor opens it (site/src/app.js, openVoyage(true)).
// Choose a duel, a side, then live it scene by scene: a real decision (two buttons, then what he really did) or a famous move to find on the board.
// Every scene exists in three styles, and the visitor can change at any time: bd (comic panels), ombres (shadow theatre), cinema.
// Pictures: site/voyage/img/<style>/<art>.webp (comic: <art>_a, _b, _c), drawn by code with Blender.
import { scenes, DUELS, DUEL_UI } from './duel.js';
import { sq, replay } from './board.js';
import { flatBoard, threePanels, drawPanels } from './flat.js';
import { makeSound } from './sound.js';

const STYLES = ['bd', 'ombres', 'cinema'], IMG = new URL('./img/', import.meta.url).href;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// sounds of a picture (loop: until the visitor has answered; end: with the answer), words drawn in the comic panels (b, c), who: the real face of a player (from a free photo, credits in ../art/p/credits.html), and q: the shadow theatre has a first picture, <art>_q, that does not give the answer; x: what to keep in view on a phone (cinema)
const ART = {
  surprise: { who: 'Bobby Fischer' }, retour: { who: 'Boris Spassky' }, dame: { who: 'Garry Kasparov' }, cinq: { who: 'Anatoly Karpov' },
  avion: { end: 'jet', c: 'VROOOM', hum: [240, .12, .05] }, chaise: { loop: ['tick', 1000], b: 'TIC TAC', hum: [180, .05, .05] }, telephone: { loop: ['ring', 3600], b: 'DRIIING !', hum: [200, .05, .04] },
  applaudir: { end: 'applause', b: 'CLAP CLAP', q: 1 }, mouches: { q: 1 }, gala: { end: 'applause' }, titre: { end: 'applause' }, champion: { end: 'applause' }, appel: { c: 'CLIC', hum: [160, .06, .03] }, micros: { end: 'shutter', b: 'CLIC CLAC' },
  prison: { end: 'clang', c: 'CLANG', hum: [140, .08, .03] }, piond: { hum: [520, .1, .09] }, sixieme: { hum: [520, .1, .09], b: 'TIC TAC', x: '31%' }, tenir: { hum: [150, .08, .04] },
};

export function openStory({ lang, words, sound, saved = {}, style = 'bd', onStyle, onStop, onClose }) {
  const L = DUEL_UI[lang] ? lang : 'en', V = { ...DUEL_UI[L], ...(words && words.duel) }, tx = o => (words && words.text[o.en]) || o[L] || o.en, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let { id, side, made = {} } = saved, list = [], cur = 0, phase = '', miss = 0; if (!STYLES.includes(style)) style = 'bd'; if (!DUELS[id]) id = side ? 'fs' : undefined;
  const D = () => DUELS[id], N = k => D().names[k], versus = d => DUELS[d].sides.map(k => DUELS[d].names[k]).join(' – ');
  const { audio, knock, chord, ambient, fx, stop: hush } = makeSound(sound);
  const root = document.createElement('div'); root.className = 'st'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', V.duelH); root.tabIndex = -1;
  root.innerHTML = `<header class="st-top"><button type="button" class="st-ico st-b" aria-label="${V.back}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button><ol class="st-line"></ol>
      <div class="st-styles" role="group" aria-label="${V.styleH}">${STYLES.map(s => `<button type="button" data-s="${s}">${V.styles[s]}</button>`).join('')}</div><button type="button" class="st-ico st-x" aria-label="${V.close}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>
    <main class="st-stage"><div class="st-art"></div><div class="st-board" role="group" aria-label="${V.board}" hidden></div></main>
    <div class="st-foot"><div class="st-say"><p class="st-place"><span></span><b class="st-score"></b></p><h2></h2><p class="st-verdict"></p><p class="st-txt" aria-live="polite"></p><p class="st-tip" aria-live="polite"></p></div><div class="st-act"></div></div>
    <section class="st-pick" hidden><h2></h2><button type="button"><img alt=""><span><b></b><small></small></span></button><button type="button"><img alt=""><span><b></b><small></small></span></button></section>`;
  const $ = s => root.querySelector(s), art = $('.st-art'), stage = $('.st-stage'), boardEl = $('.st-board'), act = $('.st-act'), pick = $('.st-pick'), foot = $('.st-foot');
  document.body.appendChild(root); const before = document.activeElement; document.documentElement.classList.add('vy-on');

  /* ---------- time: every wait belongs to a run; changing scene cancels the older run ---------- */
  let run = 0; const STOP = Symbol('stop');
  const wait = ms => { const r = run; return new Promise((ok, no) => setTimeout(() => (r === run ? ok() : no(STOP)), still ? Math.min(ms, 60) : ms)); };
  const guard = p => p.catch(e => { if (e !== STOP) throw e; });
  let loop = 0; const quiet = () => { clearInterval(loop); loop = 0; };

  /* ---------- pictures ---------- */
  const src = (s, a) => `${IMG}${s}/${a}.webp`, narrow = () => root.clientWidth / root.clientHeight < .9;
  const face = k => (style === 'bd' ? src('bd', `face_${k}_a`) : src(style, `face_${k}`));
  let shown = null;   // { art, answer, solo, board }: what is on stage, to draw it again in another style or size
  function draw(next, fresh) {
    if (next) shown = next; if (!shown) return; const W = art.clientWidth, H = art.clientHeight; if (!W || !H) return;
    if (style === 'bd') comic(W, H, fresh); else picture(fresh);
  }
  function comic(W, H, fresh) {
    const { art: a, answer, solo, board } = shown, k = Math.min(26, W * .03), one = solo || board, w = ART[a] || {};
    const P = one ? [[[0, 0], [W, 0], [board && !narrow() ? W - k : W, H], [0, H]]] : threePanels(W, H, W / H < 1.05);
    drawPanels(art, W, H, P.map((pts, i) => { const n = 'abc'[i]; return { pts, src: src('bd', `${a}_${n}`), word: w[n], cap: w.who, top: solo, wait: n === 'c' && !answer, ...(n === 'c' ? { wordY: .24, tilt: 6 } : {}) }; }), fresh);
  }
  const shade = (a, board, answer) => a + (!answer && (ART[a] || {}).q ? '_q' : '') + (!board && narrow() ? '_tel' : '');
  function picture(fresh) {
    const { art: a, board, answer } = shown, url = src(style, style === 'ombres' ? shade(a, board, answer) : a), old = art.querySelector('.st-pic');
    if (old && old.dataset.u === url) return; const box = document.createElement('div'), im = new Image(); box.className = 'st-pic'; box.dataset.u = url; if ((ART[a] || {}).x) box.style.setProperty('--x', ART[a].x); im.alt = ''; im.src = url; box.append(im); if (!fresh || still) box.classList.add('now');
    [...art.children].forEach(c => (c === old && fresh && !still ? setTimeout(() => c.remove(), 900) : c.remove())); art.append(box);
    if (style === 'cinema') im.decode().then(() => depth(box, im, a)).catch(() => {});
  }
  // cinema: each picture has a depth map, so near pieces and the far decor slide apart when the pointer (or time) moves
  let gl = null, px = 0, py = 0, raf = 0, dead = false;
  function lens() {
    const c = document.createElement('canvas'), g = c.getContext('webgl', { antialias: false }); if (!g) return null; const p = g.createProgram();
    const add = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); g.attachShader(p, x); };
    add(g.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}');
    add(g.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D a,d;uniform vec2 m;void main(){vec2 u=(v-.5)*.96+.5,q=u;for(int i=0;i<6;i++)q=u+m*(texture2D(d,q).r-.25);gl_FragColor=vec4(texture2D(a,q).rgb,1.);}');
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return null; g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    [0, 1].forEach(i => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR]].forEach(([k, w]) => g.texParameteri(g.TEXTURE_2D, k, w)); }); g.uniform1i(g.getUniformLocation(p, 'a'), 0); g.uniform1i(g.getUniformLocation(p, 'd'), 1);
    return { c, g, m: g.getUniformLocation(p, 'm'), x: 0, y: 0 };
  }
  async function depth(box, im, a) {
    if (still || dead) return; const z = new Image(); z.src = src('cinema', `${a}_z`); await z.decode(); if (!box.isConnected || dead) return; if (!gl) gl = lens(); if (!gl) return; const g = gl.g;
    gl.c.width = im.naturalWidth; gl.c.height = im.naturalHeight; g.viewport(0, 0, gl.c.width, gl.c.height); [im, z].forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, t); }); box.append(gl.c); cancelAnimationFrame(raf); raf = requestAnimationFrame(sway);
  }
  const sway = t => { if (dead || style !== 'cinema' || !gl.c.isConnected) return; raf = requestAnimationFrame(sway); if (document.hidden) return; gl.x += (px - gl.x) * .05; gl.y += (py - gl.y) * .05; gl.g.uniform2f(gl.m, Math.sin(t * .00035) * .008 + gl.x * .022, Math.sin(t * .00027) * .003 + gl.y * .01); gl.g.drawArrays(gl.g.TRIANGLES, 0, 3); };
  root.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; } });
  const preload = i => { const s = list[i]; if (!s) return; (style === 'bd' ? (hasBoard(s) ? ['a'] : ['a', 'b', 'c']).map(n => src('bd', `${s.art}_${n}`)) : [src(style, style === 'ombres' ? shade(s.art, hasBoard(s)) : s.art)]).forEach(u => { new Image().src = u; }); };

  function setStyle(s) { style = s; root.dataset.style = s; root.querySelectorAll('.st-styles button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === s)); }
  root.querySelectorAll('.st-styles button').forEach(b => b.addEventListener('click', () => { if (b.dataset.s === style) return; setStyle(b.dataset.s); onStyle(style); art.replaceChildren(); layout(); draw(null, 'all'); if (!pick.hidden) faces(); preload(cur + 1); }));

  /* ---------- the board: flat, with the pieces of the game ---------- */
  const hasBoard = s => !!(s.ask || (s.choose && s.show));
  const board = flatBoard(boardEl, { still, knock, onPlay(f, t) {
    const s = list[cur], u = s.moves.split(' ')[s.ply]; if (sq(u) === f && sq(u.slice(2)) === t) { found(false); return true; }
    miss++; $('.st-tip').textContent = miss > 1 ? V.wrong2 : V.wrong.replace('{p}', s.players.split(' – ')[s.ply % 2].split(' ').pop()); if (miss > 1) board.mark('hint', sq(u)); return false;
  } });

  /* ---------- the words and the buttons under the picture ---------- */
  function say({ place: p, title, score, verdict = '', txt = '', tip = '', act: buttons = [], alt }) {
    if (p !== undefined) $('.st-place span').textContent = p; if (title !== undefined) $('.st-foot h2').textContent = title; if (score !== undefined) setScore(score);
    $('.st-verdict').textContent = verdict; $('.st-txt').textContent = txt; $('.st-tip').textContent = tip;
    act.replaceChildren(...buttons.map(([t, f]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'st-go'; b.textContent = t; b.addEventListener('click', f); return b; }), ...(alt ? [(() => { const b = document.createElement('button'); b.type = 'button'; b.className = 'st-alt'; b.textContent = alt[0]; b.addEventListener('click', alt[1]); return b; })()] : []));
    foot.classList.remove('in'); void foot.offsetWidth; foot.classList.add('in'); layout(); draw();
  }
  const setScore = v => { const e = $('.st-score'), t = v ? `${N(D().sides[0])} ${v} ${N(D().sides[1])}` : '', was = e.textContent; e.textContent = t; if (t && was && was !== t) { e.classList.remove('new'); void e.offsetWidth; e.classList.add('new'); } };
  const focus = () => { const b = act.querySelector('button'); if (b) b.focus({ preventScroll: true }); };

  /* ---------- a scene ---------- */
  const note = i => onStop(i, side, made, id);
  function visit(i) {
    run++; quiet(); cur = i; miss = 0; const s = list[i], ms = s.moves.split(' '), b = hasBoard(s), A = ART[s.art] || {}; phase = 'arrive'; note(i); pick.hidden = true; stage.hidden = foot.hidden = false;
    root.querySelectorAll('.st-line li').forEach((l, k) => { l.className = k === i ? 'on' : k < i ? 'past' : ''; l.firstChild.toggleAttribute('aria-current', k === i); }); $('.st-b').hidden = false;
    boardEl.hidden = !b; root.classList.toggle('has-board', b); if (b) { const ply = s.choose ? s.ply : 0; board.set(replay(ms, ply), s.near ? s.near === 'b' : !!(s.ply % 2)); if (ply) board.mark('last', sq(ms[ply - 1]), sq(ms[ply - 1].slice(2))); }
    shown = null; say({ place: tx(s.place), title: tx(s.title), score: s.score && s.score[0], txt: tx(s.intro), tip: s.q ? tx(s.q) : '', act: s.choose ? s.choose.map((c, k) => [tx(c), () => decide(k)]) : [[V.watch, play]] });
    draw({ art: s.art, board: b, answer: false }, 'all'); ambient(A.hum); if (A.loop) { fx[A.loop[0]](); loop = setInterval(() => !document.hidden && fx[A.loop[0]](), A.loop[1]); } preload(i + 1); root.focus({ preventScroll: true });
  }
  const next = () => (cur === list.length - 1 ? end() : visit(cur + 1));
  function answer(ok) { quiet(); const s = list[cur], A = ART[s.art] || {}; if (A.end) fx[A.end](); else chord(ok ? [392, 523, 659] : [330, 392]); draw({ ...shown, answer: true }, 'c'); if (s.score && s.score[1]) guard(wait(1100).then(() => setScore(s.score[1]))); }
  // a decision: the visitor chooses, then sees what he really did
  function decide(k) {
    if (phase !== 'arrive') return; phase = 'win'; run++; const s = list[cur], ms = s.moves.split(' '), ok = k === s.real; if (!s.guess) { made[s.id] = ok; note(cur); } audio(); knock(.4);
    say({ verdict: (s.guess ? (ok ? V.right : V.no) : (ok ? V.same : V.other).replace('{h}', N(side))), txt: tx(s.after), act: [[V.go, next]] }); answer(ok); focus();
    if (s.show) guard((async () => { await wait(800); for (let i = 0; i < s.show; i++) { board.move(ms[s.ply + i], 600, 1); await wait(1150); } })());
  }
  // a famous game: it plays by itself up to the move to find
  function play() {
    if (phase !== 'arrive') return; phase = 'play'; run++; audio(); const s = list[cur], ms = s.moves.split(' ');
    say({ alt: [V.skip, () => { run++; board.set(replay(ms, s.ply)); board.mark('last', sq(ms[s.ply - 1]), sq(ms[s.ply - 1].slice(2))); ask(); }], txt: s.players }); focus();
    guard((async () => { await wait(400); for (let i = 0; i < s.ply; i++) { const left = s.ply - i, d = left <= 4 ? 520 : left <= 10 ? 280 : clamp(5200 / s.ply, 60, 240); board.move(ms[i], d * .8); await wait(d + (left <= 4 ? 160 : 0)); } await wait(400); ask(); })());
  }
  function ask() { const s = list[cur]; phase = 'ask'; miss = 0; board.play(s.ply % 2 ? 'b' : 'w'); say({ verdict: tx(s.ask), tip: V.tap, alt: [V.show, () => found(true)] }); }
  function found(told) {
    if (phase !== 'ask') return; phase = 'win'; run++; const s = list[cur], ms = s.moves.split(' '); board.stop(); board.move(ms[s.ply], told ? 700 : 180, 1);
    say({ verdict: told ? V.shown : V.good, txt: tx(s.after), act: [[V.go, next]] }); answer(!told); focus();
    if (s.rest) guard((async () => { await wait(2400); const to = s.rest > 1 ? s.rest : ms.length; for (let i = s.ply + 1; i < to; i++) { board.move(ms[i], 380); await wait(620); } })());
  }
  function end() {
    run++; quiet(); ambient(null); phase = 'end'; const o = D().sides.find(k => k !== side), other = Object.keys(DUELS).find(d => d !== id), m = list.filter(s => made[s.id] !== undefined), n = m.filter(s => made[s.id]).length;
    boardEl.hidden = true; root.classList.remove('has-board'); shown = null; say({ place: tx(D().place), title: tx(D().end), score: '', txt: (m.length ? V.tally.replace('{h}', N(side)).replace('{n}', n).replace('{m}', m.length) + ' ' : '') + V.endP.replace('{o}', N(o)), act: [[V.again.replace('{o}', N(o)), () => { made = {}; enter(o, 0); }]], alt: [V.next.replace('{d}', versus(other)), () => { id = other; pickSide(); }] });
    draw({ art: id === 'fs' ? 'titre' : 'champion', solo: true }, 'all'); onStop(-1); focus();
  }
  function enter(k, i) { side = k; list = scenes(k); $('.st-line').innerHTML = list.map((s, n) => `<li><button type="button" data-i="${n}" aria-label="${tx(s.title)}"><i></i><span>${tx(s.mark)}</span></button></li>`).join(''); $('.st-line').hidden = false; visit(clamp(i | 0, 0, list.length - 1)); }

  /* ---------- choosing a duel, then a side: the whole screen is two pictures ---------- */
  let halves = []; const faces = () => pick.querySelectorAll('button').forEach((b, i) => { b.dataset.k = halves[i][2]; b.querySelector('img').src = halves[i][2].length === 1 ? face(halves[i][2]) : style === 'bd' ? src('bd', `cover_${halves[i][2]}_a`) : src(style, halves[i][2]); });
  function choose(what, title, opts) {
    run++; quiet(); ambient(null); phase = what; list = []; made = {}; shown = null; halves = opts; stage.hidden = foot.hidden = $('.st-line').hidden = true; $('.st-b').hidden = what === 'duel'; pick.hidden = false; pick.dataset.what = what; pick.querySelector('h2').textContent = title;
    pick.querySelectorAll('button').forEach((b, i) => { b.querySelector('b').textContent = opts[i][0]; b.querySelector('small').textContent = opts[i][1]; }); faces(); pick.classList.remove('in'); void pick.offsetWidth; pick.classList.add('in'); onStop(-1); root.focus({ preventScroll: true });
  }
  const pickDuel = () => { id = side = undefined; choose('duel', V.duelH, Object.keys(DUELS).map(d => [versus(d), tx(DUELS[d].place), DUELS[d].cover, () => { id = d; pickSide(); }])); };
  const pickSide = () => { side = undefined; choose('side', V.sideH, D().sides.map(k => [N(k), tx(D().subs[k]), k, () => enter(k, 0)])); };
  pick.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => { audio(); knock(.6); halves[i][3](); }));

  /* ---------- size ---------- */
  function layout() {
    if (stage.hidden) return; const n = narrow(); root.classList.toggle('tall', n); if (boardEl.hidden) return;
    const w = stage.clientWidth, h = stage.clientHeight, alone = getComputedStyle(art).display === 'none';   // small screens: the board without the picture
    root.style.setProperty('--b', `${Math.floor(alone ? Math.min(h, n ? w - 12 : root.clientWidth * .5) : n ? Math.min(w, h * .72) : Math.min(h, w * .46)) & ~7}px`);
  }
  const resize = () => { layout(); draw(); }; const ro = new ResizeObserver(resize); ro.observe(stage);

  function close() { if (dead) return; dead = true; run++; quiet(); cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('keydown', keys, true); hush(); if (gl) { const x = gl.g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } root.remove(); document.documentElement.classList.remove('vy-on'); if (before && before.focus) before.focus({ preventScroll: true }); onClose(); }
  const keys = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { const f = [...root.querySelectorAll('button')].filter(b => b.offsetParent), i = f.indexOf(document.activeElement); if (!f.length) return; if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } };
  document.addEventListener('keydown', keys, true); $('.st-x').addEventListener('click', close); $('.st-line').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) visit(+b.dataset.i); });
  $('.st-b').addEventListener('click', () => { if (phase === 'side') pickDuel(); else if (phase === 'end') visit(cur); else if (cur === 0) pickSide(); else visit(cur - 1); });

  setStyle(style); root.focus(); if (id && side && D().sides.includes(side)) enter(side, saved.i); else pickDuel();
  return { close, visit, state: () => ({ id, side, cur, phase, style, board: board.pos.map(c => c || '.').join(' ') }), square: board.square, get list() { return list; } };
}
