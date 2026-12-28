// Shared toolkit: maths helpers, the model builder, and the few materials everything is drawn with.
'use strict';
const T = THREE;
T.ColorManagement.legacyMode = false;
const C = { lime: '#bdcf0e', limeHi: '#d3e63a', limeLo: '#8fa00a', ink: '#17170f', white: '#f6f5ee', cream: '#efe6cf', wood: '#a9713f', woodLo: '#6d4426', steel: '#a9adb0', dark: '#26282a', concrete: '#b9b4a8', glass: '#3c5560', skin: '#a8714b', red: '#d5302a' };
const TAU = Math.PI * 2, { sin, cos, abs, min, max, hypot, atan2, floor, round, sqrt, PI } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
function rng(seed) { let s = seed >>> 0 || 1; const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.pick = a => a[floor(f() * a.length)]; f.r = (a, b) => a + f() * (b - a); return f; }
const _col = {}; const lin = h => _col[h] || (_col[h] = new T.Color(h));

/* uniforms shared by every patched material */
const U = { uNight: { value: 0 }, uTime: { value: 0 }, uWet: { value: 0 } };

/* ---------- model builder: collects primitives into one vertex-coloured mesh ---------- */
const _geo = {}, _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3(), _p = new T.Vector3(), _v = new T.Vector3(), _n3 = new T.Matrix3();
const cached = (k, f) => { if (!_geo[k]) { const g = f(); _geo[k] = g.index ? g.toNonIndexed() : g; } return _geo[k]; };
class Build {
  constructor() { this.P = []; this.N = []; this.K = []; this.F = []; this.L = []; this.M = new T.Matrix4(); this.st = []; }
  /* run fn with a local origin */
  at(x, y, z, ry, fn, s = 1) { this.st.push(this.M.clone()); this.M.multiply(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry || 0, 0)), _s.set(s, s, s))); fn(this); this.M = this.st.pop(); return this; }
  geo(g, col, x, y, z, sx, sy, sz, o = {}) {
    const c = lin(col), m = _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), _s.set(sx, sy, sz)).premultiply(this.M), nm = _n3.getNormalMatrix(m), a = g.attributes.position.array, b = g.attributes.normal.array, gl = o.glow || 0, gs = o.gloss || 0, lb = o.limb || 0, pv = o.piv || 0;
    for (let i = 0; i < a.length; i += 3) {
      _v.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(m); this.P.push(_v.x, _v.y, _v.z);
      _v.set(b[i], b[i + 1], b[i + 2]).applyMatrix3(nm).normalize(); this.N.push(_v.x, _v.y, _v.z);
      this.K.push(c.r, c.g, c.b); this.F.push(gl, gs); this.L.push(lb, pv);
    } return this;
  }
  /* y is the BOTTOM of boxes, cylinders and cones; the centre for spheres and for anything given an axis */
  box(w, h, d, x, y, z, col, o) { return this.geo(cached('box', () => new T.BoxGeometry(1, 1, 1)), col, x, y + h / 2, z, w, h, d, o); }
  /* box with a top scaled in x/z: car cabins, plinths, pylons */
  taper(w, h, d, x, y, z, col, tx = .8, tz = .8, o = {}) { const k = `tp${tx},${tz},${o.sx || 0},${o.sz || 0}`; return this.geo(cached(k, () => { const g = new T.BoxGeometry(1, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * tx + (o.sx || 0), p.getY(i), p.getZ(i) * tz + (o.sz || 0)); const n = g.toNonIndexed(); n.computeVertexNormals(); return n; }), col, x, y + h / 2, z, w, h, d, o); }
  cyl(rt, rb, h, x, y, z, col, o = {}) {
    const s = o.seg || 12, k = rb ? rt / rb : 9, g = cached(`cy${k.toFixed(3)},${s},${o.open ? 1 : 0}`, () => new T.CylinderGeometry(rb ? rt / rb : 1, rb ? 1 : 0, 1, s, 1, !!o.open)), r = rb || rt;
    if (o.ax === 'x') return this.geo(g, col, x, y, z, r, h, r, { ...o, rz: PI / 2 }); if (o.ax === 'z') return this.geo(g, col, x, y, z, r, h, r, { ...o, rx: PI / 2 });
    return this.geo(g, col, x, y + h / 2, z, r, h, r, o);
  }
  sph(r, x, y, z, col, o = {}) { const s = o.seg || 12; return this.geo(cached('sp' + s, () => new T.SphereGeometry(1, s, max(5, s * .7 | 0))), col, x, y, z, r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1), o); }
  dome(r, x, y, z, col, o = {}) { const s = o.seg || 18; return this.geo(cached('dm' + s, () => new T.SphereGeometry(1, s, 8, 0, TAU, 0, PI / 2)), col, x, y, z, r, r * (o.sy || 1), r, o); }
  lathe(pts, x, y, z, col, o = {}) { return this.geo(cached('lt' + pts.join() + (o.seg || 16), () => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), o.seg || 16)), col, x, y, z, o.s || 1, (o.s || 1) * (o.sy || 1), o.s || 1, o); }
  onion(r, x, y, z, col, o = {}) { this.lathe([[.86, 0], [.97, .16], [1.04, .4], [1, .66], [.82, .95], [.52, 1.2], [.22, 1.4], [.08, 1.6], [.0, 1.75]], x, y, z, col, { ...o, s: r }); if (o.fin) { this.cyl(r * .03, r * .05, r * .6, x, y + r * 1.68, z, o.fin, { seg: 6, gloss: 1 }); this.sph(r * .09, x, y + r * 1.9, z, o.fin, { seg: 6, gloss: 1 }); } return this; }
  /* extruded outline in the xy plane, depth along +z, centred on z */
  ext(pts, d, x, y, z, col, o = {}) { return this.geo(cached('ex' + pts.join() + '|' + d, () => { const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); }), col, x, y, z, o.sx || 1, o.sy || 1, 1, o); }
  gable(w, h, d, x, y, z, col, o) { return this.ext([[-.5, 0], [.5, 0], [0, 1]], d, x, y, z, col, { ...o, sx: w, sy: h }); }
  /* arched panel, bottom at y. kind: round, point (gothic / mughal) */
  arch(w, h, d, x, y, z, col, o = {}) {
    const k = `ar${w.toFixed(2)},${h.toFixed(2)},${d},${o.kind || 0}`;
    return this.geo(cached(k, () => { const r = w / 2, s = new T.Shape(), pt = o.kind === 'point', sp = h - (pt ? r * 1.15 : r); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, sp); if (pt) { s.quadraticCurveTo(r * .95, sp + r * .75, 0, h); s.quadraticCurveTo(-r * .95, sp + r * .75, -r, sp); } else s.absarc(0, sp, r, 0, PI, false); s.lineTo(-r, 0); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -d / 2); }), col, x, y, z, 1, 1, 1, o);
  }
  /* thin bar between two points */
  bar(ax, ay, az, bx, by, bz, r, col, o = {}) { const a = new T.Vector3(ax, ay, az), b = new T.Vector3(bx, by, bz), L = a.distanceTo(b), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()), e = new T.Euler().setFromQuaternion(q, 'YXZ'); return this.geo(cached('bar' + (o.seg || 5), () => new T.CylinderGeometry(1, 1, 1, o.seg || 5)), col, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, r, L, r, { ...o, rx: e.x, ry: e.y, rz: e.z }); }
  logo(w, d, x, y, z, col, o = {}) { const k = w / 1513; return this.geo(cached('logo', () => { /* drop only points that sit on a straight run, so corners stay crisp */ const slim = p => { const keep = new Set([0, p.length - 1]), go = (a, b) => { let m = 1.1, k = -1; const [x, y] = p[a], dx = p[b][0] - x, dy = p[b][1] - y, l = hypot(dx, dy); for (let i = a + 1; i < b; i++) { const d = l < 1 ? hypot(p[i][0] - x, p[i][1] - y) : abs((p[i][0] - x) * dy - (p[i][1] - y) * dx) / l; if (d > m) { m = d; k = i; } } if (k > 0) { keep.add(k); go(a, k); go(k, b); } }; go(0, p.length - 1); return p.filter((_, i) => keep.has(i)).map(q => new T.Vector2(q[0] - 756, 120 - q[1])); }, sh = LOGO.map(l => { const s = new T.Shape(slim(l[0])); s.holes = l.slice(1).map(h => new T.Path(slim(h))); return s; }); return new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); }), col, x, y, z, k, k, d, o); }
  geometry() {
    const g = new T.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s));
    f('position', this.P, 3); f('normal', this.N, 3); f('color', this.K, 3); f('fx', this.F, 2); f('limb', this.L, 2); g.computeBoundingSphere(); this.P = this.N = this.K = this.F = this.L = null; return g;
  }
  mesh(o = {}) { const m = new T.Mesh(this.geometry(), o.mat || MAT.uber); m.castShadow = o.cast !== false; m.receiveShadow = true; return m; }
}

