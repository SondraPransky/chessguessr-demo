// Le Voyage: 550 years of chess in 12 comic pages, inside Chesstoric. Loaded only when the visitor opens it (site/src/app.js, openVoyage).
// One stop = a page (the place, a detail, and "?") -> the game plays itself -> the visitor finds the famous move -> the last panel is drawn.
import { STOPS, UI } from './stops.js';
import { START, sq, parse, replay } from './board.js';
import { flatBoard, threePanels, drawPanels, gutter } from './flat.js';
import { makeSound } from './sound.js';

const IMG = new URL('./img/voyage/', import.meta.url).href, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// sounds of a stop (hum: background [filter Hz, volume, pulse Hz]; loop: until the game starts; end: once the move is found) words drawn in the panels, who: the player drawn in the second panel (from a free photo, credits in ../art/p/credits.html)
const FX = {
  valence: { hum: [380, .05, .08] }, londres: { who: 'Adolf Anderssen', hum: [240, .09, .1] }, paris: { who: 'Paul Morphy', hum: [300, .04, .07], end: 'applause', c: 'BRAVO !' }, breslau: { who: 'Frank Marshall', hum: [320, .04, .06], c: 'CLING !' },
  newyork56: { hum: [180, .12, .13] }, reykjavik: { who: 'Bobby Fischer', hum: [620, .1, .16], end: 'applause', c: 'CLAP CLAP' }, moscou85: { who: 'Garry Kasparov', hum: [140, .13, .05] }, newyork97: { hum: [110, .16, .9], end: 'clang', b: 'BIP BIP' },
  wijk: { hum: [520, .16, .14] }, moscou02: { who: 'Judit Polgár', hum: [260, .05, .06], loop: ['tick', 1000], end: 'applause' }, newyork16: { who: 'Magnus Carlsen', hum: [420, .1, .11], end: 'applause' }, geneve: { who: 'Javokhir Sindarov', hum: [900, .09, .2], end: 'shutter' },
};

