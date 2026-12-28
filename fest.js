// Festive season: Christmas until the 25th, New Year after that. Trees, lights, hats, snow, confetti, fireworks and two old tunes.
'use strict';
const FEST = {
  set: 'auto', RED: '#d42f2f', GRN: '#1f7a45', GOLD: '#f2b632',
  /* by the date in India: 1 to 25 December, then 26 December to 7 January */
  get k() { if (this.set !== 'auto') return this.set === 'off' ? '' : this.set; const d = IST(), m = d.getMonth(), n = d.getDate(); return m === 11 ? n <= 25 ? 'xmas' : 'ny' : m === 0 && n <= 7 ? 'ny' : ''; },
  get year() { const d = IST(); return d.getFullYear() + (d.getMonth() > 5 ? 1 : 0); },
  get wish() { return { xmas: 'Merry Christmas!', ny: 'Happy New Year!', '': '' }[this.k]; },
  /* one line for the start screen */
  get line() { const d = IST(), k = this.k, n = Math.round((Date.UTC(d.getFullYear(), 11, k === 'xmas' ? 25 : 32) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); if (!k) return ''; if (this.set !== 'auto' || n < 0) return this.wish.slice(0, -1); return k === 'xmas' ? n ? `Christmas in ${n} day${n > 1 ? 's' : ''}` : 'Merry Christmas' : d.getMonth() === 0 ? `Happy New Year ${this.year}` : `${this.year} in ${n} day${n > 1 ? 's' : ''}`; },
  cols() { return this.k === 'ny' ? [this.GOLD, C.limeHi, '#fff3d0'] : [this.RED, this.GOLD, C.limeHi, '#3fae6a']; },
};
/* ---------- props, drawn into a model builder ---------- */
const starPts = (R, r = R * .42, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = i / n * PI + PI / 2, q = i % 2 ? r : R; return [cos(a) * q, sin(a) * q]; });
const fStar = (b, x, y, z, R, col, o = {}) => b.ext(starPts(R), R * .3, x, y, z - R * .15, col, { glow: 1.7, ...o });
/* a sagging string of bulbs */
function fLights(b, x0, y0, z0, x1, y1, z1, o = {}) {
  const L = hypot(x1 - x0, y1 - y0, z1 - z0), n = max(3, round(L / (o.gap || .32))), cs = FEST.cols(), sag = o.sag ?? L * .07; let px, py, pz;
  for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t) - sin(t * PI) * sag, z = lerp(z0, z1, t); if (i) b.bar(px, py, pz, x, y, z, .012, '#1d2a1c', { seg: 3 }); b.sph(o.r || .055, x, y - .05, z, cs[i % cs.length], { seg: 6, glow: 2.6 }); px = x; py = y; pz = z; }
}
/* bunting of swags along a front, with a paper star at each dip: the kind hung across Bandra and Church Street */
function fSwags(b, x0, x1, y, z, n = 3) { for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), c = lerp(x0, x1, (i + 1) / n), m = (a + c) / 2, sag = (c - a) * .12; fLights(b, a, y, z, c, y, z, { sag }); const s = y - sag; b.bar(m, s, z, m, s - .22, z, .01, '#1d2a1c', { seg: 3 }); fStar(b, m, s - .52, z, .3, FEST.k === 'ny' ? FEST.GOLD : i % 2 ? FEST.GOLD : FEST.RED); } }
function fGift(b, x, y, z, s, col, rib, ry = 0) { b.at(x, y, z, ry, q => { q.box(s, s * .8, s, 0, 0, 0, col); q.box(s * 1.02, s * .82, s * .16, 0, 0, 0, rib); q.box(s * .16, s * .82, s * 1.02, 0, 0, 0, rib); for (const k of [1, -1]) q.sph(s * .13, k * s * .13, s * .86, 0, rib, { seg: 6, sy: .6 }); }); }
function fTree(b, x, y, z, h) {
  const cs = FEST.cols(), n = 6; b.cyl(h * .035, h * .045, h * .14, x, y, z, '#6b4a30', { seg: 7 }); b.cyl(h * .1, h * .08, h * .09, x, y, z, FEST.RED, { seg: 12 });
  for (let i = 0; i < n; i++) { const t = i / n, r = h * .29 * (1 - t * .86); b.cyl(r * .3, r, h * .24, x, y + h * (.11 + t * .72), z, i % 2 ? '#1d6b3c' : '#237a45', { seg: 12 }); const m = max(4, 9 - i); for (let j = 0; j < m; j++) { const a = j / m * TAU + i * .7; b.sph(h * .018, x + cos(a) * r * .95, y + h * (.125 + t * .72), z + sin(a) * r * .95, cs[(i + j) % cs.length], { seg: 6, glow: 2.2 }); } }
  fStar(b, x, y + h * .985, z, h * .062, FEST.GOLD, { glow: 2.6 });
}
const fGifts = (b, x, y, z) => { fGift(b, x - .5, y, z + .55, .42, C.lime, '#17170f', .3); fGift(b, x + .28, y, z + .72, .34, FEST.RED, FEST.GOLD, -.4); fGift(b, x + .74, y, z + .3, .3, '#f6f5ee', FEST.GRN, .7); };
function fBalloons(b, x, y, z, h, n = 11) { const cs = [FEST.GOLD, C.lime, '#17170f', '#f6f1dc']; for (let i = 0; i < n; i++) { const a = i * 2.4, t = i / n; b.sph(.2 + (i % 3) * .035, x + cos(a) * .27, y + .2 + t * h, z + sin(a) * .27, cs[i % 4], { seg: 10, sy: 1.12, gloss: .8 }); } }
const yearSign = (g, w, x, y, z, ry = 0) => txt(g, 'fy' + FEST.year, w, w * .36, null, (c, W_, H) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = wide(H * .98, 900); c.lineWidth = H * .07; c.strokeStyle = '#17170f'; c.strokeText(FEST.year, W_ / 2, H * .55); c.fillStyle = '#ffd35c'; c.fillText(FEST.year, W_ / 2, H * .55); c.fillStyle = '#fffbe6'; for (let i = 0; i < 60; i++) { c.globalCompositeOperation = 'source-atop'; c.beginPath(); c.arc((i * 97 % 100) / 100 * W_, (i * 41 % 100) / 100 * H, H * .018, 0, 7); c.fill(); } }, x, y, z, ry, 0, { alpha: true, glow: 1.2, px: 220 });
/* a hat for anyone: it rides on the head joint */
function fHat(g) {
  const k = FEST.k, J = g.userData.J; if (g.userData.hat) { g.userData.hat.geometry.dispose(); J.head.remove(g.userData.hat); g.userData.hat = null; } if (!k) return g; const b = new Build;
  if (k === 'xmas') { b.cyl(.138, .142, .055, 0, .195, -.012, '#fdfaf0', { seg: 16 }); b.cyl(.085, .132, .12, 0, .24, -.015, FEST.RED, { seg: 14 }); b.bar(0, .34, -.02, .07, .43, -.06, .062, FEST.RED, { seg: 9 }); b.bar(.07, .43, -.06, .155, .37, -.09, .038, FEST.RED, { seg: 8 }); b.sph(.045, .175, .335, -.095, '#fdfaf0', { seg: 8 }); }
  else { b.cyl(.004, .098, .25, 0, .235, -.01, C.lime, { seg: 16 }); for (let i = 0; i < 9; i++) { const t = (i % 3) / 3, a = i * 2.2, r = .092 * (1 - t) - .006; b.sph(.014, cos(a) * r, .265 + t * .2, -.01 + sin(a) * r, i % 2 ? FEST.GOLD : '#17170f', { seg: 5 }); } b.sph(.034, 0, .49, -.01, FEST.GOLD, { seg: 7, glow: .5 }); }
  const m = b.mesh(); J.head.add(m); g.userData.hat = m; return g;
}
/* ---------- where they go ---------- */
/* a deck's street front */
function decorDeck(o, g, b, F, signY) {
  const k = FEST.k; if (!k) return; const L = o.fmt === 'L', w = L ? 5.4 : 4.3, y = min(L ? 5.6 : signY + 1.15, 6); fSwags(b, -w, w, y, F + (L ? .9 : .55), 3); const sd_ = o.id % 2 ? 1 : -1, x = 7.4 * sd_;
  if (k === 'xmas') { fTree(b, x, .1, 5.15, 3.1); fGifts(b, x, .1, 5.2); if (!L) b.at(-sd_ * 7.3, .1, 5.2, 0, q => { q.sph(.42, 0, .36, 0, '#fbfaf4', { seg: 14 }); q.sph(.31, 0, .98, 0, '#fbfaf4', { seg: 14 }); q.sph(.22, 0, 1.45, 0, '#fbfaf4', { seg: 14 }); for (const s of [1, -1]) q.sph(.028, s * .075, 1.5, .195, '#17170f', { seg: 6 }); q.cyl(0, .03, .17, 0, 1.44, .3, '#f0823c', { seg: 7, rx: PI / 2 }); q.cyl(.25, .25, .07, 0, 1.2, 0, C.lime, { seg: 14 }); q.box(.09, .34, .04, .13, .94, .25, C.lime); q.cyl(.15, .17, .2, 0, 1.62, 0, '#17170f', { seg: 14 }); q.cyl(.25, .25, .03, 0, 1.61, 0, '#17170f', { seg: 14 }); for (const s of [1, -1]) q.bar(s * .28, 1, 0, s * .68, 1.24, .1, .02, '#6b4a30', { seg: 4 }); }); }
  else { fBalloons(b, x - 1.5, .1, 5.3, 2.1); fBalloons(b, x + 1.2, .1, 5.3, 1.7, 9); b.box(2.3, .12, .3, x - .15, .1, 5.3, '#17170f'); yearSign(g, 2.2, x - .15, .66, 5.36); }
}
/* inside a deck: lights round the ceiling and a little something on the counter */
function decorRoom(X, g, b, p, q, sw) {
  const k = FEST.k; if (!k || X.s.f === 'C') return; const w = X.W / 2 - .12, d = X.D / 2 - .2, y = X.H - .32, o = { gap: .36, r: .04 }; for (let i = 0; i < 3; i++) { fLights(b, lerp(-w, w, i / 3), y, -d + .05, lerp(-w, w, (i + 1) / 3), y, -d + .05, o); for (const s of [1, -1]) fLights(b, s * w, y, lerp(-d, d, i / 3), s * w, y, lerp(-d, d, (i + 1) / 3), o); }
  if (k === 'xmas') fTree(q, -sw / 2 + .32, 1.08, .02, .52); else { yearSign(p, .78, -sw / 2 + .5, 1.23, .1); }
}
/* the lamp posts, all over the city */
function decorLamp(b) { const k = FEST.k; if (!k) return; for (let i = 0; i < 9; i++) { const a = i * 1.25; b.sph(.05, cos(a) * .14, 1.4 + i * .3, sin(a) * .14, FEST.cols()[i % FEST.cols().length], { seg: 4, glow: 2.6 }); } fStar(b, 0, 5.9, .62, .5, k === 'ny' ? C.limeHi : FEST.GOLD, { glow: 2.4 }); b.bar(0, 6.3, 0, 0, 6.3, .62, .025, '#8d9396', { seg: 4 }); }
/* your house, outside and in */
function decorHome(b, w, y, z) { if (!FEST.k) return; fSwags(b, -w, w, y, z, 5); if (FEST.k === 'xmas') { fTree(b, -4.6, .06, z + 2.6, 3.8); fGifts(b, -4.6, .06, z + 2.7); } else for (const s of [1, -1]) fBalloons(b, s * 3.2, .06, z + 1.6, 2.4, 13); }
function decorHall(g, b, H) { if (!FEST.k) return; const x = -5.2, z = 1.7; if (FEST.k === 'xmas') { fTree(b, x, 0, z, 3.5); fGifts(b, x + .5, 0, z + .2); } else { fBalloons(b, x, 0, z - .7, 2.4, 14); fBalloons(b, x, 0, z + .9, 2, 12); yearSign(g, 2.2, x + .05, 1.35, z + .1, PI / 2); } for (let i = 0; i < 4; i++) fLights(b, lerp(-6.8, 6.8, i / 4), H - .75, -5.55, lerp(-6.8, 6.8, (i + 1) / 4), H - .75, -5.55, { gap: .3, r: .05, sag: .35 }); }
/* ---------- the air: snow or confetti that travels with the camera ---------- */
const fallMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, a: { value: 0 }, ny: { value: 0 }, o: { value: new T.Vector3() }, px: { value: 1 } },
  vertexShader: 'attribute vec3 q; uniform float uTime, ny, px; uniform vec3 o; varying vec3 c; varying float f, sp; void main() { vec3 p = position; float v = .55 + q.x * .6 + ny * .5; p.y = mod(p.y - uTime * v - o.y, 13.) - 5.; p.x = mod(p.x + sin(uTime * (.5 + q.y) + q.z * 6.) * .7 - o.x, 26.) - 13.; p.z = mod(p.z + cos(uTime * (.4 + q.z) + q.x * 6.) * .5 - o.z, 26.) - 13.; vec4 m = viewMatrix * vec4(p + o, 1.); gl_Position = projectionMatrix * m; float d = -m.z; f = smoothstep(.9, 2.6, d) * smoothstep(13., 9., d); sp = uTime * (2. + q.y * 5.) + q.z * 6.; gl_PointSize = px * (ny > .5 ? 58. : 30. + q.x * 34.) / max(d, 1.); c = ny > .5 ? (q.x < .3 ? vec3(.95, .68, .16) : q.x < .6 ? vec3(.66, .8, .1) : q.x < .8 ? vec3(1., .96, .82) : vec3(.86, .22, .2)) : vec3(1.); }',
  fragmentShader: 'uniform float a, ny; varying vec3 c; varying float f, sp; void main() { vec2 u = gl_PointCoord * 2. - 1.; float k; if (ny > .5) { float s = sin(sp), t = cos(sp); u = vec2(u.x * t - u.y * s, u.x * s + u.y * t); k = step(abs(u.x), .5) * step(abs(u.y), .24 + .22 * abs(s)); } else k = smoothstep(1., .15, length(u)); if (k * f * a < .01) discard; gl_FragColor = vec4(c, k * f * a); }' });