/* ---------- materials ---------- */
const MAT = {};
function patchUber(m, people) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 fx; attribute vec2 limb; varying vec2 vFx; uniform float uTime; ${people ? 'attribute vec3 walk;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vFx = fx; ${people ? `float sw = sin(walk.x + uTime * walk.y) * walk.z * limb.x; if (limb.x != 0.) { float ly = transformed.y - limb.y, lz = transformed.z; transformed.y = limb.y + ly * cos(sw) - lz * sin(sw); transformed.z = ly * sin(sw) + lz * cos(sw); } transformed.y += abs(sin(walk.x + uTime * walk.y)) * .05 * walk.z;` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFx; uniform float uNight; uniform float uWet;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .16, vFx.y); roughnessFactor = mix(roughnessFactor, roughnessFactor * .7, uWet);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFx.y * .35;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor * vFx.x * mix(.22, 1.5, uNight);');
  };
  m.customProgramCacheKey = () => people ? 'uberP' : 'uber'; return m;
}
MAT.uber = patchUber(new T.MeshStandardMaterial({ vertexColors: true, roughness: .84, envMapIntensity: .8 }));
MAT.people = patchUber(new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, envMapIntensity: .5 }), true);

/* ---------- canvas textures and decals ---------- */
const FONT = "'Archivo','Helvetica Neue',Arial,sans-serif", HAND = "'Reenie Beanie','Comic Sans MS',cursive", DEV = "'Anek Devanagari','Kohinoor Devanagari',sans-serif", KAN = "'Anek Kannada','Kannada Sangam MN',sans-serif";
const wide = (s, w = 800) => `${w} ${s}px ${FONT}`;
function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
const _tex = new Map();
function tex(key, w, h, f) { let t = _tex.get(key); if (!t) { t = new T.CanvasTexture(canvas(w, h, f)); t.encoding = T.sRGBEncoding; t.anisotropy = 8; _tex.set(key, t); } return t; }
const _dm = new Map();
/* flat painted panel. glow: how much it lights itself at night */
function decal(key, w, h, f, o = {}) {
  const k = key + (o.glow || 0); let m = _dm.get(k);
  if (!m) { const px = o.px || 128, map = o.map || tex(key, round(w * px), round(h * px), f); m = new T.MeshStandardMaterial({ map, roughness: .7, transparent: !!o.alpha, alphaTest: o.alpha ? .04 : 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: o.side || T.FrontSide });
    if (o.glow) { m.emissive = new T.Color('#fff'); m.emissiveMap = map; m.userData.glow = o.glow; GLOWS.push(m); } _dm.set(k, m); }
  const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.receiveShadow = true; return p;
}
const GLOWS = [];
const place = (o, p, x, y, z, ry = 0, rx = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); p.add(o); return o; };
function drawLogo(g, x, y, w, col) { g.save(); g.translate(x, y); g.scale(w / 1513, w / 1513); g.fillStyle = col; g.fill(LOGO2D, 'evenodd'); g.restore(); }
const LOGO2D = new Path2D(LOGO_PATH(LOGO));
const fit = (g, t, x, y, mw) => { const w = g.measureText(t).width; if (w > mw) { g.save(); g.translate(x, y); const k = mw / w; g.scale(k, k); g.fillText(t, 0, 0); g.restore(); } else g.fillText(t, x, y); };

