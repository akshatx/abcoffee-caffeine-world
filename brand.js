// abcoffee's own menu screens, print and lettering, hung in every deck. The artwork is in brandart.js.
'use strict';
OUTLETS.forEach((o, i) => { const s = DECKS[o.id]; if (s) s.lm = i % 4; });
/* menu LEDs on black bezels: wide, wide and tall, tall and wide, or tall either side of wide. top is the upper edge */
function menuLeds(g, b, x, z, w, top, mode = 0, hm = 1.3) {
  const l = [['ledL'], ['ledL', 'ledP'], ['ledP', 'ledL'], w > 3.9 ? ['ledP', 'ledL', 'ledP'] : ['ledL', 'ledP'], ['ledP']][mode], as = l.map(k => ART[k][0] / ART[k][1]), gap = .09, sum = as.reduce((a, c) => a + c, 0), h = min(hm, (w - gap * (l.length - 1)) / sum); let p = x - (sum * h + gap * (l.length - 1)) / 2;
  l.forEach((k, i) => { const q = as[i] * h, cx = p + q / 2; b.box(q + .06, h + .06, .06, cx, top - h - .03, z, '#0d0d0c', { gloss: .5 }); art(g, k, q, cx, top - h / 2, z + .034, 0, { h, glow: .9 }); p += q + gap; });
}
/* cut acrylic letters: n is app or origin, dark says what is behind them */
const acrylic = (g, n, w, x, y, z, dark, ry = 0) => art(g, n + (dark ? 'W' : 'K'), w, x, y, z, ry, { alpha: true, glow: dark ? .35 : 0 });
const framed = (g, b, n, w, x, y, z, c = '#17170f') => { const h = w * ART[n][1] / ART[n][0]; b.box(w + .09, h + .09, .05, x, y - h / 2 - .045, z, c); art(g, n, w, x, y, z + .028, 0, { glow: .3 }); };
/* all five pieces on one interior wall. Order, backing, frames and accents change from deck to deck */
function brandWall(g, b, w, h, X) {
  const i = X.i + (X.f === 'L' ? 2 : X.f === 'K' ? 4 : 0), A = X.A, k = min(1.2, (w - .3) / 5.3, (h - 1.05) / 1.95), ord = [[0, 1, 2], [2, 0, 1], [1, 2, 0], [2, 1, 0], [0, 2, 1], [1, 0, 2]][i % 6], back = i % 5, cw = [1.5, 1.9, 1.3], gap = .3, H = 1.86 * k, y0 = h * .52 - H / 2 + .12, top = y0 + H, W_ = 5.3 * k, fr = ['#17170f', '#a9713f', '#f4f2ea', C.lime][i % 4]; let x = -W_ / 2;
  const bc = [null, '#17170f', C.lime, '#c9a06c', A[1]][back], dk = c => lin(c).getHSL({}).l < .3;
  if (back === 1 || back === 2) b.box(W_ + .3, H + .34, .04, 0, y0 - .17, .01, bc); else if (back === 3) for (let j = 0; j < 9; j++) b.box(W_ + .3, (H + .34) / 9 - .012, .04, 0, y0 - .17 + j * (H + .34) / 9, .01, j % 2 ? '#c9a06c' : '#bd9360'); else if (back === 4) { b.box(W_ + .5, .05, .16, 0, y0 - .14, .07, fr); b.box(W_ + .5, .03, .03, 0, top + .16, .05, '#fff1cf', { glow: 2.2 }); }
  for (const c of ord) {
    const q = cw[c] * k, cx = x + q / 2; x += q + gap * k;
    /* letters always sit on a plain board, so they read on tile and brick */
    const board = (n, yy, ww, pad) => { const hh = ww * ART[n + 'K'][1] / ART[n + 'K'][0], cc = back === 1 ? '#17170f' : back === 2 ? C.lime : [C.lime, '#17170f', '#f4f2ea', '#17170f', C.lime][(i + c) % 5]; if (back !== 1 && back !== 2) b.box(ww + pad * 2, hh + pad * 1.6, .035, cx, yy - hh - pad * .8, .03, cc); acrylic(g, n, ww, cx, yy - hh / 2, .062, dk(cc)); };
    if (c === 0) { const vw = 1.5 * k, vh = vw * ART.daily2[1] / ART.daily2[0]; if (i % 2) framed(g, b, 'daily2', vw, cx, y0 + H / 2, .04, fr); else { b.box(vw + .02, vh + .02, .03, cx, y0 + (H - vh) / 2 - .01, .025, '#0d0d0c'); art(g, 'daily2', vw, cx, y0 + H / 2, .046, 0, { glow: .3 }); } }
    else if (c === 1) { const up = i % 3 !== 1, fw = 1.1 * k; framed(g, b, 'gods', fw, cx, up ? top - fw / 2 : y0 + fw / 2, .04, fr); board('origin', up ? y0 + .56 * k : top - .06 * k, 1.66 * k, .09 * k); }
    else { const cu = .98 * k, ch = cu * ART.cup2[1] / ART.cup2[0], up = i % 4 !== 2; if (back !== 2) b.cyl(.68 * k, .68 * k, .03, cx, up ? top - ch / 2 : y0 + ch / 2, .03, back === 1 ? C.lime : [A[0], '#f4f2ea', A[2]][i % 3], { ax: 'z', seg: 40 }); art(g, 'cup2', cu, cx, up ? top - ch / 2 : y0 + ch / 2, .07, 0, { alpha: true, glow: .15 }); board('app', up ? y0 + .33 * k : top - .04 * k, 1.14 * k, .08 * k); }
  }
}
/* a little card on the counter */
const tentCard = (g, b, n, x, y, z) => { b.box(.24, .24 * ART[n][1] / ART[n][0] + .02, .02, x, y, z, '#17170f'); art(g, n, .22, x, y + .01 + .12 * ART[n][1] / ART[n][0], z + .013, 0, { glow: .3 }); };
/* in-store marketing on the street side: stands, window prints and lettering, on all formats and at the takeaway counters */
const floorAd = (g, b, n, x, z, ry, w = .72) => { const h = w * ART[n][1] / ART[n][0]; b.at(x, .1, z, ry, q => { q.box(w + .1, h + .1, .06, 0, .52, 0, '#17170f'); q.box(.06, .54, .05, 0, 0, 0, '#17170f'); q.box(w * .8, .04, .42, 0, 0, 0, '#17170f'); }); const p = new T.Group(); p.position.set(x, .1, z); p.rotation.y = ry; g.add(p); art(p, n, w, 0, .57 + h / 2, .034, 0, { glow: .25 }); };
function promo(o, g, b, s, F, c) {
  const i = OUTLETS.indexOf(o), n = i % 2 ? ['gods', 'daily2'] : ['daily2', 'gods'], side = (x, z, ry, fn) => { const p = new T.Group(), q = new Build; p.position.set(x, 0, z); p.rotation.y = ry; g.add(p); fn(p, q); if (q.P.length) p.add(q.mesh()); };
  const cupBoard = () => side(-2.75, .7, .22, (p, q) => { const lime = i % 2; q.box(1.6, 2.25, .1, 0, .1, 0, lime ? C.lime : '#17170f'); q.box(1.3, .08, .6, 0, .1, -.1, '#17170f'); if (!lime) q.cyl(.62, .62, .02, 0, 1.55, .055, C.lime, { ax: 'z', seg: 36 }); art(p, 'cup2', .86, 0, 1.55, .075, 0, { alpha: true, glow: .15 }); acrylic(p, 'origin', 1.3, 0, .55, .06, !lime); });
  if (s.f === 'S') {
    const iw = INWALL[s.iw || 'white'], dk = lin(iw).getHSL({}).l < .3 || ['dwood', 'dark', 'tileK'].includes(s.iw), fr = ['#17170f', C.lime, '#a9713f'][i % 3]; TAKE.has(o.id) ? floorAd(g, b, n[0], 3.5, F + .62, -.2) : floorAd(g, b, n[0], 3.2, F + 1.3, -.25);
    side(-3.64, F - 2.6, PI / 2, (p, q) => { const a = i % 3, L = [['daily2', 1.25, 1.85], ['cup2', .92, 1.85], ['gods', 1.05, 1.85]], l = [L[a], L[(a + 1) % 3], L[(a + 2) % 3]]; let x = -1.85; for (const [k, w, y] of l) { k === 'cup2' ? art(p, k, w, x + w / 2, y, .03, 0, { alpha: true, glow: .15 }) : framed(p, q, k, w, x + w / 2, y, 0, fr); x += w + .24; } });
    if (s.iw !== 'slat' && !has(s, 'fridge')) acrylic(g, 'origin', 1.6, -2.55, 1.32, -.99, dk);
  } else if (s.f === 'H') {
    floorAd(g, b, n[0], 3.7, F + 1.45, -.35); acrylic(g, 'origin', has(s, 'taps') ? 1.2 : 1.5, has(s, 'taps') ? -1.75 : -2.3, 1.66, c.zs + .008, false); acrylic(g, 'app', 1.05, 2.62, .72, c.zs + .008, false); if (!has(s, 'mir') && !s.archm && !has(s, 'phone')) framed(g, b, n[1], .66, 3.12, 2.12, c.zs - .01); else floorAd(g, b, n[1], 4.75, F + 1.2, -.5); if (!['lady', 'taps'].some(k => has(s, k))) art(g, 'cup2', .72, -2.95, .82, c.zs + .01, 0, { alpha: true }); else art(g, 'cup2', .42, 3.12, 1.42, c.zs + .01, 0, { alpha: true });
  } else if (s.f === 'L') {
    if (i % 2) side(-6.05, .25, PI / 2, (p, q) => brandWall(p, q, 6.4, 3.9, { i, f: 'L', A: ACCS[i % ACCS.length] })); floorAd(g, b, n[0], c.x + c.w / 2 + .95, c.zc + .3, -.35, .8);
  } else if (s.f === 'R') { floorAd(g, b, n[0], 3.6, 3.7, -.4, .8); floorAd(g, b, n[1], -4.2, 4.2, .4, .8); cupBoard(); }
  else { cupBoard(); const y = c.y0 !== undefined ? c.y0 : o.by || .1; floorAd(g, b, n[0], c.x0 + c.w / 2 + .75, c.zf + .5, -.35, .8); floorAd(g, b, n[1], -4.2, c.zf + 1.1, .4, .8); const pw = (c.w - min(c.w - 1, 3.2)) / 2; if (!has(s, 'posters')) art(g, 'cup2', min(.5, pw * .72), c.x0 + c.w / 2 - pw / 2, y + 1.55, c.zf + .11, 0, { alpha: true, glow: .1 }); }
}