function makeFall(sc) { const p = [], q = [], r = rng(77), g = new T.BufferGeometry; for (let i = 0; i < 620; i++) { p.push(r() * 26, r() * 13, r() * 26); q.push(r(), r(), r()); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('q', new T.Float32BufferAttribute(q, 3)); const m = new T.Points(g, fallMat()); m.frustumCulled = false; m.renderOrder = 19; m.visible = false; sc.add(m); return m; }
function runFall(m, want, dt) { const u = m.material.uniforms, k = FEST.k; u.a.value = lerp(u.a.value, k ? want : 0, 1 - Math.exp(-dt * 1.2)); m.visible = u.a.value > .02; if (!m.visible) return; u.ny.value = k === 'ny' ? 1 : 0; u.o.value.copy(cam.position); u.px.value = innerHeight / 700 * dprNow; }
/* ---------- fireworks ---------- */
const FWN = 84, FWB = 7;
function makeWorks(sc) {
  const n = FWN * FWB, g = new T.BufferGeometry, A = (k, s) => { const a = new T.BufferAttribute(new Float32Array(n * s), s); a.usage = T.DynamicDrawUsage; g.setAttribute(k, a); return a; }; A('position', 3); A('v', 3); A('col', 3); A('t0', 1).array.fill(-99);
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: U.uTime, px: { value: 1 } }, vertexShader: 'attribute vec3 v, col; attribute float t0; uniform float uTime, px; varying vec3 c; varying float a; void main() { float t = uTime - t0; float e = 1. - exp(-t * 1.9); vec3 p = position + v * e; p.y -= t * t * 1.5; vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; a = t < 0. || t > 2.4 ? 0. : pow(1. - t / 2.4, 1.3) * (.7 + .3 * sin(t * 40. + v.x)); c = mix(vec3(1.), col, smoothstep(0., .35, t)); gl_PointSize = a <= 0. ? 0. : clamp(px * 620. / -m.z, 2., 15.); }', fragmentShader: 'varying vec3 c; varying float a; void main() { float d = length(gl_PointCoord * 2. - 1.); if (d > 1. || a <= 0.) discard; gl_FragColor = vec4(c * 1.6, a * (1. - d * d)); }' }));
  m.frustumCulled = false; m.renderOrder = 18; m.i = 0; m.next = 0; m.visible = false; sc.add(m); return m;
}
const fwC = ['#ffd35c', '#d3e63a', '#ff6a4a', '#ff9ac0', '#8fe0ff'].map(c => new T.Color(c));
function boom(m, x, y, z, R = 15) { const g = m.geometry.attributes, i0 = m.i * FWN, c = fwC[floor(Math.random() * 5)], c2 = Math.random() < .4 ? fwC[floor(Math.random() * 5)] : c, ring = Math.random() < .3; for (let i = 0; i < FWN; i++) { const j = i0 + i, a = Math.random() * TAU, u = ring ? (Math.random() - .5) * .16 : Math.random() * 2 - 1, s = sqrt(1 - u * u), r = R * (.82 + Math.random() * .26), q = i % 2 ? c : c2; g.position.setXYZ(j, x, y, z); g.v.setXYZ(j, cos(a) * s * r, u * r, sin(a) * s * r); g.col.setXYZ(j, q.r, q.g, q.b); g.t0.setX(j, U.uTime.value); } for (const k of ['position', 'v', 'col', 't0']) g[k].needsUpdate = true; m.i = (m.i + 1) % FWB; }
const fallCity = makeFall(scene), worksCity = makeWorks(scene);
function updateFest(dt) {
  const inn = G.state === 'visit' && G.visit && G.visit.in || G.state === 'home' && HM.room && !G.watch; if (inn) { fallCity.visible = worksCity.visible = false; return; }
  let near = 0; if (FEST.k) { const p = cam.position, d = [...W.outlets, W.home].reduce((m, o) => o && o.g ? min(m, hypot(o.x - p.x, o.z - p.z)) : m, 999); near = smooth(64, 24, d); } runFall(fallCity, CALM ? 0 : near * (FEST.k === 'ny' ? .95 : .85), dt);
  const on = FEST.k === 'ny' && SKY.night > .5 && !CALM; worksCity.visible = on || worksCity.visible && U.uTime.value < worksCity.next + 3; worksCity.material.uniforms.px.value = innerHeight / 700 * dprNow; if (on && U.uTime.value > worksCity.next) { worksCity.next = U.uTime.value + .7 + Math.random() * 1.7; const d = _v.set(0, 0, -1).applyQuaternion(cam.quaternion), a = atan2(d.x, d.z) + (Math.random() - .5) * 1.5, r = 90 + Math.random() * 90; boom(worksCity, cam.position.x + sin(a) * r, 42 + Math.random() * 26, cam.position.z + cos(a) * r, 13 + Math.random() * 7); SND.firework(); }
}
/* switching the season redraws whatever is already standing */
function setFest(v) {
  FEST.set = v; if (W) { for (const o of W.outlets) if (o.g && !(G.visit && G.visit.o === o)) { freeGroup(o.g); dropArt(o); o.g = o.barista = o.guest = o.crew = null; } if (W.home && W.home.g && G.state !== 'home') { freeGroup(W.home.g); W.home.g = null; } if (INST.lamp) for (const k of ['m', 'f']) { const m = INST.lamp[k]; if (!m) continue; const b = new Build; TREES.lamp(b, k === 'f'); m.geometry.dispose(); m.geometry = b.geometry(); } clearGoers(); } if (me) { fHat(me); hatFit(); } if (G.state === 'home' && HM.room && HR.g) { HR.close(); HR.open(); IN.scene.add(me); } store.set();
}
/* ---------- the festive station: Jingle Bells (1857) or Auld Lang Syne (1788), both long out of copyright ---------- */
const JB = [76, 2, 76, 2, 76, 4, 76, 2, 76, 2, 76, 4, 76, 2, 79, 2, 72, 3, 74, 1, 76, 8, 77, 2, 77, 2, 77, 3, 77, 1, 77, 2, 76, 2, 76, 2, 76, 1, 76, 1, 76, 2, 74, 2, 74, 2, 76, 2, 74, 4, 79, 4, 76, 2, 76, 2, 76, 4, 76, 2, 76, 2, 76, 4, 76, 2, 79, 2, 72, 3, 74, 1, 76, 8, 77, 2, 77, 2, 77, 3, 77, 1, 77, 2, 76, 2, 76, 2, 76, 1, 76, 1, 79, 2, 79, 2, 77, 2, 74, 2, 72, 8];
const ALS = [65, 3, 65, 1, 65, 2, 69, 2, 67, 3, 65, 1, 67, 2, 69, 2, 65, 3, 65, 1, 69, 2, 72, 2, 74, 6, 74, 2, 72, 3, 69, 1, 69, 2, 65, 2, 67, 3, 65, 1, 67, 2, 69, 2, 65, 3, 62, 1, 62, 2, 60, 2, 65, 6, 74, 2, 72, 3, 69, 1, 69, 2, 65, 2, 67, 3, 65, 1, 67, 2, 74, 2, 72, 3, 69, 1, 69, 2, 72, 2, 74, 6, 74, 2, 72, 3, 69, 1, 69, 2, 65, 2, 67, 3, 65, 1, 67, 2, 69, 2, 65, 3, 62, 1, 62, 2, 60, 2, 65, 6, 60, 2];
const tuneAt = l => { const m = new Map; let s = 0; for (let i = 0; i < l.length; i += 2) { m.set(s, [l[i], l[i + 1]]); s += l[i + 1]; } m.len = s; return m; }, TJ = tuneAt(JB), TA = tuneAt(ALS);
const JC = [48, 48, 48, 48, 53, 48, 50, 55, 48, 48, 48, 48, 53, 48, 55, 48], AC = [53, 48, 53, 58, 53, 48, 58, 53, 53, 48, 53, 58, 53, 48, 58, 53];
Object.defineProperty(STATION, 'fest', { enumerable: true, value: { get n() { return FEST.k === 'ny' ? 'New Year FM' : 'Jingle FM'; }, get s() { return FEST.k === 'ny' ? 'Auld Lang Syne, on bells' : 'Jingle Bells, on repeat'; }, get bpm() { return FEST.k === 'ny' ? 92 : 104; }, div: 2,
  play(b, t, o, sp) { const ny = FEST.k === 'ny', T_ = ny ? TA : TJ, i = b % T_.len, bar = floor(i / 8), n = T_.get(i), r = (ny ? AC : JC)[bar % 16], mn = !ny && r === 50 ? 3 : 4; if (n) { INS.bell(o, n[0] + (ny ? 12 : 0), t, min(2.4, n[1] * sp + .5), .085); INS.note(o, hz(n[0]), t, n[1] * sp + .1, .04, 'triangle', 2400, .01); } if (i % 8 === 0 || i % 8 === 4) INS.bass(o, r - 12 + (i % 8 ? 7 : 0), t, sp * 2.4, .16); if (i % 8 === 2 || i % 8 === 6) for (const q of [12, 12 + mn, 19]) INS.note(o, hz(r + q), t, sp * 1.5, .03, 'triangle', 1900, .006); if (!ny) INS.noise(o, t, .07, i % 2 ? .05 : .085, 8200, 'highpass'); else if (i % 4 === 0) INS.hat(o, t, .05, .2); if (i % 8 === 0) INS.kick(o, t, .26); if (i % 8 === 4) INS.clap(o, t, .08); } } });
SND.firework = function () { this.at((t, o) => { const q = t + .15 + Math.random() * .2; INS.noise(o, q, .5, .1, 190, 'lowpass'); INS.noise(o, q + .12, .8, .02, 5200, 'highpass'); }); };