/* ---------- facade atlas: one texture array, one layer per facade type.
   A tile is 4 bays wide and 4 floors high; alpha marks glass (it reflects by day and lights up at night). ---------- */
const LAY = {}, TILE = 384;
/* neighbouring shops carry a made-up emblem and no name: abcoffee is the only brand you can read on the street */
const EMBLEMS = [
  g => { for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * PI / 3); g.beginPath(); g.ellipse(0, -5.6, 2.7, 4.6, 0, 0, TAU); g.fill(); g.restore(); } },
  g => { g.beginPath(); g.moveTo(0, -10); g.lineTo(9, 0); g.lineTo(0, 10); g.lineTo(-9, 0); g.closePath(); g.moveTo(0, -4.4); g.lineTo(-4, 0); g.lineTo(0, 4.4); g.lineTo(4, 0); g.closePath(); g.fill(); },
  g => { for (let i = 0; i < 3; i++) { g.beginPath(); g.lineWidth = 2.8; for (let x = -10; x <= 10; x++) { const y = -6 + i * 6 + sin(x * .62) * 2; x === -10 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } },
  g => { g.beginPath(); g.arc(0, 0, 4.6, 0, TAU); g.fill(); g.lineWidth = 2.2; for (let i = 0; i < 8; i++) { const a = i * PI / 4; g.beginPath(); g.moveTo(cos(a) * 6.6, sin(a) * 6.6); g.lineTo(cos(a) * 10, sin(a) * 10); g.stroke(); } },
  g => { g.beginPath(); g.arc(-3.4, 0, 7, 0, TAU); g.lineWidth = 2.8; g.stroke(); g.beginPath(); g.arc(4.4, 0, 5.6, 0, TAU); g.fill(); },
  g => { for (const [y, w] of [[-7, 5], [-1.4, 9], [4.2, 13]]) { g.beginPath(); g.moveTo(0, y - 2); g.lineTo(w * .75, y + 5); g.lineTo(-w * .75, y + 5); g.closePath(); g.fill(); } },
  g => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, r = i % 2 ? 4.4 : 10; g.lineTo(cos(a) * r, sin(a) * r); } g.closePath(); g.fill(); },
  g => { g.beginPath(); g.moveTo(0, 10); g.bezierCurveTo(-12, 3, -9, -9, 0, -10); g.bezierCurveTo(9, -9, 12, 3, 0, 10); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, 8); g.lineTo(0, -5); g.stroke(); g.globalCompositeOperation = 'source-over'; },
  g => { for (const [x, y] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); } },
  g => { g.beginPath(); g.moveTo(2, -10); g.lineTo(-7, 2); g.lineTo(-1, 2); g.lineTo(-3, 10); g.lineTo(7, -3); g.lineTo(1, -3); g.closePath(); g.fill(); },
  g => { g.lineWidth = 3; for (const r of [9, 4.4]) { g.beginPath(); g.arc(0, 4, r, PI, TAU); g.stroke(); } g.fillRect(-10.5, 5.4, 21, 2.6); },
  g => { g.beginPath(); g.moveTo(-9, -8); g.lineTo(-2, 0); g.lineTo(-9, 8); g.lineTo(-4, 8); g.lineTo(3, 0); g.lineTo(-4, -8); g.closePath(); g.fill(); g.beginPath(); g.moveTo(1, -8); g.lineTo(8, 0); g.lineTo(1, 8); g.lineTo(5, 8); g.lineTo(11, 0); g.lineTo(5, -8); g.closePath(); g.fill(); }];
