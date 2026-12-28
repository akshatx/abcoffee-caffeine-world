// abcoffee on the move: wraps and panels for buses, trains, taxis and autos.
'use strict';
/* a painted cup for the wraps */
function cupArt(q, x, y, s, rot = 0, body = '#f6f5ee') { q.save(); q.translate(x, y); q.rotate(rot); q.fillStyle = body; q.beginPath(); q.moveTo(-s * .3, -s * .42); q.lineTo(s * .3, -s * .42); q.lineTo(s * .22, s * .5); q.lineTo(-s * .22, s * .5); q.fill(); q.fillStyle = '#17170f'; q.beginPath(); q.roundRect(-s * .35, -s * .54, s * .7, s * .13, s * .03); q.fill(); q.beginPath(); q.roundRect(-s * .29, -s * .63, s * .58, s * .1, s * .03); q.fill(); drawLogo(q, -s * .21, -s * .05, s * .42, body === C.lime ? '#17170f' : '#17170f'); q.fillStyle = body === C.lime ? '#17170f' : C.lime; q.fillRect(-s * .243, s * .22, s * .486, s * .05); q.restore(); }
const WRAPS = { long: ['Next stop, coffee', '#1 Grab and go coffee'], half: ['Order ahead.', 'Skip the queue.'], rear: ['Honk if you', 'need coffee'] };
function wrapArt(kind, dark) { return (q, w, h) => {
  const bg = dark ? '#17170f' : C.lime, ink = dark ? C.lime : '#17170f'; q.fillStyle = bg; q.fillRect(0, 0, w, h); q.textBaseline = 'middle'; q.textAlign = 'left'; q.lineCap = 'round';
  if (kind === 'long') { q.fillStyle = ink; for (let i = 0; i < 12; i++) q.fillRect(w - h * (.2 + i * .34), i % 2 ? 0 : h / 2, h * .17, h / 2); const lw = min(w * .25, h * 2.9), n = w > h * 15 ? 2 : 1; for (let i = 0; i < n; i++) { const x = h * .4 + i * w * .37; drawLogo(q, x, h * .3, lw, ink); q.font = wide(h * .48, 800); fit(q, WRAPS.long[i], x + lw + h * .45, h * .54, n > 1 ? w * .19 : w * .4); } cupArt(q, w * .755, h * .56, h * .74, .12); cupArt(q, w * .8, h * .58, h * .66, -.1, dark ? C.lime : '#ffffff'); }
  else if (kind === 'half') { q.fillStyle = dark ? '#26261c' : '#cddc2e'; q.beginPath(); q.arc(w * .8, h * .55, h * .62, 0, 7); q.fill(); cupArt(q, w * .73, h * .58, h * .74, -.12); cupArt(q, w * .88, h * .62, h * .6, .14, dark ? C.lime : '#ffffff'); drawLogo(q, w * .05, h * .1, w * .4, ink); q.fillStyle = ink; q.font = wide(h * .19, 800); fit(q, WRAPS.half[0], w * .05, h * .56, w * .54); fit(q, WRAPS.half[1], w * .05, h * .8, w * .54); }
  else { drawLogo(q, w * .06, h * .1, w * .56, ink); q.fillStyle = ink; q.font = wide(h * .2, 800); fit(q, WRAPS.rear[0], w * .06, h * .55, w * .58); fit(q, WRAPS.rear[1], w * .06, h * .8, w * .58); cupArt(q, w * .82, h * .56, h * .7, .1); }
}; }
const wrap = (g, kind, dark, w, h, x, y, z, ry) => txt(g, `wrap${kind}${dark ? 'k' : 'l'}${(w / h).toFixed(1)}`, w, h, null, wrapArt(kind, dark), x, y, z, ry, 0, { px: w > 4 ? 150 : 220, glow: .35 });
/* the bus you drive */
function busLivery(g) {
  const m = W.id === 'mumbai', ev = m && VEH.bus.ev;
  for (const s of [1, -1]) { const ry = s * PI / 2; if (m && !ev) wrap(g, 'long', 0, 8.4, .68, s * 1.268, 2.67, -.1, ry); else if (ev) { wrap(g, 'long', 0, 8, .6, s * 1.292, 2.52, -.5, ry); } else { wrap(g, 'half', 0, 4.9, 1.62, s * 1.286, 1.83, -2.75, ry); wrap(g, 'long', 1, 4.6, .4, s * 1.282, .8, 1.3, ry); } }
  const F = m ? ev ? 4.95 : 4.7 : 5.6; if (m && !ev) { wrap(g, 'long', 0, 2.36, .62, 0, 2.67, -F - .012, PI); wrap(g, 'rear', 0, 1.72, .72, 0, .98, -F - .012, PI); } else wrap(g, 'rear', 0, ev ? 2.1 : 2.14, ev ? 1.25 : 1.15, 0, ev ? 2.2 : 1.8, -F - .02, PI);
}
/* other buses, autos and taxis are drawn in bulk, so their boards are modelled */
function trafficLivery(k, b) {
  const lp = (w, h, d, x, y, z, ry, lw, bg = C.lime, ink = '#17170f') => b.at(x, y, z, ry, q => { q.box(w, h, d, 0, -h / 2, 0, bg, { glow: .25 }); q.logo(lw, .015, 0, 0, d / 2, ink); });
  if (k === 'bus') { const m = W.id === 'mumbai', cl = m && !VEH.bus.ev, ev = m && !cl; for (const s of [1, -1]) { const ry = s * PI / 2; if (m) { lp(ev ? 7.8 : 8, .6, .03, s * (ev ? 1.29 : 1.262), ev ? 2.5 : 2.66, -.3, ry, 1.9); for (const z of [-3, 2.6]) b.at(s * (ev ? 1.305 : 1.277), ev ? 2.5 : 2.66, z, ry, q => q.logo(1.5, .015, 0, 0, 0, '#17170f')); } else lp(4.8, 1.55, .03, s * 1.27, 1.82, -2.8, ry, 3.6); } const F = m ? ev ? 4.95 : 4.7 : 5.6; lp(2.1, m ? .6 : 1.05, .03, 0, m ? 2.6 : 1.8, -F - .01, PI, 1.6); }
  else if (k === 'auto') { for (const s of [1, -1]) lp(.62, .2, .015, s * .672, .73, -.84, s * PI / 2, .5); lp(.62, .15, .015, 0, 1.12, -1.365, PI, .5); }
  else if (k === 'taxi' || k === 'amb') { const y = k === 'taxi' ? 1.62 : 1.68; b.box(.06, .1, .06, .3, y - .1, -.3, '#26282a'); b.box(.06, .1, .06, -.3, y - .1, -.3, '#26282a'); b.taper(.34, .34, 1.15, 0, y, -.3, C.lime, .3, .96, { glow: .5 }); for (const s of [1, -1]) b.at(s * .13, y + .16, -.3, s * PI / 2, q => q.logo(.86, .02, 0, 0, -.004, '#17170f', { rx: -.33 })); }
  else if (/^h\d/.test(k) && k === 'h2') for (const s of [1, -1]) b.at(s * .822, .66, -.1, s * PI / 2, q => q.logo(1, .01, 0, 0, 0, C.lime));
}
/* a train coach in abcoffee colours: the local keeps its open doors, the metro its glass */
function adCoach(b, metro, L) {
  const K = '#17170f', w = metro ? 2.9 : 3.1; b.box(w, 3.1, L, 0, metro ? .7 : .8, 0, C.lime, { gloss: .4 });
  if (metro) { b.box(w + .04, .4, L, 0, .75, 0, K); b.box(w + .08, 1, L - 1, 0, 2, 0, '#242a30', { gloss: 1, glow: .7 }); b.box(w + .04, .16, L, 0, 3.62, 0, K); }
  else { b.box(w + .04, .3, L, 0, .8, 0, K); b.box(w + .08, .85, L - .8, 0, 2, 0, '#2a3036', { gloss: 1, glow: .5 }); for (let i = -2; i <= 2; i++) { b.box(w + .14, 2.1, 1.6, 0, 1.1, i * 3.8, '#23272b', { glow: .15 }); for (const s of [-1, 1]) b.box(.3, .9, .3, s * 1.45, 1.3, i * 3.8 + .3, ['#c9502e', '#e8e4d4', '#3f6fae'][abs(i + s) % 3]); } b.taper(2.9, .4, L, 0, 3.9, 0, C.lime, .7, 1); }
  for (const s of [1, -1]) { const ry = s * PI / 2, x = s * (w / 2 + .012); for (let i = 0; i < 4; i++) b.at(x, metro ? 1.62 : 1.52, (i - 1.5) * (metro ? 4.6 : 3.8), ry, q => q.logo(metro ? 2.6 : 1.95, .03, 0, 0, 0, K)); }
}
/* long painted banner over the windows of every other coach */
function coachBanner(m, metro, i) { for (const s of [1, -1]) wrap(m, 'long', i % 2, metro ? 11 : 12.4, metro ? .56 : .56, s * (metro ? 1.476 : 1.578), metro ? 3.32 : 3.5, 0, s * PI / 2); }
