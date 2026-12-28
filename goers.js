// Grab and go: customers who walk up, take their coffee and head off again, at whichever deck you are near and inside it.
'use strict';
const GO = { l: [], o: null }, GOLOOK = () => { const P = LOOKS.guests.filter(l => !l.lehenga), c = { mumbai: 0, ncr: 2, bangalore: 4 }[W.id]; return [0, 1, 2, 3].map(i => P[(i * 2 + c + i % 2) % P.length]); };
/* one customer with a cup and, now and then, a bag; both hidden until they have been served */
function goer(look, i, sc) {
  const g = person({ ...look, skin: SK[(i * 3 + 1) % 5] }), J = g.userData.J, c = makeCup(MENU[(i * 3 + 1) % 10], 1.2); fHat(g); c.position.set(0, -.3, .045); c.rotation.x = 1.55; J.foreR.add(c); c.visible = false; let bag = null; if (i % 2) { bag = makeBag(.62); bag.position.set(0, -.62, .02); J.foreL.add(bag); bag.visible = false; } sc.add(g); return { g, c, bag, i, st: 'off', w: i * 2.2, has: false, ph: Math.random() * 6, v: 1.35 + (i % 3) * .16 };
}
function clearGoers() { for (const p of GO.l) freeGroup(p.g); GO.l.length = 0; GO.o = null; }
function goWalk(p, dt, t) { const q = p.path[0]; if (!q) return true; const x = p.g.position.x, z = p.g.position.z, dx = q.x - x, dz = q.z - z, d = hypot(dx, dz), s = p.v * dt; p.g.rotation.y += angDiff(p.g.rotation.y, atan2(dx, dz)) * (1 - Math.exp(-dt * 8)); if (d <= s) { p.g.position.x = q.x; p.g.position.z = q.z; p.path.shift(); } else { p.g.position.x += dx / d * s; p.g.position.z += dz / d * s; } p.ph += dt * p.v / 1.75; pose(p.g, 'walk', p.ph, 1); return !p.path.length; }
/* arms: cup up in the right hand with a sip every so often, phone out while waiting */
function goArms(p, t) { const J = p.g.userData.J; if (p.has) { const k = (t + p.i * 2.7) % 6, e = k < 1.6 ? sin(k / 1.6 * PI) : 0; J.armR.rotation.set(-.55 - e * .4, 0, -.08); J.foreR.rotation.set(-1.05 - e * .85, 0, .1 * e); if (p.bag) { J.armL.rotation.set(0, 0, .1); J.foreL.rotation.set(-.05, 0, 0); } } else if (p.st === 'wait') { J.armR.rotation.x = -.5; J.foreR.rotation.x = -1.35; J.head.rotation.x = .28; } }
const goServe = p => { p.has = true; p.c.visible = true; if (p.bag) p.bag.visible = true; };
function updateGoers(dt, t, px, pz) {
  let o = null, d = 66; for (const q of W.outlets) if (q.g && q.dist < d) { d = q.dist; o = q; } if (G.visit) o = G.visit.o; if (o !== GO.o) { if (o && !GO.l.length) GOLOOK().forEach((l, i) => GO.l.push(goer(l, i, scene))); GO.o = o; for (const p of GO.l) { p.st = 'off'; p.w = p.i * 1.7 + .1; p.g.visible = false; p.first = p.i < 3; } } if (!o) return;
  const you = G.visit && G.visit.o === o, take = TAKE.has(o.id), R = s => s[0] + s[1] * Math.random(), at = (x, z) => oWorld(o, x, 0, z), cx = o.youP[0], cz = max(o.youP[1], 5.1), door = clamp(o.youP[0], -1.5, 1.8), queue = GO.l.filter(p => p.st === 'wait' || p.st === 'in').length;
  for (const p of GO.l) {
    if (p.st === 'off') { if ((p.w -= dt) > 0 || queue > 2) continue; p.has = p.c.visible = false; if (p.bag) p.bag.visible = false; p.side = you && take ? 1 : Math.random() < .5 ? 1 : -1; const s0 = p.first ? 3.2 + p.i * 1.6 : 13; p.first = false; const a = at(p.side * s0, 6.9 + p.i * .22); p.g.position.set(a.x, .1, a.z); p.g.rotation.y = o.a + (p.side > 0 ? -PI / 2 : PI / 2); p.g.visible = true; p.slot = GO.l.filter(q => q !== p && (q.st === 'wait' || q.st === 'in')).length; p.path = take ? [at(cx + 1.5 + p.slot * .95, cz + .95), at(cx + 1.45 + p.slot * .95, cz + .2 + p.slot * .25)] : [at(door + .15, 6.7), at(door + .1, 4.95)]; p.st = 'in'; }
    else if (p.st === 'in') { if (goWalk(p, dt, t)) { p.st = 'wait'; p.w = take ? R([2.2, 2.2]) + p.slot * 2.4 : R([3, 3]); if (!take) p.g.visible = false; } }
    else if (p.st === 'wait') { if (take) { pose(p.g, 'idle', t + p.i); p.g.rotation.y += angDiff(p.g.rotation.y, o.a + PI - .25) * (1 - Math.exp(-dt * 6)); } if ((p.w -= dt) < 0) { goServe(p); if (take && !G.visit && o.barista && !(o.handT > 0)) p.hand = 1.1; p.g.visible = true; const s = you && take ? 1 : Math.random() < .5 ? 1 : -1; p.st = 'out'; p.path = take ? [at(cx + 1.9 * s + (s > 0 ? .5 : -1.2), cz + 1.5), at(s * 13.5, 6.8 + p.i * .25)] : [at(door - .2, 6.5), at(s * 13.5, 6.8 + p.i * .25)]; p.hold = take ? .8 : 0; } }
    else if (p.st === 'out') { if (p.hold > 0) { p.hold -= dt; pose(p.g, 'idle', t + p.i); } else if (goWalk(p, dt, t)) { p.st = 'off'; p.g.visible = false; p.w = R([.5, 3.5]); continue; } }
    if (p.hand > 0) { p.hand -= dt; o.handT = clamp(1 - p.hand / 1.1, .01, .99); if (p.hand <= 0) o.handT = 0; }
    p.g.position.y = .1; if (p.g.visible) goArms(p, t);
  }
}
/* inside: in at the door, over to the counter, and out again */
function roomGoers(I) { const X = I.X; I.go = []; if (X.f === 'K') return; const cs = X.S.cs, slot = I.L(.45 + cs * 1.35, 0, 1.0), door = I.path[0]; if (abs(slot.x) > X.W / 2 - .5 || abs(slot.z) > X.D / 2 - .5) return; const L = GOLOOK(); for (let i = 0; i < 2; i++) { const p = goer(L[(X.i + i) % 4], i + 1, I.g); p.w = 5 + i * 7; p.g.visible = false; p.in = [...I.path.slice(1, -1), slot]; p.door = door; I.go.push(p); } }
function updateRoomGoers(I, dt, t) {
  for (const p of I.go || []) {
    if (p.st === 'off') { if ((p.w -= dt) > 0 || I.go.some(q => q !== p && q.st !== 'off') || G.visit && G.visit.st < 1) continue; p.has = p.c.visible = false; if (p.bag) p.bag.visible = false; p.g.position.copy(p.door); p.g.rotation.y = PI; p.g.visible = true; p.path = p.in.map(q => q.clone()); p.st = 'in'; if (!G.visit.sit) SND.clink(); }
    else if (p.st === 'in') { if (goWalk(p, dt, t)) { p.st = 'wait'; p.w = 2.8; } }
    else if (p.st === 'wait') { pose(p.g, 'idle', t); p.g.rotation.y += angDiff(p.g.rotation.y, I.ry + PI) * (1 - Math.exp(-dt * 6)); if ((p.w -= dt) < 0) { goServe(p); p.path = [...p.in.slice(0, -1).reverse(), p.door].map(q => q.clone()); p.st = 'out'; } }
    else if (p.st === 'out' && goWalk(p, dt, t)) { p.st = 'off'; p.g.visible = false; p.w = 6 + Math.random() * 6; continue; }
    if (p.st !== 'off') goArms(p, t);
  }
}