const emblemTile = (() => { const m = new Map(); return (i, col) => { const k = i + col; if (!m.has(k)) m.set(k, canvas(96, 96, g => { g.translate(48, 48); g.scale(4, 4); g.fillStyle = g.strokeStyle = col; g.lineCap = 'round'; EMBLEMS[i](g); })); return m.get(k); }; })();
function buildAtlas(city) {
  const S = TILE, B = S / 4, r = rng(77), out = [], names = [];
  const L = (name, f) => {
    const k = canvas(S, S, () => { }), m = canvas(S, S, g => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); }), g = k.getContext('2d'), a = m.getContext('2d');
    /* glass(x,y,w,h,col): paints a pane and its mask; mask level doubles as "how likely the light is on" */
    const glass = (x, y, w, h, col, lv) => { const q = g.createLinearGradient(x, y, x + w * .4, y + h); q.addColorStop(0, col); q.addColorStop(1, '#1b262c'); g.fillStyle = q; g.fillRect(x, y, w, h); const v = 255; a.fillStyle = `rgb(${v},${v},${v})`; a.fillRect(x, y, w, h); };
    f(g, glass); const p = g.getImageData(0, 0, S, S).data, q = a.getImageData(0, 0, S, S).data; for (let i = 0; i < p.length; i += 4) p[i + 3] = q[i]; LAY[name] = out.length; out.push(p); names.push(name);
  };
  const wash = (g, col, n = 90) => { g.fillStyle = col; g.fillRect(0, 0, S, S); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .05})`; const w = r.r(4, 60); g.fillRect(r() * S, r() * S, w, r.r(8, 120)); } };
  const each = f => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) f(i * B, j * B, i, j); };
  L('plain', g => wash(g, '#f4f1ea', 140));
  L('roof', g => { wash(g, '#c9c3b6', 160); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.strokeRect(i * B, 0, B, S); } });
  L('flat', (g, w) => { wash(g, '#f2ede2'); each((x, y) => { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, y + B - 5, B, 5); g.fillStyle = '#d9d2c3'; g.fillRect(x + B * .16, y + B * .14, B * .68, B * .1); w(x + B * .22, y + B * .26, B * .56, B * .44, '#6d8791'); g.strokeStyle = '#efe9db'; g.lineWidth = 3; g.strokeRect(x + B * .22, y + B * .26, B * .56, B * .44); g.beginPath(); g.moveTo(x + B * .5, y + B * .26); g.lineTo(x + B * .5, y + B * .7); g.stroke();
    if (r() < .6) { g.strokeStyle = 'rgba(40,40,40,.65)'; g.lineWidth = 1.4; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x + B * .2, y + B * (.3 + k * .075)); g.lineTo(x + B * .8, y + B * (.3 + k * .075)); g.stroke(); } } if (r() < .35) { g.fillStyle = '#dcdcd6'; g.fillRect(x + B * .55, y + B * .74, B * .3, B * .16); g.fillStyle = '#777'; g.beginPath(); g.arc(x + B * .66, y + B * .82, 6, 0, 7); g.fill(); } if (r() < .5) { g.fillStyle = 'rgba(60,50,40,.12)'; g.fillRect(x + B * r(), y + B * .7, 4, B * .3); } }); });
  L('balcony', (g, w) => { wash(g, '#f0eadd'); each((x, y) => { g.fillStyle = '#5d5a55'; g.fillRect(x + 6, y + B * .12, B - 12, B * .56); w(x + B * .3, y + B * .18, B * .44, B * .5, '#566d76'); const cl = r.pick(['#c95f4a', '#5f86b8', '#e3bd55', '#7f9f62', '#cfcfcf']); if (r() < .7) for (let k = 0; k < 4; k++) { g.fillStyle = r() < .5 ? cl : '#eee'; g.fillRect(x + 12 + k * 18, y + B * .16, 12, B * r.r(.2, .36)); } g.fillStyle = '#e7e0d0'; g.fillRect(x + 2, y + B * .6, B - 4, B * .3); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; for (let k = 1; k < 9; k++) { g.beginPath(); g.moveTo(x + k * B / 9, y + B * .63); g.lineTo(x + k * B / 9, y + B * .87); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + B * .9, B, B * .1); }); });
  L('glass', (g, w) => { g.fillStyle = '#9fb0b5'; g.fillRect(0, 0, S, S); each((x, y, i, j) => { w(x + 1.5, y + 2, B - 3, B - 9, r.pick(['#5e8fa8', '#6fa0b4', '#4f7d96', '#7fb0bf'])); g.fillStyle = 'rgba(20,40,50,.5)'; g.fillRect(x, y + B - 9, B, 4); }); });
  L('glassdark', (g, w) => { g.fillStyle = '#33393c'; g.fillRect(0, 0, S, S); each((x, y) => { for (let k = 0; k < 2; k++) w(x + 2 + k * B / 2, y + 2, B / 2 - 4, B - 14, r.pick(['#38545c', '#2f4850', '#46656c'])); g.fillStyle = '#59615f'; g.fillRect(x, y + B - 12, B, 9); }); });
  L('band', (g, w) => { wash(g, '#eeebe2'); for (let j = 0; j < 4; j++) { for (let i = 0; i < 4; i++) w(i * B, j * B + B * .22, B - 3, B * .46, '#54727c'); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, j * B + B * .68, S, 4); } });
  L('heritage', (g, w) => { wash(g, '#e2cda0', 200); g.strokeStyle = 'rgba(90,60,20,.16)'; g.lineWidth = 1.5; for (let y = 0; y < S; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); } each((x, y) => { g.fillStyle = '#f0e2c2'; g.beginPath(); g.arc(x + B / 2, y + B * .42, B * .31, PI, 0); g.rect(x + B * .19, y + B * .42, B * .62, B * .42); g.fill(); w(x + B * .27, y + B * .42, B * .46, B * .38, '#4b4a40'); g.fillStyle = '#4a4636'; g.beginPath(); g.arc(x + B / 2, y + B * .43, B * .23, PI, 0); g.fill(); g.strokeStyle = '#d9c391'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + B / 2, y + B * .2); g.lineTo(x + B / 2, y + B * .8); g.stroke(); g.fillStyle = '#c9b27f'; g.fillRect(x, y + B * .9, B, B * .1); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, y + B * .87, B, 3); }); });
  L('deco', (g, w) => { wash(g, '#f6efdc'); each((x, y) => { g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(x, y + B * .74, B, 4); g.fillStyle = '#fff'; g.fillRect(x, y + B * .66, B, 6); g.fillRect(x, y + B * .8, B, 4); g.fillRect(x, y + B * .88, B, 4); w(x + B * .08, y + B * .18, B * .84, B * .42, '#7397a1'); g.strokeStyle = '#fff'; g.lineWidth = 3; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + B * (.08 + k * .21), y + B * .18); g.lineTo(x + B * (.08 + k * .21), y + B * .6); g.stroke(); } }); });
  L('kothi', (g, w) => { wash(g, '#f3eee4'); each((x, y, i) => { if (i % 2) { g.fillStyle = '#b1603f'; g.fillRect(x, y, B, B); g.strokeStyle = 'rgba(255,230,200,.25)'; g.lineWidth = 1; for (let k = 0; k < B; k += 7) { g.beginPath(); g.moveTo(x, y + k); g.lineTo(x + B, y + k); g.stroke(); } } w(x + B * .15, y + B * .16, B * .7, B * .5, '#61767c'); g.strokeStyle = '#4c3826'; g.lineWidth = 4; g.strokeRect(x + B * .15, y + B * .16, B * .7, B * .5); if (!(i % 2)) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x + 3, y + B * .58, B - 6, B * .3); g.fillStyle = '#8b8b86'; g.fillRect(x + 3, y + B * .56, B - 6, 4); } g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, y + B * .93, B, B * .07); }); });
  L('blrhouse', (g, w) => { wash(g, '#f5efdf'); each((x, y, i) => { g.fillStyle = i % 3 === 1 ? '#8d9b76' : '#fffaf0'; g.fillRect(x + 4, y + 4, B - 8, B - 12); w(x + B * .24, y + B * .2, B * .5, B * .44, '#6a828a'); g.fillStyle = '#8c4a2f'; g.fillRect(x + B * .16, y + B * .11, B * .66, B * .08); g.strokeStyle = '#6b3f28'; g.lineWidth = 3; g.strokeRect(x + B * .24, y + B * .2, B * .5, B * .44); if (r() < .4) { g.fillStyle = '#4c7a38'; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(x + B * r.r(.2, .8), y + B * r.r(.68, .8), 7, 0, 7); g.fill(); } } g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + B * .92, B, B * .08); }); });
  L('slum', (g, w) => { each((x, y) => { g.fillStyle = r.pick(['#7fa3b5', '#c7a07a', '#9aa58a', '#c78f86', '#b8b2a4', '#6d8fae']); g.fillRect(x, y, B, B); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let k = 0; k < B; k += 9) { g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + k, y + B); g.stroke(); } w(x + B * .3, y + B * .22, B * .3, B * .3, '#4a4f50'); if (r() < .5) { g.fillStyle = '#5a4030'; g.fillRect(x + B * .66, y + B * .3, B * .22, B * .66); } }); });
  L('tiles', g => { g.fillStyle = '#a4502f'; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 16) for (let x = 0; x < S; x += 16) { g.fillStyle = r.pick(['#b45c38', '#9a4628', '#bd6b45', '#8a3f26']); g.beginPath(); g.arc(x + 8 + (y / 16 % 2) * 8, y + 4, 8, 0, PI); g.fill(); } });
  L('shed', (g, w) => { g.fillStyle = '#c4c9cb'; g.fillRect(0, 0, S, S); for (let x = 0; x < S; x += 12) { g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(x, 0, 5, S); } w(0, S * .1, S, S * .08, '#7c9299', 120); });
  L('colonnade', (g, w) => { wash(g, '#fbf9f2', 60); for (let i = 0; i < 4; i++) { const x = i * B; g.fillStyle = '#5b5850'; g.fillRect(x + B * .22, S * .5, B * .56, S * .5); w(x + B * .25, S * .62, B * .5, S * .34, '#59676a'); g.fillStyle = '#fff'; g.fillRect(x - B * .12, S * .5, B * .24, S * .5); g.fillRect(x + B * .88, S * .5, B * .24, S * .5); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(x + B * .04, S * .5, 5, S * .5); w(x + B * .32, S * .16, B * .36, S * .22, '#6b7c80'); g.fillStyle = '#e9e5da'; g.fillRect(x + B * .27, S * .13, B * .46, 6); } g.fillStyle = '#e4dfd2'; g.fillRect(0, S * .46, S, 10); g.fillRect(0, 0, S, 8); });
  /* shop strips: 4 shops across, one storey high (the tile is stretched to a single floor) */
  for (let n = 0; n < 3; n++) L('shops' + n, (g, w) => { for (let i = 0; i < 4; i++) { const x = i * B, em = (n * 4 + i + city.length * 5) % EMBLEMS.length, kind = floor(r() * 3), bg = r.pick(['#c23b2e', '#1f5fa8', '#f2c230', '#1d7a4c', '#7a2f7d', '#e8782b', '#f7f4ea', '#0f6e79']), lt = bg === '#f2c230' || bg === '#f7f4ea'; g.fillStyle = '#cfc6b4'; g.fillRect(x, 0, B, S); g.fillStyle = bg; g.fillRect(x + 3, 14, B - 6, S * .27); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.strokeRect(x + 3, 14, B - 6, S * .27); { const ink = lt ? r.pick(['#8b1c14', '#1f4f7a', '#24614a']) : r.pick(['#fff8e0', '#ffffff', '#ffe08a']), H4 = S * .27, cy = 14 + H4 / 2, e = (X, k) => g.drawImage(emblemTile(em, ink), X - 11 * k, cy - 43 * k, 22 * k, 86 * k); if (kind === 1) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 3, 14 + H4 * .72, B - 6, H4 * .28); } if (kind === 2) for (const q of [-1, 0, 1]) e(x + B / 2 + q * 27, q ? .62 : 1); else e(x + B / 2, 1.08); }
    if (r() < .3) { g.fillStyle = '#9aa0a2'; g.fillRect(x + 6, S * .36, B - 12, S * .62); for (let k = 0; k < 18; k++) { g.fillStyle = k % 2 ? '#8b9193' : '#a9afb1'; g.fillRect(x + 6, S * .36 + k * S * .62 / 18, B - 12, S * .62 / 18); } } else { g.fillStyle = '#4b3b2c'; g.fillRect(x + 6, S * .36, B - 12, S * .62); w(x + 8, S * .38, B - 16, S * .46, '#c89f5a', 235); for (let k = 0; k < 16; k++) { g.fillStyle = r.pick(['#d8483a', '#f0d060', '#5fa35a', '#4a80c0', '#f5efe0', '#d97fa0']); g.fillRect(x + 12 + (k % 8) * 9, S * (k < 8 ? .52 : .7), 7, S * .1); } g.fillStyle = r.pick(['#a56b3a', '#6f8f98', '#ded7c5']); g.fillRect(x + 6, S * .84, B - 12, S * .14); } } });
  L('lobby', (g, w) => { g.fillStyle = '#4a5458'; g.fillRect(0, 0, S, S); for (let i = 0; i < 8; i++) w(i * B / 2 + 2, S * .1, B / 2 - 4, S * .88, '#7d9aa0', 200); g.fillStyle = '#d8d8d2'; g.fillRect(0, 0, S, S * .09); });
  U.uShop.value = LAY.shops0; const n = out.length, data = new Uint8Array(S * S * 4 * n); out.forEach((p, i) => { const o = S * S * 4 * i; for (let y = 0; y < S; y++) data.set(p.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), o + y * S * 4); });
  const t = new T.DataArrayTexture(data, S, S, n); t.format = T.RGBAFormat; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t;
}
MAT.city = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: T.DoubleSide, envMapIntensity: .9 });
U.uArr = { value: null }; U.uShop = { value: 99 };
MAT.city.onBeforeCompile = s => {
  Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tuv; varying vec3 vT; varying vec3 vCell; varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = tuv; vCell = floor(position / 23.); vWp = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uArr; uniform float uNight, uShop; varying vec3 vT; varying vec3 vWp; float gGlass; float hs(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + vec2(1., 1.)), f.x), f.y); }')
    .replace('#include <map_fragment>', 'vec4 tx = texture(uArr, vec3(vT.xy, floor(vT.z + .5))); gGlass = tx.a; vec3 tl = tx.rgb * tx.rgb * (tx.rgb * .305 + .682) + tx.rgb * .0125; diffuseColor.rgb *= mix(vec3(1.), tl, 1.) ;')
    .replace('#include <color_fragment>', 'diffuseColor.rgb *= mix(vColor, vec3(1.), smoothstep(.35, .6, gGlass) * .75); { float al = vWp.x + vWp.z * .73; float st = ns(vec2(al * 1.7, vWp.y * .11)) * .6 + ns(vec2(al * .33, vWp.y * .19 + 7.)) * .4; diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.6, .56, .5), vec3(1.03), smoothstep(.22, .62, st)), .62 * (1. - smoothstep(.35, .6, gGlass) * .8)); }')
    .replace('#include <roughnessmap_fragment>', 'float gl = smoothstep(.35, .6, gGlass); float roughnessFactor = mix(roughness, .1, gl);')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gl * .55;')
    .replace('#include <emissivemap_fragment>', `float h = fract(sin(dot(floor(vT.xy * 4.), vec2(12.98, 78.23))) * 43758.5); float h2 = fract(h * 91.7); float shp = step(uShop - .5, vT.z); vec2 cf = fract(vT.xy * 4.); cf = min(cf, 1. - cf); float on = max(step(.6, h) * smoothstep(.012, .05, min(cf.x, cf.y)), shp) * gl; totalEmissiveRadiance += mix(mix(vec3(1., .66, .32), vec3(.8, .92, 1.), step(.78, h2)) * mix(.16, .62, h2 * h2), tl * vec3(1.5, 1.2, .85) + .12, shp) * on * uNight;`);
};
