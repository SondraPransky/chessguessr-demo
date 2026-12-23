// The board without any drawing: squares, positions, and where a piece may go. Shared by the Voyage (3D) and the duels (story.js).
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
export const sq = a => (8 - +a[1]) * 8 + a.charCodeAt(0) - 97;
export const parse = f => { const b = []; for (const c of f) { if (c === '/') continue; if (/\d/.test(c)) for (let i = 0; i < +c; i++) b.push(null); else b.push((c < 'a' ? 'w' : 'b') + c.toLowerCase()); } return b; };
/* ---------- where a piece may go (so the board can show it; good enough for one move, no castling or en passant) ---------- */
export function targets(b, f) {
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
export const legal = (b, f) => targets(b, f).filter(t => { const n = b.slice(), c = b[f][0]; n[t] = n[f]; n[f] = null; const k = n.indexOf(c + 'k'); return !n.some((p, i) => p && p[0] !== c && targets(n, i).includes(k)); });
// the position after n moves (moves: ['e2e4', …])
export const replay = (ms, n) => { let b = parse(START); for (let i = 0; i < n; i++) { const u = ms[i], f = sq(u), t = sq(u.slice(2)), p = b[f]; if (p[1] === 'k' && Math.abs(f - t) === 2) { const r = t > f ? t + 1 : t - 2; b[t > f ? t - 1 : t + 1] = b[r]; b[r] = null; } if (p[1] === 'p' && (f & 7) !== (t & 7) && !b[t]) b[f - (f & 7) + (t & 7)] = null; b[t] = u[4] ? p[0] + u[4] : p; b[f] = null; } return b; };
