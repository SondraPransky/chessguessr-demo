// Shared by the great duels (story.js) and Le Voyage (voyage.js): the flat board, with pieces that slide and that the visitor can play, and the comic panels.
import { sq, legal } from './board.js';
const NS = 'http://www.w3.org/2000/svg';

/* onPlay(uci, element): the visitor has put a piece on a square it may go to. Return true if it is the right move (the board then leaves the piece to move()), false to send it back. */
export function flatBoard(el, { still, knock, onPlay }) {
  let pos = [], men = new Map(), flip = false, held = null, moves = [], down = null, mine = '';   // men: square -> element; mine: the side that may play ('' = nobody)
  const xy = i => (flip ? [7 - (i & 7), 7 - (i >> 3)] : [i & 7, i >> 3]), place = (e, i) => { const [x, y] = xy(i); e.style.transform = `translate(${x * 100}%, ${y * 100}%)`; };
  const cells = [...Array(64)].map((_, i) => { const c = document.createElement('i'); c.className = 'st-cell' + (((i & 7) + (i >> 3)) % 2 ? ' dark' : ''); el.append(c); return c; });
  const mark = (cls, ...at) => { cells.forEach(c => c.classList.remove(cls)); at.forEach(i => cells[i].classList.add(cls)); };
  const clear = () => ['last', 'from', 'dot', 'ring'].forEach(c => mark(c));
  const man = (p, i) => { const e = document.createElementNS(NS, 'svg'); e.setAttribute('viewBox', '2 2 36 36'); e.setAttribute('class', 'st-man'); e.innerHTML = `<use href="#${p}"></use>`; place(e, i); el.append(e); return e; };
  function set(p, turned = flip) { flip = turned; cells.forEach((c, i) => { const [x, y] = xy(i); c.style.gridArea = `${y + 1} / ${x + 1}`; }); men.forEach(e => e.remove()); men = new Map(); held = null; moves = []; mine = ''; pos = p; clear(); mark('hint'); pos.forEach((c, i) => c && men.set(i, man(c, i))); }
  function move(u, ms, loud) {
    const f = sq(u), t = sq(u.slice(2)), e = men.get(f), p = pos[f]; if (!e) return; const go = (a, b) => { const x = men.get(a); men.delete(a); men.set(b, x); x.style.transitionDuration = `${still ? 0 : ms}ms`; place(x, b); }, kill = i => { const x = men.get(i); if (x) { men.delete(i); x.classList.add('gone'); setTimeout(() => x.remove(), 300); } };
    if (men.has(t)) kill(t); else if (p[1] === 'p' && (f & 7) !== (t & 7)) { const k = f - (f & 7) + (t & 7); kill(k); pos[k] = null; }
    el.append(e); go(f, t); if (p[1] === 'k' && Math.abs(f - t) === 2) { const r = t > f ? t + 1 : t - 2, d = t > f ? t - 1 : t + 1; pos[d] = pos[r]; pos[r] = null; go(r, d); }
    pos[t] = u[4] ? p[0] + u[4] : p; pos[f] = null; if (u[4]) e.querySelector('use').setAttribute('href', `#${pos[t]}`); mark('last', f, t); setTimeout(() => el.isConnected && knock(loud ? 1 : .35), still ? 0 : ms * .8);
  }
  const drop0 = () => { held = null; moves = []; mark('from'); mark('dot'); mark('ring'); };
  const unlift = () => { if (held !== null && men.get(held)) { const e = men.get(held); e.classList.remove('up'); e.style.transitionDuration = '160ms'; place(e, held); } drop0(); };
  function lift(i) { unlift(); held = i; men.get(i).classList.add('up'); el.append(men.get(i)); moves = legal(pos, i); mark('from', i); mark('dot', ...moves.filter(t => !pos[t])); mark('ring', ...moves.filter(t => pos[t])); }
  const at = e => { const r = el.getBoundingClientRect(), x = Math.floor((e.clientX - r.left - el.clientLeft) / el.clientWidth * 8), y = Math.floor((e.clientY - r.top - el.clientTop) / el.clientHeight * 8); return x < 0 || x > 7 || y < 0 || y > 7 ? null : flip ? 63 - (y * 8 + x) : y * 8 + x; };
  function drop(t) {
    const f = held; if (t === null || t === f || !moves.includes(t)) return false; const e = men.get(f); e.classList.remove('up'); drop0(); if (onPlay(f, t)) return true;
    knock(.3); if (navigator.vibrate) try { navigator.vibrate(40); } catch {}
    e.style.transitionDuration = '160ms'; place(e, t); setTimeout(() => { if (men.get(f) === e) { e.style.transitionDuration = '260ms'; place(e, f); } }, 420); return true;
  }
  el.addEventListener('pointerdown', e => {
    if (!mine) return; const i = at(e); if (i === null) return; e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {}
    if (held !== null && moves.includes(i)) { down = { to: i }; return; } if (pos[i] && pos[i][0] === mine) { down = { x: e.clientX, y: e.clientY, again: held === i }; if (held !== i) lift(i); } else unlift();
  });
  el.addEventListener('pointermove', e => { if (!down || down.to !== undefined || held === null) return; if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.far = true; if (!down.far) return; const r = el.getBoundingClientRect(), s = el.clientWidth / 8, m = men.get(held); m.style.transitionDuration = '0ms'; m.style.transform = `translate(${e.clientX - r.left - el.clientLeft - s / 2}px, ${e.clientY - r.top - el.clientTop - s / 2}px)`; });
  const release = e => { if (!down) return; const d = down; down = null; if (!mine || held === null) return; if (d.to !== undefined) drop(d.to); else if (d.far) { if (e.type === 'pointercancel' || !drop(at(e))) { const m = men.get(held); if (m) { m.style.transitionDuration = '160ms'; place(m, held); } } } else if (d.again) unlift(); };
  el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release);
  return {
    set, move, mark, clear, unlift, play: c => { mine = c; }, stop: () => { unlift(); mine = ''; clear(); mark('hint'); }, get pos() { return pos; }, get flip() { return flip; },
    square: a => { const r = el.getBoundingClientRect(), [x, y] = xy(sq(a)), s = el.clientWidth / 8; return [r.left + el.clientLeft + (x + .5) * s, r.top + el.clientTop + (y + .5) * s]; },
  };
}