export function openVoyage({ lang, words, sound, start, onClose, onPlay, onStop }) {
  const L = UI[lang] ? lang : 'en', U = { ...UI[L], ...(words && words.voyage) }, tx = o => (words && words.text[o.en]) || o[L] || o.en, still = matchMedia('(prefers-reduced-motion: reduce)').matches, src = (s, n) => `${IMG}${s.id}_${n}.webp`;
  const { audio, knock, chord, ambient, fx, stop: hush } = makeSound(sound);
  const root = document.createElement('div'); root.className = 'st jy'; root.dataset.style = 'bd'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', U.name); root.tabIndex = -1;
  root.innerHTML = `<header class="st-top"><button type="button" class="st-ico st-b" aria-label="${U.back}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
      <ol class="st-line">${STOPS.map((s, i) => `<li><button type="button" data-i="${i}" aria-label="${tx(s.place)}"><i></i><span>${s.year}</span></button></li>`).join('')}</ol><button type="button" class="st-ico st-x" aria-label="${U.close}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>
    <main class="st-stage"><div class="st-art"></div><p class="jy-year" aria-hidden="true"></p><div class="st-board" role="group" aria-label="${U.board}" hidden></div></main>
    <div class="st-foot"><div class="st-say"><p class="st-place"></p><h2></h2><p class="st-verdict"></p><p class="st-txt" aria-live="polite"></p><p class="st-tip" aria-live="polite"></p></div><div class="st-act"></div></div>`;
  const $ = s => root.querySelector(s), art = $('.st-art'), stage = $('.st-stage'), boardEl = $('.st-board'), act = $('.st-act'), foot = $('.st-foot'), yearEl = $('.jy-year');
  document.body.appendChild(root); const before = document.activeElement; document.documentElement.classList.add('vy-on');

  /* ---------- time: every wait belongs to a run; changing stop cancels the older run ---------- */
  let run = 0, loop = 0, dead = false, cur = 0, phase = '', miss = 0; const STOP = Symbol('stop');
  const wait = ms => { const r = run; return new Promise((ok, no) => setTimeout(() => (r === run ? ok() : no(STOP)), still ? Math.min(ms, 60) : ms)); };
  const guard = p => p.catch(e => { if (e !== STOP) throw e; }), quiet = () => { clearInterval(loop); loop = 0; };

  /* ---------- the page ---------- */
  const narrow = () => root.clientWidth / root.clientHeight < .9;
  let shown = null;   // { stop, page: 'arrive' | 'a' | 'c' | 'end' }: what is drawn, to draw it again when the size changes
  function draw(next, fresh) {
    if (next) shown = next; const W = art.clientWidth, H = art.clientHeight; if (!shown || !W || !H) return; const { stop: s, page } = shown;
    if (page === 'end') return album(W, H, fresh);
    const f = FX[s.id];
    if (page === 'arrive') { const [a, b, c] = threePanels(W, H, W / H < 1.05); return drawPanels(art, W, H, [{ pts: a, src: src(s, 'a') }, { pts: b, src: src(s, 'b'), word: f.b, cap: f.who }, { pts: c, wait: true }], fresh); }
    drawPanels(art, W, H, [{ pts: [[0, 0], [W, 0], [narrow() ? W : W - Math.min(26, W * .03), H], [0, H]], src: src(s, page), top: narrow(), word: page === 'c' && f.c, wordY: narrow() ? .86 : .93, size: .17, tilt: -4 }], fresh);
  }
  function album(W, H, fresh) {   // the end: the 12 last panels on one page
    const cols = W / H > 1.5 ? 4 : W / H > .8 ? 3 : 2, rows = 12 / cols, g = gutter(W) * .8, w = (W - g * (cols - 1)) / cols, h = (H - g * (rows - 1)) / rows, k = Math.min(16, w * .06);
    drawPanels(art, W, H, STOPS.map((s, i) => { const c = i % cols, r = i / cols | 0, x = c * (w + g), y = r * (h + g), d = r % 2 ? -k : k, l = c ? d : 0, m = c < cols - 1 ? d : 0; return { pts: [[x + l, y], [x + w + m, y], [x + w - m, y + h], [x - l, y + h]], src: src(s, 'c'), top: true }; }), fresh);
  }
  let yearNow = 0; function countTo(y) { const a = yearNow || y - 60, r = run, t0 = performance.now(), ms = still ? 1 : 900; yearNow = y; const tick = t => { if (dead || r !== run) { yearEl.textContent = yearNow; return; } const k = clamp((t - t0) / ms, 0, 1); yearEl.textContent = Math.round(a + (y - a) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }

  const board = flatBoard(boardEl, { still, knock, onPlay(f, t) {
    const s = STOPS[cur], u = s.moves.split(' ')[s.ply]; if (sq(u) === f && sq(u.slice(2)) === t) { found(false); return true; }
    miss++; $('.st-tip').textContent = miss > 1 ? U.wrong2 : U.wrong.replace('{p}', s.players.split(' – ')[s.ply % 2].split(' ').pop()); if (miss > 1) board.mark('hint', sq(u)); return false;
  } });

  /* ---------- the words and the buttons under the picture ---------- */
  function say({ place, title, verdict = '', txt = '', tip = '', go, alt }) {
    if (place !== undefined) $('.st-place').textContent = place; if (title !== undefined) $('h2').textContent = title; $('.st-verdict').textContent = verdict; $('.st-txt').textContent = txt; $('.st-tip').textContent = tip;
    act.replaceChildren(...[[go, 'st-go'], [alt, 'st-alt']].filter(([b]) => b).map(([[label, fn], cls]) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = label; b.addEventListener('click', fn); return b; }));
    foot.classList.remove('in'); void foot.offsetWidth; foot.classList.add('in'); layout();
  }
  const focus = () => { const b = act.querySelector('button'); if (b) b.focus({ preventScroll: true }); };
  const line = i => root.querySelectorAll('.st-line li').forEach((l, k) => { l.className = k === i ? 'on' : k < i ? 'past' : ''; l.firstChild.toggleAttribute('aria-current', k === i); });
  const withBoard = on => { boardEl.hidden = !on; root.classList.toggle('has-board', on); layout(); };

  /* ---------- a stop ---------- */
  function visit(i) {
    run++; quiet(); cur = i; miss = 0; phase = 'arrive'; const s = STOPS[i], f = FX[s.id]; onStop(i); line(i); $('.st-b').hidden = i === 0; yearEl.hidden = false; withBoard(false);
    say({ place: `${tx(s.place)} · ${s.players}`, title: tx(s.title), txt: tx(s.intro), go: [U.watch, play] }); draw({ stop: s, page: 'arrive' }, 'all'); countTo(s.year);
    ambient(f.hum); if (f.loop) loop = setInterval(() => !document.hidden && fx[f.loop[0]](), f.loop[1]);
    [src(s, 'c'), ...(STOPS[i + 1] ? ['a', 'b'].map(n => src(STOPS[i + 1], n)) : [])].forEach(u => { new Image().src = u; }); root.focus({ preventScroll: true });
  }
  // the game plays by itself up to the move to find
  function play() {
    if (phase !== 'arrive') return; phase = 'play'; run++; quiet(); audio(); const s = STOPS[cur], ms = s.moves.split(' ');
    withBoard(true); board.set(parse(START), !!(s.ply % 2)); draw({ stop: s, page: 'a' });
    say({ txt: tx(s.intro), alt: [U.skip, () => { run++; board.set(replay(ms, s.ply)); board.mark('last', sq(ms[s.ply - 1]), sq(ms[s.ply - 1].slice(2))); ask(); }] }); focus();
    guard((async () => { await wait(500); for (let i = 0; i < s.ply; i++) { const left = s.ply - i, d = left <= 4 ? 520 : left <= 10 ? 280 : clamp(5200 / s.ply, 60, 240); board.move(ms[i], d * .8); await wait(d + (left <= 4 ? 160 : 0)); } await wait(400); ask(); })());
  }
  function ask() { const s = STOPS[cur]; phase = 'ask'; miss = 0; board.play(s.ply % 2 ? 'b' : 'w'); say({ verdict: tx(s.ask), tip: U.tap, alt: [U.show, () => found(true)] }); }
  function found(told) {
    if (phase !== 'ask') return; phase = 'win'; run++; const s = STOPS[cur], f = FX[s.id], ms = s.moves.split(' '); board.stop(); board.move(ms[s.ply], told ? 700 : 180, 1);
    say({ verdict: told ? U.shown : U.good, txt: tx(s.after), go: [U.next, () => (cur === STOPS.length - 1 ? end() : visit(cur + 1))] }); focus(); chord(told ? [262, 392] : [392, 523, 659, 784]); if (f.end) fx[f.end]();
    draw({ stop: s, page: 'c' }, 'all');
    if (s.rest) guard((async () => { await wait(2400); for (let i = s.ply + 1; i < ms.length; i++) { board.move(ms[i], 380); await wait(620); } })());
  }
  function end() {
    run++; quiet(); ambient(null); phase = 'end'; line(STOPS.length); $('.st-b').hidden = false; yearEl.hidden = true; withBoard(false);
    say({ place: 'Chesstoric', title: U.endT, txt: U.endP, go: [U.endGo, () => { close(); onPlay(); }], alt: [U.endHome, close] }); draw({ page: 'end' }, 'all'); onStop(-1); focus();
  }

  /* ---------- size ---------- */
  function layout() {
    const n = narrow(); root.classList.toggle('tall', n); if (boardEl.hidden) return;
    const w = stage.clientWidth, h = stage.clientHeight, alone = getComputedStyle(art).display === 'none';   // small screens: the board without the picture
    root.style.setProperty('--b', `${Math.floor(alone ? Math.min(h, n ? w - 12 : root.clientWidth * .5) : n ? Math.min(w, h * .72) : Math.min(h, w * .46)) & ~7}px`);
  }
  const ro = new ResizeObserver(() => { layout(); draw(); }); ro.observe(stage);

  function close() { if (dead) return; dead = true; run++; quiet(); ro.disconnect(); document.removeEventListener('keydown', keys, true); hush(); root.remove(); document.documentElement.classList.remove('vy-on'); if (before && before.focus) before.focus({ preventScroll: true }); onClose(); }
  const keys = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { const f = [...root.querySelectorAll('button')].filter(b => b.offsetParent), i = f.indexOf(document.activeElement); if (!f.length) return; if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } };
  document.addEventListener('keydown', keys, true); $('.st-x').addEventListener('click', close); $('.st-b').addEventListener('click', () => visit(phase === 'end' ? cur : cur - 1)); $('.st-line').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) visit(+b.dataset.i); });

  visit(clamp(start | 0, 0, STOPS.length - 1));
  return { close, visit, state: () => ({ cur, phase, board: board.pos.map(c => c || '.').join(' ') }), square: board.square, list: STOPS };
}
