// The abcoffee team you bump into, and the takeaway counters you are served at from the pavement.
'use strict';
/* no way in at these: hole-in-the-wall windows and round pods */
const TAKE = new Set([27, 54, 91, 63, 2, 38, 58, 57, 42, 18, 90, 43, 3, 88]), PODS = new Set([3, 88]);
/* names are the real team's; the outfits, hair and faces are made up for the game */
const TEE = { tee: 1, top: C.lime, print: 'logo', bot: '#2a2c2e', wide: 1, shoe: '#f6f5ee', dash: C.lime }, BLK = { ...TEE, top: '#1d1e1c', print: C.lime, bot: '#8fb0cf' };
const TEAM = [
  { n: 'Aditi', o: { ...TEE, long: 1, skin: SK[2], bot: '#8fb0cf', ear: 1 }, s: 'Have you tried the Vietnamese?' },
  { n: 'Harshita', o: { hood: 1, top: C.lime, print: '#17170f', bot: '#2a2c2e', wide: 1, long: 1, fringe: 1, skin: SK[1], phones: '#f6f5ee' }, s: 'So good to see you here' },
  { n: 'Devrishee', o: { ...BLK, stubble: 1, fringe: 1, skin: SK[1], watch: 1 }, s: 'Your coffee is in safe hands' },
  { n: 'Abhishek', o: { jacket: '#17170f', arm: C.lime, rib: C.lime, top: '#f6f5ee', bot: '#2d3540', shoe: '#f6f5ee', glasses: 1, stubble: 1, skin: SK[0] }, s: 'Order ahead, skip the queue' },
  { n: 'Rahul', o: { ...TEE, cap: '#17170f', stubble: 1, skin: SK[4], cargo: 1 }, s: 'Black coffee kind of day?' },
  { n: 'Cheryl', o: { ...BLK, bun: 1, ear: 1, skin: SK[2], bot: '#efe9d8' }, s: 'Love the outfit!' },
  { n: 'Abhijeet', o: { hood: 1, top: '#2f4a3a', print: 'logo', bot: '#c9b48a', wide: 1, shoe: '#f6f5ee', tache: 1, skin: SK[0] }, s: 'How is the ride today?' },
  { n: 'Rajkishor', o: { kurta: 1, top: '#f4ecd8', vest: C.lime, bot: '#f4ecd8', shoe: '#7a4a2c', jutti: 1, sole: '#4a2c18', tache: 1, skin: SK[3] }, s: 'Aaiye, coffee is on' },
  { n: 'Shivam', o: { ...TEE, bucket: '#17170f', shades: 1, chain: 1, stubble: 1, skin: SK[1], bot: '#5f7fa3' }, s: 'Finest, fastest brew. For you' },
];
/* one of them at most decks, two at every third */
function teamAt(o) { const i = max(0, OUTLETS.indexOf(o)), a = i * 4 % 9, l = [TEAM[a]]; if (i % 3 === 1) l.push(TEAM[(a + 2 + i % 5) % 9]); return l; }
const HEY = ['Hi', 'Hey', 'Hello'];
function crewMate(m, x, y, z, ry, sc = 1) {
  const g = person(m.o), t = tex('nm' + m.n, 360, 108, (c, w, h) => { c.fillStyle = 'rgba(23,23,15,.92)'; c.beginPath(); c.roundRect(3, 3, w - 6, h - 6, 34); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f6f5ee'; c.font = wide(46, 800); fit(c, m.n, w / 2, h * .37, w - 50); drawLogo(c, w / 2 - 62, h * .69, 124, C.lime); }), s = new T.Sprite(new T.SpriteMaterial({ map: t, fog: false, toneMapped: false }));
  s.scale.set(.86 * sc, .258 * sc, 1); s.position.y = 2.16; g.add(s); g.position.set(x, y, z); g.rotation.y = ry; g.userData.crew = { m, ry, wv: 0, g: 1, tag: s, at: () => g.getWorldPosition(new T.Vector3()).add(_p.set(0, 2.42, 0)) }; return g;
}
/* say hello, one after another, whenever nobody else is talking */
function crewHello(v, dt) {
  const l = v.crew; if (!l || !l.length || !v.wel || v.out) return; v.crT = (v.crT || 0) + dt; if (v.hiN === undefined) v.hiN = 0; if (v.hiN >= l.length || bubO || [2, 4, 5].includes(v.st) || v.crT < (v.hiN ? 1 : .55) || !$('#card').hidden) return;
  const c = l[v.hiN].userData.crew; c.wv = 2.6; speak(c, `${HEY[(v.o.id + v.hiN) % 3]} ${G.nick}, I’m ${c.m.n}!`, c.m.s, 2900); SND.pop(); v.hiN++; v.crT = 0;
}
function crewPose(l, dt, t) {
  const p = _q2.setFromMatrixPosition(me.matrixWorld); for (const g of l) { const c = g.userData.crew; c.tag.visible = !(EYES.on && bubO && bubO.o === c); pose(g, 'idle', t); g.parent.updateMatrixWorld(); const q = g.parent.worldToLocal(p.clone()), a = c.wv > 0 || G.visit ? atan2(q.x - g.position.x, q.z - g.position.z) : c.ry; g.rotation.y += angDiff(g.rotation.y, a) * (1 - Math.exp(-dt * 5)); if (c.wv > 0) { c.wv -= dt; wave(g, t, min(1, c.wv * 4, (2.6 - c.wv) * 5)); } }
}
const _q2 = new T.Vector3();
/* the same handles a walk-in room gives the visit (IN), for a counter on the street */
function takeKit(o, at) {
  const [bx, bz] = o.barP, by = o.by || .1, H = DECKS[o.id].f === 'H', b = oWorld(o, bx, 0, bz), y = H ? 1.98 : 1.5; const mid = oWorld(o, H ? 1.75 : lerp(bx, o.youP[0], .3), 0, H ? 4.75 : lerp(bz, o.youP[1], .62));
  return { tk: 1, g: 1, o, scene, you: at, ry: atan2(at.x - b.x, at.z - b.z), wave: (s = 2.5) => outletWave(o, s), at: () => oWorld(o, bx, by + 2.02, bz), set handT(v) { o.handT = v; }, busy: false,
    cup(e, out) { const A = oWorld(o, H ? 1.75 : bx + .1, H ? 1.8 : by + 1.25, bz + .42), M = mid.clone().setY(y), B = at.clone().lerp(mid, .34).setY(1.24); return out.lerpVectors(A, M, e).lerp(_p.lerpVectors(M, B, e), e); } };
}
/* over your shoulder, or across the counter on a phone */
function takeCams(o, at) { const t = innerWidth < innerHeight, [yx, yz] = [o.youP[0], max(o.youP[1], 5.1)], bx = o.barP[0]; return [oWorld(o, yx + (t ? 1.0 : 2.1), t ? 2.15 : 2.0, yz + (t ? 4.4 : 3.5)), oWorld(o, (yx + bx) / 2 - (t ? .15 : .55), t ? 1.55 : 1.62, yz - 1.2)]; }