/* the comic page: three slanted panels (one large, two small), stacked on a phone */
export const gutter = W => Math.max(8, Math.min(14, W * .012));
export function threePanels(W, H, tall) {
  const g = gutter(W), k = Math.min(26, W * .03);
  if (tall) { const y = H * .56, s = H * .035, m = W * .49; return [[[0, 0], [W, 0], [W, y - s], [0, y + s]], [[0, y + s + g], [m + k / 3, y + g], [m - k / 3, H], [0, H]], [[m + g + k / 3, y + g * .9], [W, y - s + g], [W, H], [m + g - k / 3, H]]]; }
  const x = W * .6, y = H * .5, s = H * .035; return [[[0, 0], [x + k, 0], [x - k, H], [0, H]], [[x + k + g, 0], [W, 0], [W, y - s], [x + g + 2, y + s * .6]], [[x + g + 1, y + s * .6 + g], [W, y - s + g], [W, H], [x - k + g, H]]];
}
// the name of the player, in a white box at the bottom right of a panel
const caption = (t, x, y, f) => { const w = t.length * f * .56 + f * 1.4; return `<g class="st-cap"><rect x="${x - w - f}" y="${y - f * 2.5}" width="${w}" height="${f * 1.9}"/><text x="${x - w / 2 - f}" y="${y - f * 1.2}" font-size="${f}">${t}</text></g>`; };
// panels: [{ pts, src, cap, word, wordY, size, tilt, top (keep the top of the picture), wait (not drawn yet: a white panel with "?") }]; fresh: which panels appear with a pop ('all', 'c')
export function drawPanels(el, W, H, panels, fresh, line = gutter(W) * .45) {
  const str = p => p.map(q => q.map(v => v.toFixed(1)).join(',')).join(' ');
  el.innerHTML = `<svg class="${fresh ? `in-${fresh}` : ''}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${panels.map(({ pts, src, word, wordY = .8, size = .3, tilt = -7, top, wait, cap }, i) => {
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y, p = str(pts), cx = x + w * .52, cy = y + h * wordY;
    return `<g class="st-pan p${i}${wait ? ' wait' : ''}"><clipPath id="st-p${i}"><polygon points="${p}"/></clipPath><polygon points="${p}" fill="${wait ? '#fff' : '#000'}"${wait ? ' stroke="#000" stroke-width="5"' : ''}/>${wait ? `<text class="st-word q" x="${cx}" y="${y + h * .53}" font-size="${h * .62}">?</text>` : `<g clip-path="url(#st-p${i})"><image class="st-cam" href="${src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMid${top ? 'YMin' : 'YMid'} slice"/></g>`}<polygon points="${p}" fill="none" stroke="#07101a" stroke-width="${line}" stroke-linejoin="round"/>${word && !wait ? `<text class="st-word" x="${cx}" y="${cy}" font-size="${Math.min(h * size, w * 1.5 / word.length)}" transform="rotate(${tilt} ${cx} ${cy})">${word}</text>` : ''}${cap && !wait ? caption(cap, x + w, Math.min(pts[2][1], pts[3][1]), Math.max(11, Math.min(17, h * .075))) : ''}</g>`;
  }).join('')}</svg>`;
}
